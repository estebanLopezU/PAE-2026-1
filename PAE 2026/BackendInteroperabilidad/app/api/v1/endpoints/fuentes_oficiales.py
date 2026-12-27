"""Evidencias de fuentes oficiales (FURAG, ITA y datos.gov.co).

Cualquier usuario con sesion las ve; solo el administrador puede pedir una
actualizacion inmediata (ademas de la automatica de cada FUENTES_SYNC_HORAS).
"""
from typing import Any, Dict

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from sqlalchemy.orm import Session

from ....database import SessionLocal, get_db
from ....models.entity import Entity
from ....security import get_current_user, registrar_auditoria, require_admin
from ....services import fuentes_oficiales as fo

router = APIRouter()


@router.get("/resumen")
def resumen(db: Session = Depends(get_db), _: Dict[str, Any] = Depends(get_current_user)):
    """Cobertura de las fuentes y datos principales de cada entidad (lo usa el informe PDF)."""
    return fo.resumen_general(db)


@router.get("/entidad/{entity_id}")
def de_entidad(entity_id: int, db: Session = Depends(get_db), _: Dict[str, Any] = Depends(get_current_user)):
    entidad = db.query(Entity).filter(Entity.id == entity_id).first()
    if not entidad:
        raise HTTPException(status_code=404, detail="Entidad no encontrada")
    exitosa = fo.ultima_sincronizacion(db, solo_exitosa=True)
    return {"entity_id": entity_id, "nombre": entidad.name,
            "ultima_actualizacion": exitosa.fin.isoformat() if exitosa and exitosa.fin else None,
            **fo.evidencias_de(db, entity_id)}


def _sincronizar_en_segundo_plano(quien: str):
    db = SessionLocal()
    try:
        fo.sincronizar(db, disparada_por=quien)
    finally:
        db.close()


@router.post("/sincronizar", status_code=202)
def sincronizar(tareas: BackgroundTasks, db: Session = Depends(get_db),
                usuario: Dict[str, Any] = Depends(require_admin)):
    if fo.en_curso():
        raise HTTPException(status_code=409, detail="Ya hay una actualización en curso.")
    quien = usuario.get("sub") or usuario.get("email") or "admin"
    registrar_auditoria(db, quien, "sincronizar_fuentes_oficiales", "FURAG, ITA y datos.gov.co")
    tareas.add_task(_sincronizar_en_segundo_plano, quien)
    return {"mensaje": "Actualización iniciada. Tarda unos minutos; los datos aparecen al terminar."}
