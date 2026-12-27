# Documento de diseño — GOVStake 360

**Producto del PAE:** evidencia «documento de diseño» (fase 2 del cronograma: diseño del modelo
de datos, la arquitectura y la experiencia de usuario).
**Estado:** refleja el código de la rama `main` a diciembre de 2026.

---

## 1. Problema y alcance

Las entidades públicas se relacionan con muchos actores: ciudadanía, veedurías, concejos,
empresas, medios, entidades de control y otras entidades del Estado. Ese relacionamiento suele
quedar en correos y en la memoria de las personas. GOVStake 360 lo vuelve **información
estructurada**, con cinco preguntas guía:

1. **¿Quiénes son?** Registro y caracterización de actores.
2. **¿Cuánto pesan?** Doce variables, priorización y clasificación de Mitchell.
3. **¿Cómo nos relacionamos?** Bitácora, compromisos y protocolo por tipo de actor.
4. **¿Qué está cambiando?** Alertas tempranas e historial de valoraciones.
5. **¿Qué tan bien lo hacemos?** Índice de calidad del relacionamiento, reportes y validación
   del prototipo.

**Fuera de alcance:** la plataforma no reemplaza la decisión humana ni produce un diagnóstico
oficial de ninguna entidad. Tampoco consulta fuentes oficiales en tiempo real.

## 2. Arquitectura

```
 Navegador ──► FrontendGovstacke (React 18 + Vite + Tailwind, en Vercel)
                    │  HTTPS + JWT
                    ▼
               BackendGovstacke (FastAPI + SQLAlchemy, Docker en Render)
                    │                         │
                    ▼                         ▼
              PostgreSQL (Neon)        OpenRouter (IA, opcional)
                    ▲
                    │  sincronización cada 24 h
               BackendInteroperabilidad (124 entidades públicas)
```

| Decisión | Motivo |
|---|---|
| Backend y frontend separados | Cada pieza se despliega sola y la API sirve también a clientes externos (`/api/v1/public/*`) |
| FastAPI + SQLAlchemy | Validación con Pydantic, documentación OpenAPI automática y compatibilidad con SQLite (pruebas) y PostgreSQL (producción) |
| Lógica del modelo en Python puro (`app/modelo/`) | Las tablas de la tesis quedan en un solo lugar, probadas caso por caso (64 de 64 combinaciones PLU) |
| Esquema que evoluciona en el arranque (`_ensure_schema`) | Agrega columnas nuevas sin herramientas de migración, adecuado para un prototipo con despliegue automático |
| Sincronización con Interoperabilidad | Las dos plataformas trabajan sobre el mismo listado de entidades, sin cargarlo dos veces |
| IA desacoplada | Si no hay clave de OpenRouter, todo funciona igual, salvo el asistente |

### Módulos del backend

| Carpeta | Contenido |
|---|---|
| `api/v1/endpoints/` | Rutas: actores, matriz, mitchell/modelo, compromisos, relacionamientos, alertas, protocolo, reportes, dashboard, encuestas, validación, sincronizaciones, agentgd, público y autenticación |
| `models/` | Tablas SQLAlchemy y lógica de negocio: índices, reglas de alertas y clasificación |
| `modelo/` | Modelo de la tesis: escala, PLU, ponderación, expresiones de liderazgo, SLX y procedimiento |
| `cuestionario/` | Instrumentos: evaluación de actores (`instrumento.py`) y validación de la plataforma (`validacion.py`) |
| `services/` | Alertas, historial e inteligencia, sincronización, notificaciones, sugerencias y AgentGD |
| `agentgd/` | Herramientas y prompts del asistente |

## 3. Modelo de datos

```
usuarios                 actores ──1:1── actor_variables (12 variables + evaluado_por/en + ponderación)
                           │
       ┌───────────┬───────┼──────────────┬──────────────────┬───────────────────────┐
       ▼           ▼       ▼              ▼                  ▼                       ▼
  compromisos  relaciona- alertas  historial_valoraciones  encuestas_actor ──► encuestas_stakeholder
               mientos                                     (ramas evaluadas)    (quién responde)
                                                                               
  evaluaciones_ciudadanas (públicas, anónimas)     validaciones_plataforma (1 por cuenta)
  auditoria (accesos y cambios)
```

| Tabla | Propósito | Campos clave |
|---|---|---|
| `actores` | Grupo de interés | nombre, tipo (13 tipos), institución, departamento, municipio, NIT, fuente (`manual` o `entidad_publica`), activo |
| `actor_variables` | Valoración vigente | 12 variables de 0 a 100, ponderación, expresión elegida, evaluado_por, evaluado_en |
| `historial_valoraciones` | Foto de cada valoración | clasificación, relevancia, índice, **posición**, riesgo, autor y fecha |
| `alertas` | Avisos | tipo, nivel (crítica, atención o informativa), título, actor, leída |
| `compromisos` | Acuerdos | descripción, responsable, fecha límite, estado |
| `relacionamientos` | Bitácora | canal, asunto, resultado, fecha |
| `encuestas_stakeholder` / `encuestas_actor` | Cuestionario «Evaluar actores» | perfil de quien responde, perfil del cargo, liderazgo y valoración por rama |
| `validaciones_plataforma` | Validación del prototipo | perfil, 18 respuestas, comentario, consentimiento |
| `evaluaciones_ciudadanas` | Calificación pública de un actor | calificación de 1 a 5, aspecto, comentario |
| `usuarios` / `auditoria` | Acceso | rol, contraseña con bcrypt, registro de acciones con IP |

Las variables y las fórmulas se detallan en `MATRIZ_VARIABLES_GOVSTAKE.md` y
`PROTOCOLO_E_INDICE_RELACIONAMIENTO.md`.

## 4. Flujos principales

**Valorar un actor (administrador)**
1. `PUT /actors/{id}/variables` recibe las variables.
2. El servidor guarda la valoración, registra quién y cuándo, y crea una foto en el historial.
3. Las reglas de alertas se ejecutan, y la valoración se compara con la anterior: un cambio de
   20 puntos o más en la posición o el riesgo, o un cambio de clasificación, genera una alerta.
4. Dashboard, matriz, Mitchell y protocolo se recalculan en la siguiente consulta.

**Sincronización**
1. Cada 24 horas (`INTEROP_SYNC_HORAS`), o con el botón del administrador, el backend lee las
   entidades de Interoperabilidad.
2. Crea o actualiza los actores con `fuente = entidad_publica`.
3. No los valora: quedan «sin valoración del líder» hasta que una persona lo haga.

**Cuestionarios (usuario)**
1. El usuario responde «Evaluar actores» o «Validar la plataforma», con consentimiento.
2. Los resultados se agregan en el servidor; el usuario nunca ve datos personales de otros.
3. El titular puede editar o borrar sus respuestas.

## 5. Experiencia de usuario

| Principio | Cómo se aplica |
|---|---|
| **Una pregunta por pantalla** | Cada sección del menú responde una pregunta: Dashboard (qué atender hoy), Actores, Matriz y Mapa, Mitchell, Compromisos, Relacionamiento, Alertas, Protocolo, Reportes, Evaluar actores, Resultados y Validar plataforma |
| **Explicar antes de pedir** | Cada sección abre con la guía «¿Cómo funciona?»: qué hace, con qué datos, qué se necesita antes, pasos, y qué puede cada rol |
| **Aprender viendo** | 13 videos narrados con «Parte 2 · A fondo» y el panel «¿Preguntas?», que salta al tramo del video que responde cada pregunta |
| **Roles claros** | El usuario consulta y descarga; el administrador edita. La interfaz oculta los botones que el rol no puede usar, y el servidor también lo valida |
| **Datos honestos** | Un actor sin valorar se marca así; no se muestra como «no relevante» calculado. Las cifras animadas terminan en el valor real |
| **Accesibilidad básica** | Tema oscuro con contraste alto, foco visible, etiquetas en formularios y vista adaptable a celular de 360 px |
| **Ayuda contextual** | El asistente AgentGD responde con los datos en vivo y conoce la navegación |

## 6. Calidad y operación

- **Pruebas automáticas:** pytest en el backend y vitest en el frontend. Corren en GitHub Actions
  en cada cambio, junto con la revisión de videos desactualizados (`huellas.py`).
- **Despliegue continuo:** cada cambio en `main` se publica en Vercel y Render.
- **Seguridad:** ver `SECURITY_HARDENING.md` y `PLAN_TRATAMIENTO_DATOS.md`.

## 7. Limitaciones del diseño

- La valoración es de **un solo líder** (el administrador). La percepción colectiva se mide
  aparte, con el cuestionario, pero todavía no se combina con la valoración.
- Tres variables no entran en los índices (ver la matriz de variables).
- El plan gratuito suspende el servicio tras 15 minutos sin uso: la primera consulta tarda.
- Un solo inquilino: la plataforma no separa los datos de varias entidades.
