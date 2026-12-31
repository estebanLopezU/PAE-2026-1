"""Verificación del correo de quien responde el cuestionario sin cuenta.

Flujo: la persona marca «No soy un robot» (Google reCAPTCHA v2) y pide un código;
le llega al correo un número de 6 dígitos; al escribirlo recibe una constancia
firmada («correo verificado») que dura unas horas y que acompaña a sus encuestas.

Nunca se pide ni se guarda la contraseña del correo: el código prueba que la
persona recibe los mensajes de esa dirección, que es lo que importa.
"""

import hashlib
import hmac
import logging
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional

import httpx
from fastapi import HTTPException
from jose import JWTError, jwt
from sqlalchemy.orm import Session

from ..config import get_settings
from ..models import CodigoVerificacion
from .notificaciones import correo_configurado, enviar_codigo

log = logging.getLogger(__name__)

RECAPTCHA_URL = "https://www.google.com/recaptcha/api/siteverify"
MAX_INTENTOS = 5
ESPERA_REENVIO_SEGUNDOS = 60
MAX_CODIGOS_POR_HORA_IP = 6
TIPO_CONSTANCIA = "correo_verificado"


def recaptcha_activo() -> bool:
    s = get_settings()
    return bool(s.RECAPTCHA_SITE_KEY.strip() and s.RECAPTCHA_SECRET_KEY.strip())


def envio_disponible() -> bool:
    return correo_configurado() or get_settings().VERIFICACION_CODIGO_EN_CONSOLA


def verificar_recaptcha(respuesta: Optional[str], ip: str) -> None:
    if not recaptcha_activo():
        return
    if not respuesta:
        raise HTTPException(422, "Marca la casilla «No soy un robot».")
    try:
        r = httpx.post(
            RECAPTCHA_URL,
            data={"secret": get_settings().RECAPTCHA_SECRET_KEY, "response": respuesta, "remoteip": ip},
            timeout=10,
        )
        ok = bool(r.json().get("success"))
    except Exception as exc:
        log.warning("No se pudo consultar reCAPTCHA: %s", exc)
        raise HTTPException(503, "No se pudo comprobar «No soy un robot». Intenta de nuevo en un momento.")
    if not ok:
        raise HTTPException(422, "No se pudo comprobar «No soy un robot». Márcala de nuevo.")


def _ahora() -> datetime:
    return datetime.now(timezone.utc)


def _aware(dt: datetime) -> datetime:
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def _hash(email: str, codigo: str) -> str:
    clave = get_settings().JWT_SECRET_KEY.encode()
    return hmac.new(clave, f"{email}:{codigo}".encode(), hashlib.sha256).hexdigest()


def huella_ip(ip: str) -> str:
    return hashlib.sha256(f"codigo:{ip}".encode()).hexdigest()[:16]


def solicitar_codigo(db: Session, email: str, ip: str) -> None:
    s = get_settings()
    if not envio_disponible():
        raise HTTPException(
            503,
            "El envío de códigos por correo aún no está configurado en la plataforma. "
            "Escríbele al administrador para que lo active.",
        )
    ahora = _ahora()
    ultimo = (
        db.query(CodigoVerificacion)
        .filter(CodigoVerificacion.email == email)
        .order_by(CodigoVerificacion.creado_en.desc(), CodigoVerificacion.id.desc())
        .first()
    )
    if ultimo and ultimo.creado_en and ahora - _aware(ultimo.creado_en) < timedelta(seconds=ESPERA_REENVIO_SEGUNDOS):
        raise HTTPException(429, "Ya te enviamos un código. Espera un minuto antes de pedir otro.")
    huella = huella_ip(ip)
    recientes = (
        db.query(CodigoVerificacion)
        .filter(CodigoVerificacion.ip_huella == huella, CodigoVerificacion.creado_en >= ahora - timedelta(hours=1))
        .count()
    )
    if recientes >= MAX_CODIGOS_POR_HORA_IP:
        raise HTTPException(429, "Pediste demasiados códigos. Intenta de nuevo en una hora.")

    codigo = f"{secrets.randbelow(1_000_000):06d}"
    db.add(CodigoVerificacion(
        email=email,
        codigo_hash=_hash(email, codigo),
        ip_huella=huella,
        expira_en=ahora + timedelta(minutes=s.CODIGO_MINUTOS_VIGENCIA),
        creado_en=ahora,
    ))
    db.commit()

    if correo_configurado():
        if not enviar_codigo(email, codigo, s.CODIGO_MINUTOS_VIGENCIA):
            raise HTTPException(502, "No se pudo enviar el correo. Revisa la dirección e intenta de nuevo.")
    else:  # solo desarrollo local (VERIFICACION_CODIGO_EN_CONSOLA)
        log.warning("Código de verificación (modo desarrollo, sin SMTP) para %s: %s", email, codigo)


def confirmar_codigo(db: Session, email: str, codigo: str) -> str:
    """Comprueba el código y devuelve la constancia firmada de correo verificado."""
    ultimo = (
        db.query(CodigoVerificacion)
        .filter(CodigoVerificacion.email == email, CodigoVerificacion.usado == 0)
        .order_by(CodigoVerificacion.creado_en.desc(), CodigoVerificacion.id.desc())
        .first()
    )
    if not ultimo or _aware(ultimo.expira_en) < _ahora():
        raise HTTPException(422, "El código venció o no existe. Pide uno nuevo.")
    if ultimo.intentos >= MAX_INTENTOS:
        raise HTTPException(429, "Demasiados intentos con este código. Pide uno nuevo.")
    if not hmac.compare_digest(ultimo.codigo_hash, _hash(email, codigo.strip())):
        ultimo.intentos += 1
        db.commit()
        quedan = MAX_INTENTOS - ultimo.intentos
        raise HTTPException(422, f"El código no coincide. Te quedan {quedan} intentos." if quedan else "El código no coincide. Pide uno nuevo.")
    ultimo.usado = 1
    db.commit()
    return crear_constancia(email)


def crear_constancia(email: str) -> str:
    s = get_settings()
    datos = {
        "sub": email,
        "type": TIPO_CONSTANCIA,
        "exp": _ahora() + timedelta(hours=s.CORREO_VERIFICADO_HORAS),
        "iat": _ahora(),
    }
    return jwt.encode(datos, s.JWT_SECRET_KEY, algorithm=s.JWT_ALGORITHM)


def leer_constancia(token: Optional[str]) -> Optional[str]:
    """Correo verificado de la constancia, o None si falta, venció o es falsa."""
    if not token:
        return None
    s = get_settings()
    try:
        datos = jwt.decode(token, s.JWT_SECRET_KEY, algorithms=[s.JWT_ALGORITHM])
    except JWTError:
        return None
    if datos.get("type") != TIPO_CONSTANCIA or not datos.get("sub"):
        return None
    return datos["sub"]
