from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    # Application
    APP_NAME: str = "GOVStake 360 API"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False
    # Documentación interactiva (/api/docs y /openapi.json). En producción se puede apagar con API_DOCS_PUBLICAS=false.
    API_DOCS_PUBLICAS: bool = True

    # Auth
    AUTH_ENABLED: bool = True
    # Entrada libre (rol "publico"): cualquiera consulta y descarga sin cuenta, como en
    # Interoperabilidad. El cuestionario se responde verificando el correo; la validacion pide cuenta.
    ACCESO_PUBLICO: bool = True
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
    DATABASE_URL: str = "sqlite:///./govstake360.db"

    # OpenRouter (AgentGD IA)
    OPENROUTER_API_KEY: str = ""
    OPENROUTER_MODEL: str = "nvidia/nemotron-3.5-lightning:free"
    OPENROUTER_VISION_MODEL: str = "nvidia/nemotron-3.5-super-vl:free"
    OPENROUTER_FALLBACK_MODELS: str = (
        "google/gemma-4-31b-it:free,nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free"
    )
    OPENROUTER_BASE_URL: str = "https://openrouter.ai/api/v1"
    OSR_REFERER: str = "http://localhost:3002"

    # AgentGD: limites del agente. Dos llamadas por pregunta mantienen el
    # consumo dentro del cupo gratuito de OpenRouter.
    AGENTGD_TOOLS: bool = True
    AGENTGD_IMAGES: bool = True
    AGENTGD_MAX_CALLS: int = 2
    AGENTGD_MAX_TOKENS: int = 900
    AGENTGD_MAX_HISTORY: int = 8
    AGENTGD_REQUESTS_PER_MINUTE: int = 6

    # Sincronización de entidades públicas desde el backend de interoperabilidad
    INTEROP_API_URL: str = "http://localhost:8000/api/v1"
    INTEROP_SYNC_EMAIL: str = ""
    INTEROP_SYNC_PASSWORD: str = ""
    INTEROP_TIMEOUT_SECONDS: int = 30
    # Cada cuántas horas se sincroniza sola. 0 la desactiva (solo manual).
    INTEROP_SYNC_HORAS: int = 24
    # Prueba piloto de evaluación ciudadana: mientras esté en False el
    # formulario público no recibe valoraciones.
    CIUDADANIA_PILOTO_ACTIVO: bool = False
    # Mínimo de valoraciones para mostrar el promedio ciudadano de una entidad.
    CIUDADANIA_MUESTRA_MINIMA: int = 3

    # Cuestionario de stakeholders: horas que deben pasar desde el último
    # guardado para poder editar una encuesta, y mínimo de encuestas para
    # mostrar la distribución demográfica anónima.
    ENCUESTA_HORAS_EDICION: int = 24
    ENCUESTA_MUESTRA_MINIMA: int = 3

    # Correo de notificaciones (opcional). Sin SMTP_HOST no se envía nada.
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM: str = ""

    # Verificación del correo de quien responde el cuestionario sin cuenta: se le envía
    # un código de 6 dígitos (por el SMTP de arriba) y debe marcar «No soy un robot»
    # (Google reCAPTCHA v2). Sin claves de reCAPTCHA la casilla no se pide.
    RECAPTCHA_SITE_KEY: str = ""
    RECAPTCHA_SECRET_KEY: str = ""
    CODIGO_MINUTOS_VIGENCIA: int = 10
    CORREO_VERIFICADO_HORAS: int = 12
    # Solo para desarrollo local sin SMTP: escribe el código en el registro del servidor.
    VERIFICACION_CODIGO_EN_CONSOLA: bool = False

    # CORS
    CORS_ORIGINS: list = ["http://localhost:3002", "http://localhost:3000", "http://localhost:5173"]
    # Opcional: expresion regular de origenes adicionales, por ejemplo las URLs de
    # vista previa de Vercel. Vacia = solo se aceptan los de CORS_ORIGINS.
    CORS_ORIGIN_REGEX: str = ""

    # Pagination
    DEFAULT_PAGE_SIZE: int = 20
    MAX_PAGE_SIZE: int = 100

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"

    @property
    def interop_sync_credentials(self) -> tuple[str, str]:
        """Credenciales para leer el catalogo de interoperabilidad.

        Permite configurar una cuenta de servicio dedicada con
        INTEROP_SYNC_EMAIL / INTEROP_SYNC_PASSWORD. Si no se definen, se
        recurren a las credenciales de administrador de esta plataforma, que
        por defecto es la misma cuenta en ambos microservicios, para que la
        sincronizacion de entidades publicas funcione sin configuracion
        adicional en cada entorno.
        """
        email = (self.INTEROP_SYNC_EMAIL or self.ADMIN_EMAIL).strip().lower()
        # Al pegar en un panel (Render, etc.) suele colarse un espacio o salto
        # de linea al final; se recorta para que la cuenta no falle por eso.
        password = (self.INTEROP_SYNC_PASSWORD or self.ADMIN_PASSWORD).strip()
        return email, password


@lru_cache()
def get_settings():
    return Settings()