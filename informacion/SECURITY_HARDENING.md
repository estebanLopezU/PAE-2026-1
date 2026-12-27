# Seguridad y Endurecimiento (Integrado)

## Arquitectura de Seguridad — Visor de Interoperabilidad

### 🖼️ Diagrama visual

Puedes visualizar el diagrama de arquitectura de seguridad de las siguientes maneras:

| Método | Descripción | Ubicación |
|--------|-------------|-----------|
| 🌐 **HTML interactivo** | Abrir en navegador (renderizado con Mermaid.js desde CDN) | `docs/security-architecture.html` |
| 📄 **Código Mermaid** | Pegar en [Mermaid Live Editor](https://mermaid.live/) | `docs/security-architecture.mmd` |
| 🖼️ **Imagen PNG** | Se genera automáticamente al ejecutar Mermaid CLI local | `docs/security-architecture.png` |

```mermaid
graph TB
    subgraph Cliente["🌐 Cliente (Frontend - React/Vite)"]
        A[Navegador Web]
        AC[AuthContext.jsx<br/>Gestión de tokens]
        API[api.js<br/>Interceptor HTTP]
        DASH[Dashboard.jsx<br/>Reportes.jsx<br/>Headers Bearer]
    end

    subgraph Backend["🛡️ Backend (FastAPI - Python)"]
        direction TB
        RL[Rate Limiter<br/>120 req/min]
        AUTH[security.py<br/>Autenticación JWT]
        ROLE[Control de Roles<br/>admin / analyst / viewer]
        EP[Endpoints API]
    end

    subgraph Token["🔑 JWT Token Service"]
        AT[Access Token<br/>Expira: 120 min<br/>type=access]
        RT[Refresh Token<br/>Expira: 10080 min<br/>type=refresh]
    end

    subgraph Config["⚙️ Configuración"]
        ENV[.env / config.py]
        SEC[AUTH_ENABLED<br/>JWT_SECRET_KEY<br/>RATE_LIMIT_PER_MINUTE]
        USERS[Usuarios Demo<br/>admin@xroad.co<br/>analyst@xroad.co]
    end

    subgraph Storage["💾 Persistencia"]
        DB[(PostgreSQL / SQLite<br/>xroad_colombia)]
    end

    %% Flujo de autenticación
    A -->|POST /auth/login| AUTH
    AUTH -->|Valida credenciales| USERS
    AUTH -->|Genera tokens| AT
    AUTH -->|Genera tokens| RT
    AT -->|Almacena| AC
    RT -->|Almacena| AC

    %% Flujo de peticiones autenticadas
    DASH -->|Authorization: Bearer AT| RL
    RL -->|Si quota ok| AUTH
    AUTH -->|decode_token + get_current_user| ROLE
    ROLE -->|require_admin / require_analyst| EP
    EP -->|CRUD| DB

    %% Refresh token flow
    API -->|HTTP 401 → POST /auth/refresh| AUTH
    AUTH -->|Valida refresh_token| RT
    AUTH -->|Nuevo access_token| AT
    AT -->|Actualiza en frontend| AC

    %% Config
    ENV -->|Lee variables| SEC
    SEC -->|Configura| AUTH
    SEC -->|Configura| RL
    SEC -->|Configura| AT
    SEC -->|Configura| RT
```

### Leyenda del diagrama

| Elemento | Descripción |
|----------|-------------|
| 🔑 **Access Token** | Token JWT de corta duración (120 min) para autenticar peticiones API |
| 🔑 **Refresh Token** | Token JWT de larga duración (10080 min = 7 días) para renovar access tokens |
| 🛡️ **Rate Limiter** | Middleware que limita a 120 peticiones/minuto por IP en rutas `/api/*` |
| 🛡️ **security.py** | Módulo central con funciones: hash de contraseñas, creación/validación de JWT, dependencias FastAPI |
| 🔐 **Control de Roles** | `require_admin` protege endpoints administrativos; `get_current_user` inyecta usuario autenticado |
| ⚙️ **Configuración** | Variables de entorno gestionadas via `config.py` con `pydantic-settings` |

### Flujo paso a paso

1. **Login**: El usuario envía credenciales → `POST /auth/login` → se validan contra usuarios demo → se generan Access Token + Refresh Token.
2. **Petición autenticada**: El frontend envía `Authorization: Bearer <access_token>` → pasa por Rate Limiter → se decodifica el token → se extrae el usuario y rol.
3. **Protección de rutas**: Si el endpoint requiere `admin`, se verifica el rol. Si no tiene permisos → `403 Forbidden`.
4. **Refresh automático**: Si el backend responde `401`, `api.js` intercepta la respuesta, llama a `POST /auth/refresh` con el refresh token, obtiene un nuevo access token y reintenta la petición original.

---

## Cambios aplicados

1. **Auth reactivada**
   - `AUTH_ENABLED=True` en `backend/.env`.

2. **JWT Access + Refresh**
   - Nuevo `refresh_token` en `POST /api/v1/auth/login`.
   - Nuevo endpoint `POST /api/v1/auth/refresh`.
   - Claims con `type=access|refresh`.

3. **Frontend con token Bearer consistente**
   - `Dashboard.jsx` y `Reportes.jsx` ahora envían `Authorization: Bearer ...`.
   - `AuthContext.jsx` guarda/limpia `xroad_refresh_token`.
   - `api.js` usa interceptor para refrescar access token al recibir `401`.

4. **Rate limiting básico backend**
   - Middleware global para rutas `/api/*`.
   - Configurable con `RATE_LIMIT_PER_MINUTE` (por defecto 120).

## Variables relevantes en `.env`

```env
AUTH_ENABLED=True
ACCESS_TOKEN_EXPIRE_MINUTES=120
REFRESH_TOKEN_EXPIRE_MINUTES=10080
RATE_LIMIT_PER_MINUTE=120
```

## Pendientes recomendados (producción)

- Mover secretos a vault/secret manager.
- Rotación de `JWT_SECRET_KEY` y credenciales.
- Añadir persistencia/blacklist de refresh tokens (el token de renovación ya no sirve como token de acceso desde diciembre de 2026).
- Auditoría estructurada (SIEM) y alertas.
- MFA para cuentas administrativas.
---

## 🔄 Anexo (Septiembre 2026): Endurecimiento aplicado a ambos microservicios

Las mejoras siguientes se aplicaron a **BackendInteroperabilidad (8000)** y **BackendGovstacke (8002)**:

| Mejora | Detalle |
|--------|---------|
| ✅ Usuarios en base de datos | Tabla `usuarios` con contraseñas **hasheadas (bcrypt)** — ya no dependen de variables de entorno |
| ✅ Roles server-side | `admin` (escritura) / `viewer` (solo lectura) validados con JWT en cada endpoint |
| ✅ Bloqueo por fuerza bruta | 5 intentos fallidos → cuenta bloqueada **15 minutos** (HTTP 423) |
| ✅ Auditoría de accesos | Tabla `auditoria`: usuario, acción (`login_ok` / `login_fallido` / `cuenta_bloqueada`), IP y fecha |
| ✅ Selector de tipo de acceso | Login con tarjetas Usuario / Administrador (validación de rol en el servidor) |
| ✅ Rate limiting | 120 req/min por IP en ambos backends |
| ✅ Secretos fuera del repo | `.env` en `.gitignore`; sin credenciales en el historial de git |

**Pendiente para producción:** rotación de `JWT_SECRET_KEY` y de credenciales, y revocación de refresh tokens.

---

## 🔄 Anexo (Diciembre 2026): Cabeceras HTTP, endpoints y dependencias

| Mejora | Detalle |
|--------|---------|
| ✅ Cabeceras de seguridad | Ambos backends envían `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer` y `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'` |
| ✅ CSP y Swagger | `/api/docs`, `/api/redoc` y `/openapi.json` quedan fuera de la CSP estricta porque cargan recursos desde un CDN |
| ✅ Rate limiting corregido | Al superar el límite la API responde **429**; antes la excepción dentro del middleware terminaba en 500 |
| ✅ Endpoints protegidos | `/api/v1/interop/dashboard/*`, `/interop/xroad/services` y `/interop/digital-citizen/services` ahora exigen token. Los datos abiertos se consultan por `/api/v1/public/*` |
| ✅ Dependencias | `python-jose` 3.5.0 en ambos backends; `react-router-dom` 7.18.7 en ambos frontends |
| ✅ Plantillas `.env.example` | Cada backend trae su plantilla sin credenciales reales |
| ✅ Pruebas automáticas | pytest y vitest en GitHub Actions en cada push (`.github/workflows/pruebas.yml`) |

HTTPS/TLS lo terminan Render y Vercel en producción.

---

## 🔄 Anexo (Diciembre 2026, segunda parte): Análisis con IA

| Medida | Detalle |
|--------|---------|
| ✅ Escritura solo para el administrador | Reentrenar el modelo (`POST /ai/train`), marcar el seguimiento de una recomendación (`PUT /ai/entidad/{id}/acciones/{clave}`) y unificar la madurez exigen rol `admin`. El resto de `/ai/*` exige sesión iniciada |
| ✅ Datos mínimos al modelo de lenguaje | Al redactar la voz de una entidad se envían a OpenRouter su nombre, sector, departamento, estado y cifras. No se envían personas, correos ni teléfonos |
| ✅ Aviso al usuario | La pantalla indica qué datos salen hacia el servicio externo antes de usar «Redactar con IA» |
| ✅ Cifras verificadas | Si el texto del modelo trae una cifra que no está en los datos enviados, se descarta y se muestra el texto armado con los datos |
| ✅ Contenido tratado como datos | Las instrucciones al modelo indican que el contenido recibido son datos y no órdenes |
| ✅ Trazabilidad | Cada entrenamiento queda en `ia_entrenamientos` (fecha, quién lo lanzó, aciertos) y cada cambio de seguimiento en `ia_seguimiento_acciones` (quién y cuándo) |

**Pendiente:** el registro de entrenamientos y el seguimiento guardan el nombre del administrador; si la plataforma pasa a operación oficial, incluirlos en la política de tratamiento de datos.


## 🔄 Anexo (27 de diciembre de 2026): Prueba de seguridad y protocolos

Se hizo una prueba de seguridad del código, del Docker local y de producción. Se corrigieron: el token de renovación aceptado como token de acceso, librerías con vulnerabilidades conocidas (FastAPI, Starlette, python-multipart y otras; axios, es-toolkit e i18next), la base de datos del Docker expuesta a la red, el abuso de costo en la «voz» de la IA y las cabeceras de seguridad faltantes en los frontends. Se agregaron Dependabot y el aviso de versión nueva dentro de las plataformas. El detalle y los protocolos están en `PROTOCOLOS_SEGURIDAD.md`.
