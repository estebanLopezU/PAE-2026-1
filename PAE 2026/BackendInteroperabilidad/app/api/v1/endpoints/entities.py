from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func

from ....database import get_db
from ....models.entity import Entity
from ....models.sector import Sector
from ....models.maturity import MaturityAssessment
from ....schemas.entity import Entity as EntitySchema, EntityCreate, EntityUpdate, EntityList
from ....security import require_admin, get_current_user
from ....models.service import Service
from ....services.madurez_automatica import reevaluar_si_automatica
from .services import crear_servicios_base
from ....services import fuentes_oficiales
from ....config import get_settings

router = APIRouter()

_CONTACTO = ("email", "phone", "cio_name", "cio_email", "cio_phone", "address_notes")


def _sin_contacto(entidad, usuario: Dict[str, Any]):
    """Los datos de contacto (personas, correos, teléfonos) solo los ve el administrador:
    la plataforma es un portal abierto y esos datos están protegidos por la Ley 1581 de 2012."""
    esquema = EntitySchema.model_validate(entidad)
    if usuario.get("role") == "admin":
        return esquema
    return esquema.model_copy(update={c: None for c in _CONTACTO if c in EntitySchema.model_fields})


@router.get("/", response_model=EntityList)
def list_entities(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=200),
    sector_id: Optional[int] = None,
    xroad_status: Optional[str] = None,
    department: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user)
):
    """List all entities with filters"""
    query = db.query(Entity)
    
    if sector_id:
        query = query.filter(Entity.sector_id == sector_id)
    if xroad_status:
        query = query.filter(Entity.xroad_status == xroad_status)
    if department:
        query = query.filter(Entity.department == department)
    if search:
        query = query.filter(
            (Entity.name.ilike(f"%{search}%")) |
            (Entity.acronym.ilike(f"%{search}%")) |
            (Entity.nit.ilike(f"%{search}%"))
        )
    
    total = query.count()
    entities = query.offset(skip).limit(limit).all()
    
    # Enrich with related data
    for entity in entities:
        entity.sector_name = entity.sector.name if entity.sector else None
        entity.services_count = len(entity.services) if entity.services else 0
        # Get latest maturity level
        latest_maturity = db.query(MaturityAssessment).filter(
            MaturityAssessment.entity_id == entity.id
        ).order_by(MaturityAssessment.assessment_date.desc(), MaturityAssessment.id.desc()).first()
        entity.maturity_level = latest_maturity.overall_level if latest_maturity else None
    
    return EntityList(
        items=[_sin_contacto(e, current_user) for e in entities],
        total=total,
        page=skip // limit + 1,
        page_size=limit
    )


@router.get("/{entity_id}", response_model=EntitySchema)
def get_entity(
    entity_id: int, 
    db: Session = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user)
):
    """Get a specific entity"""
    entity = db.query(Entity).filter(Entity.id == entity_id).first()
    if not entity:
        raise HTTPException(status_code=404, detail="Entity not found")
    
    entity.sector_name = entity.sector.name if entity.sector else None
    entity.services_count = len(entity.services) if entity.services else 0
    latest_maturity = db.query(MaturityAssessment).filter(
        MaturityAssessment.entity_id == entity.id
    ).order_by(MaturityAssessment.assessment_date.desc(), MaturityAssessment.id.desc()).first()
    entity.maturity_level = latest_maturity.overall_level if latest_maturity else None
    
    return _sin_contacto(entity, current_user)


@router.post("/", response_model=EntitySchema, status_code=201)
def create_entity(
    entity: EntityCreate,
    db: Session = Depends(get_db),
    current_user: Dict[str, Any] = Depends(require_admin),
):
    """Registra una entidad. El NIT debe ser el de una entidad pública real."""
    entity.nit = fuentes_oficiales.limpiar_nit(entity.nit)
    if len(entity.nit) != 9:
        raise HTTPException(status_code=400, detail="El NIT debe tener 9 dígitos (sin el dígito de verificación).")
    existing = db.query(Entity).filter(Entity.nit == entity.nit).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Ese NIT ya está registrado ({existing.name}).")

    # El NIT se confirma en fuentes oficiales para no registrar entidades inventadas.
    try:
        oficial = fuentes_oficiales.verificar_nit(entity.nit)
    except Exception:
        raise HTTPException(status_code=503, detail="No se pudo verificar el NIT en las fuentes oficiales (ITA y SECOP II). Inténtalo de nuevo en unos minutos.")
    if oficial is None:
        raise HTTPException(status_code=400, detail="Ese NIT no aparece en las fuentes oficiales (ITA de la Procuraduría ni SECOP II). Revisa que sea el NIT real de la entidad.")
    
    # Verify sector exists
    sector = db.query(Sector).filter(Sector.id == entity.sector_id).first()
    if not sector:
        raise HTTPException(status_code=400, detail="Sector not found")
    
    db_entity = Entity(**entity.model_dump())
    db.add(db_entity)
    db.commit()
    db.refresh(db_entity)
    
    # Una entidad conectada a X-Road recibe los servicios del catalogo base.
    servicios_creados = 0
    if (db_entity.xroad_status or "").strip().lower() == "connected":
        try:
            servicios_creados = crear_servicios_base(db, db_entity, cantidad=2, marcar=True)
            db.commit()
        except Exception as exc:  # noqa: BLE001
            db.rollback()
            servicios_creados = 0
            print(f"[entidades] No se pudieron crear los servicios base de {db_entity.id}: {exc}")

    # Toda entidad nueva recibe una estimacion automatica de madurez.
    evaluacion = reevaluar_si_automatica(db, db_entity.id)
    db.refresh(db_entity)

    db_entity.sector_name = sector.name
    db_entity.services_count = servicios_creados
    db_entity.maturity_level = evaluacion.overall_level if evaluacion else None
    db_entity.nit_verificado = oficial

    # Busca enseguida sus evidencias oficiales y su ubicación, sin esperar la actualización de cada 24 h.
    if get_settings().FUENTES_SYNC_HORAS > 0:
        from ....database import SessionLocal
        fuentes_oficiales.sincronizar_en_segundo_plano(SessionLocal, "registro de entidad")

    return db_entity


@router.put("/{entity_id}", response_model=EntitySchema)
def update_entity(
    entity_id: int,
    entity: EntityUpdate,
    db: Session = Depends(get_db),
    current_user: Dict[str, Any] = Depends(require_admin),
):
    """Update an entity"""
    db_entity = db.query(Entity).filter(Entity.id == entity_id).first()
    if not db_entity:
        raise HTTPException(status_code=404, detail="Entity not found")
    
    update_data = entity.model_dump(exclude_unset=True)
    if update_data.get("nit") and fuentes_oficiales.limpiar_nit(update_data["nit"]) != db_entity.nit:
        nuevo = fuentes_oficiales.limpiar_nit(update_data["nit"])
        if len(nuevo) != 9:
            raise HTTPException(status_code=400, detail="El NIT debe tener 9 dígitos (sin el dígito de verificación).")
        otra = db.query(Entity).filter(Entity.nit == nuevo, Entity.id != db_entity.id).first()
        if otra:
            raise HTTPException(status_code=400, detail=f"Ese NIT ya está registrado ({otra.name}).")
        try:
            oficial = fuentes_oficiales.verificar_nit(nuevo)
        except Exception:
            raise HTTPException(status_code=503, detail="No se pudo verificar el NIT en las fuentes oficiales. Inténtalo de nuevo en unos minutos.")
        if oficial is None:
            raise HTTPException(status_code=400, detail="Ese NIT no aparece en las fuentes oficiales (ITA ni SECOP II).")
        update_data["nit"] = nuevo
    for field, value in update_data.items():
        setattr(db_entity, field, value)
    
    db.commit()
    # Si la madurez vigente es una estimacion automatica, se recalcula con los datos nuevos.
    reevaluar_si_automatica(db, entity_id)
    db.refresh(db_entity)
    
    db_entity.sector_name = db_entity.sector.name if db_entity.sector else None
    db_entity.services_count = len(db_entity.services) if db_entity.services else 0
    
    return db_entity


@router.delete("/{entity_id}", status_code=204)
def delete_entity(
    entity_id: int,
    db: Session = Depends(get_db),
    current_user: Dict[str, Any] = Depends(require_admin),
):
    """Delete an entity"""
    db_entity = db.query(Entity).filter(Entity.id == entity_id).first()
    if not db_entity:
        raise HTTPException(status_code=404, detail="Entity not found")
    
    # Las evaluaciones y los servicios dependen de la entidad: se eliminan con ella.
    db.query(MaturityAssessment).filter(MaturityAssessment.entity_id == entity_id).delete(synchronize_session=False)
    db.query(Service).filter(Service.entity_id == entity_id).delete(synchronize_session=False)
    db.delete(db_entity)
    db.commit()
    return None