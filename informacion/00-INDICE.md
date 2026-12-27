# 📚 Información del Proyecto — Índice de Documentos

**Proyecto:** PAE-2026-1 — GOVStake 360 + Interoperabilidad X-Road + Portal de Entrada
Esta carpeta reúne **toda la documentación del proyecto**, enumerada y organizada por función.
Enlace rápido a la versión desplegada: **https://pae-portal.vercel.app** · Detalles en el doc **1 (DEPLOY.md)**.

---

## 🗂️ Enumeración de documentos

| # | Documento | Función |
|---|-----------|---------|
| **00** | `00-INDICE.md` | Este índice: enumera y describe todos los documentos de la carpeta |
| **01** | `DEPLOY.md` | Guía de **despliegue en Internet** (producción: Vercel + Render + Neon) |
| **02** | `MANUAL_LEVANTAR_PROYECTO.md` | Cómo **levantar el proyecto en local** con un solo comando |
| **03** | `README-SUITE.md` | **Presentación de la suite** (era el README de `PAE 2026/`): qué es cada plataforma, acceso rápido y credenciales |
| **04** | `MANUAL-USUARIO.md` | **Manual de usuario** completo de X-Road Colombia, paso a paso (instalación, uso, BD, problemas) |
| **05** | `GUIA_EJECUCION.md` | **Guía de ejecución detallada** de la suite (arquitectura de servicios, requisitos, instalación, verificación) |
| **06** | `INFORME_PRACTICA_ACADEMICA.md` | **Informe académico** del PAE (mayo de 2026): metodología, hallazgos, conclusiones y evidencias, con anexos de las extensiones posteriores |
| **07** | `articulo_xroad_12p.tex` · `articulo_xroad_12p.pdf` | **Artículo de investigación** (en inglés, 12 páginas, formato LNCS): fuente LaTeX y su PDF. Es la única versión del artículo |
| **08** | `MATRIZ_TRAZABILIDAD_GOVSTAKE.md` | **Trazabilidad PAE → código** de GOVStake 360 (requisitos G1–G36 y su implementación) |
| **09** | `MATRIZ_TRAZABILIDAD_INTEROPERABILIDAD.md` | **Trazabilidad PAE → código** de Interoperabilidad X-Road (requisitos R1+ y su implementación) |
| **10** | `SECURITY_HARDENING.md` | **Seguridad y endurecimiento** (JWT, roles, rate limiting, auditoría) de ambos microservicios |
| **11** | `INFORME_OFICIAL_PLATAFORMA.md` | **Informe oficial** de toda la plataforma y del proyecto: qué hace cada módulo, preparación para el lanzamiento, estado de los datos, prueba piloto con ciudadanos, seguridad, riesgos y camino al lanzamiento |
| **12** | `METODOLOGIA_MADUREZ.md` | **Evaluación de madurez**: origen en el modelo de MinTIC, los cuatro dominios y cómo se calcula la estimación automática |
| **13** | `CUESTIONARIO_STAKEHOLDERS.md` | **Cuestionario «Liderazgo y Grupos de Interés»** de GOVStake 360: cómo se responde, ramas por actor, qué ve el usuario y qué ve el administrador, promedios, refresco cada 5 minutos, edición a las 24 h, borrado y correo |
| **14** | `TUTORIALES_EN_VIDEO.md` | **Guías de uso, 20 video tutoriales narrados con «Parte 2 · A fondo» y el botón «¿Preguntas?»** (35 preguntas con respuesta en video): qué explica cada uno, cómo se grabaron y la auditoría |
| **15** | `INFORME_TECNICO_ACADEMICO_GOVSTAKE.md` | **Informe técnico-académico de GOVStake 360**: objetivos y cumplimiento, marco conceptual, metodología, resultados, caso piloto, validación, ética, limitaciones |
| **16** | `MANUAL_USUARIO_GOVSTAKE.md` | **Manual de usuario de GOVStake 360**: roles, orden recomendado y cada sección |
| **17** | `DOCUMENTO_DISENO_GOVSTAKE.md` | **Documento de diseño**: arquitectura, modelo de datos, flujos y experiencia de usuario |
| **18** | `MATRIZ_VARIABLES_GOVSTAKE.md` | **Matriz de variables**: las 12 variables, dónde se usa cada una y los criterios de clasificación |
| **19** | `PROTOCOLO_E_INDICE_RELACIONAMIENTO.md` | **Protocolo de participación e índice de calidad del relacionamiento**, como documento transferible |
| **20** | `PLAN_TRATAMIENTO_DATOS.md` | **Plan de tratamiento de datos y protocolo ético** (Ley 1581): datos, principios, IA y protocolo del piloto |
| **21** | `PRESENTACION_SOCIALIZACION_GOVSTAKE.pptx` | **Presentación de socialización** (12 diapositivas, con notas del orador) |
| **22** | `FUENTES_OFICIALES_INTEROPERABILIDAD.md` | **Fuentes oficiales de Interoperabilidad**: FURAG, ITA (portal de transparencia) y datos.gov.co, cómo se conecta cada entidad, la actualización diaria, dónde se ve, qué se implementó y qué falta (AND, MinTIC, entrevistas) |
| **23** | `CUMPLIMIENTO_PAE_Y_DATOS_PENDIENTES.md` | **Cumplimiento de los dos documentos oficiales del PAE** y lista de los datos que siguen siendo de demostración, con lo que hay que pedir a la AND y al MinTIC, las entrevistas y la validación |
| **24** | `PROTOCOLOS_SEGURIDAD.md` | **Prueba de seguridad y protocolos**: hallazgos y correcciones (tokens, librerías, Docker, cabeceras), riesgos aceptados, y protocolos de secretos, cuentas, actualizaciones (Dependabot y aviso de versión nueva), despliegue, datos personales, incidentes, pruebas periódicas y respaldo |
| **—** | `GOVSTAKE_MITCHELL.md` | Modelo de stakeholders y clasificación de GOVStake 360 |
| **—** | `ACCESO_API_COMPANERO.md` | Acceso de solo lectura a las API para un tercero |
| **—** | `PLAN_AGENTGD.md` · `PLAN_TEORIA_GOVSTAKE_360.md` | Planes de trabajo ya ejecutados; se conservan como registro |

---

## 01 — `DEPLOY.md` — Despliegue en producción
**Función:** documento maestro del despliegue 24/7 (no depende de tu PC).

1. **URLs en producción** (Portal, GOVStake, Interop en Vercel; APIs en Render; BD en Neon) + enlaces de diagnóstico (health/docs)
2. **Credenciales de demo** (admin, usuario solo lectura, analista)
3. **Arquitectura desplegada** (diagrama Vercel → Render → Neon)
4. **Reproducir el despliegue desde cero** (Blueprint de Render con `render.yaml`, frontends en Vercel, CORS)
5. **Verificación del despliegue** (curl de salud y login)
6. **Actualizar el despliegue** (backends: auto-deploy por `git push`; frontends: conectar Git en Vercel o redeploy CLI)
7. **Limitaciones del plan gratuito** (Render duerme tras 15 min; Neon no expira)
8. **Desarrollo local: sin cambios**

## 02 — `MANUAL_LEVANTAR_PROYECTO.md` — Levantar en local
**Función:** correr todo el stack en tu máquina con un comando.

1. **`setup-all.ps1`** — primera vez: instala Docker/Node/Python automáticamente (idempotente)
2. **Requisitos previos** (Docker Desktop, Node 18+, PowerShell)
3. **Levantar TODO con un solo comando** — `start-all.cmd` (doble clic) o `start-all.ps1`
4. **URLs del stack local** (Portal :3000, GOVStake :3002, Interop :5173, APIs :8000/:8002) y credenciales demo
5. **Detener todo** — `stop-all.ps1` (conserva datos)
6. **Solución de problemas** (Docker lento, puertos ocupados, frontend desactualizado)
7. **Arquitectura local** (resumen en diagrama)

## 03 — `README-SUITE.md` — Presentación de la suite
**Función:** portada del proyecto; qué es y cómo se conecta todo.

1. **Suite multi-plataforma** — X-Road Colombia, GOVStake 360, Portal de Entrada, AgentGD (chatbot IA)
2. **Guía rápida de ejecución** (requisitos, inicio de servicios)
3. **Accesos directos** (URLs locales y docs de API)
4. **Credenciales** (admin y usuario demo; bcrypt + bloqueo por fuerza bruta)
5. **Comandos útiles de mantenimiento** (docker ps, logs)

## 04 — `MANUAL-USUARIO.md` — Manual de usuario
**Función:** manual completo para usuarios finales y personal técnico de la entidad.

1. Introducción (arquitectura general + URLs de producción)
2. Requisitos del sistema (hardware/software)
3. Instalación de Docker Desktop (Windows/macOS/Linux)
4. Instalación de Git
5. Descarga del proyecto
6. Configuración del entorno (variables `.env`)
7. Ejecución del proyecto (backend y frontend)
8. Acceso a la aplicación (por sistema operativo)
9. Gestión de la base de datos (psql, respaldo/restauración)
10. Credenciales de acceso (roles)
11. Comandos útiles (Docker: logs, rebuild, espacio, consolas)
12. Solución de problemas comunes (puertos, BD, caché, proxy, permisos)
13. Estructura del proyecto
14. Apéndice: dependencias
15. Soporte y contacto · Checklist de verificación rápida

## 05 — `GUIA_EJECUCION.md` — Guía de ejecución detallada
**Función:** guía paso a paso para desarrolladores/operadores de la suite completa.

1. Arquitectura de servicios (tabla de puertos y tecnologías)
2. Tabla de contenido
3. Ejecución rápida (`start-all.ps1` / `stop-all.ps1`)
4. Requisitos previos y verificación
5. Instalación paso a paso (clonar, estructura)
6. Configuración del entorno · Ejecución · Verificación de servicios
7. Acceso a la aplicación · Comandos útiles · Solución de problemas

> ⚠️ Nota: las primeras líneas tienen caracteres mal codificados (mojibake de OneDrive); el resto del contenido es correcto.

## 06 — `INFORME_PRACTICA_ACADEMICA.md` — Informe del PAE
**Función:** informe académico formal de la Práctica Académica Especial.

1. Resumen ejecutivo (124 entidades, madurez 2.3/5.0 "Básico" en la escala de cinco niveles usada en mayo de 2026)
2. Metodología (6 fases: recolección → validación → instrumento → seguridad → procesamiento → visualización)
3. Limitaciones del estudio
4. Trabajos futuros
5. Introducción · Datos y fuentes de información (discrepancias analizadas)
6. Objetivo general de la práctica
7. Marco teórico y conceptual (interoperabilidad, Marco MinTIC, modelo de madurez)
8. Plataforma tecnológica y arquitectura de seguridad (+ **Acceso público en producción** con las URLs desplegadas)
9. Estructura del proyecto y organización técnica
10. Hallazgos y resultados principales
11. Conclusiones · Referencias y evidencias
12. Anexo (Septiembre 2026): extensión GOVStake 360
13. Anexo (Diciembre 2026): funciones nuevas y estado actual de los datos

## 07 — `articulo_xroad_12p.tex` — Artículo de investigación
**Función:** artículo académico (en inglés) derivado del proyecto, orientado a publicación.

- **Título:** *X-Road Colombia: An Automated Maturity Assessment Platform…* (12 páginas, formato LNCS, autoría omitida para revisión ciega).
- **Archivos:** `articulo_xroad_12p.tex` es la fuente y `articulo_xroad_12p.pdf` su versión compilada.
- **Única versión:** en diciembre de 2026 se retiraron el borrador en Markdown (`articulo.md`) y el PDF extenso de 20 páginas (`articulo_xroad.pdf`), que decían cosas distintas. Siguen en el historial de git.
- **Fecha:** actualizado el 8 de diciembre de 2026. Incluye la estimación de madurez por lineamientos `LI.IOP.*`, la red en tres vistas, el predictor de conexión con sus resultados medidos, la API pública y cuatro capturas de la plataforma (carpeta `figuras/`).
- **Cómo recompilarlo:** no hace falta instalar LaTeX. Con Docker, desde la carpeta `informacion/`: `docker run --rm -v "${PWD}:/work" -w /work texlive/texlive:latest-small sh -c "tlmgr install llncs aliascnt && pdflatex articulo_xroad_12p.tex && pdflatex articulo_xroad_12p.tex"`. Los archivos auxiliares (`.aux`, `.log`, `.out`) se pueden borrar después.

## 08 — `MATRIZ_TRAZABILIDAD_GOVSTAKE.md` — Trazabilidad GOVStake 360
**Función:** demostrar que cada requisito del PAE está implementado en el código (módulo GOVStake).

1. Objetivo general y objetivos específicos (G1–G6: registro de actores, 10 variables, mapa/matriz, alertas; validación con caso real pendiente ⚠️)
2. Productos del cronograma 16 semanas (G7–G16: actores, matriz, compromisos, dashboard, protocolo, índice de relacionamiento, reportes)
3. Características transversales (G17–G22: JWT, AgentGD IA, datos simulados, ética/protección de datos, Docker, documentación)
4. Resumen de cobertura (21 ✅ / 1 ⚠️)

## 09 — `MATRIZ_TRAZABILIDAD_INTEROPERABILIDAD.md` — Trazabilidad X-Road
**Función:** equivalente a la anterior, para el módulo de Interoperabilidad.

1. Objetivo general y objetivos específicos (R1–Rn: entidades, servicios, madurez MinTIC, brechas)
2. Productos del cronograma (R10–R14: entrevistas CIO, madurez, brechas, dashboard/mapa, carpeta ciudadana)
3. Características transversales implementadas
4. Resumen de cobertura + notas/pendientes menores
5. Información de referencia

## 10 — `SECURITY_HARDENING.md` — Seguridad
**Función:** documentar las medidas de seguridad aplicadas a ambos microservicios.

1. Arquitectura de seguridad del Visor (diagrama Mermaid: rate limiter 120 req/min, JWT 120 min access / 7 días refresh, roles admin/analyst/viewer; versiones HTML/PNG en `docs/`)
2. Leyenda del diagrama y flujo paso a paso
3. Cambios aplicados
4. Variables relevantes en `.env` (`AUTH_ENABLED`, `JWT_SECRET_KEY`, `RATE_LIMIT_PER_MINUTE`)
5. Pendientes recomendados para producción
6. Anexo (Septiembre 2026): endurecimiento aplicado a ambos microservicios

---

## 11 — `INFORME_OFICIAL_PLATAFORMA.md` — Informe oficial
**Función:** documento de referencia sobre el estado de toda la suite, para quien deba decidir sobre su uso.

1. Resumen ejecutivo · Origen y objetivos
2. Preparación para el lanzamiento (qué está listo, en curso y pendiente)
3. Arquitectura, tecnología y roles
4. Módulos de Interoperabilidad X-Road y de GOVStake 360 (incluye las 124 entidades y la prueba piloto con ciudadanos)
5. Análisis con IA
6. Estado de los datos (cifras de producción con fecha de corte)
7. Seguridad y protección de datos · Calidad y pruebas
8. Cumplimiento del PAE
9. Riesgos y limitaciones · Camino al lanzamiento y criterios para lanzar
10. Glosario

## 12 — `METODOLOGIA_MADUREZ.md` — Evaluación de madurez
**Función:** explicar de dónde sale el modelo, cómo se calcula la estimación automática y cómo la usa el análisis con IA.

## 13 — `CUESTIONARIO_STAKEHOLDERS.md` — Evaluación de actores
**Función:** documentar el cuestionario digital del doctorado con el que usuarios y administradores evalúan actores.

1. Qué es y qué se agregó (instrumento, tablas, API, páginas, pruebas)
2. Los 6 pasos del formulario y las ramas de cada tipo de actor
3. Qué ve el usuario (resultados anónimos y sus encuestas) y qué ve el administrador (respuestas con datos personales)
4. Cálculo de promedios, clasificación de Mitchell, relevancia y estilos de liderazgo
5. Actualización automática cada 5 minutos y entidades nuevas de X-Road
6. Guardado, edición a las 24 horas y correo de confirmación (SMTP)
7. API y limitaciones conocidas

---

> 📍 **Ubicación anterior:** los documentos 01–02 y 06–09 estaban en la raíz del repo; `README-SUITE.md` era `PAE 2026/README.md`; los demás estaban en `PAE 2026/`. Se centralizaron aquí para tener toda la documentación en un solo lugar.
