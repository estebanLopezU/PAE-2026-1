# 🚀 Gobierno Digital Colombia — Suite de Plataformas (X-Road + GOVStake 360)

**Suite multi-plataforma** compuesta por un portal de entrada unificado y dos plataformas independientes que se conectan entre sí:

- 🛡️ **X-Road Colombia (Interoperabilidad)**: gestión y monitoreo de la interoperabilidad entre entidades gubernamentales según el Marco de Interoperabilidad del MinTIC.
- 🎯 **GOVStake 360**: sistema inteligente de caracterización y gestión de grupos de interés públicos (actores, matriz de priorización, compromisos, alertas y reportes).
- 🏛️ **Portal de Entrada**: landing central desde la cual se accede a cualquiera de las dos plataformas.
- 🤖 **AgentGD**: chatbot de IA (OpenRouter, modelo gratuito) integrado en ambos dashboards, con contexto real de las bases de datos; nube flotante arrastrable.

---

## 🌐 Versión en Internet (desplegada 24/7)

La suite está publicada y **no depende de ningún PC local**:

| Plataforma | URL pública |
|------------|-------------|
| 🏛️ **Portal de Entrada** | **https://pae-portal.vercel.app** |
| 🎯 **GOVStake 360** | **https://pae-govstake.vercel.app** |
| 🔗 **Interoperabilidad X-Road** | **https://pae-interop.vercel.app** |

**APIs (Render):** https://govstake-api.onrender.com · https://xroad-api.onrender.com
(health check: `/api/health` · Swagger: `/api/docs`)

**Infraestructura:** frontends en **Vercel** · backends Docker en **Render** · PostgreSQL en **Neon.tech**
(datos de interoperabilidad al 8 de diciembre de 2026: 124 entidades, 170 servicios y una evaluación de madurez por entidad).

> 📘 Guía completa de despliegue y credenciales de producción: **[DEPLOY.md](DEPLOY.md)** · Informe oficial de la suite: **[INFORME_OFICIAL_PLATAFORMA.md](INFORME_OFICIAL_PLATAFORMA.md)**

---

## ⚡ Guía Rápida de Ejecución

### 1. Requisitos Previos
- **Docker Desktop** iniciado (para Interoperabilidad).
- **Node.js 18+** (para Portal y GOVStake en modo desarrollo).

### 2. Iniciar Servicios

**Interoperabilidad (Docker):**
```bash
cd "PAE 2026"
docker compose up -d
```

**Portal + GOVStake (desarrollo local):**
```bash
cd "PAE 2026/PortalEntrada" && npm install && npx vite --port 3000
cd "PAE 2026/FrontendGovstacke" && npm install && npx vite --port 3002
```

### 3. Accesos Directos

| Servicio | URL | Descripción |
|----------|-----|-------------|
| 🏛️ **Portal de Entrada** | http://localhost:3000 | Landing de acceso a ambas plataformas |
| 🌐 **Frontend Interop** | http://localhost:5173 | Dashboard técnico X-Road (React/Vite) |
| ⚙️ **Backend Interop** | http://localhost:8000 | API REST (FastAPI) |
| 🎯 **Frontend GOVStake** | http://localhost:3002 | Dashboard estratégico GOVStake 360 |
| 🤖 **Backend GOVStake** | http://localhost:8002 | Microservicio GOVStake (FastAPI) |
| 📖 **Docs API** | http://localhost:8000/api/docs · http://localhost:8002/api/docs | Swagger de cada plataforma |
| 🤖 **AgentGD** | Burbuja flotante en ambos dashboards | Chatbot IA arrastrable |

### 4. Credenciales

| Plataforma | Rol | Usuario | Contraseña |
|------------|-----|---------|------------|
| X-Road / GOVStake | 🛡️ Administrador (acceso completo) | `elopezu@unal.edu.co` | Configurada en `.env` |
| GOVStake | 👤 Usuario (solo lectura) | `gestor@govstake.gov.co` | Configurada en `.env` |

> 🔒 Los usuarios viven en base de datos con contraseñas **bcrypt**, con bloqueo por fuerza bruta (5 intentos → 15 min) y auditoría de accesos. Las credenciales no se versionan en git (ver `.env.example`).

---

## 🛠️ Comandos Útiles de Mantenimiento

### Ver el estado de los contenedores:
```bash
docker ps
```

### Ver logs en tiempo real (útil para depuración):
```bash
# Backend
docker logs -f xroad-backend

# Frontend
docker logs -f xroad-frontend
```

### Detener la aplicación:
```bash
# Detener sin borrar datos
docker-compose stop

# Detener y eliminar contenedores
docker-compose down
```

---

## 📁 Estructura del Proyecto

*   **`/PortalEntrada`**: Portal de entrada (landing, puerto 3000) que enlaza a los dos módulos.
*   **`/FrontendInteroperabilidad`**: Aplicación React + Vite + Tailwind del módulo X-Road (puerto 5173).
*   **`/BackendInteroperabilidad`**: API FastAPI + SQLAlchemy + PostgreSQL (puerto 8000).
*   **`/FrontendGovstacke`**: Frontend del módulo GOVStake 360 (puerto 3002).
*   **`/BackendGovstacke`**: Microservicio FastAPI de GOVStake con su propia base de datos (puerto 8002).
*   **`/Frontend*/src/components/chatbot`**: Componente de AgentGD (chatbot IA).
*   **`docker-compose.yml`**: Orquestación de servicios (6 contenedores: 2 frontends/backends DB incluidos).

---

## 🤖 AgentGD (Chatbot IA)

Asistente basado en **OpenRouter** disponible en ambos dashboards como nube flotante arrastrable. No es un chat con un resumen fijo: usa **herramientas de consulta** (function calling) para leer la base en vivo, **lee imágenes** con un modelo multimodal y **guía al usuario** por la pantalla actual.

*   **GOVStake 360:** 12 herramientas (actores, fichas, priorización PLU, compromisos, alertas, Mitchell, comparación, teoría del doctorado, navegación).
*   **Interoperabilidad:** 10 herramientas (entidades, servicios, madurez MinTIC, brechas, relaciones, marco, navegación).
*   **Límites:** 2 llamadas al modelo por pregunta y 6 preguntas por minuto por usuario, para cuidar el cupo gratuito.
*   **Privacidad:** no se envían correos ni teléfonos al modelo; las imágenes no se almacenan.

Configuración en los `.env` de los backends: `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `OPENROUTER_VISION_MODEL`, `OPENROUTER_FALLBACK_MODELS`, `AGENTGD_MAX_CALLS`, `AGENTGD_REQUESTS_PER_MINUTE`. Detalle en `informacion/PLAN_AGENTGD.md`.

---

## 🆕 Novedades de diciembre de 2026 (Interoperabilidad)

- **Red de interconexión X-Road** en tres vistas: en red, en mapa de Colombia con departamentos y en 3D, con recorrido automático.
- **Exportar reporte plataforma:** informe PDF completo, con capítulo de análisis con IA.
- **Madurez automática:** se estima al crear o modificar entidades y servicios.
- **Análisis IA:** predictor de conexión medido con validación cruzada, proyección a 12 meses, recomendaciones con puntos, simulador, seguimiento, calidad de datos y plan de acción en PDF por entidad.
- **API pública de solo lectura** (`/api/v1/public/*`) y cliente de ejemplo en `ClienteAPI`.
- Se retiraron el selector de tema, el selector de idioma y la música de fondo.

---

## 🎯 Estado de la red (8 de diciembre de 2026)
De las **124 entidades** registradas en la plataforma:
- **77 entidades (62,1 %)**: conectadas a X-Road.
- **47 entidades (37,9 %)**: en proceso de vinculación.

> El informe académico de mayo de 2026 cita 127 entidades (77 operativas y 50 sin presencia verificable). Es un corte anterior; la plataforma registra hoy 124.

---

## 🔧 Solución de Problemas Comunes

**1. ¿El frontend muestra un error de conexión?**
Verifica que el contenedor `xroad-backend` esté corriendo (`docker ps`). Si no, revisa los logs con `docker logs xroad-backend`.

**2. ¿Puertos ocupados?**
Si el puerto 8000 o 5173 ya están en uso, asegúrate de cerrar otras aplicaciones que los utilicen o cambia la configuración en `docker-compose.yml`.

**3. ¿Base de datos vacía?**
Puedes cargar datos iniciales ejecutando:
```bash
docker exec xroad-backend python scripts/seed_data.py
```

---
**PAE 2026** - *Impulsando la interoperabilidad en Colombia* 🇨🇴
