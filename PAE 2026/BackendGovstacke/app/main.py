import asyncio
from contextlib import asynccontextmanager, suppress
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from collections import defaultdict, deque
from datetime import datetime, timedelta
from sqlalchemy import text, inspect as sqlalchemy_inspect
from .config import get_settings
from .database import engine, Base
from .api.v1.router import api_router
from . import models  # noqa: F401  ensure models registered
from .database import SessionLocal
from .seeds.seed_data import seed_if_empty, seed_usuarios
from .services.sincronizacion import sincronizar_si_corresponde

settings = get_settings()


async def _vigilar_sincronizacion():
    """Sincroniza las entidades públicas cuando la última copia ya venció.

    Revisa poco después de arrancar (el servicio puede venir de estar dormido
    varios días) y luego cada 15 minutos. La revisión solo consulta una fecha;
    la sincronización real ocurre una vez por intervalo.
    """
    espera = 20
    while True:
        await asyncio.sleep(espera)
        espera = 15 * 60
        try:
            await asyncio.to_thread(sincronizar_si_corresponde, SessionLocal)
        except Exception as exc:  # nunca debe tumbar el servicio
            print(f"[GOVStake360] Revisión de sincronización fallida: {exc}")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Arranque de la aplicacion: prepara la base de datos antes de atender peticiones."""
    _preparar_base_de_datos()
    vigilante = asyncio.create_task(_vigilar_sincronizacion())
    yield
    vigilante.cancel()
    with suppress(asyncio.CancelledError):
        await vigilante


# Create FastAPI app
app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Sistema inteligente de caracterización y gestión de grupos de interés públicos (GOVStake 360)",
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


def _column_names(table_name: str):
    """Devuelve los nombres de columnas actuales de una tabla."""
    with engine.connect() as conn:
        inspector = sqlalchemy_inspect(conn)
        return {column["name"] for column in inspector.get_columns(table_name)}


def _ensure_schema():
    """Evolución ligera del esquema sin depender de una migración externa."""
    alter_statements = [
        ("actor_variables", "urgencia", "ALTER TABLE actor_variables ADD COLUMN urgencia FLOAT DEFAULT 0 NOT NULL"),
        ("actor_variables", "frecuencia_intentos", "ALTER TABLE actor_variables ADD COLUMN frecuencia_intentos FLOAT DEFAULT 0 NOT NULL"),
        ("actor_variables", "evaluado_por", "ALTER TABLE actor_variables ADD COLUMN evaluado_por VARCHAR(100)"),
        ("actor_variables", "evaluado_en", "ALTER TABLE actor_variables ADD COLUMN evaluado_en TIMESTAMP WITH TIME ZONE"),
        ("actor_variables", "ponderacion", "ALTER TABLE actor_variables ADD COLUMN ponderacion TEXT"),
        ("actores", "fuente", "ALTER TABLE actores ADD COLUMN fuente VARCHAR(50) DEFAULT 'manual' NOT NULL"),
        ("actores", "entidad_origen_id", "ALTER TABLE actores ADD COLUMN entidad_origen_id INTEGER"),
        ("actores", "nit", "ALTER TABLE actores ADD COLUMN nit VARCHAR(20)"),
        ("actores", "acronimo", "ALTER TABLE actores ADD COLUMN acronimo VARCHAR(50)"),
        ("actores", "ultima_sync", "ALTER TABLE actores ADD COLUMN ultima_sync TIMESTAMP WITH TIME ZONE"),
        ("historial_valoraciones", "posicion", "ALTER TABLE historial_valoraciones ADD COLUMN posicion FLOAT"),
        ("compromisos", "cerrado_en", "ALTER TABLE compromisos ADD COLUMN cerrado_en TIMESTAMP WITH TIME ZONE"),
    ]

    for table, column, ddl in alter_statements:
        try:
            if column in _column_names(table):
                continue
            with engine.begin() as conn:
                conn.execute(text(ddl))
        except Exception as exc:
            print(f"[GOVStake360] No se pudo asegurar {table}.{column}: {exc}")

    index_statements = [
        "CREATE INDEX IF NOT EXISTS ix_actores_fuente ON actores (fuente)",
        "CREATE INDEX IF NOT EXISTS ix_actores_entidad_origen_id ON actores (entidad_origen_id)",
        "CREATE INDEX IF NOT EXISTS ix_actores_nit ON actores (nit)",
    ]

    for ddl in index_statements:
        try:
            with engine.begin() as conn:
                conn.execute(text(ddl))
        except Exception:
            pass


def _preparar_base_de_datos():
    """Crea las tablas, ajusta el esquema y siembra actores y usuarios si faltan."""
    Base.metadata.create_all(bind=engine)
    _ensure_schema()
    db = SessionLocal()
    try:
        creados = seed_if_empty(db)
        if creados:
            db.commit()
            print(f"[GOVStake360] Seed inicial: {creados} actores de ejemplo creados.")
        usuarios = seed_usuarios(db)
        if usuarios:
            print(f"[GOVStake360] Cuentas sincronizadas con ADMIN_* y ANALYST_*: {usuarios} cambios (contraseñas con bcrypt).")
        # Primera foto del historial de valoraciones (no cambia ninguna valoración).
        try:
            from .services.inteligencia import sembrar_historial
            fotos = sembrar_historial(db)
            if fotos:
                db.commit()
                print(f"[GOVStake360] Historial de valoraciones iniciado con {fotos} actores valorados.")
        except Exception as exc:  # el tablero sigue funcionando sin historial
            db.rollback()
            print(f"[GOVStake360] No se pudo iniciar el historial de valoraciones: {exc}")
    finally:
        db.close()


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