"""Inventario oficial: estado X-Road (AND) y madurez (MinTIC).

Cualquier usuario con sesión (también el visitante) ve el estado de la
verificación. Solo el administrador carga archivos o pide una consulta inmediata.
"""
from typing import Any, Dict

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import PlainTextResponse
from sqlalchemy.orm import Session

from ....database import get_db
from ....security import get_current_user, registrar_auditoria, require_admin
from ....services import inventario_oficial as io

router = APIRouter()


@router.get("/estado")
def estado(db: Session = Depends(get_db), _: Dict[str, Any] = Depends(get_current_user)):
    return io.estado(db)


@router.get("/plantilla/{tipo}", response_class=PlainTextResponse)
def plantilla(tipo: str, _: Dict[str, Any] = Depends(get_current_user)):
    """Encabezados del CSV que se le puede enviar a la AND o al MinTIC como formato sugerido."""
    if tipo not in io.TIPOS:
        raise HTTPException(status_code=404, detail="Plantilla no encontrada")
    return PlainTextResponse(io.plantilla_csv(tipo), media_type="text/csv",
                             headers={"Content-Disposition": f'attachment; filename="plantilla_{tipo}.csv"'})


@router.post("/cargar")
async def cargar(
    tipo: str = Form(...),
    fuente: str = Form(..., min_length=3, max_length=255),
    fecha_fuente: str = Form("", max_length=30),
    url: str = Form("", max_length=600),
    completa: bool = Form(True),
    archivo: UploadFile = File(...),
    db: Session = Depends(get_db),
    usuario: Dict[str, Any] = Depends(require_admin),
):
    if tipo not in io.TIPOS:
        raise HTTPException(status_code=422, detail="El tipo debe ser «xroad» o «madurez».")
    if url and not url.startswith(("https://", "http://")):
        raise HTTPException(status_code=422, detail="La dirección de la fuente debe empezar por https://")
    contenido = await archivo.read(io.MAX_BYTES + 1)
    try:
        filas = io.leer_tabla(contenido, archivo.filename or "")
    except Exception as exc:
        raise HTTPException(status_code=422, detail=f"No se pudo leer el archivo: {exc}")
    if not filas:
        raise HTTPException(status_code=422, detail="El archivo no tiene filas.")
    quien = usuario.get("sub") or usuario.get("email") or "admin"
    resultado = io.cargar(db, tipo, filas, "archivo", fuente.strip(), quien, fecha_fuente.strip(),
                          url.strip() or None, completa)
    registrar_auditoria(db, quien, f"cargar_inventario_{tipo}",
                        f"{fuente.strip()} · {len(filas)} filas · {resultado.get('estado')}")
    if resultado.get("estado") == "en_curso":
        raise HTTPException(status_code=409, detail=resultado["mensaje"])
    return resultado


@router.post("/sincronizar")
def sincronizar(db: Session = Depends(get_db), usuario: Dict[str, Any] = Depends(require_admin)):
    quien = usuario.get("sub") or usuario.get("email") or "admin"
    resultado = io.sincronizar_conectadas(db, disparada_por=quien)
    if not resultado:
        raise HTTPException(status_code=409, detail="No hay una fuente oficial conectada; use la carga de archivo.")
    registrar_auditoria(db, quien, "sincronizar_inventario_oficial", str({k: v.get("estado") for k, v in resultado.items()}))
    return resultado
