"""Sincronización de entidades públicas desde la plataforma de interoperabilidad.

Convierte las entidades del sector público en actores de GOVStake 360, sin
sobreescribir la valoración que ya tenga cada actor. Se usa de dos formas:

- a mano, cuando un administrador la fuerza desde la plataforma;
- sola, cuando han pasado más de ``INTEROP_SYNC_HORAS`` desde la última.
"""

import threading
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

import httpx
from sqlalchemy import func
from sqlalchemy.orm import Session

from ..config import get_settings
from ..models import Actor, ActorVariables


class ErrorSincronizacion(Exception):
    """La sincronización no pudo completarse; el mensaje es apto para mostrarse."""


class SincronizacionEnCurso(ErrorSincronizacion):
    """Ya hay otra sincronización ejecutándose."""


# Una sola sincronización a la vez, sea manual o automática.
_candado = threading.Lock()
# Resultado del último intento automático, para informarlo en la plataforma.
_ultimo_intento: Dict[str, Any] = {"fecha": None, "error": None}


def _obtener_token(base_url: str, email: str, password: str, timeout: int) -> str:
    with httpx.Client(timeout=timeout) as client:
        response = client.post(f"{base_url}/auth/login", json={"email": email, "password": password})
    if response.status_code != 200:
        raise ErrorSincronizacion("No fue posible autenticar contra el servicio de interoperabilidad")
    token = response.json().get("access_token")
    if not token:
        raise ErrorSincronizacion("El servicio externo no devolvió token")
    return token


def _obtener_entidades(base_url: str, token: str, timeout: int) -> List[Dict[str, Any]]:
    entidades: List[Dict[str, Any]] = []
    skip = 0
    limit = 200

    with httpx.Client(timeout=timeout) as client:
        while True:
            response = client.get(
                f"{base_url}/entities/",
                params={"skip": skip, "limit": limit},
                headers={"Authorization": f"Bearer {token}"},
            )
            if response.status_code != 200:
                raise ErrorSincronizacion("No fue posible obtener las entidades públicas")

            data = response.json()
            items = data.get("items", [])
            entidades.extend(items)

            total = data.get("total")
            if not items or (total is not None and len(entidades) >= total):
                break
            skip = len(entidades)

    return entidades


def leer_catalogo() -> List[Dict[str, Any]]:
    """Trae el catálogo completo de entidades desde interoperabilidad."""
    settings = get_settings()
    email, password = settings.interop_sync_credentials
    if not email or not password:
        raise ErrorSincronizacion(
            "No hay credenciales configuradas para leer el catálogo de "
            "interoperabilidad. Define INTEROP_SYNC_EMAIL e "
            "INTEROP_SYNC_PASSWORD, o ADMIN_EMAIL y ADMIN_PASSWORD."
        )
    base_url = settings.INTEROP_API_URL.rstrip("/")
    try:
        token = _obtener_token(base_url, email, password, settings.INTEROP_TIMEOUT_SECONDS)
        return _obtener_entidades(base_url, token, settings.INTEROP_TIMEOUT_SECONDS)
    except ErrorSincronizacion:
        raise
    except httpx.HTTPError as exc:
        raise ErrorSincronizacion(
            f"El servicio de interoperabilidad no respondió ({type(exc).__name__}). Intenta de nuevo en un momento."
        ) from exc
    except Exception as exc:
        raise ErrorSincronizacion(f"Error inesperado durante la sincronización: {exc}") from exc


def aplicar_entidades(db: Session, entidades: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Crea o actualiza un actor por cada entidad. No toca valoraciones existentes."""
    ahora = datetime.now(timezone.utc)
    creados = actualizados = omitidos = 0
    errores: List[Dict[str, str]] = []

    for entidad in entidades:
        try:
            entidad_id = entidad.get("id")
            nombre = entidad.get("name")
            if entidad_id is None or not nombre:
                omitidos += 1
                continue

            nit = (entidad.get("nit") or "").strip() or None
            sector = entidad.get("sector_name") or "Sector no especificado"
            descripcion = f"Entidad pública del sector {sector}, sincronizada desde el catálogo de interoperabilidad."
            notas = f"Estado X-Road: {entidad.get('xroad_status', 'not_connected')}"

            actor = (
                db.query(Actor)
                .filter(Actor.fuente == "entidad_publica", Actor.entidad_origen_id == entidad_id)
                .first()
            )
            if not actor and nit:
                actor = db.query(Actor).filter(Actor.nit == nit).first()

            if actor:
                actualizados += 1
            else:
                actor = Actor(nombre=nombre, tipo="entidad_publica")
                actor.variables = ActorVariables(poder=0, legitimidad=0, urgencia=0, frecuencia_intentos=0)
                db.add(actor)
                creados += 1

            actor.fuente = "entidad_publica"
            actor.entidad_origen_id = entidad_id
            actor.nombre = nombre
            actor.tipo = "entidad_publica"
            actor.nit = nit
            actor.acronimo = entidad.get("acronym")
            actor.institucion = sector
            actor.departamento = entidad.get("department")
            actor.municipio = entidad.get("municipality")
            actor.email = entidad.get("email")
            actor.telefono = entidad.get("phone")
            actor.is_active = bool(entidad.get("is_active", True))
            actor.descripcion = descripcion
            actor.notas = notas
            actor.ultima_sync = ahora
        except Exception as exc:
            omitidos += 1
            errores.append({
                "entidad": str(entidad.get("name") or entidad.get("id") or "sin_nombre"),
                "error": str(exc),
            })

    db.commit()
    return {
        "mensaje": "Sincronización de entidades públicas finalizada",
        "creados": creados,
        "actualizados": actualizados,
        "omitidos": omitidos,
        "total_procesado": len(entidades),
        "errores": errores,
        "fecha": ahora.isoformat(),
    }


def sincronizar(db: Session) -> Dict[str, Any]:
    """Sincroniza ahora. Falla con ``SincronizacionEnCurso`` si ya hay una corriendo."""
    if not _candado.acquire(blocking=False):
        raise SincronizacionEnCurso("Ya hay una sincronización en curso. Espera a que termine.")
    try:
        return aplicar_entidades(db, leer_catalogo())
    finally:
        _candado.release()


def _en_utc(fecha: Optional[datetime]) -> Optional[datetime]:
    if fecha is None:
        return None
    return fecha if fecha.tzinfo else fecha.replace(tzinfo=timezone.utc)


def ultima_sincronizacion(db: Session) -> Optional[datetime]:
    """Fecha de la sincronización correcta más reciente, o ``None`` si no hubo."""
    return _en_utc(db.query(func.max(Actor.ultima_sync)).scalar())


def estado(db: Session) -> Dict[str, Any]:
    """Cuándo se sincronizó por última vez y cuándo toca la próxima automática."""
    settings = get_settings()
    horas = max(settings.INTEROP_SYNC_HORAS, 0)
    email, password = settings.interop_sync_credentials
    activa = horas > 0 and bool(email and password)
    ultima = ultima_sincronizacion(db)
    proxima = None
    if activa:
        proxima = ultima + timedelta(hours=horas) if ultima else datetime.now(timezone.utc)
    return {
        "automatica": activa,
        "cada_horas": horas,
        "ultima": ultima.isoformat() if ultima else None,
        "proxima": proxima.isoformat() if proxima else None,
        "ultimo_intento": _ultimo_intento["fecha"].isoformat() if _ultimo_intento["fecha"] else None,
        "ultimo_error": _ultimo_intento["error"],
    }


def sincronizar_si_corresponde(crear_sesion) -> Optional[Dict[str, Any]]:
    """Sincroniza solo si la automática está activa y ya pasó el intervalo.

    Devuelve el resultado, o ``None`` si no tocaba o si el intento falló (el
    fallo queda anotado y se reintenta en la siguiente revisión).
    """
    settings = get_settings()
    horas = settings.INTEROP_SYNC_HORAS
    email, password = settings.interop_sync_credentials
    if horas <= 0 or not email or not password:
        return None

    db = crear_sesion()
    try:
        ultima = ultima_sincronizacion(db)
        ahora = datetime.now(timezone.utc)
        if ultima and ahora - ultima < timedelta(hours=horas):
            return None
        _ultimo_intento["fecha"] = ahora
        try:
            resultado = sincronizar(db)
        except SincronizacionEnCurso:
            return None
        except ErrorSincronizacion as exc:
            db.rollback()
            _ultimo_intento["error"] = str(exc)
            print(f"[GOVStake360] Sincronización automática fallida: {exc}")
            return None
        _ultimo_intento["error"] = None
        print(
            "[GOVStake360] Sincronización automática: "
            f"{resultado['creados']} creadas, {resultado['actualizados']} actualizadas."
        )
        return resultado
    finally:
        db.close()
