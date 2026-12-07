"""Consultas compartidas entre endpoints."""

from sqlalchemy.orm import Session

from ..models.maturity import MaturityAssessment


def ultima_evaluacion_por_entidad(db: Session) -> dict:
    """Devuelve {entity_id: ultima MaturityAssessment} con una sola consulta.

    Evita pedir la ultima evaluacion entidad por entidad, que con cientos de
    entidades y una base remota (Neon) cuesta una ida y vuelta por cada una.
    """
    ultimas = {}
    evaluaciones = db.query(MaturityAssessment).order_by(
        MaturityAssessment.assessment_date.desc(), MaturityAssessment.id.desc()
    )
    for evaluacion in evaluaciones:
        ultimas.setdefault(evaluacion.entity_id, evaluacion)
    return ultimas
