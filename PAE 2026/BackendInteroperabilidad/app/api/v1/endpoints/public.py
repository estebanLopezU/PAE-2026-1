"""API publica de solo lectura (sin login).

Pensada para que terceros (p. ej. otros equipos del PAE) consuman los datos
institucionales sin credenciales. Solo expone informacion de las entidades
como organizaciones: nunca datos personales (nombre, correo o telefono del
CIO, correo/telefono de contacto, notas internas) ni URLs internas de los
servicios. El resto de la API sigue protegida con JWT y el rate limiting
global de main.py tambien aplica a estas rutas.
"""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from ....database import get_db
from ....models.entity import Entity
from ....models.maturity import MaturityAssessment
from ....models.sector import Sector
from ....models.service import Service
from .dashboard import get_dashboard_kpis
from ....services import madurez_automatica as ma

router = APIRouter()


def _ultima_madurez(db: Session, entity_id: int):
    ultima = (
        db.query(MaturityAssessment)
        .filter(MaturityAssessment.entity_id == entity_id)
        .order_by(MaturityAssessment.assessment_date.desc(), MaturityAssessment.id.desc())
        .first()
    )
    if not ultima:
        return None
    return {
        "nivel": ultima.overall_level,
        "puntaje": ultima.overall_score,
        "dominio_legal": ultima.legal_domain_score,
        "dominio_organizacional": ultima.organizational_domain_score,
        "dominio_semantico": ultima.semantic_domain_score,
        "dominio_tecnico": ultima.technical_domain_score,
        "fecha": ultima.assessment_date,
        "origen": "oficial" if ultima.assessor_name == ma.EVALUADOR_OFICIAL else (
            "estimacion" if ultima.assessor_name in ma.EVALUADORES_AUTOMATICOS else "evaluacion"),
    }


def _entidad_publica(db: Session, e: Entity) -> dict:
    return {
        "id": e.id,
        "nombre": e.name,
        "sigla": e.acronym,
        "nit": e.nit,
        "sector": e.sector.name if e.sector else None,
        "departamento": e.department,
        "municipio": e.municipality,
        "latitud": e.latitude,
        "longitud": e.longitude,
        "sitio_web": e.website,
        "estado_xroad": e.xroad_status,
        "estado_xroad_fuente": e.xroad_fuente,  # None = aún sin verificar con la fuente oficial
        "estado_xroad_verificado_en": e.xroad_verificado_en,
        "servicios": len(e.services) if e.services else 0,
        "madurez": _ultima_madurez(db, e.id),
    }


@router.get("/entities")
def listar_entidades(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=200),
    sector_id: Optional[int] = None,
    department: Optional[str] = None,
    xroad_status: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
):
    """Entidades publicas activas, sin datos de contacto ni del CIO."""
    query = db.query(Entity).filter(Entity.is_active == True)  # noqa: E712
    if sector_id:
        query = query.filter(Entity.sector_id == sector_id)
    if department:
        query = query.filter(Entity.department == department)
    if xroad_status:
        query = query.filter(Entity.xroad_status == xroad_status)
    if search:
        query = query.filter(
            Entity.name.ilike(f"%{search}%") | Entity.acronym.ilike(f"%{search}%")
        )
    total = query.count()
    entidades = query.order_by(Entity.id).offset(skip).limit(limit).all()
    return {
        "items": [_entidad_publica(db, e) for e in entidades],
        "total": total,
        "skip": skip,
        "limit": limit,
    }


@router.get("/entities/{entity_id}")
def obtener_entidad(entity_id: int, db: Session = Depends(get_db)):
    entidad = (
        db.query(Entity)
        .filter(Entity.id == entity_id, Entity.is_active == True)  # noqa: E712
        .first()
    )
    if not entidad:
        raise HTTPException(status_code=404, detail="Entidad no encontrada")
    return _entidad_publica(db, entidad)


@router.get("/sectors")
def listar_sectores(db: Session = Depends(get_db)):
    sectores = db.query(Sector).order_by(Sector.name).all()
    return [
        {
            "id": s.id,
            "nombre": s.name,
            "codigo": s.code,
            "descripcion": s.description,
            "entidades": len(s.entities) if s.entities else 0,
        }
        for s in sectores
    ]


@router.get("/services")
def listar_servicios(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=200),
    entity_id: Optional[int] = None,
    protocol: Optional[str] = None,
    db: Session = Depends(get_db),
):
    """Catalogo de servicios activos, sin la URL interna del endpoint."""
    query = db.query(Service).filter(Service.status == "active")
    if entity_id:
        query = query.filter(Service.entity_id == entity_id)
    if protocol:
        query = query.filter(Service.protocol == protocol)
    total = query.count()
    servicios = query.order_by(Service.id).offset(skip).limit(limit).all()
    return {
        "items": [
            {
                "id": s.id,
                "nombre": s.name,
                "codigo": s.code,
                "descripcion": s.description,
                "categoria": s.category,
                "protocolo": s.protocol,
                "entidad_id": s.entity_id,
                "entidad": s.entity.name if s.entity else None,
                "estandar_datos": s.data_standard,
                "estandar_semantico": s.semantic_standard,
                "estandar_seguridad": s.security_standard,
                "documentacion_url": s.documentation_url if s.is_public else None,
            }
            for s in servicios
        ],
        "total": total,
        "skip": skip,
        "limit": limit,
    }


@router.get("/kpis")
def indicadores(
    sector: Optional[str] = Query(None, description="Filtrar por nombre de sector"),
    db: Session = Depends(get_db),
):
    """Indicadores agregados del tablero (no contienen datos personales)."""
    return get_dashboard_kpis(sector=sector, db=db, current_user=None)
