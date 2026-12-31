"""Correo de confirmación para quien responde el cuestionario de stakeholders.

Usa SMTP con STARTTLS (por ejemplo Gmail con una contraseña de aplicación).
Si SMTP_HOST está vacío no se envía nada y la encuesta queda marcada como
``sin_configurar``: el formulario funciona igual.
"""

import logging
import smtplib
from email.message import EmailMessage
from typing import List

from ..config import get_settings

log = logging.getLogger(__name__)


def correo_configurado() -> bool:
    return bool(get_settings().SMTP_HOST.strip())


def enviar_confirmacion(destino: str, nombre: str, actores: List[str], editada: bool) -> str:
    """Envía la confirmación y devuelve el estado: enviada, sin_configurar o error."""
    s = get_settings()
    if not correo_configurado():
        return "sin_configurar"
    accion = "actualizó" if editada else "registró"
    lista = "\n".join(f"  - {a}" for a in actores) or "  (sin actores)"
    msg = EmailMessage()
    msg["Subject"] = "GOVStake 360 · Tu evaluación de stakeholders"
    msg["From"] = s.SMTP_FROM or s.SMTP_USER
    msg["To"] = destino
    msg.set_content(
        f"Hola {nombre}:\n\n"
        f"Se {accion} tu evaluación en GOVStake 360. Actores evaluados:\n{lista}\n\n"
        f"Podrás editarla cuando hayan pasado {s.ENCUESTA_HORAS_EDICION} horas desde este guardado.\n"
        "Tus datos personales solo los ve el administrador; los resultados se publican de forma anónima.\n\n"
        "GOVStake 360"
    )
    try:
        with smtplib.SMTP(s.SMTP_HOST, s.SMTP_PORT, timeout=15) as smtp:
            smtp.starttls()
            if s.SMTP_USER:
                smtp.login(s.SMTP_USER, s.SMTP_PASSWORD)
            smtp.send_message(msg)
        return "enviada"
    except Exception as exc:  # el formulario no debe fallar por el correo
        log.warning("No se pudo enviar la confirmación de la encuesta: %s", exc)
        return "error"


def enviar_codigo(destino: str, codigo: str, minutos: int) -> bool:
    """Envía el código para verificar el correo antes de responder el cuestionario."""
    s = get_settings()
    if not correo_configurado():
        return False
    msg = EmailMessage()
    msg["Subject"] = f"GOVStake 360 · Tu código de verificación: {codigo}"
    msg["From"] = s.SMTP_FROM or s.SMTP_USER
    msg["To"] = destino
    msg.set_content(
        "Hola:\n\n"
        f"Tu código para responder el cuestionario de GOVStake 360 es: {codigo}\n\n"
        f"Vence en {minutos} minutos. Si no lo pediste, ignora este mensaje.\n"
        "Nunca te pediremos la contraseña de tu correo.\n\n"
        "GOVStake 360"
    )
    try:
        with smtplib.SMTP(s.SMTP_HOST, s.SMTP_PORT, timeout=15) as smtp:
            smtp.starttls()
            if s.SMTP_USER:
                smtp.login(s.SMTP_USER, s.SMTP_PASSWORD)
            smtp.send_message(msg)
        return True
    except Exception as exc:
        log.warning("No se pudo enviar el código de verificación: %s", exc)
        return False
