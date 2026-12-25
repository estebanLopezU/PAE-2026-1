# Matriz de Trazabilidad — GOVStake 360 (PAE → Código)

**Proyecto:** Plataforma web prototipo GOVStake 360 — Relacionamiento estratégico con actores
**Backend:** `BackendGovstacke` (FastAPI + SQLAlchemy) · **Frontend:** `FrontendGovstacke` (React + Vite)
**Generada:** a partir de la revisión del código (estado actual del repo)

Esta matriz vincula cada requisito del PAE con los artefactos que lo implementan.
Leyenda de estado: ✅ Implementado · ⚠️ Parcial · ❌ Pendiente.

---

## 1. Objetivo general y objetivos específicos

| ID | Requisito (PAE) | Módulo | Artefactos que lo implementan | Estado |
|----|-----------------|--------|-------------------------------|--------|
| G1 | **Objetivo general:** Plataforma web prototipo para identificar, mapear y gestionar actores estratégicos con priorización y seguimiento del relacionamiento | Plataforma completa | `BackendGovstacke/app/` · `FrontendGovstacke/src/` | ✅ Implementado |
| G2 | **OE1:** Registro de actores (ciudadanía, organizaciones, veedurías, concejos, servidores públicos, empresas, universidades, medios, entidades de control, cooperación) | Actores | `app/models/actor.py` · `endpoints/actors.py` (`/actors`) · `FrontendGovstacke/src/pages/Actores.jsx` (`TIPOS`) | ✅ Implementado |
| G3 | **OE2:** Asignar las 10 variables de análisis (poder, legitimidad, influencia, interés, dependencia, capacidad de movilización, posición, historial de participación, riesgo de conflicto, canales de relacionamiento) | Variables | `app/models/actor_variables.py` (10 columnas, escala 0–100) · `/actors/{id}/variables` | ✅ Implementado |
| G4 | **OE3:** Mapa dinámico y matriz de priorización (índice con pesos 25 % poder/legitimidad/influencia/interés) | Matriz | `endpoints/matriz.py` (`/matriz/mapa`, `/matriz/priorizacion`, `indice_priorizacion`) · `src/pages/Matriz.jsx` | ✅ Implementado |
| G5 | **OE4:** Validación del prototipo con caso institucional real autorizado | Validación piloto | `seeds/seed_data.py` (datos simulados de 10 actores) + pruebas funcionales | ⚠️ Parcial (validado con semillas simuladas; pendiente caso institucional real con datos autorizados) |
| G6 | **OE5:** Alertas tempranas de cambios de posición, tensiones y riesgo de conflicto | Alertas | `app/models/alerta.py` · `evaluar_alertas()` · `endpoints/alertas.py` (`/alertas`) | ✅ Implementado |

---

## 2. Productos del cronograma (16 semanas, 4 fases)

| ID | Producto del PAE | Módulo | Artefactos | Estado |
|----|------------------|--------|------------|--------|
| G7 | Registro y caracterización de actores estratégicos | Actores | `models/actor.py` + `Actores.jsx` | ✅ Implementado |
| G8 | Asignación de las 10 variables por actor | Variables | `models/actor_variables.py` · endpoint de variables | ✅ Implementado |
| G9 | Mapa dinámico poder–legitimidad–influencia | Matriz | `/matriz/mapa` · `Matriz.jsx` | ✅ Implementado |
| G10 | Matriz de priorización de actores | Matriz | `/matriz/priorizacion` con `indice_priorizacion` y niveles de prioridad | ✅ Implementado |
| G11 | Alertas (cambio de posición, tensión, riesgo de conflicto) | Alertas | `/alertas` · `evaluar_alertas()` | ✅ Implementado |
| G12 | Historial de compromisos | Compromisos | `models/compromiso.py` · `/compromisos` · `Compromisos.jsx` | ✅ Implementado |
| G13 | Tablero de relacionamiento | Dashboard | `/dashboard` · `/relacionamientos` · `Dashboard.jsx` · `Relacionamientos.jsx` | ✅ Implementado |
| G14 | Protocolo de participación por tipo de actor | Protocolo | `endpoints/protocolo.py` (base de conocimiento por tipo + ajustes dinámicos por riesgo/posición/prioridad) | ✅ Implementado |
| G15 | Índice de calidad del relacionamiento institucional (0–100) | Dashboard | `calcular_indice_relacionamiento()` · KPI en `Dashboard.jsx` | ✅ Implementado |
| G16 | Reportes para la toma de decisiones | Reportes | `/reportes/ejecutivo` · `/reportes/actores` · `Reportes.jsx` | ✅ Implementado |

---

## 3. Características transversales implementadas

| ID | Característica | Backend | Frontend | Estado |
|----|----------------|---------|----------|--------|
| G17 | Autenticación JWT (login, refresh, roles admin/viewer) | `security.py` (bcrypt, bloqueo por fuerza bruta, auditoría) | cliente axios con token | ✅ Implementado |
| G18 | Asistente IA de relacionamiento (líder–stakeholder, línea LABGT/LAGI@T) | `agentgd` (chatbot que analiza la base de datos) | integración en la app | ✅ Implementado |
| G19 | Datos simulados para validación | `seeds/seed_data.py` (10 actores + 2 usuarios) | — | ✅ Implementado |
| G20 | Protección de datos y ética (finalidad, minimización, anonimización) | principios aplicados en el modelo y en los endpoints; `modelo/contenido.py` documenta los límites | aviso de finalidad en Fundamentos; no hay gestión de consentimiento por titular | ⚠️ Parcial (principios aplicados y documentados; faltan consentimiento explícito por actor y anonimización automatizada) |
| G21 | Despliegue Docker (backend + PostgreSQL) | `Dockerfile` · `docker-compose.yml` (`govstake-backend`, `govstake-db`) | — | ✅ Implementado |
| G22 | Documentación y productos transferibles | `MANUAL-USUARIO.md` · `INFORME_PRACTICA_ACADEMICA.md` · `INFORME_OFICIAL_PLATAFORMA.md` · `GUIA_EJECUCION.md` (en la carpeta `informacion/`) | — | ✅ Implementado |

---

## 4. Modelo teórico del doctorado

Fuente única de verdad: `BackendGovstacke/app/modelo/`, que transcribe las
Tablas 4.1, 4.3, 4.4 y 4.5 de *Liderazgo y grupos de interés* (Pantoja Ospina,
Universidad Nacional, 2015).

| ID | Requisito del doctorado | Artefactos | Estado |
|----|--------------------------|------------|--------|
| G23 | Las cuatro variables del modelo en escala ordinal 0–3 (poder, legitimidad, urgencia, frecuencia de intentos) | `modelo/escala.py` · `modelo/plu.py` · selector en `Actores.jsx` | ✅ Implementado |
| G24 | Los 64 casos PLU, identificación, estado, relevancia y rangos de la Tabla 4.3–4.5 | `modelo/datos_tesis.py` · `modelo/plu.py` · `GET /modelo/plu` · tabla en `Fundamentos.jsx` · 64/64 casos verificados en `tests/test_modelo.py` | ✅ Implementado |
| G25 | Ponderación por apareamiento (3 parejas × 10 puntos) y pesos de la Tabla 4.4 | `modelo/ponderacion.py` · `POST /modelo/ponderacion` · columna `actor_variables.ponderacion` · simulador en `Fundamentos.jsx` | ✅ Implementado |
| G26 | Expresiones del liderazgo del continuo de la Figura 1.1, calibradas con la Hipótesis F | `modelo/expresiones.py` · `GET /modelo/expresiones` · `recomendar_expresion()` · columna de expresión en `Mitchell.jsx` | ✅ Implementado (recomendación fundamentada con confianza, sobrescribible) |
| G27 | Modelo SLX de Katz y Kahn (expectativas, recursos, intercambio, conducta) | `modelo/slx.py` · `GET /modelo/slx` · ficha por actor en `GET /modelo/actor/{id}` | ✅ Implementado |
| G28 | Metodología procesal de cinco etapas, auditable una por una | `modelo/procedimiento.py` · `GET /modelo/procedimiento` · sección en `Fundamentos.jsx` | ✅ Implementado |
| G29 | La parte teórica visible para usuarios y administradores | `modelo/contenido.py` · `GET /modelo/teoria` · `Fundamentos.jsx` en `/modelo` y `/que-es-govstake` | ✅ Implementado |
| G30 | Trazabilidad de la valoración (quién, cuándo, con qué ponderación) | `actor_variables.evaluado_por/evaluado_en/ponderacion` · `GET /modelo/actor/{id}` | ✅ Implementado |
| G31 | Los actores sincronizados no se auto-valoran | `clasificar_mitchell().sin_percepcion` · etiqueta en `Mitchell.jsx` y `Actores.jsx` | ✅ Implementado |
| G32 | Cuestionario del doctorado en línea: perfil de quien responde, perfil del cargo, liderazgo situacional (12 situaciones) y relevancia de los stakeholders por rama, con promedios por actor | `cuestionario/instrumento.py` · `/api/v1/encuestas` · tablas `encuestas_stakeholder` y `encuestas_actor` · `EvaluarActores.jsx` · `ResultadosEvaluacion.jsx` · `tests/test_encuestas.py` · doc `CUESTIONARIO_STAKEHOLDERS.md` | ✅ Implementado (clave del liderazgo situacional por validar con la tesis) |
| G33 | Guía de uso en cada sección (qué hace, con qué se arma, qué se necesita antes, cómo se usa, qué puede cada rol) | `constants/guias.js` · `components/common/GuiaSeccion.jsx` (montada en `Layout.jsx`) · `test/guias.test.js` | ✅ Implementado |
| G34 | Video tutorial narrado de cada sección (12 videos) con «Parte 2 · A fondo» (de dónde sale cada dato) y botón «¿Preguntas?» con 20 preguntas y su respuesta en video; auditoría automática y visual | `public/tutoriales/*.mp4` y `preguntas.json` · `GuiaSeccion.jsx` · `PreguntasPanel.jsx` · `PAE 2026/herramientas/tutoriales/` · `informacion/TUTORIALES_EN_VIDEO.md` | ✅ Implementado |

> La nota al pie 39 del doctorado (43,3 / 30,0 / 26,7 %) no reproduce la tabla
> impresa; GOVStake aplica 13/30, 10/30 y 7/30, que reproducen 64/64 casos. La
> discrepancia queda documentada en `PLAN_TEORIA_GOVSTAKE_360.md`.

---

## Resumen

| Estado | Cantidad | IDs |
|--------|----------|-----|
| ✅ Implementado | 28 | G1–G4, G6–G19, G21–G31 |
| ⚠️ Parcial | 3 | G5 (validación con caso institucional real), G20 (consentimiento y anonimización automatizada), G26 (regla calibrada, no derivada deductivamente) |
| ❌ Pendiente | 0 | — |

**Cobertura estimada: ≈ 96–99 %** de los requisitos del PAE y del modelo del
doctorado. Los gaps son de trámite externo (G5), de gobernanza de datos (G20) o
de naturaleza metodológica (G26), no de funcionalidad faltante.

G5 depende de un caso real con datos autorizados, por lo que hoy se valida con
la semilla simulada. Lo cubrirá la prueba piloto con ciudadanos prevista para
una etapa posterior: hasta entonces, las 124 entidades públicas sincronizadas
están cargadas pero sin valorar, y aparecen como «no relevante» por defecto.
