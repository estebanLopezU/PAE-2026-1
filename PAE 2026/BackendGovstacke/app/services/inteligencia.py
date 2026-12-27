"""Inteligencia del tablero: qué atender, riesgo, tendencias y resumen.

Casi todo se calcula con reglas explícitas sobre los datos registrados, sin
inventar valores: una entidad sin valorar no recibe puntaje de riesgo ni
aparece en la comparación ciudadana. La excepción es el modelo de
aprendizaje automático (``aprendizaje.py``), que solo agrega avisos cuando
tiene datos suficientes y supera a la línea base.
"""

from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional
import unicodedata

from sqlalchemy.orm import Session, selectinload

from ..config import get_settings
from .aprendizaje import UMBRAL_AVISO, estado_modelo
from ..models import (
    Actor,
    Alerta,
    Compromiso,
    EvaluacionCiudadana,
    HistorialValoracion,
    Relacionamiento,
    calcular_indice_relacionamiento,
    clasificar_mitchell,
    niveles_mitchell,
)

ACTIVOS = ("pendiente", "en_progreso")
ORDEN_GRUPO = {"no_relevante": 0, "latente": 1, "expectante": 2, "definitivo": 3}
NOMBRE_GRUPO = {"definitivo": "definitivo", "expectante": "expectante", "latente": "latente", "no_relevante": "no relevante"}
PESO_NIVEL = {"critical": 0, "warning": 1, "info": 2}


def _utc(dt: Optional[datetime]) -> Optional[datetime]:
    """Las bases SQLite devuelven fechas sin zona: se asumen en UTC."""
    if dt is None:
        return None
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def _dias(desde: Optional[datetime], ahora: datetime) -> Optional[int]:
    desde = _utc(desde)
    return None if desde is None else (ahora - desde).days


def _plural(n: int, singular: str, plural: Optional[str] = None) -> str:
    return f"{n} {singular if n == 1 else (plural or singular + 's')}"


def _clave_departamento(nombre: Optional[str]) -> Optional[str]:
    if not nombre:
        return None
    s = unicodedata.normalize("NFD", nombre).encode("ascii", "ignore").decode().lower()
    s = s.replace("departamento de", "").replace("departamento del", "").strip()
    if "bogota" in s:
        return "bogota"
    if "san andres" in s:
        return "san andres"
    return " ".join(s.split())


# ---------------------------------------------------------------- historial

def foto_valoracion(actor: Actor, evaluado_por: Optional[str], fecha: Optional[datetime] = None) -> Optional[HistorialValoracion]:
    """Construye la foto de la valoración actual del actor (sin guardarla)."""
    v = actor.variables
    if v is None:
        return None
    m = clasificar_mitchell(v)
    foto = HistorialValoracion(
        actor_id=actor.id,
        poder=v.poder or 0,
        legitimidad=v.legitimidad or 0,
        urgencia=v.urgencia or 0,
        riesgo_conflicto=v.riesgo_conflicto or 0,
        posicion=v.posicion or 0,
        grupo=m["grupo"],
        tipo_mitchell=m["tipo_mitchell"],
        relevancia=m["relevancia_mitchell"],
        evaluado_por=evaluado_por,
    )
    if fecha is not None:
        foto.fecha = fecha
    return foto


def sembrar_historial(db: Session) -> int:
    """Primera foto de cada actor valorado, si el historial está vacío.

    No cambia ninguna valoración: solo deja registrado el estado actual con
    la fecha en que se valoró, para que la línea de tiempo tenga un inicio.
    """
    if db.query(HistorialValoracion.id).first() is not None:
        return 0
    creadas = 0
    for actor in db.query(Actor).options(selectinload(Actor.variables)).all():
        v = actor.variables
        if v is None or clasificar_mitchell(v)["sin_percepcion"]:
            continue
        fecha = v.evaluado_en or v.updated_at or v.created_at or actor.created_at
        foto = foto_valoracion(actor, v.evaluado_por, _utc(fecha))
        if foto is not None:
            db.add(foto)
            creadas += 1
    return creadas


# ------------------------------------------------------------- contexto común

def _contexto(db: Session, ahora: datetime) -> Dict[str, Any]:
    actores = (
        db.query(Actor)
        .options(
            selectinload(Actor.variables),
            selectinload(Actor.compromisos),
            selectinload(Actor.alertas),
            selectinload(Actor.relacionamientos),
        )
        .filter(Actor.is_active == True)  # noqa: E712
        .all()
    )
    filas = []
    for a in actores:
        m = clasificar_mitchell(a.variables)
        contactos = [_utc(r.fecha or r.created_at) for r in a.relacionamientos]
        contactos = [c for c in contactos if c]
        activos = [c for c in a.compromisos if c.estado in ACTIVOS]
        vencidos = [c for c in activos if c.fecha_vencimiento and _utc(c.fecha_vencimiento) < ahora]
        filas.append({
            "actor": a,
            "id": a.id,
            "nombre": a.nombre,
            "valorado": not m["sin_percepcion"],
            "grupo": m["grupo"] if not m["sin_percepcion"] else "sin_valorar",
            "mitchell": m,
            "ultimo_contacto": max(contactos) if contactos else None,
            "activos": activos,
            "vencidos": vencidos,
        })
    return {"filas": filas, "ahora": ahora}


# ------------------------------------------------------ riesgo y prioridad

def puntaje_riesgo(f: Dict[str, Any], ahora: datetime) -> float:
    """Riesgo 0-100: conflicto 35 %, urgencia 25 %, vencidos 20 %, sin contacto 20 %."""
    v = f["actor"].variables
    dias = _dias(f["ultimo_contacto"], ahora)
    contacto = 100.0 if dias is None else min(100.0, dias / 180 * 100)
    vencidos = min(100.0, len(f["vencidos"]) * 25.0)
    return round(0.35 * (v.riesgo_conflicto or 0) + 0.25 * (v.urgencia or 0) + 0.2 * vencidos + 0.2 * contacto, 1)


def indice_prioridad(f: Dict[str, Any], ahora: datetime) -> Optional[Dict[str, float]]:
    """Prioridad 0-100 para ordenar los avisos: 50 % riesgo y 50 % relevancia de Mitchell."""
    if not f["valorado"]:
        return None
    r = puntaje_riesgo(f, ahora)
    rel = max(0.0, min(100.0, float(f["mitchell"].get("relevancia_mitchell") or 0)))
    return {"valor": round(0.5 * r + 0.5 * rel), "riesgo": round(r), "relevancia": round(rel)}


# ---------------------------------------------------------------- acciones

def acciones(ctx: Dict[str, Any], limite: int = 12, predicciones: Optional[List[Dict[str, Any]]] = None) -> List[Dict[str, Any]]:
    """Bandeja «Qué atender hoy», ordenada por gravedad y antigüedad."""
    ahora = ctx["ahora"]
    salida: List[Dict[str, Any]] = []

    def agregar(clave, nivel, titulo, detalle, fila=None, ruta="/dashboard", orden=0, boton="Ver", crea=False, extra="", fuente="regla"):
        # La ruta lleva al actor concreto; con `crea` la página abre el formulario con él ya elegido.
        if fila:
            ruta += f"?actor={fila['id']}" + ("&nuevo=1" if crea else "") + extra
        prio = indice_prioridad(fila, ahora) if fila else None
        salida.append({
            "id": clave, "nivel": nivel, "titulo": titulo, "detalle": detalle,
            "actor_id": fila["id"] if fila else None,
            "actor_nombre": fila["nombre"] if fila else None,
            "ruta": ruta, "boton": boton, "crea": crea, "_orden": orden,
            "prioridad": prio["valor"] if prio else None,
            "factores_prioridad": prio, "fuente": fuente,
        })

    pendientes_valorar = 0
    for f in ctx["filas"]:
        for c in f["vencidos"]:
            dias = _dias(c.fecha_vencimiento, ahora) or 0
            agregar(f"vencido-{c.id}", "critical", f"Compromiso vencido con {f['nombre']}",
                    f"«{c.titulo}» venció hace {_plural(dias, 'día')}.", f, "/compromisos", -dias,
                    boton="Ver vencido", extra="&filtro=vencidos")
        for c in f["activos"]:
            if c in f["vencidos"] or not c.fecha_vencimiento:
                continue
            faltan = (_utc(c.fecha_vencimiento) - ahora).days
            if 0 <= faltan <= 7:
                agregar(f"vence-{c.id}", "warning", f"Compromiso por vencer con {f['nombre']}",
                        f"«{c.titulo}» vence en {_plural(faltan, 'día')}." if faltan else f"«{c.titulo}» vence hoy.",
                        f, "/compromisos", faltan, boton="Ver compromiso")
        criticas = [a for a in f["actor"].alertas if not a.leida and a.nivel == "critical"]
        if criticas:
            agregar(f"alerta-{f['id']}", "critical", f"Alerta crítica: {f['nombre']}",
                    criticas[0].titulo + (f" (y {_plural(len(criticas) - 1, 'más', 'más')})" if len(criticas) > 1 else ""),
                    f, "/alertas", -len(criticas), boton="Ver alerta")
        if not f["valorado"]:
            pendientes_valorar += 1
            continue
        dias = _dias(f["ultimo_contacto"], ahora)
        sin_compromiso = f["grupo"] == "definitivo" and not f["activos"]
        nunca_contactado = f["grupo"] in ("definitivo", "expectante") and dias is None
        if sin_compromiso and nunca_contactado:
            # Un solo aviso por actor cuando le faltan las dos cosas.
            agregar(f"sin-compromiso-{f['id']}", "warning", f"{f['nombre']}: definitivo sin compromiso ni interacciones",
                    "Reúne poder, legitimidad y urgencia, pero no hay compromiso activo ni contacto registrado.", f, "/compromisos",
                    boton="Crear compromiso", crea=True)
        elif sin_compromiso:
            agregar(f"sin-compromiso-{f['id']}", "warning", f"{f['nombre']} es definitivo y no tiene compromiso activo",
                    "Reúne poder, legitimidad y urgencia: conviene acordar un compromiso concreto.", f, "/compromisos",
                    boton="Crear compromiso", crea=True)
        elif nunca_contactado:
            agregar(f"sin-contacto-{f['id']}", "warning", f"Sin interacciones registradas con {f['nombre']}",
                    f"Es un actor {NOMBRE_GRUPO[f['grupo']]} y aún no tiene ninguna interacción.", f, "/relacionamientos",
                    boton="Registrar contacto", crea=True)
        if f["grupo"] in ("definitivo", "expectante"):
            if dias is not None and dias > 90:
                agregar(f"sin-contacto-{f['id']}", "info", f"{f['nombre']} lleva {dias} días sin contacto",
                        "Programa una reunión o consulta para no perder la relación.", f, "/relacionamientos", -dias,
                        boton="Registrar contacto", crea=True)
        v = f["actor"].variables
        edad = _dias(v.evaluado_en, ahora) if v else None
        if edad is not None and edad > 180:
            agregar(f"valoracion-{f['id']}", "info", f"Valoración desactualizada de {f['nombre']}",
                    f"Se valoró hace {edad} días; revisa si su poder, legitimidad o urgencia cambiaron.", f, "/matriz", -edad, boton="Revisar")

    # Avisos del modelo de aprendizaje: compromisos abiertos con alto riesgo de no cumplirse a tiempo.
    por_id = {f["id"]: f for f in ctx["filas"]}
    for p in predicciones or []:
        f = por_id.get(p["actor_id"])
        vence = _utc(datetime.fromisoformat(p["vence"]))
        if not f or p["probabilidad_incumplir"] < UMBRAL_AVISO or vence < ahora or (vence - ahora).days > 30:
            continue
        agregar(f"modelo-{p['compromiso_id']}", "warning", f"Riesgo de incumplir: «{p['titulo']}» ({f['nombre']})",
                f"El modelo estima {p['probabilidad_incumplir']:.0%} de probabilidad de que no se cumpla a tiempo.",
                f, "/compromisos", -p["probabilidad_incumplir"], boton="Ver compromiso", fuente="modelo")

    # Primero la gravedad; dentro de cada nivel, el índice de prioridad del actor.
    salida.sort(key=lambda a: (PESO_NIVEL[a["nivel"]], -(a["prioridad"] or 0), a["_orden"]))
    salida = salida[:limite]
    if pendientes_valorar:
        salida.append({
            "id": "piloto", "nivel": "info",
            "titulo": f"{_plural(pendientes_valorar, 'entidad espera', 'entidades esperan')} valoración",
            "detalle": "Se valorarán en la prueba piloto con ciudadanos; mientras tanto no reciben puntaje.",
            "actor_id": None, "actor_nombre": None, "ruta": "/mitchell", "boton": "Ver", "crea": False, "_orden": 0,
            "prioridad": None, "factores_prioridad": None, "fuente": "regla",
        })
    for a in salida:
        a.pop("_orden", None)
    return salida


# ---------------------------------------------------------------- riesgo

def riesgo(ctx: Dict[str, Any], limite: int = 8) -> List[Dict[str, Any]]:
    """Semáforo de riesgo de los actores valorados.

    Combina el riesgo de conflicto valorado (35 %), la urgencia (25 %), los
    compromisos vencidos (20 %) y el tiempo sin contacto (20 %).
    """
    ahora = ctx["ahora"]
    salida = []
    for f in ctx["filas"]:
        if not f["valorado"]:
            continue
        v = f["actor"].variables
        dias = _dias(f["ultimo_contacto"], ahora)
        puntaje = puntaje_riesgo(f, ahora)
        salida.append({
            "actor_id": f["id"], "nombre": f["nombre"], "grupo": f["grupo"], "puntaje": puntaje,
            "semaforo": "rojo" if puntaje >= 60 else "ambar" if puntaje >= 35 else "verde",
            "factores": {
                "riesgo_conflicto": round(v.riesgo_conflicto or 0),
                "urgencia": round(v.urgencia or 0),
                "compromisos_vencidos": len(f["vencidos"]),
                "dias_sin_contacto": dias,
            },
        })
    salida.sort(key=lambda r: r["puntaje"], reverse=True)
    conteo = Counter(r["semaforo"] for r in salida)
    return {"items": salida[:limite], "conteo": {k: conteo.get(k, 0) for k in ("rojo", "ambar", "verde")}}


# ---------------------------------------------------------------- tendencias

def tendencias(db: Session, ahora: datetime, semanas: int = 12) -> Dict[str, Any]:
    """Comparación de los últimos 30 días con los 30 anteriores y serie semanal."""
    fuentes = {
        "interacciones": [_utc(r.fecha or r.created_at) for r in db.query(Relacionamiento).all()],
        "compromisos": [_utc(c.created_at) for c in db.query(Compromiso).all()],
        "alertas": [_utc(a.created_at) for a in db.query(Alerta).all()],
        "valoraciones": [_utc(h.fecha) for h in db.query(HistorialValoracion).all()],
    }
    inicio_serie = ahora - timedelta(weeks=semanas)
    salida = {}
    for clave, fechas in fuentes.items():
        fechas = [f for f in fechas if f]
        actual = sum(1 for f in fechas if ahora - timedelta(days=30) < f <= ahora)
        previo = sum(1 for f in fechas if ahora - timedelta(days=60) < f <= ahora - timedelta(days=30))
        serie = [0] * semanas
        for f in fechas:
            if inicio_serie < f <= ahora:
                i = min(semanas - 1, int((f - inicio_serie).days // 7))
                serie[i] += 1
        variacion = None if previo == 0 else round((actual - previo) / previo * 100)
        salida[clave] = {"actual": actual, "previo": previo, "variacion": variacion, "serie": serie, "total": len(fechas)}
    return salida


# ---------------------------------------------------------------- territorio

def departamentos(ctx: Dict[str, Any]) -> List[Dict[str, Any]]:
    por: Dict[str, Dict[str, Any]] = {}
    for f in ctx["filas"]:
        clave = _clave_departamento(f["actor"].departamento)
        if not clave:
            continue
        d = por.setdefault(clave, {"clave": clave, "nombre": f["actor"].departamento, "total": 0, "grupos": Counter()})
        d["total"] += 1
        d["grupos"][f["grupo"]] += 1
    salida = []
    for d in por.values():
        d["grupos"] = dict(d["grupos"])
        salida.append(d)
    return sorted(salida, key=lambda d: d["total"], reverse=True)


# ---------------------------------------------------------------- voz ciudadana

def voz_ciudadana(db: Session, ctx: Dict[str, Any]) -> Dict[str, Any]:
    ajustes = get_settings()
    minima = max(1, int(ajustes.CIUDADANIA_MUESTRA_MINIMA))
    evaluaciones = db.query(EvaluacionCiudadana).all()
    por_actor: Dict[int, List[int]] = defaultdict(list)
    for e in evaluaciones:
        por_actor[e.actor_id].append(e.calificacion)
    nombres = {f["id"]: f for f in ctx["filas"]}
    brechas = []
    for actor_id, notas in por_actor.items():
        f = nombres.get(actor_id)
        if f is None or len(notas) < minima:
            continue
        ciudadana = round((sum(notas) / len(notas) - 1) / 4 * 100, 1)
        institucional = None
        if f["valorado"]:
            institucional = round(calcular_indice_relacionamiento(f["actor"].variables), 1)
        brechas.append({
            "actor_id": actor_id, "nombre": f["nombre"], "evaluaciones": len(notas),
            "ciudadana": ciudadana, "institucional": institucional,
            "brecha": None if institucional is None else round(ciudadana - institucional, 1),
        })
    brechas.sort(key=lambda b: abs(b["brecha"] or 0), reverse=True)
    return {
        "piloto_activo": bool(ajustes.CIUDADANIA_PILOTO_ACTIVO),
        "total_evaluaciones": len(evaluaciones),
        "entidades_evaluadas": len(por_actor),
        "muestra_minima": minima,
        "brechas": brechas[:10],
    }


# ---------------------------------------------------------------- anomalías y resumen

def anomalias(db: Session, ctx: Dict[str, Any]) -> List[Dict[str, Any]]:
    ahora = ctx["ahora"]
    salida = []
    for f in ctx["filas"]:
        if not f["valorado"]:
            continue
        v = f["actor"].variables
        dias = _dias(f["ultimo_contacto"], ahora)
        if (v.riesgo_conflicto or 0) >= 70 and (dias is None or dias > 60):
            salida.append({
                "tipo": "riesgo_sin_contacto", "actor_id": f["id"], "nombre": f["nombre"],
                "detalle": f"Riesgo de conflicto {round(v.riesgo_conflicto)}/100 y "
                           + ("ninguna interacción registrada." if dias is None else f"{dias} días sin interacción."),
            })
        if len(f["vencidos"]) >= 3:
            salida.append({
                "tipo": "vencidos_acumulados", "actor_id": f["id"], "nombre": f["nombre"],
                "detalle": f"Acumula {len(f['vencidos'])} compromisos vencidos.",
            })
    fotos = defaultdict(list)
    for h in db.query(HistorialValoracion).order_by(HistorialValoracion.fecha).all():
        fotos[h.actor_id].append(h)
    nombres = {f["id"]: f["nombre"] for f in ctx["filas"]}
    for actor_id, lista in fotos.items():
        if len(lista) < 2 or actor_id not in nombres:
            continue
        a, b = lista[-2], lista[-1]
        salto = ORDEN_GRUPO.get(b.grupo, 0) - ORDEN_GRUPO.get(a.grupo, 0)
        if abs(salto) >= 2 or abs((b.relevancia or 0) - (a.relevancia or 0)) >= 40:
            salida.append({
                "tipo": "cambio_brusco", "actor_id": actor_id, "nombre": nombres[actor_id],
                "detalle": f"Pasó de {NOMBRE_GRUPO.get(a.grupo, a.grupo)} a {NOMBRE_GRUPO.get(b.grupo, b.grupo)} "
                           f"en la última valoración (relevancia {round(a.relevancia or 0)} → {round(b.relevancia or 0)}).",
            })
    return salida


def resumen(db: Session, ctx: Dict[str, Any], tend: Dict[str, Any], ries: Dict[str, Any]) -> List[str]:
    """Resumen de la semana en frases cortas, construido con los datos."""
    ahora = ctx["ahora"]
    frases: List[str] = []
    semana = ahora - timedelta(days=7)
    previa = ahora - timedelta(days=14)
    inter = [_utc(r.fecha or r.created_at) for r in db.query(Relacionamiento).all()]
    esta = sum(1 for f in inter if f and f > semana)
    antes = sum(1 for f in inter if f and previa < f <= semana)
    if esta or antes:
        comp = "más que" if esta > antes else "menos que" if esta < antes else "igual que"
        frases.append(f"Esta semana se registraron {_plural(esta, 'interacción', 'interacciones')}, {comp} la semana anterior ({antes}).")
    else:
        frases.append("No hubo interacciones registradas en las dos últimas semanas.")

    cambios = []
    nombres = {f["id"]: f["nombre"] for f in ctx["filas"]}
    fotos = defaultdict(list)
    for h in db.query(HistorialValoracion).order_by(HistorialValoracion.fecha).all():
        fotos[h.actor_id].append(h)
    for actor_id, lista in fotos.items():
        recientes = [h for h in lista if _utc(h.fecha) and _utc(h.fecha) > semana]
        if not recientes or actor_id not in nombres:
            continue
        anteriores = [h for h in lista if _utc(h.fecha) and _utc(h.fecha) <= semana]
        if anteriores and anteriores[-1].grupo != recientes[-1].grupo:
            cambios.append(f"{nombres[actor_id]} pasó de {NOMBRE_GRUPO.get(anteriores[-1].grupo)} a {NOMBRE_GRUPO.get(recientes[-1].grupo)}")
    if cambios:
        frases.append("Cambios de tipología: " + "; ".join(cambios[:3]) + ".")

    vencidos = sum(len(f["vencidos"]) for f in ctx["filas"])
    if vencidos:
        frases.append(f"Hay {_plural(vencidos, 'compromiso vencido', 'compromisos vencidos')} por atender.")
    rojos = [r["nombre"] for r in ries["items"] if r["semaforo"] == "rojo"]
    if rojos:
        frases.append(f"En riesgo alto: {', '.join(rojos[:3])}.")
    sin_valorar = sum(1 for f in ctx["filas"] if not f["valorado"])
    if sin_valorar:
        frases.append(f"{_plural(sin_valorar, 'entidad sigue', 'entidades siguen')} pendientes de valoración en el piloto ciudadano.")
    return frases


def inteligencia(db: Session, ahora: Optional[datetime] = None) -> Dict[str, Any]:
    ahora = ahora or datetime.now(timezone.utc)
    ctx = _contexto(db, ahora)
    tend = tendencias(db, ahora)
    ries = riesgo(ctx)
    try:
        modelo = estado_modelo(db, ahora)
    except Exception as exc:  # el tablero no se cae si el modelo falla
        modelo = {"listo": False, "ejemplos": 0, "mensaje": f"El modelo no se pudo calcular: {exc}", "predicciones": []}
    return {
        "generado_en": ahora.isoformat(),
        "acciones": acciones(ctx, predicciones=modelo.get("predicciones") if modelo.get("listo") else None),
        "aprendizaje": modelo,
        "riesgo": ries,
        "tendencias": tend,
        "departamentos": departamentos(ctx),
        "voz_ciudadana": voz_ciudadana(db, ctx),
        "anomalias": anomalias(db, ctx),
        "resumen": resumen(db, ctx, tend, ries),
    }


def linea_tiempo(db: Session) -> Dict[str, Any]:
    """Fotos de valoración por actor, para recorrer la clasificación en el tiempo."""
    actores = {a.id: a.nombre for a in db.query(Actor).filter(Actor.is_active == True).all()}  # noqa: E712
    fotos = []
    for h in db.query(HistorialValoracion).order_by(HistorialValoracion.fecha).all():
        if h.actor_id not in actores:
            continue
        fotos.append({
            "actor_id": h.actor_id, "nombre": actores[h.actor_id], "fecha": _utc(h.fecha).isoformat() if h.fecha else None,
            "grupo": h.grupo, "tipo_mitchell": h.tipo_mitchell, "relevancia": h.relevancia,
            "poder": h.poder, "legitimidad": h.legitimidad, "urgencia": h.urgencia,
            "presentes": [k for k, nivel in niveles_mitchell(h).items() if nivel > 0],
        })
    return {"fotos": fotos, "total_actores": len(actores)}


def historial_actor(db: Session, actor: Actor) -> List[Dict[str, Any]]:
    """Línea de tiempo de un actor: valoraciones, interacciones y compromisos."""
    eventos = []
    for h in db.query(HistorialValoracion).filter(HistorialValoracion.actor_id == actor.id).all():
        eventos.append({"tipo": "valoracion", "fecha": _utc(h.fecha), "titulo": f"Valorado como {NOMBRE_GRUPO.get(h.grupo, h.grupo)}",
                        "detalle": f"Poder {round(h.poder or 0)} · Legitimidad {round(h.legitimidad or 0)} · Urgencia {round(h.urgencia or 0)}"
                                   + (f" · Posición {round(h.posicion)} · Riesgo {round(h.riesgo_conflicto or 0)}" if h.posicion is not None else ""),
                        "por": h.evaluado_por})
    for r in actor.relacionamientos:
        eventos.append({"tipo": "interaccion", "fecha": _utc(r.fecha or r.created_at), "titulo": f"Interacción: {r.tipo}",
                        "detalle": r.descripcion or "", "por": r.registrado_por})
    for c in actor.compromisos:
        eventos.append({"tipo": "compromiso", "fecha": _utc(c.created_at), "titulo": f"Compromiso: {c.titulo}",
                        "detalle": f"Estado: {c.estado.replace('_', ' ')}", "por": c.creado_por})
    eventos = [e for e in eventos if e["fecha"]]
    eventos.sort(key=lambda e: e["fecha"], reverse=True)
    for e in eventos:
        e["fecha"] = e["fecha"].isoformat()
    return eventos
