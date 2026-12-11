from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ....database import get_db
from ....models import Alerta, Compromiso, Actor
from ....schemas import CompromisoCreate, CompromisoUpdate, CompromisoList
from ....security import get_current_user, require_admin


router = APIRouter()

ESTADOS = ("pendiente", "en_progreso", "cumplido", "cancelado")
PRIORIDADES = ("baja", "media", "alta")
_ALIAS_ESTADO = {"en_proceso": "en_progreso", "vencido": "pendiente"}


def _validar(data: dict) -> dict:
    """Normaliza estado y prioridad. 'Vencido' no se guarda: se deduce de la fecha."""
    if data.get("estado") is not None:
        estado = _ALIAS_ESTADO.get(data["estado"], data["estado"])
        if estado not in ESTADOS:
            raise HTTPException(status_code=422, detail="Estado no válido. Usa: " + ", ".join(ESTADOS))
        data["estado"] = estado
    if data.get("prioridad") is not None and data["prioridad"] not in PRIORIDADES:
        raise HTTPException(status_code=422, detail="Prioridad no valida. Usa: " + ", ".join(PRIORIDADES))
    if data.get("titulo") is not None and not data["titulo"].strip():
        raise HTTPException(status_code=422, detail="El título es obligatorio.")
    return data


def _serialize(c: Compromiso):
    return {
        "id": c.id,
        "actor_id": c.actor_id,
        "actor_nombre": c.actor.nombre if c.actor else None,
        "titulo": c.titulo,
        "descripcion": c.descripcion,
        "estado": c.estado,
        "prioridad": c.prioridad,
        "fecha_compromiso": c.fecha_compromiso,
        "fecha_vencimiento": c.fecha_vencimiento,
        "creado_por": c.creado_por,
        "created_at": c.created_at,
        "updated_at": c.updated_at,
        "cerrado_en": c.cerrado_en,
    }


@router.get("", response_model=CompromisoList)
def list_compromisos(
    actor_id: Optional[int] = None,
    estado: Optional[str] = None,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    query = db.query(Compromiso)
    if actor_id:
        query = query.filter(Compromiso.actor_id == actor_id)
    if estado:
        query = query.filter(Compromiso.estado == estado)
    compromisos = query.order_by(Compromiso.fecha_vencimiento.asc().nullslast()).all()
    return {"items": [_serialize(c) for c in compromisos], "total": len(compromisos)}


@router.post("", status_code=status.HTTP_201_CREATED)
def create_compromiso(payload: CompromisoCreate, db: Session = Depends(get_db), usuario=Depends(require_admin)):
    actor = db.query(Actor).filter(Actor.id == payload.actor_id).first()
    if not actor:
        raise HTTPException(status_code=404, detail="Actor no encontrado")
    data = _validar(payload.model_dump())
    data["creado_por"] = data.get("creado_por") or usuario.get("email")
    c = Compromiso(**data)
    if c.estado in ("cumplido", "cancelado"):
        c.cerrado_en = datetime.now(timezone.utc)
    db.add(c)
    db.commit()
    db.refresh(c)
    return _serialize(c)


@router.put("/{compromiso_id}")
def update_compromiso(compromiso_id: int, payload: CompromisoUpdate, db: Session = Depends(get_db), _=Depends(require_admin)):
    c = db.query(Compromiso).filter(Compromiso.id == compromiso_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Compromiso no encontrado")
    data = _validar(payload.model_dump(exclude_unset=True))
    estado_antes = c.estado
    for k, v in data.items():
        setattr(c, k, v)
    # Fecha de cierre: se fija al cerrar y se borra si se reabre.
    if c.estado in ("cumplido", "cancelado") and estado_antes not in ("cumplido", "cancelado"):
        c.cerrado_en = datetime.now(timezone.utc)
    elif c.estado not in ("cumplido", "cancelado"):
        c.cerrado_en = None
    if c.estado in ("cumplido", "cancelado"):
        # El compromiso se cerro: su alerta de vencimiento deja de estar pendiente.
        db.query(Alerta).filter(
            Alerta.actor_id == c.actor_id, Alerta.tipo == "vencimiento",
            Alerta.titulo == f"Compromiso vencido: {c.titulo}"[:255], Alerta.leida == False,  # noqa: E712
        ).update({"leida": True})
    db.commit()
    db.refresh(c)
    return _serialize(c)


@router.delete("/{compromiso_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_compromiso(compromiso_id: int, db: Session = Depends(get_db), _=Depends(require_admin)):
    c = db.query(Compromiso).filter(Compromiso.id == compromiso_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Compromiso no encontrado")
    db.delete(c)
    db.commit()
    return None