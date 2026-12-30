from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    # Application
    APP_NAME: str = "X-Road Interoperability Mapper"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False
    # Documentación interactiva (/api/docs y /openapi.json). En producción se puede apagar con API_DOCS_PUBLICAS=false.
    API_DOCS_PUBLICAS: bool = True

    # Auth
    AUTH_ENABLED: bool = True
    JWT_SECRET_KEY: str
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 120
    REFRESH_TOKEN_EXPIRE_MINUTES: int = 10080
    RATE_LIMIT_PER_MINUTE: int = 120

    # Demo users (move to DB/users service in next phase)
    ADMIN_EMAIL: str
    ADMIN_PASSWORD: str
    ANALYST_EMAIL: str
    ANALYST_PASSWORD: str
    
    # Database
    DATABASE_URL: str = "sqlite:///./xroad_colombia.db"

    # OpenRouter (AgentGD IA)
    # Fuentes oficiales (FURAG, ITA, datos.gov.co): cada cuantas horas se vuelven a
    # consultar solas. 0 = no consultar automaticamente (solo con el boton del admin).
    FUENTES_SYNC_HORAS: int = 24

    # Inventario oficial de X-Road (AND) y madurez oficial (MinTIC). Cada fuente se
    # conecta con una de estas entradas, sin cambiar código:
    #   ninguna   → solo carga manual de archivo (CSV o Excel) por el administrador
    #   datos_gov → dataset abierto de datos.gov.co (poner el identificador, p. ej. abcd-1234)
    #   api       → URL de una API (JSON o la respuesta listClients de X-Road)
    XROAD_FUENTE: str = "ninguna"
    XROAD_FUENTE_URL: str = ""
    XROAD_FUENTE_TOKEN: str = ""
    XROAD_FUENTE_NOMBRE: str = "Agencia Nacional Digital"
    MADUREZ_FUENTE: str = "ninguna"
    MADUREZ_FUENTE_URL: str = ""
    MADUREZ_FUENTE_TOKEN: str = ""
    MADUREZ_FUENTE_NOMBRE: str = "MinTIC · Modelo de Madurez de Interoperabilidad"
    # Cada cuántas horas se vuelven a consultar las fuentes conectadas (0 = nunca solas).
    INVENTARIO_SYNC_HORAS: int = 24

    # Portal de datos abiertos: cualquiera entra como visitante (rol "publico", solo
    # consulta y descarga) sin correo ni contraseña. El administrador sí inicia sesión.
    ACCESO_PUBLICO: bool = True

    OPENROUTER_API_KEY: str = ""
    OPENROUTER_MODEL: str = "nvidia/nemotron-3.5-lightning:free"
    OPENROUTER_VISION_MODEL: str = "nvidia/nemotron-3.5-super-vl:free"
    OPENROUTER_FALLBACK_MODELS: str = (
        "google/gemma-4-31b-it:free,nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free"
    )
    OPENROUTER_BASE_URL: str = "https://openrouter.ai/api/v1"
    OSR_REFERER: str = "http://localhost:5173"

    # AgentGD: limites del agente para no agotar el cupo gratuito.
    AGENTGD_TOOLS: bool = True
    AGENTGD_IMAGES: bool = True
    AGENTGD_MAX_CALLS: int = 2
    AGENTGD_MAX_TOKENS: int = 900
    AGENTGD_MAX_HISTORY: int = 8
    AGENTGD_REQUESTS_PER_MINUTE: int = 6

    # CORS
    CORS_ORIGINS: list = ["http://localhost:5173", "http://localhost:3000"]
    # Opcional: expresion regular de origenes adicionales, por ejemplo las URLs de
    # vista previa de Vercel. Vacia = solo se aceptan los de CORS_ORIGINS.
    CORS_ORIGIN_REGEX: str = ""
    
    # Pagination
    DEFAULT_PAGE_SIZE: int = 20
    MAX_PAGE_SIZE: int = 100
    
    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


@lru_cache()
def get_settings():
    return Settings()