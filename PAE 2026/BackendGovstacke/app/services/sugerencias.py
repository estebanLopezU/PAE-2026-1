"""Sugerencias de AgentGD para cada aviso de la bandeja «Qué atender hoy».

El modelo de lenguaje recibe solo datos institucionales del actor (nombre,
tipo, territorio, descripción, valoración y cifras de relacionamiento). No se
envían correos, teléfonos, cargos ni notas internas. La respuesta es una
propuesta que una persona debe revisar antes de usarla.
"""

import json
import re
import time
from datetime import datetime, timezone
from typing import Any, Dict, Optional, Tuple

from ..models import Actor, clasificar_mitchell
from .agentgd import chat_completion

MOTIVOS = {
    "sin-compromiso": "Es un actor definitivo y no tiene ningún compromiso activo con la entidad.",
    "sin-contacto": "No hay interacciones recientes registradas con este actor.",
    "vencido": "Tiene un compromiso con la fecha límite vencida.",
    "vence": "Tiene un compromiso que vence en los próximos días.",
    "alerta": "Tiene una alerta crítica sin atender (por ejemplo, alto riesgo de conflicto).",
    "valoracion": "Su valoración de poder, legitimidad y urgencia está desactualizada.",
    "modelo": "El modelo estima un riesgo alto de que un compromiso abierto no se cumpla a tiempo.",
}

SISTEMA = (
    "Eres AgentGD, asesor de relacionamiento con grupos de interés para entidades públicas de Colombia. "
    "Con el contexto que recibes, propone UNA acción concreta y realista para atender la situación. "
    "Responde SOLO con un objeto JSON con estas claves: "
    '"tipo" ("compromiso" o "contacto"), "titulo" (máximo 90 caracteres), "canal" (por ejemplo mesa técnica, '
    'reunión, oficio, consulta pública, visita), "objetivo" (una frase), "pasos" (lista de 3 pasos cortos) y '
    '"por_que" (una frase que conecte la propuesta con los datos). '
    "No inventes nombres de personas, cifras, normas ni fechas que no estén en el contexto. Escribe en español claro."
)

_CACHE: Dict[Tuple, Tuple[float, Dict[str, Any]]] = {}
_DURACION_CACHE = 1800


def _contexto(actor: Actor, motivo: str, ahora: datetime) -> Dict[str, Any]:
    v = actor.variables
    m = clasificar_mitchell(v)
    contactos = [r.fecha or r.created_at for r in actor.relacionamientos]
    contactos = [c if c.tzinfo else c.replace(tzinfo=timezone.utc) for c in contactos if c]
    ultimo = max(contactos) if contactos else None
    activos = [c for c in actor.compromisos if c.estado in ("pendiente", "en_progreso")]
    return {
        "situacion": MOTIVOS.get(motivo, "Revisar la relación con este actor."),
        "actor": {
            "nombre": actor.nombre,
            "tipo": actor.tipo,
            "sigla": actor.acronimo,
            "departamento": actor.departamento,
            "municipio": actor.municipio,
            "descripcion": (actor.descripcion or "")[:400],
            "canales_preferidos": (actor.canales or "")[:200],
        },
        "valoracion": None if m["sin_percepcion"] else {
            "grupo_mitchell": m["grupo"],
            "poder": round(v.poder or 0), "legitimidad": round(v.legitimidad or 0),
            "urgencia": round(v.urgencia or 0), "riesgo_conflicto": round(v.riesgo_conflicto or 0),
            "influencia": round(v.influencia or 0), "interes": round(v.interes or 0),
        },
        "relacionamiento": {
            "interacciones_registradas": len(contactos),
            "dias_desde_ultimo_contacto": (ahora - ultimo).days if ultimo else None,
            "compromisos_activos": [c.titulo for c in activos][:5],
            "compromisos_cumplidos": sum(1 for c in actor.compromisos if c.estado == "cumplido"),
        },
    }


def _leer_json(texto: str) -> Optional[Dict[str, Any]]:
    bloque = re.search(r"\{.*\}", texto or "", re.S)
    if not bloque:
        return None
    try:
        datos = json.loads(bloque.group(0))
    except ValueError:
        return None
    return datos if isinstance(datos, dict) else None


def _limpiar(datos: Dict[str, Any], texto: str) -> Dict[str, Any]:
    pasos = datos.get("pasos") if isinstance(datos.get("pasos"), list) else []
    tipo = datos.get("tipo") if datos.get("tipo") in ("compromiso", "contacto") else "compromiso"
    return {
        "tipo": tipo,
        "titulo": str(datos.get("titulo") or "").strip()[:120] or "Propuesta de acción",
        "canal": str(datos.get("canal") or "").strip()[:80],
        "objetivo": str(datos.get("objetivo") or "").strip()[:300],
        "pasos": [str(p).strip()[:200] for p in pasos if str(p).strip()][:4],
        "por_que": str(datos.get("por_que") or "").strip()[:300],
    } if datos else {
        "tipo": "compromiso", "titulo": "Propuesta de acción", "canal": "", "objetivo": (texto or "").strip()[:600],
        "pasos": [], "por_que": "",
    }


def sugerir(actor: Actor, motivo: str, ahora: Optional[datetime] = None) -> Dict[str, Any]:
    ahora = ahora or datetime.now(timezone.utc)
    ctx = _contexto(actor, motivo, ahora)
    clave = (actor.id, motivo, json.dumps(ctx, sort_keys=True, default=str))
    guardada = _CACHE.get(clave)
    if guardada and time.time() - guardada[0] < _DURACION_CACHE:
        return {**guardada[1], "en_cache": True}

    respuesta = chat_completion(
        "govstake",
        [{"role": "system", "content": SISTEMA},
         {"role": "user", "content": "Contexto:\n" + json.dumps(ctx, ensure_ascii=False, default=str)}],
        max_tokens=600,
    )
    texto = (respuesta.get("message") or {}).get("content") or ""
    resultado = {
        "actor_id": actor.id,
        "motivo": motivo,
        "sugerencia": _limpiar(_leer_json(texto), texto),
        "modelo": respuesta.get("model"),
        "generado_en": ahora.isoformat(),
        "aviso": "Sugerencia generada por IA a partir de los datos registrados. Revísala antes de usarla.",
        "en_cache": False,
    }
    _CACHE[clave] = (time.time(), resultado)
    return resultado
