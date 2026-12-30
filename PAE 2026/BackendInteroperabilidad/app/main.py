from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from collections import defaultdict, deque
from datetime import datetime, timedelta
from .config import get_settings
from .database import engine, Base, SessionLocal
from .api.v1.router import api_router
from . import models  # noqa: F401  ensure models (incl. Usuario/Auditoria) registered
from sqlalchemy import text

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Arranque de la aplicacion: prepara la base de datos antes de atender peticiones."""
    _preparar_base_de_datos()
    # FURAG, ITA y datos.gov.co se vuelven a consultar solos cada FUENTES_SYNC_HORAS.
    from .services.fuentes_oficiales import iniciar_actualizacion_automatica
    iniciar_actualizacion_automatica(SessionLocal, get_settings().FUENTES_SYNC_HORAS)
    # Inventario X-Road (AND) y madurez (MinTIC): solo si hay una fuente conectada.
    from .services.inventario_oficial import iniciar_carga_automatica
    iniciar_carga_automatica(SessionLocal, get_settings().INVENTARIO_SYNC_HORAS)
    yield


# Create FastAPI app
app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Sistema de mapeo y diagnóstico de interoperabilidad X-Road para entidades públicas colombianas",
    debug=settings.DEBUG,
    docs_url="/api/docs" if settings.API_DOCS_PUBLICAS else None,
    openapi_url="/openapi.json" if settings.API_DOCS_PUBLICAS else None,
    redoc_url="/api/redoc" if settings.API_DOCS_PUBLICAS else None,
    lifespan=lifespan,
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_origin_regex=settings.CORS_ORIGIN_REGEX or None,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API router
app.include_router(api_router, prefix="/api/v1")

_request_log = defaultdict(deque)


def _ip_cliente(request: Request) -> str:
    """IP real del visitante. En Render todas las peticiones llegan desde su proxy (Cloudflare),
    así que se usa la cabecera que Cloudflare pone con la IP de origen; fuera de Render no se
    confía en cabeceras, porque cualquiera podría inventarlas para saltarse el límite."""
    import os
    if os.environ.get("RENDER"):
        ip = request.headers.get("cf-connecting-ip") or request.headers.get("true-client-ip")
        if ip:
            return ip.strip()
    return request.client.host if request.client else "unknown"


@app.middleware("http")
async def rate_limit_middleware(request: Request, call_next):
    settings = get_settings()
    limit = settings.RATE_LIMIT_PER_MINUTE
    if request.url.path.startswith("/api/"):
        ip = _ip_cliente(request)
        now = datetime.utcnow()
        window = now - timedelta(minutes=1)
        q = _request_log[ip]
        while q and q[0] < window:
            q.popleft()
        if len(q) >= limit:
            # Una excepcion lanzada dentro de un middleware termina en 500: se responde directamente.
            return JSONResponse(status_code=429, content={"detail": "Rate limit excedido"})
        q.append(now)
        if len(_request_log) > 5000:  # evita que la tabla crezca sin límite con muchas IP distintas
            for clave in [k for k, v in _request_log.items() if not v or v[-1] < window]:
                _request_log.pop(clave, None)
    return await call_next(request)


@app.middleware("http")
async def public_cors_middleware(request: Request, call_next):
    """La API publica (/api/v1/public) se puede consumir desde cualquier origen."""
    response = await call_next(request)
    if request.url.path.startswith("/api/v1/public") and request.method == "GET":
        response.headers["Access-Control-Allow-Origin"] = "*"
    return response


# Swagger y ReDoc cargan sus recursos desde un CDN, asi que quedan fuera de la CSP estricta.
_RUTAS_DOCS = ("/api/docs", "/api/redoc", "/openapi.json")


@app.middleware("http")
async def security_headers_middleware(request: Request, call_next):
    """Cabeceras de seguridad HTTP en todas las respuestas de la API."""
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "no-referrer")
    response.headers.setdefault("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
    if not request.url.path.startswith(_RUTAS_DOCS):
        response.headers.setdefault("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'")
    return response


def _preparar_base_de_datos():
    """Crea las tablas, ajusta el esquema y siembra los usuarios iniciales."""
    Base.metadata.create_all(bind=engine)
    # Lightweight schema evolution for existing SQLite/Postgres without Alembic
    with engine.begin() as conn:
        try:
            conn.execute(text("ALTER TABLE services ADD COLUMN latitude FLOAT"))
        except Exception:
            pass
        try:
            conn.execute(text("ALTER TABLE services ADD COLUMN longitude FLOAT"))
        except Exception:
            pass
    for columna in ("xroad_fuente VARCHAR(255)", "xroad_verificado_en TIMESTAMP WITH TIME ZONE"):
        try:
            with engine.begin() as conn:
                conn.execute(text(f"ALTER TABLE entities ADD COLUMN IF NOT EXISTS {columna}"
                                  if engine.dialect.name == "postgresql" else f"ALTER TABLE entities ADD COLUMN {columna}"))
        except Exception:
            pass
    _seed_usuarios()
    _corregir_nits()
    _reemplazar_madurez_de_demostracion()


def _reemplazar_madurez_de_demostracion():
    """Cambia las calificaciones sembradas al azar por la estimación con el modelo de MinTIC."""
    try:
        from .services.madurez_automatica import reemplazar_evaluaciones_de_demostracion
        db = SessionLocal()
        try:
            n = reemplazar_evaluaciones_de_demostracion(db)
            if n:
                print(f"✅ Madurez: {n} calificaciones de demostración reemplazadas por la estimación con el modelo")
        finally:
            db.close()
    except Exception as exc:  # no debe impedir que arranque el servicio
        print(f"⚠️ No se pudo reemplazar la madurez de demostración: {exc}")


def _corregir_nits():
    """Pone el NIT real a las entidades que aún tienen el NIT de demostración."""
    try:
        from .services.fuentes_oficiales import corregir_nits
        db = SessionLocal()
        try:
            cambiadas = corregir_nits(db)
            if cambiadas:
                print(f"✅ NIT reales aplicados a {cambiadas} entidades")
        finally:
            db.close()
    except Exception as exc:  # no debe impedir que arranque el servicio
        print(f"⚠️ No se pudieron corregir los NIT: {exc}")


def _seed_usuarios():
    """Crea los usuarios iniciales (bcrypt) si la tabla usuarios está vacía."""
    try:
        from .models import Usuario
        from .security import get_password_hash

        db = SessionLocal()
        try:
            if db.query(Usuario).count() == 0:
                db.add(Usuario(
                    email=settings.ADMIN_EMAIL.strip().lower(),
                    nombre="Administrador X-Road",
                    password_hash=get_password_hash(settings.ADMIN_PASSWORD),
                    role="admin",
                ))
                db.add(Usuario(
                    email=settings.ANALYST_EMAIL.strip().lower(),
                    nombre="Analista X-Road",
                    password_hash=get_password_hash(settings.ANALYST_PASSWORD),
                    role="analyst",
                ))
                db.commit()
                print("✅ Usuarios iniciales creados en BD (bcrypt)")
        finally:
            db.close()
    except Exception as exc:
        print(f"⚠️ Seed de usuarios omitido: {exc}")


@app.get("/")
async def root():
    """Health check endpoint"""
    return {
        "application": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "running"
    }


@app.get("/api/v1")
async def api_index():
    """Información de conexión para evitar 404 al abrir la URL base."""
    return {
        "application": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "running",
        "api_prefix": "/api/v1",
        "documentation": "/api/docs",
        "health": "/api/health",
        "authentication": "/api/v1/auth/login",
        "message": "Usa POST /api/v1/auth/login para iniciar sesión.",
    }


@app.get("/api/health")
async def health_check():
    """API health check"""
    return {"status": "healthy"}