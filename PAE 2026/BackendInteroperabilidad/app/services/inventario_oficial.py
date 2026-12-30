"""Conector del inventario oficial: X-Road (Agencia Nacional Digital) y madurez (MinTIC).

Hoy el estado X-Road de las entidades y su madurez no vienen de una fuente
oficial. Este módulo los reemplaza por los oficiales en cuanto haya una fuente,
sin cambiar código, con cualquiera de estas entradas:

- archivo: el administrador sube el CSV o Excel que entregue la entidad;
- datos_gov: un dataset abierto en datos.gov.co (si la AND o el MinTIC lo publican);
- api: una API de la AND, en JSON o la respuesta ``listClients`` del servidor central de X-Road.

Las fuentes conectadas (datos_gov o api) se consultan solas cada
INVENTARIO_SYNC_HORAS. Cada carga queda registrada (fuente, fecha, quién, qué
cambió) y cada entidad queda marcada como verificada, con su fuente y su fecha.
"""

from __future__ import annotations

import csv
import io
import json
import re
import threading
import time
import unicodedata
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Iterable, List, Optional, Tuple

import httpx
from sqlalchemy import func
from sqlalchemy.orm import Session

from ..config import get_settings
from ..models.entity import Entity
from ..models.inventario_oficial import CargaOficial
from ..models.maturity import MaturityAssessment
from ..models.sector import Sector
from . import madurez_automatica as ma
from .fuentes_oficiales import AGENTE, SODA, limpiar_nit

TIPOS = ("xroad", "madurez")
MAX_BYTES = 20 * 1024 * 1024
SECTOR_SIN_CLASIFICAR = "Sin clasificar"
_candado = threading.Lock()

# Nombres de columna aceptados (ya normalizados: minúsculas, sin tildes, con _).
COLUMNAS = {
    "nit": ("nit", "nit_entidad", "numero_documento", "documento", "identificacion"),
    "codigo_miembro": ("codigo_miembro", "member_code", "membercode", "codigo_de_miembro", "codigo_xroad"),
    "nombre": ("nombre", "entidad", "nombre_entidad", "name", "razon_social", "member_name", "sujeto_obligado"),
    "estado": ("estado", "status", "estado_xroad", "estado_vinculacion", "estado_de_vinculacion"),
    "fecha": ("fecha_vinculacion", "fecha_de_vinculacion", "fecha", "connection_date", "fecha_ingreso"),
    "sector": ("sector", "sector_administrativo"),
    "legal": ("legal", "politico_legal", "dominio_legal", "dominio_politico_legal", "politicolegal"),
    "organizacional": ("organizacional", "dominio_organizacional"),
    "semantico": ("semantico", "dominio_semantico"),
    "tecnico": ("tecnico", "dominio_tecnico"),
    "puntaje": ("puntaje", "puntaje_total", "puntaje_general", "total", "overall_score", "calificacion"),
    "nivel": ("nivel", "nivel_madurez", "nivel_de_madurez", "level"),
    "vigencia": ("vigencia", "anio", "ano", "periodo", "year"),
}

PLANTILLAS = {
    "xroad": ["nit", "codigo_miembro", "nombre", "estado", "fecha_vinculacion", "sector"],
    "madurez": ["nit", "nombre", "politico_legal", "organizacional", "semantico", "tecnico",
                "puntaje_total", "nivel", "vigencia"],
}


# ── lectura de archivos y respuestas ─────────────────────────────────────────

def normalizar(texto: Any) -> str:
    texto = unicodedata.normalize("NFKD", str(texto or "")).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "_", texto.lower()).strip("_")


def _nombre_comparable(texto: Any) -> str:
    return " ".join(normalizar(texto).replace("_", " ").split())


def leer_tabla(contenido: bytes, nombre_archivo: str = "") -> List[Dict[str, Any]]:
    """Lee CSV, Excel (.xlsx) o JSON y devuelve una lista de filas (dict)."""
    if len(contenido) > MAX_BYTES:
        raise ValueError("El archivo supera 20 MB.")
    nombre = (nombre_archivo or "").lower()
    if nombre.endswith((".xlsx", ".xlsm")) or contenido[:2] == b"PK":
        from openpyxl import load_workbook
        hoja = load_workbook(io.BytesIO(contenido), read_only=True, data_only=True).active
        filas = list(hoja.iter_rows(values_only=True))
        if not filas:
            return []
        encabezado = [str(c or "").strip() for c in filas[0]]
        return [dict(zip(encabezado, f)) for f in filas[1:] if any(v not in (None, "") for v in f)]
    texto = None
    for codificacion in ("utf-8-sig", "latin-1"):
        try:
            texto = contenido.decode(codificacion)
            break
        except UnicodeDecodeError:
            continue
    texto = (texto or "").strip()
    if nombre.endswith((".json", ".xml")) or texto[:1] in "[{<":
        return leer_respuesta(texto)
    try:
        dialecto = csv.Sniffer().sniff(texto[:4096], delimiters=",;\t|")
    except csv.Error:
        dialecto = csv.excel
    return [f for f in csv.DictReader(io.StringIO(texto), dialect=dialecto) if any((v or "").strip() for v in f.values() if isinstance(v, str))]


def _sin_espacio(etiqueta: str) -> str:
    return etiqueta.rsplit("}", 1)[-1]


def leer_listclients(texto: str) -> List[Dict[str, Any]]:
    """Respuesta ``listClients`` del servidor central de X-Road: un miembro por fila."""
    raiz = ET.fromstring(texto)
    miembros: Dict[str, Dict[str, Any]] = {}
    for nodo in raiz.iter():
        if _sin_espacio(nodo.tag) != "member":
            continue
        datos = {_sin_espacio(h.tag): (h.text or "").strip() for h in nodo.iter()}
        codigo = datos.get("memberCode")
        if not codigo:
            continue
        miembros.setdefault(codigo, {"codigo_miembro": codigo, "nit": codigo, "nombre": datos.get("name", ""),
                                     "clase": datos.get("memberClass", ""), "estado": "registrado"})
        if datos.get("name") and not miembros[codigo]["nombre"]:
            miembros[codigo]["nombre"] = datos["name"]
    return list(miembros.values())


def leer_respuesta(texto: str) -> List[Dict[str, Any]]:
    """JSON (lista, o un objeto con la lista adentro) o XML de X-Road."""
    texto = texto.strip()
    if texto.startswith("<"):
        return leer_listclients(texto)
    datos = json.loads(texto)
    if isinstance(datos, dict):
        for clave in ("items", "data", "results", "resultados", "entidades", "members", "miembros", "clients"):
            if isinstance(datos.get(clave), list):
                datos = datos[clave]
                break
    if not isinstance(datos, list):
        raise ValueError("La respuesta no trae una lista de entidades.")
    return [d for d in datos if isinstance(d, dict)]


def _campo(fila: Dict[str, Any], nombre: str) -> Any:
    claves = {normalizar(k): v for k, v in fila.items()}
    for alias in COLUMNAS[nombre]:
        valor = claves.get(alias)
        if valor not in (None, ""):
            return valor.strip() if isinstance(valor, str) else valor
    return None


def _numero(valor: Any) -> Optional[float]:
    if valor in (None, ""):
        return None
    try:
        return float(str(valor).replace("%", "").replace(",", ".").strip())
    except ValueError:
        return None


def _fecha(valor: Any) -> Optional[datetime]:
    if isinstance(valor, datetime):
        return valor if valor.tzinfo else valor.replace(tzinfo=timezone.utc)
    texto = str(valor or "").strip()[:10]
    for formato in ("%Y-%m-%d", "%d/%m/%Y", "%Y/%m/%d", "%d-%m-%Y"):
        try:
            return datetime.strptime(texto, formato).replace(tzinfo=timezone.utc)
        except ValueError:
            continue
    return None


def mapear_estado(valor: Any) -> str:
    """Estado declarado por la fuente → estado de la plataforma.

    Una entidad que figura en la lista oficial sin estado se toma como vinculada.
    """
    texto = normalizar(valor)
    if not texto:
        return "connected"
    if any(p in texto for p in ("retir", "inactiv", "desvincul", "suspend", "no_conect", "not_conn", "baja")):
        return "not_connected"
    if any(p in texto for p in ("prueba", "tramite", "proceso", "pendiente", "pending", "test", "solicit")):
        return "pending"
    return "connected"


# ── emparejar filas con las entidades de la plataforma ───────────────────────

class Indice:
    def __init__(self, entidades: Iterable[Entity]):
        self.por_nit: Dict[str, Entity] = {}
        self.por_codigo: Dict[str, Entity] = {}
        self.por_nombre: Dict[str, Entity] = {}
        for e in entidades:
            self.agregar(e)

    def agregar(self, e: Entity):
        if e.nit and limpiar_nit(e.nit):
            self.por_nit.setdefault(limpiar_nit(e.nit), e)
        if e.xroad_member_code:
            self.por_codigo.setdefault(str(e.xroad_member_code).strip(), e)
        for n in (e.name, e.acronym):
            if n:
                self.por_nombre.setdefault(_nombre_comparable(n), e)

    def buscar(self, nit: str, codigo: str, nombre: str) -> Optional[Entity]:
        for clave in (limpiar_nit(nit), limpiar_nit(codigo)):
            if clave and clave in self.por_nit:
                return self.por_nit[clave]
        if codigo and codigo in self.por_codigo:
            return self.por_codigo[codigo]
        if nombre:
            return self.por_nombre.get(_nombre_comparable(nombre))
        return None


def _sector(db: Session, nombre: Optional[str]) -> Sector:
    if nombre:
        buscado = _nombre_comparable(nombre)
        for s in db.query(Sector).all():
            if _nombre_comparable(s.name) == buscado:
                return s
    sector = db.query(Sector).filter(Sector.name == SECTOR_SIN_CLASIFICAR).first()
    if not sector:
        sector = Sector(name=SECTOR_SIN_CLASIFICAR, code="SINCLAS", color="#71717A",
                        description="Entidades agregadas desde el inventario oficial, pendientes de clasificar.")
        db.add(sector)
        db.flush()
    return sector


# ── aplicar el inventario X-Road ─────────────────────────────────────────────

def aplicar_xroad(db: Session, filas: List[Dict[str, Any]], fuente: str, completa: bool = True,
                  crear_nuevas: bool = True) -> Dict[str, Any]:
    """Pone el estado oficial a cada entidad, agrega las que falten y marca las que salieron.

    ``completa`` = la fuente es la lista completa de miembros: las entidades que no
    figuran quedan como no vinculadas. Con una lista parcial solo se tocan las que aparecen.
    No hace commit.
    """
    ahora = datetime.now(timezone.utc)
    activas = db.query(Entity).filter(Entity.is_active.isnot(False)).all()
    indice = Indice(activas)
    vistas: set = set()
    resumen: Dict[str, Any] = {"filas": len(filas), "emparejadas": 0, "nuevas": [], "cambios_estado": 0,
                               "retiradas": [], "sin_identificar": 0, "omitidas": []}
    for fila in filas:
        nit = str(_campo(fila, "nit") or "")
        codigo = str(_campo(fila, "codigo_miembro") or "").strip()
        nombre = str(_campo(fila, "nombre") or "").strip()
        if not (limpiar_nit(nit) or codigo or nombre):
            resumen["sin_identificar"] += 1
            continue
        estado = mapear_estado(_campo(fila, "estado"))
        entidad = indice.buscar(nit, codigo, nombre)
        if entidad is None:
            nit_limpio = limpiar_nit(nit) or (limpiar_nit(codigo) if re.fullmatch(r"\d{9,10}", limpiar_nit(codigo) or "") else "")
            if not (crear_nuevas and nombre):
                resumen["omitidas"].append(nombre or nit or codigo)
                continue
            if nit_limpio and db.query(Entity).filter(Entity.nit == nit_limpio).first():
                resumen["omitidas"].append(nombre)  # existe pero está inactiva: no se reactiva sola
                continue
            entidad = Entity(name=nombre[:255], nit=nit_limpio or None, sector_id=_sector(db, _campo(fila, "sector")).id,
                             is_active=True, notes=f"Agregada desde el inventario oficial ({fuente}) el {ahora.date().isoformat()}.")
            db.add(entidad)
            db.flush()
            indice.agregar(entidad)
            resumen["nuevas"].append(nombre)
        else:
            resumen["emparejadas"] += 1
        if entidad.id in vistas:
            continue
        vistas.add(entidad.id)
        if entidad.xroad_status != estado:
            resumen["cambios_estado"] += 1
        entidad.xroad_status = estado
        if codigo:
            entidad.xroad_member_code = codigo[:50]
        fecha = _fecha(_campo(fila, "fecha"))
        if fecha:
            entidad.xroad_connection_date = fecha
        entidad.xroad_fuente = fuente[:255]
        entidad.xroad_verificado_en = ahora

    if not vistas:
        raise ValueError("Ninguna fila coincide con una entidad ni trae datos para agregarla: no se cambió nada.")

    if completa:
        for entidad in activas:
            if entidad.id in vistas:
                continue
            if entidad.xroad_status == "connected" and entidad.xroad_fuente:
                resumen["retiradas"].append(entidad.name)
            if entidad.xroad_status != "not_connected":
                resumen["cambios_estado"] += 1
            entidad.xroad_status = "not_connected"
            entidad.xroad_fuente = f"{fuente} (no figura en la lista)"[:255]
            entidad.xroad_verificado_en = ahora

    # La estimación de madurez depende del estado X-Road: se recalcula donde es automática.
    db.flush()
    for entidad in db.query(Entity).filter(Entity.id.in_(vistas | {e.id for e in activas})).all():
        ma.evaluar_entidad(db, entidad)
    resumen["verificadas"] = len(vistas | {e.id for e in activas}) if completa else len(vistas)
    return resumen


# ── aplicar la madurez oficial ───────────────────────────────────────────────

def _escala_100(valores: List[Optional[float]]) -> List[Optional[float]]:
    presentes = [v for v in valores if v is not None]
    if presentes and max(presentes) <= 1:
        return [None if v is None else v * 100 for v in valores]
    return valores


def aplicar_madurez(db: Session, filas: List[Dict[str, Any]], fuente: str, fecha_fuente: str = "") -> Dict[str, Any]:
    """Carga la calificación oficial de cada entidad; desde ese momento es la que se muestra. No hace commit."""
    indice = Indice(db.query(Entity).filter(Entity.is_active.isnot(False)).all())
    resumen: Dict[str, Any] = {"filas": len(filas), "cargadas": 0, "sin_entidad": [], "sin_puntaje": 0}
    for fila in filas:
        entidad = indice.buscar(str(_campo(fila, "nit") or ""), str(_campo(fila, "codigo_miembro") or ""),
                                str(_campo(fila, "nombre") or ""))
        if entidad is None:
            resumen["sin_entidad"].append(str(_campo(fila, "nombre") or _campo(fila, "nit") or "?"))
            continue
        legal, org, sem, tec, total = _escala_100([_numero(_campo(fila, c)) for c in
                                                   ("legal", "organizacional", "semantico", "tecnico", "puntaje")])
        dominios = [v for v in (legal, org, sem, tec) if v is not None]
        if total is None and dominios:
            total = sum(dominios) / len(dominios)
        if total is None:
            resumen["sin_puntaje"] += 1
            continue
        vigencia = str(_campo(fila, "vigencia") or fecha_fuente or "").strip()
        nivel_oficial = _campo(fila, "nivel")
        notas = (f"Calificación oficial: {fuente}" + (f", vigencia {vigencia}" if vigencia else "") +
                 (f". Nivel en el modelo oficial: {nivel_oficial}" if nivel_oficial not in (None, "") else "") + ".")
        evaluacion = (db.query(MaturityAssessment)
                      .filter(MaturityAssessment.entity_id == entidad.id,
                              MaturityAssessment.assessor_name == ma.EVALUADOR_OFICIAL)
                      .order_by(MaturityAssessment.id.desc()).first())
        if evaluacion is None:
            evaluacion = MaturityAssessment(entity_id=entidad.id, assessor_name=ma.EVALUADOR_OFICIAL)
            db.add(evaluacion)
        evaluacion.overall_score = round(total, 1)
        evaluacion.overall_level = ma.nivel_desde_puntaje(total)
        evaluacion.legal_domain_score = round(legal, 1) if legal is not None else 0
        evaluacion.organizational_domain_score = round(org, 1) if org is not None else 0
        evaluacion.semantic_domain_score = round(sem, 1) if sem is not None else 0
        evaluacion.technical_domain_score = round(tec, 1) if tec is not None else 0
        evaluacion.assessor_notes = notas
        # La más reciente es la que se muestra: así la oficial queda por encima de la estimada.
        evaluacion.assessment_date = func.now()
        resumen["cargadas"] += 1
    if not resumen["cargadas"]:
        raise ValueError("Ninguna fila trae una entidad reconocible con puntaje: no se cambió nada.")
    return resumen


# ── cargas: archivo, datos.gov.co o API ──────────────────────────────────────

def _config(tipo: str) -> Dict[str, str]:
    s = get_settings()
    if tipo == "xroad":
        return {"origen": s.XROAD_FUENTE, "url": s.XROAD_FUENTE_URL, "token": s.XROAD_FUENTE_TOKEN,
                "nombre": s.XROAD_FUENTE_NOMBRE}
    return {"origen": s.MADUREZ_FUENTE, "url": s.MADUREZ_FUENTE_URL, "token": s.MADUREZ_FUENTE_TOKEN,
            "nombre": s.MADUREZ_FUENTE_NOMBRE}


def obtener_remoto(tipo: str) -> Tuple[List[Dict[str, Any]], Optional[str]]:
    """Descarga la fuente conectada. Devuelve (filas, url pública o None)."""
    conf = _config(tipo)
    origen, url = conf["origen"].strip().lower(), conf["url"].strip()
    if not url:
        raise ValueError(f"Falta la dirección de la fuente ({tipo.upper()}_FUENTE_URL).")
    encabezados = dict(AGENTE)
    if origen == "datos_gov":
        if not url.startswith("http"):
            url = f"{SODA}/{url}.json"
        respuesta = httpx.get(url, params={"$limit": 50000}, headers=encabezados, timeout=60)
        respuesta.raise_for_status()
        return leer_respuesta(respuesta.text), url
    if origen == "api":
        if conf["token"]:
            encabezados["Authorization"] = f"Bearer {conf['token']}"
        respuesta = httpx.get(url, headers=encabezados, timeout=60)
        respuesta.raise_for_status()
        if len(respuesta.content) > MAX_BYTES:
            raise ValueError("La respuesta de la API supera 20 MB.")
        return leer_respuesta(respuesta.text), None  # la dirección de una API privada no se publica
    raise ValueError("No hay una fuente conectada para cargar sola.")


def cargar(db: Session, tipo: str, filas: List[Dict[str, Any]], origen: str, fuente: str,
           disparada_por: str, fecha_fuente: str = "", url: Optional[str] = None,
           completa: bool = True) -> Dict[str, Any]:
    """Aplica una carga y la deja registrada. Si algo falla, no cambia nada."""
    if tipo not in TIPOS:
        raise ValueError("Tipo de carga no válido.")
    if not _candado.acquire(blocking=False):
        return {"estado": "en_curso", "mensaje": "Ya hay una carga en curso."}
    registro = CargaOficial(tipo=tipo, origen=origen, fuente=(fuente or "")[:255], fecha_fuente=(fecha_fuente or "")[:30],
                            url=(url or None), disparada_por=(disparada_por or "")[:120], estado="en_curso")
    try:
        if tipo == "xroad":
            resumen = aplicar_xroad(db, filas, fuente or "Fuente oficial", completa=completa)
        else:
            resumen = aplicar_madurez(db, filas, fuente or "Fuente oficial", fecha_fuente)
        registro.estado = "ok"
        if resumen.get("nuevas"):
            _completar_nuevas_en_segundo_plano()
    except Exception as exc:
        db.rollback()
        resumen = {"error": str(exc)}
        registro.estado = "error"
    finally:
        registro.fin = datetime.now(timezone.utc)
        registro.resumen = json.dumps(resumen, ensure_ascii=False, default=str)
        db.add(registro)
        db.commit()
        _candado.release()
    return {"estado": registro.estado, **resumen}


def _completar_nuevas_en_segundo_plano():
    """Entidades nuevas: busca enseguida su ubicación oficial (Directorio del MinTIC), FURAG e ITA."""
    if get_settings().FUENTES_SYNC_HORAS <= 0:  # sin consultas automáticas (p. ej., en las pruebas)
        return
    from ..database import SessionLocal
    from .fuentes_oficiales import sincronizar_en_segundo_plano
    sincronizar_en_segundo_plano(SessionLocal, "entidades nuevas del inventario oficial")


def sincronizar_conectadas(db: Session, disparada_por: str = "automática") -> Dict[str, Any]:
    """Consulta las fuentes conectadas (datos_gov o api). Un fallo queda registrado como carga con error."""
    resultados = {}
    for tipo in TIPOS:
        conf = _config(tipo)
        if conf["origen"].strip().lower() not in ("datos_gov", "api"):
            continue
        try:
            filas, url = obtener_remoto(tipo)
        except Exception as exc:
            registro = CargaOficial(tipo=tipo, origen=conf["origen"], fuente=conf["nombre"], disparada_por=disparada_por,
                                    estado="error", fin=datetime.now(timezone.utc),
                                    resumen=json.dumps({"error": f"La fuente no respondió: {exc}"}, ensure_ascii=False))
            db.add(registro)
            db.commit()
            print(f"⚠️  Inventario oficial ({tipo}): la fuente no respondió: {exc}")
            resultados[tipo] = {"estado": "error", "error": str(exc)}
            continue
        resultados[tipo] = cargar(db, tipo, filas, conf["origen"], conf["nombre"], disparada_por, url=url)
    return resultados


# ── estado para la pantalla ──────────────────────────────────────────────────

def _carga_dict(c: Optional[CargaOficial]) -> Optional[Dict[str, Any]]:
    if c is None:
        return None
    return {"estado": c.estado, "origen": c.origen, "fuente": c.fuente, "fecha_fuente": c.fecha_fuente,
            "url": c.url, "fin": c.fin.isoformat() if c.fin else None, "resumen": json.loads(c.resumen or "{}")}


def _ultima(db: Session, tipo: str, exitosa: bool = False) -> Optional[CargaOficial]:
    consulta = db.query(CargaOficial).filter(CargaOficial.tipo == tipo)
    if exitosa:
        consulta = consulta.filter(CargaOficial.estado == "ok")
    return consulta.order_by(CargaOficial.id.desc()).first()


def estado(db: Session) -> Dict[str, Any]:
    activas = db.query(Entity).filter(Entity.is_active.isnot(False))
    total = activas.count()
    verificadas = activas.filter(Entity.xroad_fuente.isnot(None)).count()
    oficiales = (db.query(func.count(func.distinct(MaturityAssessment.entity_id)))
                 .filter(MaturityAssessment.assessor_name == ma.EVALUADOR_OFICIAL).scalar() or 0)
    salida = {}
    for tipo, cifra in (("xroad", verificadas), ("madurez", oficiales)):
        conf = _config(tipo)
        origen = conf["origen"].strip().lower()
        salida[tipo] = {
            "conectada": origen in ("datos_gov", "api"),
            "origen": origen if origen in ("datos_gov", "api") else "archivo",
            "fuente": conf["nombre"],
            "verificadas": cifra,
            "total": total,
            "ultima_carga": _carga_dict(_ultima(db, tipo, exitosa=True)),
            "ultimo_intento": _carga_dict(_ultima(db, tipo)),
        }
    # Servicios y red: aún de demostración hasta tener el inventario de la AND.
    salida["servicios"] = {"oficiales": False}
    salida["red"] = {"oficial": False}
    return salida


# ── actualización automática ─────────────────────────────────────────────────

def _toca(db: Session, horas: int) -> bool:
    ultimas = [c for c in (_ultima(db, t) for t in TIPOS) if c is not None and c.origen in ("datos_gov", "api")]
    if not ultimas:
        return True
    fin = max(c.fin or c.inicio for c in ultimas)
    fin = fin if fin.tzinfo else fin.replace(tzinfo=timezone.utc)
    return datetime.now(timezone.utc) - fin >= timedelta(hours=horas)


def iniciar_carga_automatica(sesion_factory, horas: int, espera_inicial: int = 60) -> Optional[threading.Thread]:
    """Hilo que consulta las fuentes conectadas cada `horas`. Sin fuente conectada no arranca."""
    if horas <= 0 or not any(_config(t)["origen"].strip().lower() in ("datos_gov", "api") for t in TIPOS):
        return None

    def ciclo():
        time.sleep(espera_inicial)
        while True:
            db = sesion_factory()
            try:
                if _toca(db, horas):
                    sincronizar_conectadas(db)
            except Exception as exc:  # nunca tumba el servidor
                print(f"⚠️  Inventario oficial: {exc}")
            finally:
                db.close()
            time.sleep(1800)

    hilo = threading.Thread(target=ciclo, name="inventario-oficial", daemon=True)
    hilo.start()
    return hilo


def plantilla_csv(tipo: str) -> str:
    return ",".join(PLANTILLAS[tipo]) + "\n"
