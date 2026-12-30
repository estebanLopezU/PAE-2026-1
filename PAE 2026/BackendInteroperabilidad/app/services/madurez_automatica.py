"""Estimacion automatica de madurez de interoperabilidad de una entidad.

Referencia: Modelo de Madurez del Marco de Interoperabilidad para Gobierno
Digital (MinTIC). El modelo oficial es un autodiagnostico que cada entidad
diligencia en el formato Excel "Modelo de Madurez", lineamiento por lineamiento,
en cuatro dominios: organizacional, politico-legal, semantico y tecnico.

Este modulo NO reemplaza ese autodiagnostico. Calcula una estimacion a partir de
la evidencia que la plataforma si tiene registrada (estado X-Road de la entidad y
caracteristicas de sus servicios de intercambio), organizada con los mismos
dominios y lineamientos (LI.IOP.*) del instrumento. Lo que no se puede observar
desde los datos se declara en las notas de la evaluacion.

La escala de niveles es la de la plataforma (1 Inicial, 2 Basico, 3 Intermedio,
4 Avanzado); el modelo oficial usa cinco niveles (Ausente, Inicial, Intermedio,
Consolidado, Institucionalizado).
"""

from typing import Any, Dict, Iterable, List, Optional

from sqlalchemy import func
from sqlalchemy.orm import Session

from ..models.entity import Entity
from ..models.maturity import MaturityAssessment
from ..models.service import Service

EVALUADOR_AUTOMATICO = "Estimación automática"
# Evaluaciones que el sistema puede recalcular. Las demas (hechas por una
# persona o cargadas como datos iniciales) nunca se sobreescriben solas.
EVALUADORES_AUTOMATICOS = {EVALUADOR_AUTOMATICO, "Sistema Automático"}
# Calificaciones que sembró el script de datos iniciales con números al azar.
# No son una evaluación: al arrancar se reemplazan por la estimación con el modelo.
EVALUADOR_DEMOSTRACION = "Auditor Real-Time"
# Calificación oficial cargada desde el MinTIC: tiene prioridad y nunca se recalcula.
EVALUADOR_OFICIAL = "MinTIC (oficial)"

PROTOCOLOS_ESTANDAR = {"rest", "soap", "x-road", "xroad", "x road"}

# Dominio -> criterios. Cada criterio: clave, lineamientos del Marco, nombre,
# peso dentro del dominio y la evidencia que se usa para estimarlo.
METODOLOGIA: Dict[str, Dict[str, Any]] = {
    "tecnico": {
        "nombre": "Dominio técnico",
        "criterios": [
            {"clave": "servicios_ciudadanos_digitales", "lineamientos": ["LI.IOP.TE.01"],
             "nombre": "Uso de servicios ciudadanos digitales", "peso": 0.30,
             "evidencia": "Estado de vinculación a X-Road: conectada 100, en proceso 40, sin vincular 0."},
            {"clave": "diseno_servicios", "lineamientos": ["LI.IOP.TE.07"],
             "nombre": "Diseño funcional y técnico de los servicios", "peso": 0.20,
             "evidencia": "Proporción de servicios activos con protocolo estándar (REST, SOAP o X-Road)."},
            {"clave": "pruebas_servicios", "lineamientos": ["LI.IOP.TE.07"],
             "nombre": "Pruebas de los servicios", "peso": 0.15,
             "evidencia": "Proporción de servicios activos con fecha de última prueba registrada."},
            {"clave": "despliegue_servicios", "lineamientos": ["LI.IOP.TE.07"],
             "nombre": "Despliegue de los servicios", "peso": 0.20,
             "evidencia": "Proporción de servicios activos con URL de acceso registrada."},
            {"clave": "infraestructura", "lineamientos": ["LI.IOP.TE.02"],
             "nombre": "Infraestructura tecnológica para el intercambio", "peso": 0.15,
             "evidencia": "Código de miembro X-Road registrado 100; conectada sin código 70; en proceso 40."},
        ],
    },
    "semantico": {
        "nombre": "Dominio semántico",
        "criterios": [
            {"clave": "lenguaje_comun", "lineamientos": ["LI.IOP.SM.01", "LI.IOP.SM.03", "LI.IOP.SM.04", "LI.IOP.SM.06"],
             "nombre": "Lenguaje común de intercambio de información", "peso": 0.35,
             "evidencia": "Proporción de servicios activos con estándar semántico declarado."},
            {"clave": "estandar_datos", "lineamientos": ["LI.IOP.SM.01"],
             "nombre": "Estandarización de los datos", "peso": 0.25,
             "evidencia": "Proporción de servicios activos con estándar de datos declarado."},
            {"clave": "documentacion_servicios", "lineamientos": ["LI.IOP.SM.02", "LI.IOP.SM.05"],
             "nombre": "Documentación de los servicios de intercambio", "peso": 0.40,
             "evidencia": "Proporción de servicios activos con URL de documentación (70 %) y con descripción (30 %)."},
        ],
    },
    "organizacional": {
        "nombre": "Dominio organizacional",
        "criterios": [
            {"clave": "liderazgo", "lineamientos": ["LI.IOP.OG.04"],
             "nombre": "Liderazgo del Marco de Interoperabilidad", "peso": 0.40,
             "evidencia": "Responsable de TI identificado: nombre 60, correo o teléfono de contacto 40."},
            {"clave": "adecuacion_procesos", "lineamientos": ["LI.IOP.OG.01", "LI.IOP.OG.02", "LI.IOP.OG.03"],
             "nombre": "Adecuación de procesos", "peso": 0.40,
             "evidencia": "Servicios de intercambio activos: 25 puntos por servicio, hasta 100 con cuatro o más."},
            {"clave": "canales_institucionales", "lineamientos": ["LI.IOP.OG.05"],
             "nombre": "Cultura organizacional (aproximación)", "peso": 0.20,
             "evidencia": "Canales institucionales registrados (sitio web, correo, teléfono). La cultura no es observable desde los datos."},
        ],
    },
    "legal": {
        "nombre": "Dominio político-legal",
        "criterios": [
            {"clave": "normatividad", "lineamientos": ["LI.IOP.LG.01", "LI.IOP.LG.02"],
             "nombre": "Normatividad para el intercambio de información", "peso": 0.55,
             "evidencia": "Vinculación formal a X-Road, que exige acuerdos de intercambio: conectada 100, en proceso 50."},
            {"clave": "informacion_confidencial", "lineamientos": ["LI.IOP.LG.03"],
             "nombre": "Manejo de la información confidencial y personal", "peso": 0.45,
             "evidencia": "Proporción de servicios activos con estándar de seguridad declarado."},
        ],
    },
}

# Acciones recomendadas por MinTIC (Informe Tecnico y Recomendaciones del Modelo
# de Madurez, diciembre de 2022), asociadas al criterio que las motiva.
RECOMENDACIONES: Dict[str, str] = {
    "servicios_ciudadanos_digitales": "Técnico: avanzar en la vinculación a X-Road y a los servicios ciudadanos digitales.",
    "diseno_servicios": "Técnico: revisar los servicios de la entidad y caracterizarlos según los lineamientos del Marco de Interoperabilidad.",
    "pruebas_servicios": "Técnico: documentar y ejecutar pruebas de los servicios de intercambio de información.",
    "despliegue_servicios": "Técnico: identificar los requerimientos funcionales y publicar los servicios susceptibles de interoperar.",
    "infraestructura": "Técnico: realizar un diagnóstico de la infraestructura tecnológica frente a los lineamientos del Marco.",
    "lenguaje_comun": "Semántico: adecuar los procesos para incorporar el lenguaje común de intercambio de información y solicitar acompañamiento a MinTIC.",
    "estandar_datos": "Semántico: identificar los conceptos de negocio y los elementos de dato estandarizados que usa cada servicio.",
    "documentacion_servicios": "Semántico: iniciar o completar la documentación de los servicios de intercambio de información.",
    "liderazgo": "Organizacional: establecer el responsable de la gestión de los servicios de intercambio de información.",
    "adecuacion_procesos": "Organizacional: analizar los procesos con sus responsables para convertirlos en servicios de intercambio de información.",
    "canales_institucionales": "Organizacional: divulgar las necesidades, el alcance y los compromisos de los servicios de intercambio entre los actores involucrados.",
    "normatividad": "Político-legal: identificar y documentar la normatividad que soporta los procesos de intercambio de información.",
    "informacion_confidencial": "Político-legal: garantizar el manejo adecuado de la información confidencial y personal.",
}

UMBRAL_RECOMENDACION = 50.0


def _texto(valor: Any) -> bool:
    return bool(valor and str(valor).strip())


def _proporcion(servicios: List[Service], condicion) -> float:
    """Porcentaje (0-100) de servicios que cumplen la condicion; 0 si no hay servicios."""
    if not servicios:
        return 0.0
    return 100.0 * sum(1 for s in servicios if condicion(s)) / len(servicios)


def nivel_desde_puntaje(puntaje: float) -> int:
    if puntaje >= 75:
        return 4
    if puntaje >= 50:
        return 3
    if puntaje >= 25:
        return 2
    return 1


def _escala_0_4(porcentaje: float) -> int:
    return max(0, min(4, round(porcentaje / 25)))


def calcular_madurez(entidad: Entity, servicios: Iterable[Service]) -> Dict[str, Any]:
    """Calcula la estimacion. Funcion pura: no lee ni escribe en la base."""
    activos = [s for s in servicios if (s.status or "active") == "active"]
    estado = (entidad.xroad_status or "not_connected").strip().lower()
    conectada = estado == "connected"
    en_proceso = estado == "pending"

    prop_protocolo = _proporcion(activos, lambda s: (s.protocol or "").strip().lower() in PROTOCOLOS_ESTANDAR)
    prop_pruebas = _proporcion(activos, lambda s: s.last_test_date is not None)
    prop_despliegue = _proporcion(activos, lambda s: _texto(s.endpoint_url))
    prop_semantico = _proporcion(activos, lambda s: _texto(s.semantic_standard))
    prop_datos = _proporcion(activos, lambda s: _texto(s.data_standard))
    prop_doc_url = _proporcion(activos, lambda s: _texto(s.documentation_url))
    prop_descripcion = _proporcion(activos, lambda s: _texto(s.description))
    prop_seguridad = _proporcion(activos, lambda s: _texto(s.security_standard))

    if _texto(entidad.xroad_member_code):
        infraestructura = 100.0
    elif conectada:
        infraestructura = 70.0
    elif en_proceso:
        infraestructura = 40.0
    else:
        infraestructura = 0.0

    liderazgo = (60.0 if _texto(entidad.cio_name) else 0.0) + (
        40.0 if _texto(entidad.cio_email) or _texto(entidad.cio_phone) else 0.0
    )
    canales = 100.0 * sum(
        1 for valor in (entidad.website, entidad.email, entidad.phone) if _texto(valor)
    ) / 3

    criterios = {
        "servicios_ciudadanos_digitales": 100.0 if conectada else 40.0 if en_proceso else 0.0,
        "diseno_servicios": prop_protocolo,
        "pruebas_servicios": prop_pruebas,
        "despliegue_servicios": prop_despliegue,
        "infraestructura": infraestructura,
        "lenguaje_comun": prop_semantico,
        "estandar_datos": prop_datos,
        "documentacion_servicios": 0.7 * prop_doc_url + 0.3 * prop_descripcion,
        "liderazgo": liderazgo,
        "adecuacion_procesos": min(len(activos) * 25.0, 100.0),
        "canales_institucionales": canales,
        "normatividad": 100.0 if conectada else 50.0 if en_proceso else 0.0,
        "informacion_confidencial": prop_seguridad,
    }

    dominios = {
        dominio: round(sum(criterios[c["clave"]] * c["peso"] for c in definicion["criterios"]), 1)
        for dominio, definicion in METODOLOGIA.items()
    }
    # El modelo oficial no publica una ponderacion entre dominios: se promedian.
    puntaje = round(sum(dominios.values()) / len(dominios), 1)

    recomendaciones = [
        RECOMENDACIONES[c["clave"]]
        for definicion in METODOLOGIA.values()
        for c in definicion["criterios"]
        if criterios[c["clave"]] < UMBRAL_RECOMENDACION
    ]

    notas = (
        "Estimación automática a partir de los datos registrados en la plataforma, "
        "organizada según los dominios y lineamientos (LI.IOP.*) del Modelo de Madurez "
        "del Marco de Interoperabilidad de MinTIC. No reemplaza el autodiagnóstico oficial. "
        f"Evidencia: estado X-Road '{estado}', {len(activos)} servicio(s) activo(s). "
        "No observable desde los datos: cultura organizacional, apropiación interna y "
        "normatividad propia de la entidad."
    )

    return {
        "overall_score": puntaje,
        "overall_level": nivel_desde_puntaje(puntaje),
        "technical_domain_score": dominios["tecnico"],
        "semantic_domain_score": dominios["semantico"],
        "organizational_domain_score": dominios["organizacional"],
        "legal_domain_score": dominios["legal"],
        "has_api_documentation": _escala_0_4(prop_doc_url),
        "uses_standard_protocols": _escala_0_4(prop_protocolo),
        "has_data_quality": _escala_0_4(prop_datos),
        "has_security_standards": _escala_0_4(prop_seguridad),
        "has_interoperability_policy": _escala_0_4(dominios["legal"]),
        "has_trained_personnel": _escala_0_4(liderazgo),
        "assessor_name": EVALUADOR_AUTOMATICO,
        "assessor_notes": notas,
        "recommendations": "\n".join(recomendaciones) or "Sin recomendaciones: todos los criterios superan el umbral.",
        "criterios": {clave: round(valor, 1) for clave, valor in criterios.items()},
    }


def ultima_evaluacion(db: Session, entity_id: int) -> Optional[MaturityAssessment]:
    return (
        db.query(MaturityAssessment)
        .filter(MaturityAssessment.entity_id == entity_id)
        .order_by(MaturityAssessment.assessment_date.desc(), MaturityAssessment.id.desc())
        .first()
    )


def evaluar_entidad(db: Session, entidad: Entity, forzar: bool = False) -> Optional[MaturityAssessment]:
    """Crea o actualiza la estimacion automatica de una entidad.

    - Sin evaluaciones: crea la estimacion.
    - Ultima evaluacion automatica: la recalcula en el mismo registro.
    - Ultima evaluacion hecha por una persona: no se toca, salvo `forzar`, que
      agrega una estimacion nueva sin borrar la anterior.

    No hace commit: lo decide quien llama.
    """
    actual = ultima_evaluacion(db, entidad.id)
    es_automatica = actual is not None and actual.assessor_name in EVALUADORES_AUTOMATICOS
    if actual is not None and not es_automatica and not forzar:
        return None

    servicios = db.query(Service).filter(Service.entity_id == entidad.id).all()
    valores = calcular_madurez(entidad, servicios)
    valores.pop("criterios")

    if es_automatica:
        for campo, valor in valores.items():
            setattr(actual, campo, valor)
        # Siempre el reloj de la base, igual que las evaluaciones manuales: asi el
        # orden cronologico no depende de la hora del servidor de la aplicacion.
        actual.assessment_date = func.now()
        return actual

    evaluacion = MaturityAssessment(entity_id=entidad.id, **valores)
    db.add(evaluacion)
    return evaluacion


def reevaluar_si_automatica(db: Session, entity_id: Optional[int]) -> Optional[MaturityAssessment]:
    """Recalcula la estimacion tras un cambio en la entidad o en sus servicios.

    Nunca interrumpe la operacion principal: si el calculo falla, se deshace solo
    el calculo y se registra el motivo.
    """
    if entity_id is None:
        return None
    try:
        entidad = db.query(Entity).filter(Entity.id == entity_id).first()
        if entidad is None:
            return None
        evaluacion = evaluar_entidad(db, entidad)
        db.commit()
        return evaluacion
    except Exception as exc:  # noqa: BLE001
        db.rollback()
        print(f"[madurez] No se pudo estimar la madurez de la entidad {entity_id}: {exc}")
        return None


def reemplazar_evaluaciones_de_demostracion(db: Session) -> int:
    """Cambia las calificaciones sembradas al azar por la estimación con el modelo de MinTIC.

    Solo toca las filas del script de datos iniciales (EVALUADOR_DEMOSTRACION); las
    hechas por una persona o cargadas del MinTIC no se tocan. Es idempotente.
    """
    filas = db.query(MaturityAssessment).filter(MaturityAssessment.assessor_name == EVALUADOR_DEMOSTRACION).all()
    if not filas:
        return 0
    ids = {f.entity_id for f in filas}
    for fila in filas:
        db.delete(fila)
    db.flush()
    reemplazadas = 0
    for entidad in db.query(Entity).filter(Entity.id.in_(ids)).all():
        if evaluar_entidad(db, entidad) is not None:
            reemplazadas += 1
    db.commit()
    return reemplazadas
