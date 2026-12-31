"""Cuestionario de liderazgo y grupos de interés (evaluación de stakeholders).

Lo responde quien tenga cuenta (usuario o administrador) o, desde la entrada libre,
quien verifique su correo con un código de 6 dígitos y la casilla «No soy un robot»
(``/encuestas/verificacion/...``). Es la única escritura permitida fuera del administrador.

Privacidad:
* Los datos personales (nombre, correo, cargo, estudios) solo los ve el
  administrador (``/encuestas/admin/respuestas``) y quien hizo la encuesta.
* Los resultados (``/encuestas/resultados``) son agregados y anónimos. La
  distribución demográfica solo se muestra con al menos
  ``ENCUESTA_MUESTRA_MINIMA`` encuestas, para que nadie sea reconocible.
"""

import json
import math
import re
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Literal, Optional

from fastapi import APIRouter, BackgroundTasks, Depends, Header, HTTPException, Request
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.orm import Session

from ....config import get_settings
from ....cuestionario import instrumento as ins
from ....database import SessionLocal, get_db
from ....modelo import PESOS_TESIS, RANGOS, identificacion_estado, rango_relevancia, recomendar_expresion
from ....models import Actor, EncuestaActor, EncuestaStakeholder
from ....security import get_current_user, registrar_auditoria, require_admin
from ....services.notificaciones import correo_configurado, enviar_confirmacion
from ....services import verificacion_correo as vc
from ....tipos_actor import etiqueta_tipo

router = APIRouter()

ATRIBUTOS_RAMA = ("poder", "legitimidad", "urgencia", "frecuencia")
_EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


# ---------------------------------------------------------------- esquemas
def _normalizar_email(v: str) -> str:
    v = v.strip().lower()
    if not _EMAIL.match(v):
        raise ValueError("Correo electrónico no válido.")
    return v


class Estudio(BaseModel):
    nivel: str
    titulo: str = Field(min_length=2, max_length=200)
    institucion: str = Field(min_length=2, max_length=200)
    en_curso: bool = False


class Cargo(BaseModel):
    cargo: str = Field(min_length=2, max_length=200)
    organizacion: Optional[str] = Field(default=None, max_length=200)
    anos: int = Field(ge=0, le=70)
    actual: bool = False


class EvaluacionActorEntrada(BaseModel):
    actor_id: int
    ramas: Dict[str, Dict[str, int]]


class EncuestaEntrada(BaseModel):
    tipo_persona: Literal["natural", "juridica"]
    nombre: str = Field(min_length=2, max_length=200)
    nit: Optional[str] = Field(default=None, max_length=30)
    sexo: Optional[str] = None
    email: str = Field(max_length=120)
    cargo_actual: Optional[str] = Field(default=None, max_length=200)
    situacion_laboral: str
    organizacion: Optional[str] = Field(default=None, max_length=200)
    rango_edad: Optional[str] = None
    distancia_jerarquica: Optional[int] = Field(default=None, ge=0, le=5)
    anos_organizacion: Optional[int] = Field(default=None, ge=0, le=70)
    anos_cargo: Optional[int] = Field(default=None, ge=0, le=70)
    estudios: List[Estudio] = Field(default_factory=list, max_length=15)
    cargos: List[Cargo] = Field(default_factory=list, max_length=20)
    perfil_cargo: Optional[Dict[str, Dict[str, int]]] = None
    liderazgo: Optional[Dict[str, str]] = None
    evaluaciones: List[EvaluacionActorEntrada] = Field(min_length=1, max_length=20)
    consentimiento: bool

    @field_validator("email")
    @classmethod
    def _email(cls, v: str) -> str:
        return _normalizar_email(v)

    @field_validator("nombre", "cargo_actual", "organizacion", "nit")
    @classmethod
    def _limpiar(cls, v):
        return v.strip() if isinstance(v, str) else v


class SolicitudCodigo(BaseModel):
    email: str = Field(max_length=120)
    recaptcha: Optional[str] = Field(default=None, max_length=4000)

    @field_validator("email")
    @classmethod
    def _email(cls, v: str) -> str:
        return _normalizar_email(v)


class ConfirmacionCodigo(BaseModel):
    email: str = Field(max_length=120)
    codigo: str = Field(min_length=6, max_length=6, pattern=r"^\s*\d{6}\s*$")

    @field_validator("email")
    @classmethod
    def _email(cls, v: str) -> str:
        return _normalizar_email(v)


# ---------------------------------------------------------------- quién responde
def quien_responde(
    usuario: Dict[str, Any] = Depends(get_current_user),
    x_correo_verificado: Optional[str] = Header(default=None),
) -> Dict[str, Any]:
    """Con cuenta, la cuenta. Desde la entrada libre, el correo verificado con código."""
    if usuario.get("role") != "publico":
        return usuario
    email = vc.leer_constancia(x_correo_verificado)
    if not email:
        raise HTTPException(403, "Verifica tu correo para responder: te enviamos un código de 6 dígitos.")
    return {"email": email, "role": "verificado", "name": email}


def quien_responde_opcional(
    usuario: Dict[str, Any] = Depends(get_current_user),
    x_correo_verificado: Optional[str] = Header(default=None),
) -> Optional[Dict[str, Any]]:
    try:
        return quien_responde(usuario, x_correo_verificado)
    except HTTPException:
        return None


# ---------------------------------------------------------------- utilidades
def _aware(dt: Optional[datetime]) -> Optional[datetime]:
    if dt is None:
        return None
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def _editable_desde(e: EncuestaStakeholder) -> datetime:
    base = _aware(e.actualizado_en) or _aware(e.creado_en) or datetime.now(timezone.utc)
    return base + timedelta(hours=get_settings().ENCUESTA_HORAS_EDICION)


def _json(texto, defecto):
    try:
        return json.loads(texto) if texto else defecto
    except (TypeError, ValueError):
        return defecto


def _nivel(valor: float) -> int:
    """Redondeo convencional (0,5 sube) a la escala 0-3."""
    return max(0, min(3, int(math.floor(valor + 0.5))))


def _validar(datos: EncuestaEntrada, db: Session) -> Dict[int, Actor]:
    if not datos.consentimiento:
        raise HTTPException(422, "Debes autorizar el tratamiento de tus datos para enviar la encuesta.")
    if datos.situacion_laboral not in ins.claves_validas(ins.SITUACIONES_LABORALES):
        raise HTTPException(422, "Situación laboral no válida.")
    if datos.tipo_persona == "natural":
        if datos.sexo not in ins.claves_validas(ins.SEXOS):
            raise HTTPException(422, "Indica el sexo (o «Prefiero no decirlo»).")
    if datos.rango_edad and datos.rango_edad not in ins.claves_validas(ins.RANGOS_EDAD):
        raise HTTPException(422, "Rango de edad no válido.")
    niveles = ins.claves_validas(ins.NIVELES_ESTUDIO)
    if any(e.nivel not in niveles for e in datos.estudios):
        raise HTTPException(422, "Nivel de estudio no válido.")

    if datos.perfil_cargo:
        variables = {v["clave"]: {c["clave"] for c in v["categorias"]} for v in ins.VARIABLES_CARGO}
        for var, cats in datos.perfil_cargo.items():
            if var not in variables or any(c not in variables[var] or not 0 <= n <= 3 for c, n in cats.items()):
                raise HTTPException(422, "Respuesta no válida en el perfil del cargo.")
    if datos.liderazgo:
        situaciones = {str(s["numero"]) for s in ins.SITUACIONES_LIDERAZGO}
        for num, letra in datos.liderazgo.items():
            if str(num) not in situaciones or letra not in ("A", "B", "C", "D"):
                raise HTTPException(422, "Respuesta no válida en el cuestionario de liderazgo.")

    ids = [ev.actor_id for ev in datos.evaluaciones]
    if len(set(ids)) != len(ids):
        raise HTTPException(422, "Cada actor se evalúa una sola vez por encuesta.")
    actores = {a.id: a for a in db.query(Actor).filter(Actor.id.in_(ids), Actor.is_active == True).all()}  # noqa: E712
    for ev in datos.evaluaciones:
        actor = actores.get(ev.actor_id)
        if not actor:
            raise HTTPException(404, f"El actor {ev.actor_id} no existe.")
        esperadas = {r["clave"] for r in ins.ramas_de_tipo(actor.tipo)}
        if set(ev.ramas) != esperadas:
            raise HTTPException(422, f"Califica todas las ramas de «{actor.nombre}».")
        for valores in ev.ramas.values():
            if set(valores) != set(ATRIBUTOS_RAMA) or any(not 0 <= n <= 3 for n in valores.values()):
                raise HTTPException(422, f"Cada rama de «{actor.nombre}» necesita poder, legitimidad, urgencia y frecuencia de 0 a 3.")
    return actores


def _aplicar(e: EncuestaStakeholder, datos: EncuestaEntrada) -> None:
    e.tipo_persona = datos.tipo_persona
    e.nombre = datos.nombre
    e.nit = datos.nit if datos.tipo_persona == "juridica" else None
    e.sexo = datos.sexo if datos.tipo_persona == "natural" else None
    e.email = datos.email
    e.cargo_actual = datos.cargo_actual
    e.situacion_laboral = datos.situacion_laboral
    e.organizacion = datos.organizacion
    e.rango_edad = datos.rango_edad
    e.distancia_jerarquica = datos.distancia_jerarquica
    e.anos_organizacion = datos.anos_organizacion
    e.anos_cargo = datos.anos_cargo
    e.estudios = json.dumps([x.model_dump() for x in datos.estudios], ensure_ascii=False)
    e.cargos = json.dumps([x.model_dump() for x in datos.cargos], ensure_ascii=False)
    e.perfil_cargo = json.dumps(datos.perfil_cargo) if datos.perfil_cargo else None
    e.liderazgo = json.dumps(datos.liderazgo) if datos.liderazgo else None
    e.consentimiento = True
    e.evaluaciones = [
        EncuestaActor(actor_id=ev.actor_id, ramas=json.dumps(ev.ramas)) for ev in datos.evaluaciones
    ]


def _notificar_en_segundo_plano(encuesta_id: int, destino: str, nombre: str, actores: List[str], editada: bool):
    estado = enviar_confirmacion(destino, nombre, actores, editada)
    db = SessionLocal()
    try:
        e = db.get(EncuestaStakeholder, encuesta_id)
        if e:
            e.notificacion = estado
            db.commit()
    finally:
        db.close()


def _programar_notificacion(bg: BackgroundTasks, e: EncuestaStakeholder, actores: Dict[int, Actor], editada: bool) -> str:
    if not correo_configurado():
        return "sin_configurar"
    nombres = [actores[ev.actor_id].nombre for ev in e.evaluaciones if ev.actor_id in actores]
    bg.add_task(_notificar_en_segundo_plano, e.id, e.email, e.nombre, nombres, editada)
    return "pendiente"


def _detalle(e: EncuestaStakeholder, con_personales: bool = True) -> Dict[str, Any]:
    ahora = datetime.now(timezone.utc)
    desde = _editable_desde(e)
    datos: Dict[str, Any] = {
        "id": e.id,
        "creado_en": _aware(e.creado_en).isoformat() if e.creado_en else None,
        "actualizado_en": _aware(e.actualizado_en).isoformat() if e.actualizado_en else None,
        "editable": ahora >= desde,
        "editable_desde": desde.isoformat(),
        "tipo_persona": e.tipo_persona,
        "situacion_laboral": e.situacion_laboral,
        "rango_edad": e.rango_edad,
        "distancia_jerarquica": e.distancia_jerarquica,
        "anos_organizacion": e.anos_organizacion,
        "anos_cargo": e.anos_cargo,
        "perfil_cargo": _json(e.perfil_cargo, None),
        "liderazgo": _json(e.liderazgo, None),
        "perfil_liderazgo": ins.perfil_liderazgo(_json(e.liderazgo, {})),
        "notificacion": e.notificacion,
        "evaluaciones": [
            {
                "actor_id": ev.actor_id,
                "actor": ev.actor.nombre if ev.actor else None,
                "tipo": ev.actor.tipo if ev.actor else None,
                "ramas": _json(ev.ramas, {}),
            }
            for ev in e.evaluaciones
        ],
    }
    if con_personales:
        datos.update({
            "usuario_email": e.usuario_email,
            "nombre": e.nombre,
            "nit": e.nit,
            "sexo": e.sexo,
            "email": e.email,
            "cargo_actual": e.cargo_actual,
            "organizacion": e.organizacion,
            "estudios": _json(e.estudios, []),
            "cargos": _json(e.cargos, []),
        })
    return datos


def _clasificar(prom: Dict[str, float]) -> Dict[str, Any]:
    """Clasificación de Mitchell con los promedios (escala 0-3)."""
    niveles = {k: _nivel(prom[k]) for k in ("poder", "legitimidad", "urgencia")}
    meta = identificacion_estado(niveles["poder"], niveles["legitimidad"], niveles["urgencia"])
    relevancia = round(sum(prom[k] * PESOS_TESIS[k] for k in ("poder", "legitimidad", "urgencia")), 2)
    rango = rango_relevancia(relevancia)
    frecuencia = _nivel(prom["frecuencia"])
    expresion = recomendar_expresion(relevancia, frecuencia, niveles) if any(niveles.values()) else None
    return {
        "niveles": niveles,
        "plu": f"{niveles['poder']}{niveles['legitimidad']}{niveles['urgencia']}",
        "identificacion": meta["identificacion"],
        "estado": meta["estado"],
        "relevancia": relevancia,
        "rango": rango,
        "rango_etiqueta": RANGOS[rango]["etiqueta"],
        "frecuencia_nivel": frecuencia,
        "expresion_sugerida": {"clave": expresion["clave"], "nombre": expresion["nombre"]} if expresion else None,
    }


def _promedio(valores: List[float]) -> float:
    return round(sum(valores) / len(valores), 2) if valores else 0.0


def _resultados_actor(actor: Actor, filas: List[EncuestaActor]) -> Dict[str, Any]:
    ramas = ins.ramas_de_tipo(actor.tipo)
    por_rama: Dict[str, Dict[str, List[int]]] = {r["clave"]: defaultdict(list) for r in ramas}
    for fila in filas:
        for clave, valores in _json(fila.ramas, {}).items():
            if clave in por_rama:
                for atr in ATRIBUTOS_RAMA:
                    if atr in valores:
                        por_rama[clave][atr].append(valores[atr])
    detalle_ramas = []
    for r in ramas:
        prom = {atr: _promedio(por_rama[r["clave"]][atr]) for atr in ATRIBUTOS_RAMA}
        detalle_ramas.append({**r, "promedios": prom, "clasificacion": _clasificar(prom)})
    generales = {
        atr: _promedio([v for r in por_rama.values() for v in r[atr]]) for atr in ATRIBUTOS_RAMA
    }
    return {
        "actor_id": actor.id,
        "actor": actor.nombre,
        "tipo": actor.tipo,
        "tipo_nombre": etiqueta_tipo(actor.tipo),
        "evaluaciones": len(filas),
        "promedios": generales,
        "clasificacion": _clasificar(generales),
        "ramas": detalle_ramas,
    }


def _resumen_general(encuestas: List[EncuestaStakeholder]) -> Dict[str, Any]:
    s = get_settings()
    n = len(encuestas)
    nombres = {
        v["clave"]: {"nombre": v["nombre"], "categorias": {c["clave"]: c["nombre"] for c in v["categorias"]}}
        for v in ins.VARIABLES_CARGO
    }
    estilos = Counter()
    con_liderazgo = 0
    perfil: Dict[str, Dict[str, List[int]]] = defaultdict(lambda: defaultdict(list))
    for e in encuestas:
        p = ins.perfil_liderazgo(_json(e.liderazgo, {}))
        if p["principal"]:
            con_liderazgo += 1
            estilos[p["principal"]] += 1
        for var, cats in (_json(e.perfil_cargo, {}) or {}).items():
            for cat, val in cats.items():
                perfil[var][cat].append(val)
    resumen: Dict[str, Any] = {
        "encuestas": n,
        "muestra_minima": s.ENCUESTA_MUESTRA_MINIMA,
        "liderazgo": {
            "respondieron": con_liderazgo,
            "estilo_principal": {k: estilos.get(k, 0) for k in ins.ESTILOS_LIDERAZGO},
        },
        # Con los nombres del instrumento (con tildes) para mostrarlos tal cual.
        "perfil_cargo": {
            nombres[var]["nombre"]: {
                nombres[var]["categorias"].get(cat, cat): _promedio(vals) for cat, vals in cats.items()
            }
            for var, cats in perfil.items() if var in nombres
        },
        "demografia": None,
    }
    if n >= s.ENCUESTA_MUESTRA_MINIMA:
        resumen["demografia"] = {
            "tipo_persona": dict(Counter(e.tipo_persona for e in encuestas)),
            "sexo": dict(Counter(e.sexo for e in encuestas if e.sexo)),
            "rango_edad": dict(Counter(e.rango_edad for e in encuestas if e.rango_edad)),
            "situacion_laboral": dict(Counter(e.situacion_laboral for e in encuestas)),
        }
    return resumen


# ---------------------------------------------------------------- endpoints
@router.get("/instrumento")
def instrumento(db: Session = Depends(get_db), usuario=Depends(get_current_user)):
    """Preguntas, escalas, actores evaluables y ramas de cada tipo de actor."""
    actores = db.query(Actor).filter(Actor.is_active == True).order_by(Actor.nombre).all()  # noqa: E712
    tipos = sorted({a.tipo for a in actores})
    return {
        **ins.instrumento_publico(),
        "horas_edicion": get_settings().ENCUESTA_HORAS_EDICION,
        "correo_activo": correo_configurado(),
        "verificacion": {
            "disponible": vc.envio_disponible(),
            "recaptcha_site_key": get_settings().RECAPTCHA_SITE_KEY if vc.recaptcha_activo() else None,
            "minutos_codigo": get_settings().CODIGO_MINUTOS_VIGENCIA,
            "horas_vigencia": get_settings().CORREO_VERIFICADO_HORAS,
        },
        "actores": [
            {"id": a.id, "nombre": a.nombre, "tipo": a.tipo, "tipo_nombre": etiqueta_tipo(a.tipo)}
            for a in actores
        ],
        "ramas_por_tipo": {t: ins.ramas_de_tipo(t) for t in tipos},
    }


@router.post("/verificacion/solicitar")
def solicitar_codigo(entrada: SolicitudCodigo, request: Request, db: Session = Depends(get_db), usuario=Depends(get_current_user)):
    """Marca «No soy un robot» y envía un código de 6 dígitos al correo."""
    from ....main import _ip_cliente
    ip = _ip_cliente(request)
    vc.verificar_recaptcha(entrada.recaptcha, ip)
    vc.solicitar_codigo(db, entrada.email, ip)
    return {"mensaje": f"Te enviamos un código a {entrada.email}.", "minutos": get_settings().CODIGO_MINUTOS_VIGENCIA}


@router.post("/verificacion/confirmar")
def confirmar_codigo(entrada: ConfirmacionCodigo, db: Session = Depends(get_db), usuario=Depends(get_current_user)):
    """Comprueba el código; devuelve la constancia que se envía en ``X-Correo-Verificado``."""
    constancia = vc.confirmar_codigo(db, entrada.email, entrada.codigo)
    return {"email": entrada.email, "constancia": constancia, "horas": get_settings().CORREO_VERIFICADO_HORAS}


def _mismo_correo(datos: EncuestaEntrada, usuario: Dict[str, Any]) -> None:
    if usuario.get("role") == "verificado" and datos.email != usuario["email"]:
        raise HTTPException(422, "El correo del formulario debe ser el mismo que verificaste con el código.")


@router.post("", status_code=201)
def crear(datos: EncuestaEntrada, bg: BackgroundTasks, db: Session = Depends(get_db), usuario=Depends(quien_responde)):
    _mismo_correo(datos, usuario)
    actores = _validar(datos, db)
    e = EncuestaStakeholder(usuario_email=usuario["email"])
    _aplicar(e, datos)
    db.add(e)
    db.commit()
    db.refresh(e)
    e.notificacion = _programar_notificacion(bg, e, actores, editada=False)
    db.commit()
    return {
        "id": e.id,
        "mensaje": "Tu evaluación quedó guardada. Gracias por participar.",
        "editable_desde": _editable_desde(e).isoformat(),
        "notificacion": e.notificacion,
    }


@router.get("/mias")
def mis_encuestas(db: Session = Depends(get_db), usuario=Depends(quien_responde_opcional)):
    if not usuario:  # entrada libre sin correo verificado
        return {"items": [], "verificar": True}
    encuestas = (
        db.query(EncuestaStakeholder)
        .filter(EncuestaStakeholder.usuario_email == usuario["email"])
        .order_by(EncuestaStakeholder.creado_en.desc())
        .all()
    )
    return {"items": [_detalle(e) for e in encuestas]}


@router.get("/resultados")
def resultados(db: Session = Depends(get_db), usuario=Depends(get_current_user)):
    """Promedios anónimos por actor y resumen general de todas las encuestas."""
    filas = db.query(EncuestaActor).all()
    por_actor: Dict[int, List[EncuestaActor]] = defaultdict(list)
    for f in filas:
        por_actor[f.actor_id].append(f)
    actores = {a.id: a for a in db.query(Actor).filter(Actor.id.in_(list(por_actor))).all()} if por_actor else {}
    lista = [_resultados_actor(actores[i], fs) for i, fs in por_actor.items() if i in actores]
    lista.sort(key=lambda r: (-r["clasificacion"]["relevancia"], r["actor"]))
    return {
        "resumen": _resumen_general(db.query(EncuestaStakeholder).all()),
        "actores": [{k: v for k, v in r.items() if k != "ramas"} for r in lista],
    }


@router.get("/resultados/{actor_id}")
def resultados_actor(actor_id: int, db: Session = Depends(get_db), usuario=Depends(get_current_user)):
    actor = db.get(Actor, actor_id)
    if not actor:
        raise HTTPException(404, "Actor no encontrado.")
    filas = db.query(EncuestaActor).filter(EncuestaActor.actor_id == actor_id).all()
    return _resultados_actor(actor, filas)


@router.get("/admin/respuestas")
def respuestas_completas(db: Session = Depends(get_db), admin=Depends(require_admin)):
    """Todas las encuestas con los datos de quien respondió. Solo administrador."""
    encuestas = db.query(EncuestaStakeholder).order_by(EncuestaStakeholder.creado_en.desc()).all()
    return {"total": len(encuestas), "items": [_detalle(e) for e in encuestas]}


def _propia_o_admin(encuesta_id: int, db: Session, usuario: Dict[str, Any]) -> EncuestaStakeholder:
    e = db.get(EncuestaStakeholder, encuesta_id)
    if not e:
        raise HTTPException(404, "Encuesta no encontrada.")
    if usuario.get("role") != "admin" and e.usuario_email != usuario["email"]:
        raise HTTPException(403, "Solo puedes ver tus propias encuestas.")
    return e


@router.get("/{encuesta_id}")
def ver(encuesta_id: int, db: Session = Depends(get_db), usuario=Depends(quien_responde)):
    return _detalle(_propia_o_admin(encuesta_id, db, usuario))


@router.put("/{encuesta_id}")
def editar(encuesta_id: int, datos: EncuestaEntrada, bg: BackgroundTasks, db: Session = Depends(get_db), usuario=Depends(quien_responde)):
    e = db.get(EncuestaStakeholder, encuesta_id)
    if not e:
        raise HTTPException(404, "Encuesta no encontrada.")
    if e.usuario_email != usuario["email"]:
        raise HTTPException(403, "Solo quien respondió la encuesta puede editarla.")
    desde = _editable_desde(e)
    if datetime.now(timezone.utc) < desde:
        horas = get_settings().ENCUESTA_HORAS_EDICION
        raise HTTPException(
            423,
            f"Podrás editar esta encuesta cuando pasen {horas} horas desde el último guardado "
            f"({desde.astimezone(timezone(timedelta(hours=-5))).strftime('%d/%m/%Y %H:%M')} hora de Colombia).",
        )
    _mismo_correo(datos, usuario)
    actores = _validar(datos, db)
    _aplicar(e, datos)
    e.actualizado_en = datetime.now(timezone.utc)
    db.commit()
    db.refresh(e)
    e.notificacion = _programar_notificacion(bg, e, actores, editada=True)
    db.commit()
    return {
        "id": e.id,
        "mensaje": "Tu evaluación quedó actualizada.",
        "editable_desde": _editable_desde(e).isoformat(),
        "notificacion": e.notificacion,
    }


@router.delete("/{encuesta_id}", status_code=204)
def borrar(encuesta_id: int, db: Session = Depends(get_db), usuario=Depends(quien_responde)):
    """Derecho de supresión (Ley 1581 de 2012): quien respondió borra su encuesta y
    sus evaluaciones; el administrador también puede hacerlo a solicitud del titular."""
    e = _propia_o_admin(encuesta_id, db, usuario)
    db.delete(e)
    db.commit()
    registrar_auditoria(db, usuario["email"], "borrar_encuesta", f"Encuesta {encuesta_id}")

