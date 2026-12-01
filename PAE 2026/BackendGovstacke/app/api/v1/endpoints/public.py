"""API publica de solo lectura (sin login).

Permite consumir el mapa de actores de GOVStake 360 sin credenciales,
aplicando minimizacion de datos (Ley 1581 de 2012):
  - nunca se exponen correo, telefono, cargo, canales, notas ni descripcion;
  - en los tipos de actor que corresponden a personas naturales
    (ciudadania, servidor publico) tambien se oculta el nombre;
  - no se exponen las variables de valoracion individuales (posicion,
    riesgo de conflicto, etc.), solo la clasificacion y la prioridad.
El resto de la API sigue protegida con JWT y el rate limiting global aplica.
"""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from ....database import get_db
from ....models import Actor
from ....tipos_actor import etiqueta_tipo, listar_tipos, normalizar_tipo
from ._helpers import actor_query, actor_to_dict

router = APIRouter()

# Tipos cuyos registros pueden ser personas naturales: su nombre es dato personal.
TIPOS_PERSONA = {"ciudadania", "servidor_publico"}


def _actor_publico(actor: Actor) -> dict:
    d = actor_to_dict(actor)
    tipo = normalizar_tipo(actor.tipo) or actor.tipo
    es_persona = tipo in TIPOS_PERSONA
    return {
        "id": actor.id,
        "nombre": f"{etiqueta_tipo(tipo)} (reservado)" if es_persona else actor.nombre,
        "tipo": tipo,
        "tipo_nombre": etiqueta_tipo(tipo),
        "institucion": None if es_persona else actor.institucion,
        "nit": actor.nit,
        "sigla": actor.acronimo,
        "departamento": actor.departamento,
        "municipio": actor.municipio,
        "clasificacion_mitchell": (d.get("mitchell") or {}).get("grupo"),
        "indice_priorizacion": d.get("indice_priorizacion"),
        "nivel_prioridad": d.get("nivel_prioridad"),
    }


@router.get("/actors")
def listar_actores(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=200),
    tipo: Optional[str] = None,
    departamento: Optional[str] = None,
    db: Session = Depends(get_db),
):
    """Actores activos con datos minimizados."""
    query = actor_query(db).filter(Actor.is_active == True)  # noqa: E712
    if tipo:
        query = query.filter(Actor.tipo == (normalizar_tipo(tipo) or tipo))
    if departamento:
        query = query.filter(Actor.departamento == departamento)
    total = query.count()
    actores = (
        query.order_by(Actor.id).offset((page - 1) * page_size).limit(page_size).all()
    )
    return {
        "items": [_actor_publico(a) for a in actores],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.get("/actors/{actor_id}")
def obtener_actor(actor_id: int, db: Session = Depends(get_db)):
    actor = (
        actor_query(db)
        .filter(Actor.id == actor_id, Actor.is_active == True)  # noqa: E712
        .first()
    )
    if not actor:
        raise HTTPException(status_code=404, detail="Actor no encontrado")
    return _actor_publico(actor)


@router.get("/tipos")
def tipos_actor():
    return [{"clave": t["clave"], "nombre": t["nombre"]} for t in listar_tipos()]


@router.get("/resumen")
def resumen(db: Session = Depends(get_db)):
    """Cifras agregadas del mapa de actores."""
    actores = actor_query(db).filter(Actor.is_active == True).all()  # noqa: E712
    por_tipo: dict = {}
    mitchell: dict = {"definitivo": 0, "expectante": 0, "latente": 0, "no_relevante": 0}
    por_prioridad: dict = {}
    for a in actores:
        d = actor_to_dict(a)
        tipo = normalizar_tipo(a.tipo) or a.tipo
        por_tipo[tipo] = por_tipo.get(tipo, 0) + 1
        grupo = (d.get("mitchell") or {}).get("grupo", "no_relevante")
        mitchell[grupo] = mitchell.get(grupo, 0) + 1
        nivel = d.get("nivel_prioridad")
        por_prioridad[nivel] = por_prioridad.get(nivel, 0) + 1
    return {
        "total_actores": len(actores),
        "por_tipo": por_tipo,
        "clasificacion_mitchell": mitchell,
        "por_nivel_prioridad": por_prioridad,
    }
