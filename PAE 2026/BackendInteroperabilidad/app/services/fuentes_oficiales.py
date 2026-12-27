"""Evidencias oficiales de cada entidad, tomadas de fuentes publicas en linea.

Fuentes (todas en el Portal de Datos Abiertos del Estado, con API publica):

- FURAG, Departamento Administrativo de la Funcion Publica (dataset daed-z4fw):
  puntaje oficial de cada entidad en la Politica de Gobierno Digital y sus
  subindices (servicios ciudadanos digitales, arquitectura, seguridad...).
- ITA, Procuraduria General de la Nacion (dataset im79-n45d): Indice de
  Transparencia y Acceso a la Informacion, que mide la seccion de transparencia
  del portal web de cada entidad (Ley 1712 de 2014).
- Catalogo de datos.gov.co: conjuntos de datos que publica cada entidad.

Nada se inventa: si una entidad no aparece en una fuente, no tiene evidencia de
esa fuente. La plataforma vuelve a consultar sola cada FUENTES_SYNC_HORAS, asi que
cuando Funcion Publica, la Procuraduria o una entidad publican algo nuevo, aparece
sin que nadie tenga que cargarlo.

Estas fuentes no son el autodiagnostico del Modelo de Madurez de Interoperabilidad
de MinTIC ni el registro de X-Road de la Agencia Nacional Digital: esos datos no
son publicos y solo se obtienen por derecho de peticion.
"""

import json
import re
import threading
import time
import unicodedata
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, Iterable, List, Optional

import httpx
from sqlalchemy.orm import Session

from ..models.entity import Entity
from ..models.fuentes_oficiales import EvidenciaOficial, FuenteEntidad, SincronizacionFuentes

SODA = "https://www.datos.gov.co/resource"
CATALOGO = "https://api.us.socrata.com/api/catalog/v1"
DATASET_FURAG = "daed-z4fw"
DATASET_ITA = "im79-n45d"
DATASET_UBICACION = "kqut-4h4r"   # Directorio Georreferenciado de Entidades Públicas (MinTIC)
DATASET_SECOP = "p6dx-8zbt"       # SECOP II - Procesos de Contratación (para confirmar NIT)
AGENTE = {"User-Agent": "PAE-Interoperabilidad/1.0 (plataforma academica)"}
MAPA = Path(__file__).resolve().parents[1] / "data" / "fuentes_oficiales.json"

FUENTES = {
    "furag": {
        "nombre": "FURAG — Política de Gobierno Digital",
        "responsable": "Departamento Administrativo de la Función Pública",
        "url": f"https://www.datos.gov.co/d/{DATASET_FURAG}",
        "que_mide": "Puntaje oficial de cada entidad en la Política de Gobierno Digital (MIPG), con sus subíndices.",
    },
    "ita": {
        "nombre": "ITA — Índice de Transparencia y Acceso a la Información",
        "responsable": "Procuraduría General de la Nación",
        "url": f"https://www.datos.gov.co/d/{DATASET_ITA}",
        "que_mide": "Cumplimiento de la sección de transparencia del portal web de la entidad (Ley 1712 de 2014).",
    },
    "datos_abiertos": {
        "nombre": "Portal de Datos Abiertos (datos.gov.co)",
        "responsable": "MinTIC — Portal de Datos Abiertos del Estado",
        "url": "https://www.datos.gov.co",
        "que_mide": "Conjuntos de datos que la entidad publica y qué tan recientes son.",
    },
}

INDICES_FURAG = {
    "POL07": "Política de Gobierno Digital",
    "I11": "Gobernanza",
    "I13": "Arquitectura",
    "I14": "Seguridad y privacidad de la información",
    "I15": "Servicios ciudadanos digitales",
    "I16": "Cultura y apropiación",
    "I18": "Estado abierto",
    "I19": "Decisiones basadas en datos",
    "POL08": "Seguridad Digital",
}

# Categorias del ITA que sirven de evidencia (la medicion tiene 15).
CATEGORIAS_ITA = {
    "datos_abiertos": "9. DATOS ABIERTOS",
    "seguridad_web": "15. ANEXO 3. CONDICIONES TÉCNICAS MÍNIMAS  Y DE SEGURIDAD DIGITAL WEB",
}
NOMBRES_ITA = {
    "datos_abiertos": "Datos abiertos en el portal de transparencia",
    "seguridad_web": "Condiciones técnicas y de seguridad digital del portal web",
}

# Que fuente respalda cada criterio de la evaluacion. Se muestra tal cual al usuario,
# con el dominio del Marco de Interoperabilidad de MinTIC al que corresponde.
CRITERIOS = {
    "api_documentation": {
        "dominio": "Técnico",
        "evidencias": [],
        "nota": "Ninguna fuente pública mide la documentación de las APIs de cada entidad.",
    },
    "standard_protocols": {
        "dominio": "Técnico",
        "evidencias": [("furag", "I13")],
        "nota": "El FURAG mide la arquitectura de TI, que incluye los lineamientos de interoperabilidad.",
    },
    "data_quality": {
        "dominio": "Semántico",
        "evidencias": [("furag", "I19"), ("ita", "datos_abiertos"), ("datos_abiertos", "datasets")],
        "nota": "Decisiones basadas en datos (FURAG), datos abiertos en el portal (ITA) y datasets publicados.",
    },
    "security_standards": {
        "dominio": "Técnico",
        "evidencias": [("furag", "I14"), ("furag", "POL08"), ("ita", "seguridad_web")],
        "nota": "Seguridad y privacidad (FURAG), política de Seguridad Digital y seguridad del portal web (ITA).",
    },
    "interoperability_policy": {
        "dominio": "Organizacional y político-legal",
        "evidencias": [("furag", "I15"), ("furag", "I11")],
        "nota": "Servicios ciudadanos digitales —donde está la interoperabilidad— y gobernanza (FURAG).",
    },
    "trained_personnel": {
        "dominio": "Organizacional",
        "evidencias": [("furag", "I16")],
        "nota": "Cultura y apropiación de lo digital en la entidad (FURAG).",
    },
}

_candado = threading.Lock()


# ── utilidades ───────────────────────────────────────────────────────────────

def normalizar(texto: str) -> str:
    texto = unicodedata.normalize("NFKD", texto or "").encode("ascii", "ignore").decode().upper()
    palabras = re.sub(r"[^A-Z0-9 ]", " ", texto).split()
    vacias = {"DE", "DEL", "LA", "LAS", "LOS", "EL", "Y", "E", "S", "A", "SA", "D", "C"}
    return " ".join(p for p in palabras if p not in vacias)


def variantes_codigo(codigo: str) -> List[str]:
    """El FURAG escribe el codigo SIGEP con ceros ('00018') o con miles ('6,418')."""
    digitos = re.sub(r"\D", "", codigo or "")
    if not digitos:
        return []
    n = int(digitos)
    return sorted({f"{n:05d}", str(n), f"{n:,}"})


def codigo_normal(codigo: str) -> str:
    digitos = re.sub(r"\D", "", codigo or "")
    return str(int(digitos)) if digitos else ""


def _numero(valor) -> Optional[float]:
    try:
        return round(float(str(valor).replace(",", ".")), 2)
    except (TypeError, ValueError):
        return None


def _coordenada(valor) -> Optional[float]:
    """Coordenada con precisión completa (redondear a 2 decimales la movería ~1 km)."""
    try:
        return float(str(valor).replace(",", "."))
    except (TypeError, ValueError):
        return None


def _lista_sql(valores: Iterable[str]) -> str:
    return ",".join("'" + str(v).replace("'", "''") + "'" for v in valores)


def _trozos(lista: List[str], tam: int = 40):
    for i in range(0, len(lista), tam):
        yield lista[i:i + tam]


def obtener_json(url: str, params: Dict[str, Any]) -> Any:
    """GET a las APIs publicas. Las pruebas lo reemplazan para no salir a internet."""
    with httpx.Client(timeout=45, headers=AGENTE, follow_redirects=True) as cliente:
        respuesta = cliente.get(url, params=params)
        respuesta.raise_for_status()
        return respuesta.json()


def _soda(dataset: str, consulta: str) -> List[Dict[str, Any]]:
    return obtener_json(f"{SODA}/{dataset}.json", {"$query": consulta})


def url_registro(dataset: str, campo: str, valores: Iterable[str], extra: str = "") -> str:
    """Enlace que cualquiera puede abrir para ver el registro oficial de la entidad."""
    donde = f"{campo} in({_lista_sql(valores)})" + (f" AND {extra}" if extra else "")
    return str(httpx.URL(f"{SODA}/{dataset}.json", params={"$where": donde}))


# ── consultas a cada fuente ──────────────────────────────────────────────────

def consultar_furag(codigos: List[str]) -> Dict[str, Dict[str, Any]]:
    """Ultima vigencia del FURAG para cada codigo SIGEP, con el historial de Gobierno Digital."""
    if not codigos:
        return {}
    vigencia = _soda(DATASET_FURAG, "SELECT max(vigencia) AS v")[0]["v"]
    resultado: Dict[str, Dict[str, Any]] = {}
    for grupo in _trozos(codigos):
        variantes = [v for c in grupo for v in variantes_codigo(c)]
        filas = _soda(DATASET_FURAG, (
            "SELECT c_digo_sigep, entidad, vigencia, id_indice, puntaje_entidad, promedio_grupo_par, "
            f"quintil_grupo_par WHERE c_digo_sigep in({_lista_sql(variantes)}) "
            f"AND id_indice in({_lista_sql(INDICES_FURAG)}) LIMIT 50000"
        ))
        for fila in filas:
            clave = codigo_normal(fila.get("c_digo_sigep"))
            dato = resultado.setdefault(clave, {"entidad": fila.get("entidad"), "vigencia": vigencia,
                                                "indices": {}, "historial": {}})
            indice, puntaje = fila.get("id_indice"), _numero(fila.get("puntaje_entidad"))
            if indice == "POL07" and puntaje is not None:
                dato["historial"][fila.get("vigencia")] = puntaje
            if fila.get("vigencia") == vigencia and indice in INDICES_FURAG:
                dato["entidad"] = fila.get("entidad")
                dato["indices"][indice] = {
                    "nombre": INDICES_FURAG[indice],
                    "puntaje": puntaje,
                    "promedio_grupo": _numero(fila.get("promedio_grupo_par")),
                    "quintil": fila.get("quintil_grupo_par"),
                }
    # Una entidad que solo tiene vigencias viejas no tiene dato de la vigencia actual.
    return {k: v for k, v in resultado.items() if v["indices"]}


def consultar_ita(nits: List[str]) -> Dict[str, Dict[str, Any]]:
    """Ultimo periodo del ITA de cada NIT (no todas las entidades reportan en el mismo periodo)."""
    if not nits:
        return {}
    resultado: Dict[str, Dict[str, Any]] = {}
    for grupo in _trozos(nits):
        ultimos = {f.get("numero_documento"): f.get("p") for f in _soda(DATASET_ITA, (
            "SELECT numero_documento, max(periodo_medicion) AS p "
            f"WHERE numero_documento in({_lista_sql(grupo)}) GROUP BY numero_documento"
        )) if f.get("numero_documento") and f.get("p")}
        if not ultimos:
            continue
        donde = " OR ".join(f"(numero_documento='{n}' AND periodo_medicion='{p}')"
                            for n, p in ultimos.items() if n.isdigit() and str(p).isdigit())
        filas = _soda(DATASET_ITA, (
            "SELECT numero_documento, sujeto_obligado, periodo_medicion, categoria, puntaje_categoria, "
            "indicador_autodiagnostico, indicador_auditoria, fecha_reporte_autodiagnostico, fecha_reporte_auditoria "
            f"WHERE {donde} LIMIT 50000"
        ))
        for fila in filas:
            nit = fila.get("numero_documento")
            periodo = ultimos.get(nit)
            if periodo is None or str(fila.get("periodo_medicion", periodo)) != str(periodo):
                continue
            dato = resultado.setdefault(nit, {"entidad": fila.get("sujeto_obligado"), "periodo": periodo,
                                              "autodiagnostico": None, "auditoria": None, "fecha": None,
                                              "categorias": {}})
            auto, audi = _numero(fila.get("indicador_autodiagnostico")), _numero(fila.get("indicador_auditoria"))
            if auto is not None:
                dato["autodiagnostico"] = auto
            if audi is not None:
                dato["auditoria"] = audi
                dato["fecha"] = fila.get("fecha_reporte_auditoria")
            elif fila.get("fecha_reporte_autodiagnostico") and not dato["fecha"]:
                dato["fecha"] = fila.get("fecha_reporte_autodiagnostico")
            categoria, puntaje = (fila.get("categoria") or "").strip(), _numero(fila.get("puntaje_categoria"))
            if categoria and puntaje is not None:
                dato["categorias"][categoria] = max(puntaje, dato["categorias"].get(categoria, 0))
    return resultado


def consultar_datos_abiertos(atribuciones: List[str], hoy: Optional[datetime] = None) -> Dict[str, Any]:
    """Datasets publicados en datos.gov.co con cualquiera de los nombres de la entidad."""
    hoy = hoy or datetime.now(timezone.utc)
    total, conjuntos = 0, []
    for nombre in atribuciones:
        datos = obtener_json(CATALOGO, {"domains": "www.datos.gov.co", "attribution": nombre,
                                        "only": "dataset", "limit": 100})
        total += int(datos.get("resultSetSize") or 0)
        for r in datos.get("results", []):
            recurso = r.get("resource", {})
            conjuntos.append({"nombre": recurso.get("name"), "url": r.get("permalink"),
                              "actualizado": (recurso.get("data_updated_at") or recurso.get("updatedAt") or "")[:10]})
    conjuntos.sort(key=lambda c: c["actualizado"], reverse=True)
    hace_un_ano = (hoy - timedelta(days=365)).date().isoformat()
    return {
        "total": total,
        "actualizados_12_meses": sum(1 for c in conjuntos if c["actualizado"] >= hace_un_ano),
        "revisados": len(conjuntos),
        "mas_recientes": conjuntos[:5],
    }


# ── correspondencia entidad -> fuentes ───────────────────────────────────────

def _mapa_revisado() -> Dict[str, Dict[str, Any]]:
    try:
        return json.loads(MAPA.read_text(encoding="utf-8")).get("entidades", {})
    except (OSError, ValueError):
        return {}


def limpiar_nit(nit: Optional[str]) -> str:
    """Solo los 9 dígitos del NIT, sin puntos, guiones ni dígito de verificación."""
    digitos = re.sub(r"\D", "", nit or "")
    return digitos[:9] if len(digitos) == 10 else digitos


def verificar_nit(nit: str) -> Optional[Dict[str, str]]:
    """Busca el NIT en fuentes oficiales (ITA de la Procuraduría y SECOP II).
    Devuelve {"nombre", "fuente"} si existe una entidad pública con ese NIT, o None si no existe.
    Lanza una excepción si las fuentes no responden."""
    nit = limpiar_nit(nit)
    if not re.fullmatch(r"\d{9}", nit):
        return None
    filas = _soda(DATASET_ITA, f"SELECT sujeto_obligado WHERE numero_documento='{nit}' LIMIT 1")
    if filas and filas[0].get("sujeto_obligado"):
        return {"nombre": filas[0]["sujeto_obligado"], "fuente": "ITA - Procuraduría"}
    filas = _soda(DATASET_SECOP, f"SELECT entidad WHERE nit_entidad='{nit}' LIMIT 1")
    if filas and filas[0].get("entidad"):
        return {"nombre": filas[0]["entidad"], "fuente": "SECOP II"}
    return None


def consultar_ubicaciones(codigos: List[str]) -> Dict[str, Dict[str, Any]]:
    """Dirección y coordenadas oficiales de cada entidad, por código SIGEP."""
    resultado: Dict[str, Dict[str, Any]] = {}
    variantes = sorted({v for c in codigos for v in variantes_codigo(c)} | {c.lstrip("0").zfill(4) for c in codigos})
    for grupo in _trozos(variantes):
        for fila in _soda(DATASET_UBICACION, (
            "SELECT c_digo_entidad_sigep, nombre_entidad, latitud_entidad, longitud_entidad, "
            "direcci_n_entidad, municipio, departamento "
            f"WHERE c_digo_entidad_sigep in({_lista_sql(grupo)}) LIMIT 1000"
        )):
            lat, lon = _coordenada(fila.get("latitud_entidad")), _coordenada(fila.get("longitud_entidad"))
            # Solo coordenadas dentro de Colombia (descarta registros vacíos o invertidos)
            if lat is None or lon is None or not (-5 <= lat <= 14 and -82 <= lon <= -66):
                continue
            resultado[codigo_normal(fila.get("c_digo_entidad_sigep"))] = {
                "latitud": lat, "longitud": lon, "direccion": fila.get("direcci_n_entidad"),
                "municipio": fila.get("municipio"), "departamento": fila.get("departamento"),
                "nombre": fila.get("nombre_entidad"),
            }
    return resultado


def aplicar_ubicaciones(db: Session, corr: Dict[int, Any]) -> int:
    """Pone a cada entidad (y a sus servicios) en su ubicación oficial. Devuelve cuántas se ubicaron."""
    from ..models.service import Service
    codigos = sorted({f.codigo_sigep for f in corr.values() if f.codigo_sigep})
    if not codigos:
        return 0
    ubicaciones = consultar_ubicaciones(codigos)
    total = 0
    for entity_id, f in corr.items():
        u = ubicaciones.get(codigo_normal(f.codigo_sigep)) if f.codigo_sigep else None
        entidad = db.get(Entity, entity_id) if u else None
        if entidad is None:
            continue
        entidad.latitude, entidad.longitude = u["latitud"], u["longitud"]
        entidad.address = (u["direccion"] or entidad.address or "")[:255] or None
        entidad.municipality = (u["municipio"] or entidad.municipality or "")[:100] or None
        if u["departamento"]:
            entidad.department = u["departamento"][:100]
        # Los servicios se publican desde la sede de la entidad: no se inventa otra ubicación.
        for s in db.query(Service).filter(Service.entity_id == entity_id).all():
            s.latitude, s.longitude = u["latitud"], u["longitud"]
        total += 1
    db.commit()
    return total


def emparejar_automatico(nombre: str, nit: Optional[str] = None) -> Dict[str, Any]:
    """Para una entidad nueva: busca su nombre exacto (normalizado) en el FURAG y en datos.gov.co."""
    objetivo = normalizar(nombre)
    if not objetivo:
        return {}
    pares: Dict[str, Any] = {"codigo_sigep": None, "nit_ita": None, "atribuciones_datos_abiertos": []}
    palabra = max(objetivo.split(), key=len)
    filas = _soda(DATASET_FURAG, (
        "SELECT c_digo_sigep, entidad, max(vigencia) AS v WHERE id_indice='POL07' "
        f"AND upper(entidad) like '%{palabra}%' GROUP BY c_digo_sigep, entidad LIMIT 500"
    ))
    for fila in filas:
        if normalizar(fila.get("entidad")) == objetivo:
            pares["codigo_sigep"] = fila.get("c_digo_sigep")
            break
    nit_limpio = limpiar_nit(nit)
    if re.fullmatch(r"\d{9}", nit_limpio) and _soda(DATASET_ITA, (
            f"SELECT numero_documento WHERE numero_documento='{nit_limpio}' LIMIT 1")):
        pares["nit_ita"] = nit_limpio  # el NIT es la llave más confiable; el nombre queda de respaldo
        filas = []
    else:
        filas = _soda(DATASET_ITA, (
            "SELECT numero_documento, sujeto_obligado WHERE upper(sujeto_obligado) like "
            f"'%{palabra}%' GROUP BY numero_documento, sujeto_obligado LIMIT 500"
        ))
    for fila in filas:
        if normalizar(fila.get("sujeto_obligado")) == objetivo:
            pares["nit_ita"] = fila.get("numero_documento")
            break
    datos = obtener_json(CATALOGO, {"domains": "www.datos.gov.co", "q": nombre, "limit": 100})
    vistas = set()
    for r in datos.get("results", []):
        atribucion = (r.get("resource", {}).get("attribution") or "").strip()
        nombre_atr = atribucion.split(" - ")[0].split(",")[0]
        if atribucion and atribucion not in vistas and normalizar(nombre_atr) == objetivo:
            vistas.add(atribucion)
    pares["atribuciones_datos_abiertos"] = sorted(vistas)
    return pares


def asegurar_correspondencias(db: Session, en_linea: bool = True) -> int:
    """Crea la correspondencia de cada entidad que no la tenga. Devuelve cuantas se crearon."""
    revisado = _mapa_revisado()
    ya = {f.entity_id for f in db.query(FuenteEntidad.entity_id).all()}
    nuevas = 0
    existentes = {f.entity_id: f for f in db.query(FuenteEntidad).filter(FuenteEntidad.origen == "revisado").all()}
    for entidad in db.query(Entity).filter(Entity.is_active.isnot(False)).all():
        if entidad.id in ya:
            # Si la correspondencia revisada cambio (por ejemplo, un NIT corregido), se actualiza.
            fila, pares = existentes.get(entidad.id), revisado.get(entidad.name)
            if fila is not None and pares is not None:
                fila.codigo_sigep = pares.get("codigo_sigep")
                fila.nit_ita = pares.get("nit_ita")
                fila.atribuciones = json.dumps(pares.get("atribuciones_datos_abiertos") or [], ensure_ascii=False)
            continue
        origen, pares = "revisado", revisado.get(entidad.name)
        if pares is None:
            if not en_linea:
                continue
            try:
                pares, origen = emparejar_automatico(entidad.name, entidad.nit), "automatico"
            except Exception:
                continue
        db.add(FuenteEntidad(entity_id=entidad.id, codigo_sigep=pares.get("codigo_sigep"),
                             nit_ita=pares.get("nit_ita"),
                             atribuciones=json.dumps(pares.get("atribuciones_datos_abiertos") or [], ensure_ascii=False),
                             origen=origen))
        nuevas += 1
    db.commit()
    return nuevas


def nits_reales() -> Dict[str, Optional[str]]:
    """Nombre de entidad -> NIT real (sin digito de verificacion) de la correspondencia revisada."""
    return {nombre: pares.get("nit") for nombre, pares in _mapa_revisado().items() if "nit" in pares}


def corregir_nits(db: Session) -> int:
    """Reemplaza los NIT de demostracion (899999000, 899999001...) por los reales.

    Solo toca entidades de la lista revisada cuyo NIT tenga la forma de los de demostracion y no sea
    ya el real, asi que respeta los NIT que el administrador haya escrito a mano. Devuelve cuantas cambiaron.
    """
    reales = nits_reales()
    if not reales:
        return 0
    patron = re.compile(r"^899999\d{3}$")
    entidades = db.query(Entity).filter(Entity.name.in_(list(reales))).all()
    cambiar = [e for e in entidades if e.nit != reales[e.name] and (e.nit is None or patron.match(e.nit))]
    if not cambiar:
        return 0
    # Primero se liberan los NIT (los de demostracion pueden coincidir con uno real, p. ej. 899999011 del DNP).
    for e in cambiar:
        e.nit = None
    db.flush()
    ocupados = {n for (n,) in db.query(Entity.nit).filter(Entity.nit.isnot(None)).all()}
    for e in cambiar:
        nit = reales[e.name]
        if nit and nit not in ocupados:
            e.nit = nit
            ocupados.add(nit)
    db.commit()
    return len(cambiar)


# ── sincronizacion ───────────────────────────────────────────────────────────

def _guardar(db: Session, entity_id: int, fuente: str, vigencia: str, puntaje, detalle: Dict[str, Any], url: str):
    fila = db.query(EvidenciaOficial).filter_by(entity_id=entity_id, fuente=fuente).first()
    if not fila:
        fila = EvidenciaOficial(entity_id=entity_id, fuente=fuente)
        db.add(fila)
    fila.vigencia, fila.puntaje, fila.url_verificacion = vigencia, puntaje, url
    fila.detalle = json.dumps(detalle, ensure_ascii=False)
    fila.consultado_en = datetime.now(timezone.utc)


def _borrar(db: Session, entity_id: int, fuente: str):
    db.query(EvidenciaOficial).filter_by(entity_id=entity_id, fuente=fuente).delete()


def sincronizar(db: Session, disparada_por: str = "automática") -> Dict[str, Any]:
    """Consulta las tres fuentes y guarda la evidencia de cada entidad."""
    if not _candado.acquire(blocking=False):
        return {"estado": "en_curso", "mensaje": "Ya hay una actualización en curso."}
    registro = SincronizacionFuentes(disparada_por=disparada_por, estado="en_curso")
    db.add(registro)
    db.commit()
    resumen: Dict[str, Any] = {"furag": 0, "ita": 0, "datos_abiertos": 0, "errores": []}
    try:
        try:
            resumen["nuevas_correspondencias"] = asegurar_correspondencias(db)
        except Exception as exc:  # sin internet se sigue con las que ya existen
            resumen["errores"].append(f"correspondencias: {exc}")
        corr = {f.entity_id: f for f in db.query(FuenteEntidad).all()}

        # FURAG
        try:
            codigos = sorted({f.codigo_sigep for f in corr.values() if f.codigo_sigep})
            furag = consultar_furag(codigos)
            for entity_id, f in corr.items():
                dato = furag.get(codigo_normal(f.codigo_sigep)) if f.codigo_sigep else None
                if not dato:
                    _borrar(db, entity_id, "furag")
                    continue
                gd = dato["indices"].get("POL07", {}).get("puntaje")
                _guardar(db, entity_id, "furag", dato["vigencia"], gd, dato,
                         url_registro(DATASET_FURAG, "c_digo_sigep", variantes_codigo(f.codigo_sigep),
                                      f"vigencia='{dato['vigencia']}'"))
                resumen["furag"] += 1
            db.commit()
        except Exception as exc:
            db.rollback()
            resumen["errores"].append(f"FURAG: {exc}")

        # ITA
        try:
            nits = sorted({f.nit_ita for f in corr.values() if f.nit_ita})
            ita = consultar_ita(nits)
            for entity_id, f in corr.items():
                dato = ita.get(f.nit_ita) if f.nit_ita else None
                if not dato:
                    _borrar(db, entity_id, "ita")
                    continue
                indicador = dato["auditoria"] if dato["auditoria"] is not None else dato["autodiagnostico"]
                _guardar(db, entity_id, "ita", dato["periodo"], indicador, dato,
                         url_registro(DATASET_ITA, "numero_documento", [f.nit_ita],
                                      f"periodo_medicion='{dato['periodo']}'"))
                resumen["ita"] += 1
            db.commit()
        except Exception as exc:
            db.rollback()
            resumen["errores"].append(f"ITA: {exc}")

        # Ubicación oficial (Directorio Georreferenciado del MinTIC)
        try:
            resumen["ubicaciones"] = aplicar_ubicaciones(db, corr)
        except Exception as exc:
            db.rollback()
            resumen["errores"].append(f"ubicación: {exc}")

        # datos.gov.co
        fallos = 0
        for entity_id, f in corr.items():
            atribuciones = json.loads(f.atribuciones or "[]")
            if not atribuciones:
                _borrar(db, entity_id, "datos_abiertos")
                continue
            try:
                dato = consultar_datos_abiertos(atribuciones)
            except Exception:
                fallos += 1
                continue
            if not dato["total"]:
                _borrar(db, entity_id, "datos_abiertos")
                continue
            dato["atribuciones"] = atribuciones
            _guardar(db, entity_id, "datos_abiertos", datetime.now(timezone.utc).date().isoformat(),
                     float(dato["total"]), dato,
                     str(httpx.URL("https://www.datos.gov.co/browse", params={"q": atribuciones[0].split(" - ")[0].split(",")[0]})))
            resumen["datos_abiertos"] += 1
            time.sleep(0.1)
        db.commit()
        if fallos:
            resumen["errores"].append(f"datos.gov.co: {fallos} entidades no se pudieron consultar")

        registro.estado = "ok" if not resumen["errores"] else (
            "parcial" if any(resumen[k] for k in ("furag", "ita", "datos_abiertos")) else "error")
    except Exception as exc:
        db.rollback()
        resumen["errores"].append(str(exc))
        registro.estado = "error"
    finally:
        registro.fin = datetime.now(timezone.utc)
        registro.resumen = json.dumps(resumen, ensure_ascii=False)
        db.commit()
        _candado.release()
    return {"estado": registro.estado, **resumen}


def ultima_sincronizacion(db: Session, solo_exitosa: bool = False) -> Optional[SincronizacionFuentes]:
    consulta = db.query(SincronizacionFuentes)
    if solo_exitosa:
        consulta = consulta.filter(SincronizacionFuentes.estado.in_(("ok", "parcial")))
    return consulta.order_by(SincronizacionFuentes.id.desc()).first()


def en_curso() -> bool:
    return _candado.locked()


# ── lectura para la pantalla y el informe ────────────────────────────────────

def evidencias_de(db: Session, entity_id: int) -> Dict[str, Any]:
    filas = {e.fuente: e for e in db.query(EvidenciaOficial).filter_by(entity_id=entity_id).all()}
    fuentes = {}
    for clave, meta in FUENTES.items():
        fila = filas.get(clave)
        fuentes[clave] = {**meta, "encontrada": bool(fila)}
        if fila:
            fuentes[clave].update({
                "vigencia": fila.vigencia,
                "puntaje": fila.puntaje,
                "detalle": json.loads(fila.detalle or "{}"),
                "url_verificacion": fila.url_verificacion,
                "consultado_en": fila.consultado_en.isoformat() if fila.consultado_en else None,
            })

    criterios = {}
    for clave, regla in CRITERIOS.items():
        respaldos = []
        for fuente, indicador in regla["evidencias"]:
            dato = fuentes.get(fuente, {})
            if not dato.get("encontrada"):
                continue
            detalle = dato["detalle"]
            if fuente == "furag" and indicador in detalle.get("indices", {}):
                i = detalle["indices"][indicador]
                respaldos.append({"fuente": "FURAG", "indicador": i["nombre"], "valor": i["puntaje"],
                                  "unidad": "/100", "vigencia": dato["vigencia"], "url": dato["url_verificacion"]})
            elif fuente == "ita" and CATEGORIAS_ITA.get(indicador) in detalle.get("categorias", {}):
                respaldos.append({"fuente": "ITA", "indicador": NOMBRES_ITA[indicador],
                                  "valor": detalle["categorias"][CATEGORIAS_ITA[indicador]], "unidad": "/100",
                                  "vigencia": dato["vigencia"], "url": dato["url_verificacion"]})
            elif fuente == "datos_abiertos":
                respaldos.append({"fuente": "datos.gov.co", "indicador": "Datasets publicados",
                                  "valor": detalle.get("total"), "unidad": " datasets",
                                  "vigencia": dato["vigencia"], "url": dato["url_verificacion"]})
        criterios[clave] = {"dominio": regla["dominio"], "nota": regla["nota"],
                            "con_evidencia": bool(respaldos), "respaldos": respaldos}
    return {"fuentes": fuentes, "criterios": criterios,
            "con_alguna_evidencia": any(f["encontrada"] for f in fuentes.values())}


def resumen_general(db: Session) -> Dict[str, Any]:
    filas = db.query(EvidenciaOficial).all()
    por_entidad: Dict[int, Dict[str, Any]] = {}
    for e in filas:
        dato = por_entidad.setdefault(e.entity_id, {})
        detalle = json.loads(e.detalle or "{}")
        if e.fuente == "furag":
            dato["furag_gobierno_digital"] = e.puntaje
            dato["furag_servicios_ciudadanos"] = detalle.get("indices", {}).get("I15", {}).get("puntaje")
            dato["furag_vigencia"] = e.vigencia
        elif e.fuente == "ita":
            dato["ita"] = e.puntaje
            dato["ita_periodo"] = e.vigencia
        elif e.fuente == "datos_abiertos":
            dato["datasets"] = int(e.puntaje or 0)
            dato["datasets_recientes"] = detalle.get("actualizados_12_meses")
    entidades = db.query(Entity.id, Entity.name).filter(Entity.is_active.isnot(False)).all()
    total = len(entidades)
    lista = [{"entity_id": i, "nombre": n, **por_entidad.get(i, {})} for i, n in entidades]
    ultima = ultima_sincronizacion(db)
    exitosa = ultima_sincronizacion(db, solo_exitosa=True)
    return {
        "total_entidades": total,
        "con_furag": sum(1 for x in lista if x.get("furag_gobierno_digital") is not None),
        "con_ita": sum(1 for x in lista if x.get("ita") is not None),
        "con_datos_abiertos": sum(1 for x in lista if x.get("datasets")),
        "sin_evidencia": sum(1 for x in lista if len(x) == 2),
        "ultima_actualizacion": exitosa.fin.isoformat() if exitosa and exitosa.fin else None,
        "ultimo_intento": {"estado": ultima.estado, "fin": ultima.fin.isoformat() if ultima.fin else None,
                           "resumen": json.loads(ultima.resumen or "{}")} if ultima else None,
        "actualizando": en_curso(),
        "fuentes": FUENTES,
        "entidades": sorted(lista, key=lambda x: x["nombre"]),
    }


# ── actualizacion automatica ─────────────────────────────────────────────────

def _toca(db: Session, horas: int) -> bool:
    exitosa = ultima_sincronizacion(db, solo_exitosa=True)
    if not exitosa or not exitosa.fin:
        return True
    fin = exitosa.fin if exitosa.fin.tzinfo else exitosa.fin.replace(tzinfo=timezone.utc)
    return datetime.now(timezone.utc) - fin >= timedelta(hours=horas)


def sincronizar_en_segundo_plano(sesion_factory, disparada_por: str) -> threading.Thread:
    """Lanza una actualización sin hacer esperar a quien la pidió (por ejemplo, al registrar una entidad)."""
    def tarea():
        db = sesion_factory()
        try:
            sincronizar(db, disparada_por=disparada_por)
        except Exception as exc:  # nunca tumba el servidor
            print(f"⚠️  Fuentes oficiales: {exc}")
        finally:
            db.close()

    hilo = threading.Thread(target=tarea, name="fuentes-oficiales-registro", daemon=True)
    hilo.start()
    return hilo


def iniciar_actualizacion_automatica(sesion_factory, horas: int, espera_inicial: int = 30) -> Optional[threading.Thread]:
    """Hilo que vuelve a consultar las fuentes cada `horas` (revisa cada 30 minutos)."""
    if horas <= 0:
        return None

    def ciclo():
        time.sleep(espera_inicial)
        while True:
            db = sesion_factory()
            try:
                if _toca(db, horas):
                    sincronizar(db, disparada_por="automática")
            except Exception as exc:  # nunca tumba el servidor
                print(f"⚠️  Fuentes oficiales: {exc}")
            finally:
                db.close()
            time.sleep(1800)

    hilo = threading.Thread(target=ciclo, name="fuentes-oficiales", daemon=True)
    hilo.start()
    return hilo
