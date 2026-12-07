from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from ....database import get_db
from ....models.maturity import MaturityAssessment
from ....models.entity import Entity
from ....schemas.maturity import MaturityAssessment as MaturitySchema, MaturityAssessmentCreate, MaturityAssessmentUpdate, MATURITY_LEVELS
from ....security import require_admin, get_current_user
from ....services.madurez_automatica import (
    EVALUADOR_AUTOMATICO,
    METODOLOGIA,
    calcular_madurez,
    evaluar_entidad,
)
from ....models.service import Service

router = APIRouter()


@router.get("/levels")
def get_maturity_levels():
    """Get all maturity levels"""
    return MATURITY_LEVELS


@router.get("/assessments", response_model=List[MaturitySchema])
def list_assessments(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=200),
    entity_id: Optional[int] = None,
    min_level: Optional[int] = None,
    max_level: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user)
):
    """List maturity assessments"""
    query = db.query(MaturityAssessment)
    
    if entity_id:
        query = query.filter(MaturityAssessment.entity_id == entity_id)
    if min_level:
        query = query.filter(MaturityAssessment.overall_level >= min_level)
    if max_level:
        query = query.filter(MaturityAssessment.overall_level <= max_level)
    
    query = query.order_by(MaturityAssessment.assessment_date.desc())
    assessments = query.offset(skip).limit(limit).all()
    
    # Enrich with entity name
    for assessment in assessments:
        assessment.entity_name = assessment.entity.name if assessment.entity else None
    
    return assessments


@router.get("/assessments/{assessment_id}", response_model=MaturitySchema)
def get_assessment(
    assessment_id: int, 
    db: Session = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user)
):
    """Get a specific assessment"""
    assessment = db.query(MaturityAssessment).filter(MaturityAssessment.id == assessment_id).first()
    if not assessment:
        raise HTTPException(status_code=404, detail="Assessment not found")
    assessment.entity_name = assessment.entity.name if assessment.entity else None
    return assessment


@router.get("/entity/{entity_id}/latest", response_model=MaturitySchema)
def get_latest_assessment(
    entity_id: int, 
    db: Session = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user)
):
    """Get latest assessment for an entity"""
    # Verify entity exists
    entity = db.query(Entity).filter(Entity.id == entity_id).first()
    if not entity:
        raise HTTPException(status_code=404, detail="Entity not found")
    
    assessment = db.query(MaturityAssessment).filter(
        MaturityAssessment.entity_id == entity_id
    ).order_by(MaturityAssessment.assessment_date.desc(), MaturityAssessment.id.desc()).first()
    
    if not assessment:
        raise HTTPException(status_code=404, detail="No assessments found for this entity")
    
    assessment.entity_name = entity.name
    return assessment


@router.post("/assessments", response_model=MaturitySchema, status_code=201)
def create_assessment(
    assessment: MaturityAssessmentCreate,
    db: Session = Depends(get_db),
    current_user: Dict[str, Any] = Depends(require_admin),
):
    """Create a new maturity assessment"""
    # Verify entity exists
    entity = db.query(Entity).filter(Entity.id == assessment.entity_id).first()
    if not entity:
        raise HTTPException(status_code=400, detail="Entity not found")
    
    # Validate overall level
    if assessment.overall_level < 1 or assessment.overall_level > 4:
        raise HTTPException(status_code=400, detail="Overall level must be between 1 and 4")
    
    # Validate scores
    if assessment.overall_score < 0 or assessment.overall_score > 100:
        raise HTTPException(status_code=400, detail="Overall score must be between 0 and 100")
    
    db_assessment = MaturityAssessment(**assessment.model_dump())
    db.add(db_assessment)
    db.commit()
    db.refresh(db_assessment)
    
    db_assessment.entity_name = entity.name
    return db_assessment


@router.put("/assessments/{assessment_id}", response_model=MaturitySchema)
def update_assessment(
    assessment_id: int,
    assessment: MaturityAssessmentUpdate,
    db: Session = Depends(get_db),
    current_user: Dict[str, Any] = Depends(require_admin),
):
    """Update an assessment"""
    db_assessment = db.query(MaturityAssessment).filter(MaturityAssessment.id == assessment_id).first()
    if not db_assessment:
        raise HTTPException(status_code=404, detail="Assessment not found")
    
    update_data = assessment.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_assessment, field, value)
    
    db.commit()
    db.refresh(db_assessment)
    db_assessment.entity_name = db_assessment.entity.name if db_assessment.entity else None
    
    return db_assessment


@router.delete("/assessments/{assessment_id}", status_code=204)
def delete_assessment(
    assessment_id: int,
    db: Session = Depends(get_db),
    current_user: Dict[str, Any] = Depends(require_admin),
):
    """Delete an assessment"""
    db_assessment = db.query(MaturityAssessment).filter(MaturityAssessment.id == assessment_id).first()
    if not db_assessment:
        raise HTTPException(status_code=404, detail="Assessment not found")
    
    db.delete(db_assessment)
    db.commit()
    return None


@router.get("/methodology")
def get_methodology(current_user: Dict[str, Any] = Depends(get_current_user)):
    """Criterios, lineamientos y pesos de la estimacion automatica de madurez."""
    return {
        "referencia": "Modelo de Madurez del Marco de Interoperabilidad para Gobierno Digital (MinTIC)",
        "alcance": (
            "Estimación a partir de los datos registrados en la plataforma. "
            "No reemplaza el autodiagnóstico oficial que la entidad diligencia en el formato de MinTIC."
        ),
        "evaluador": EVALUADOR_AUTOMATICO,
        "puntaje_global": "Promedio simple de los cuatro dominios (0-100)",
        "niveles": {"1": "0-24", "2": "25-49", "3": "50-74", "4": "75-100"},
        "dominios": METODOLOGIA,
    }


@router.get("/entity/{entity_id}/estimate")
def preview_estimate(
    entity_id: int,
    db: Session = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    """Calcula la estimacion de una entidad y muestra el detalle por criterio, sin guardarla."""
    entity = db.query(Entity).filter(Entity.id == entity_id).first()
    if not entity:
        raise HTTPException(status_code=404, detail="Entity not found")
    servicios = db.query(Service).filter(Service.entity_id == entity_id).all()
    return {"entity_id": entity_id, "entity_name": entity.name, **calcular_madurez(entity, servicios)}


@router.post("/entity/{entity_id}/estimate", response_model=MaturitySchema)
def estimate_entity(
    entity_id: int,
    overwrite: bool = False,
    db: Session = Depends(get_db),
    current_user: Dict[str, Any] = Depends(require_admin),
):
    """Genera o recalcula la estimacion automatica de una entidad.

    Si la ultima evaluacion la hizo una persona no se modifica, salvo con
    `overwrite=true`, que agrega la estimacion como evaluacion mas reciente.
    """
    entity = db.query(Entity).filter(Entity.id == entity_id).first()
    if not entity:
        raise HTTPException(status_code=404, detail="Entity not found")
    evaluacion = evaluar_entidad(db, entity, forzar=overwrite)
    if evaluacion is None:
        raise HTTPException(
            status_code=409,
            detail="La entidad ya tiene una evaluación registrada por una persona. Usa overwrite=true para agregar la estimación.",
        )
    db.commit()
    db.refresh(evaluacion)
    evaluacion.entity_name = entity.name
    return evaluacion


@router.post("/assessments/generate-all")
def generate_all_assessments(
    overwrite: bool = False,
    db: Session = Depends(get_db),
    current_user: Dict[str, Any] = Depends(require_admin),
):
    """Estima la madurez de todas las entidades activas.

    - Entidades sin evaluacion: se crea la estimacion.
    - Entidades cuya ultima evaluacion es automatica: se recalcula.
    - Entidades evaluadas por una persona o con datos iniciales: se omiten,
      salvo con `overwrite=true`, que agrega la estimacion como la mas reciente.
    """
    entities = db.query(Entity).filter(Entity.is_active == True).all()

    created_count = 0
    skipped_count = 0
    for entity in entities:
        if evaluar_entidad(db, entity, forzar=overwrite) is None:
            skipped_count += 1
        else:
            created_count += 1

    db.commit()

    return {
        "success": True,
        "message": f"Evaluaciones generadas o actualizadas: {created_count}, omitidas: {skipped_count}",
        "created": created_count,
        "skipped": skipped_count,
        "total_entities": len(entities)
    }