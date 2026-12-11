import time
from collections import defaultdict, deque

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from ....database import get_db
from ....models import Actor, Alerta, Compromiso, Relacionamiento
from ....security import get_current_user
from ....services.inteligencia import inteligencia, linea_tiempo
from ....services.aprendizaje import estado_modelo
from ....services.sugerencias import MOTIVOS, sugerir
from ._helpers import actor_query, actor_to_dict


router = APIRouter()


@router.get("")
def dashboard(db: Session = Depends(get_db), _=Depends(get_current_user)):
    """Tablero estratégico de apoyo a la toma de decisiones."""
    actores = actor_query(db).filter(Actor.is_active == True).all()
    actor_dicts = [actor_to_dict(a) for a in actores]

    alertas = db.query(Alerta).all()
    alertas_no_leidas = [a for a in alertas if not a.leida]
    criticas = [a for a in alertas_no_leidas if a.nivel == "critical"]

    compromisos = db.query(Compromiso).all()
    compromisos_pendientes = [
        c for c in compromisos
        if c.estado in ("pendiente", "en_progreso")
    ]

    relacionamientos = db.query(Relacionamiento).all()

    # Clasificación Mitchell y pendientes de evaluación
    mitchell_resumen = {"definitivo": 0, "expectante": 0, "latente": 0, "no_relevante": 0}
    pendientes_evaluacion = 0
    for a in actor_dicts:
        grupo = a.get("mitchell", {}).get("grupo", "no_relevante")
        mitchell_resumen[grupo] = mitchell_resumen.get(grupo, 0) + 1
        if a.get("mitchell", {}).get("sin_percepcion"):
            pendientes_evaluacion += 1

    # Top 5 actores priorizados
    top_prioridad = sorted(actor_dicts, key=lambda x: x["indice_priorizacion"], reverse=True)[:5]
    # Actores de mayor riesgo de conflicto
    con_riesgo = [a for a in actor_dicts if a["variables"] and a["variables"]["riesgo_conflicto"] >= 70]

    # Índice de calidad del relacionamiento general (promedio)
    indices = [a["indice_relacionamiento"] for a in actor_dicts if a["indice_relacionamiento"]]
    indice_general = round(sum(indices) / len(indices), 2) if indices else 0

    por_estado = {}
    for c in compromisos:
        por_estado[c.estado] = por_estado.get(c.estado, 0) + 1

    return {
        "total_actores": len(actor_dicts),
        "total_alertas": len(alertas),
        "alertas_no_leidas": len(alertas_no_leidas),
        "alertas_criticas": len(criticas),
        "compromisos_total": len(compromisos),
        "compromisos_pendientes": len(compromisos_pendientes),
        "compromisos_por_estado": por_estado,
        "total_relacionamientos": len(relacionamientos),
        "indice_calidad_relacionamiento": indice_general,
        "top_prioridad": top_prioridad,
        "mayor_riesgo_conflicto": sorted(con_riesgo, key=lambda x: x["variables"]["riesgo_conflicto"], reverse=True)[:5],
        "mitchell_resumen": mitchell_resumen,
        "pendientes_evaluacion": pendientes_evaluacion,
    }

@router.get("/inteligencia")
def tablero_inteligente(db: Session = Depends(get_db), _=Depends(get_current_user)):
    """Qué atender hoy, semáforo de riesgo, tendencias, territorio, voz ciudadana y resumen."""
    return inteligencia(db)


@router.get("/linea-tiempo")
def tablero_linea_tiempo(db: Session = Depends(get_db), _=Depends(get_current_user)):
    """Historial de valoraciones para recorrer la clasificación de Mitchell en el tiempo."""
    return linea_tiempo(db)


@router.get("/aprendizaje")
def tablero_aprendizaje(db: Session = Depends(get_db), _=Depends(get_current_user)):
    """Estado del modelo que estima si un compromiso se cumplirá a tiempo."""
    return estado_modelo(db)


class PedidoSugerencia(BaseModel):
    actor_id: int
    motivo: str = Field(default="sin-compromiso", max_length=40)


_pedidos = defaultdict(deque)
_LIMITE, _VENTANA = 8, 60


@router.post("/sugerencia")
def sugerencia_ia(pedido: PedidoSugerencia, db: Session = Depends(get_db), usuario=Depends(get_current_user)):
    """Propuesta de AgentGD para atender un aviso de la bandeja."""
    if pedido.motivo not in MOTIVOS:
        raise HTTPException(status_code=422, detail="Motivo no reconocido.")
    marca = time.time()
    cola = _pedidos[usuario.get("email") or "anon"]
    while cola and marca - cola[0] > _VENTANA:
        cola.popleft()
    if len(cola) >= _LIMITE:
        raise HTTPException(status_code=429, detail="Pediste muchas sugerencias seguidas. Espera un minuto.")
    actor = actor_query(db).filter(Actor.id == pedido.actor_id, Actor.is_active == True).first()  # noqa: E712
    if not actor:
        raise HTTPException(status_code=404, detail="Actor no encontrado.")
    cola.append(marca)
    try:
        return sugerir(actor, pedido.motivo)
    except RuntimeError as exc:
        sin_clave = "OPENROUTER_API_KEY" in str(exc)
        raise HTTPException(
            status_code=503,
            detail="El asistente de IA no está configurado en el servidor." if sin_clave
            else "El asistente de IA no respondió ahora. Inténtalo de nuevo en unos minutos.",
        )

