"""Sincronización de entidades públicas desde la plataforma de interoperabilidad.

La plataforma sincroniza sola cada cierto número de horas; estos puntos de
entrada permiten consultar el estado y forzarla en el momento.
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ....database import get_db
from ....security import get_current_user, require_admin
from ....services import sincronizacion

router = APIRouter()


@router.get("/estado")
def estado_sincronizacion(db: Session = Depends(get_db), _=Depends(get_current_user)):
    """Última sincronización y cuándo corresponde la próxima automática."""
    return sincronizacion.estado(db)


@router.post("/entidades-publicas")
def sincronizar_entidades_publicas(
    db: Session = Depends(get_db),
    current_user=Depends(require_admin),
):
    """Fuerza ahora la importación o actualización de entidades públicas."""
    try:
        resultado = sincronizacion.sincronizar(db)
    except sincronizacion.SincronizacionEnCurso as exc:
        raise HTTPException(status_code=409, detail=str(exc))
    except sincronizacion.ErrorSincronizacion as exc:
        raise HTTPException(status_code=502, detail=str(exc))
    return {**resultado, "sincronizado_por": current_user.get("email")}
