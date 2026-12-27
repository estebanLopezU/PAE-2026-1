"""Generacion de alertas a partir de las variables y los compromisos.

Las reglas viven en ``evaluar_alertas`` (app/models). Este modulo decide cuando
se aplican y evita dos problemas: alertas repetidas cada vez que se guarda una
valoracion, y alertas sobre actores que todavia no tienen percepcion del lider
(sus variables estan en cero y dispararian "posicion contraria" sin motivo).
"""

from datetime import datetime, timezone
from typing import List

from sqlalchemy.orm import Session

from ..models import Actor, Alerta, Compromiso, clasificar_mitchell, evaluar_alertas

ESTADOS_ABIERTOS = ("pendiente", "en_progreso")


def _sin_percepcion(actor: Actor) -> bool:
    if actor.variables is None:
        return True
    return bool(clasificar_mitchell(actor.variables).get("sin_percepcion"))


def _vencimientos(db: Session, actor: Actor) -> List[dict]:
    ahora = datetime.now(timezone.utc)
    alertas = []
    for c in db.query(Compromiso).filter(Compromiso.actor_id == actor.id).all():
        if c.estado not in ESTADOS_ABIERTOS or c.fecha_vencimiento is None:
            continue
        vence = c.fecha_vencimiento
        if vence.tzinfo is None:
            vence = vence.replace(tzinfo=timezone.utc)
        if vence < ahora:
            alertas.append({
                "tipo": "vencimiento",
                "nivel": "critical",
                "titulo": f"Compromiso vencido: {c.titulo}"[:255],
                "descripcion": (
                    f"El compromiso vencio el {vence.date().isoformat()} y sigue abierto. "
                    "Cumplirlo, reprogramarlo o cancelarlo."
                ),
            })
    return alertas


def estado_para_cambios(actor: Actor):
    """Lo que se compara entre valoraciones, o None si el actor no tiene percepcion."""
    if _sin_percepcion(actor):
        return None
    v = actor.variables
    return {
        "posicion": v.posicion or 0,
        "riesgo_conflicto": v.riesgo_conflicto or 0,
        "grupo": clasificar_mitchell(v)["grupo"],
    }


def sincronizar_alertas(db: Session, actor: Actor, extra: List[dict] = None) -> int:
    """Crea las alertas que le faltan a un actor. No hace commit.

    Una alerta no se repite mientras exista otra sin leer con el mismo tipo y
    titulo para el mismo actor. ``extra`` son alertas de cambio calculadas al
    guardar una valoracion (comparando con la anterior).
    """
    generadas = [] if _sin_percepcion(actor) else evaluar_alertas(actor.variables)
    generadas += extra or []
    generadas += _vencimientos(db, actor)
    if not generadas:
        return 0
    abiertas = {
        (a.tipo, a.titulo)
        for a in db.query(Alerta).filter(Alerta.actor_id == actor.id, Alerta.leida == False)  # noqa: E712
    }
    creadas = 0
    for g in generadas:
        if (g["tipo"], g["titulo"]) in abiertas:
            continue
        db.add(Alerta(actor_id=actor.id, tipo=g["tipo"], nivel=g["nivel"],
                      titulo=g["titulo"], descripcion=g["descripcion"]))
        abiertas.add((g["tipo"], g["titulo"]))
        creadas += 1
    return creadas


def evaluar_todas(db: Session) -> dict:
    """Revisa todos los actores activos y persiste las alertas nuevas."""
    from ..api.v1.endpoints._helpers import actor_query

    actores = actor_query(db).filter(Actor.is_active == True).all()  # noqa: E712
    creadas = sum(sincronizar_alertas(db, a) for a in actores)
    db.commit()
    return {
        "actores_revisados": len(actores),
        "sin_valorar": sum(1 for a in actores if _sin_percepcion(a)),
        "alertas_creadas": creadas,
    }
