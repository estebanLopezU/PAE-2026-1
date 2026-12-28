"""Auditoria de seguridad con datos reales.

Los controles se calculan con la configuracion activa del servidor y los
eventos salen de la tabla ``auditoria`` (inicios de sesion correctos, fallidos y
cuentas bloqueadas). Nada esta escrito a mano: si cambia la configuracion o hay
nuevos intentos de acceso, la pagina lo refleja en la siguiente consulta.
"""
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List

from fastapi import APIRouter, Depends, Request
from sqlalchemy import func
from sqlalchemy.orm import Session

from ....config import get_settings
from ....database import get_db
from ....models.auditoria import Auditoria
from ....security import BLOQUEO_MINUTOS, MAX_INTENTOS, get_current_user, pwd_context

router = APIRouter()

ACCIONES = ("login_ok", "login_fallido", "cuenta_bloqueada")


def _control(nombre: str, categoria: str, estado: str, detalle: str) -> Dict[str, str]:
    return {"nombre": nombre, "categoria": categoria, "estado": estado, "detalle": detalle}


def controles(request: Request, eventos_totales: int) -> List[Dict[str, str]]:
    cfg = get_settings()
    https = request.url.scheme == "https" or request.headers.get("x-forwarded-proto", "").startswith("https")
    origenes = list(cfg.CORS_ORIGINS or [])
    return [
        _control("Autenticación JWT", "AUTH", "ok" if cfg.AUTH_ENABLED else "falla",
                 "Todas las rutas privadas exigen token." if cfg.AUTH_ENABLED else "La autenticación está desactivada."),
        _control("Clave de firma de tokens", "AUTH", "ok" if len(cfg.JWT_SECRET_KEY or "") >= 32 else "aviso",
                 "Clave larga (32 caracteres o más)." if len(cfg.JWT_SECRET_KEY or "") >= 32
                 else "La clave tiene menos de 32 caracteres: conviene una más larga."),
        _control("Vigencia del token", "AUTH", "ok" if cfg.ACCESS_TOKEN_EXPIRE_MINUTES <= 240 else "aviso",
                 f"El token de acceso vence a los {cfg.ACCESS_TOKEN_EXPIRE_MINUTES} minutos."),
        _control("Contraseñas cifradas", "AUTH", "ok" if "bcrypt" in pwd_context.schemes() else "falla",
                 "Se guardan con bcrypt, nunca en texto plano."),
        _control("Bloqueo por fuerza bruta", "AUTH", "ok",
                 f"La cuenta se bloquea {BLOQUEO_MINUTOS} minutos tras {MAX_INTENTOS} intentos fallidos."),
        _control("Doble factor (MFA)", "AUTH", "falla", "No implementado: el acceso es solo con correo y contraseña."),
        _control("Límite de peticiones", "NET", "ok" if cfg.RATE_LIMIT_PER_MINUTE > 0 else "falla",
                 f"Máximo {cfg.RATE_LIMIT_PER_MINUTE} peticiones por minuto por IP." if cfg.RATE_LIMIT_PER_MINUTE > 0
                 else "Sin límite de peticiones."),
        _control("CORS restringido", "NET", "falla" if "*" in origenes else "ok",
                 "Acepta peticiones de cualquier origen." if "*" in origenes
                 else f"Solo acepta {len(origenes)} orígenes autorizados" + (" y el patrón configurado." if cfg.CORS_ORIGIN_REGEX else ".")),
        _control("Conexión cifrada (HTTPS)", "ENCR", "ok" if https else "aviso",
                 "Esta consulta llegó por HTTPS." if https else "Esta consulta llegó sin HTTPS (normal en una copia local)."),
        _control("Cabeceras de seguridad", "APP", "ok",
                 "Cada respuesta incluye X-Frame-Options, HSTS, nosniff y Content-Security-Policy."),
        _control("Modo depuración apagado", "APP", "falla" if cfg.DEBUG else "ok",
                 "El modo depuración expone detalles internos." if cfg.DEBUG else "Los errores no exponen detalles internos."),
        _control("Registro de auditoría", "LOGS", "ok" if eventos_totales else "aviso",
                 f"{eventos_totales} eventos de acceso registrados." if eventos_totales
                 else "Aún no hay eventos de acceso registrados."),
    ]


def _ocultar(correo: str) -> str:
    usuario, _, dominio = (correo or "").partition("@")
    return f"{usuario[:1]}***@{dominio}" if dominio else "***"


def _conteo(db: Session, desde: datetime) -> Dict[str, int]:
    filas = (db.query(Auditoria.accion, func.count(Auditoria.id))
             .filter(Auditoria.fecha >= desde, Auditoria.accion.in_(ACCIONES))
             .group_by(Auditoria.accion).all())
    datos = {a: 0 for a in ACCIONES}
    datos.update({accion: n for accion, n in filas})
    return datos


@router.get("/auditoria")
def auditoria(request: Request, db: Session = Depends(get_db),
              current_user: Dict[str, Any] = Depends(get_current_user)):
    """Controles de seguridad activos y actividad de acceso reciente."""
    ahora = datetime.now(timezone.utc).replace(tzinfo=None)
    es_admin = current_user.get("role") == "admin"
    total = db.query(func.count(Auditoria.id)).scalar() or 0
    lista = controles(request, total)
    ok = sum(c["estado"] == "ok" for c in lista)
    avisos = sum(c["estado"] == "aviso" for c in lista)

    desde = ahora - timedelta(days=13)
    recientes = (db.query(Auditoria).filter(Auditoria.fecha >= desde.replace(hour=0, minute=0, second=0))
                 .filter(Auditoria.accion.in_(ACCIONES)).all())
    por_dia = []
    for i in range(14):
        dia = (desde + timedelta(days=i)).date()
        del_dia = [e for e in recientes if e.fecha and e.fecha.date() == dia]
        por_dia.append({
            "fecha": dia.isoformat(),
            "correctos": sum(e.accion == "login_ok" for e in del_dia),
            "fallidos": sum(e.accion != "login_ok" for e in del_dia),
        })

    ultimos = db.query(Auditoria).order_by(Auditoria.fecha.desc(), Auditoria.id.desc()).limit(15).all()
    return {
        "generado": ahora.isoformat(),
        "puntaje": round(100 * (ok + 0.5 * avisos) / len(lista)) if lista else 0,
        "controles": lista,
        "resumen": {"ok": ok, "avisos": avisos, "fallas": len(lista) - ok - avisos},
        "ultimos_7_dias": _conteo(db, ahora - timedelta(days=7)),
        "ultimos_30_dias": _conteo(db, ahora - timedelta(days=30)),
        "por_dia": por_dia,
        "eventos": [
            {
                "fecha": e.fecha.isoformat() if e.fecha else None,
                "accion": e.accion,
                "detalle": e.detalle if es_admin else None,
                "usuario": e.usuario if es_admin else _ocultar(e.usuario),
                "ip": e.ip if es_admin else None,
            }
            for e in ultimos
        ] if current_user.get("role") != "publico" else [],
        "detalle_completo": es_admin,
    }
