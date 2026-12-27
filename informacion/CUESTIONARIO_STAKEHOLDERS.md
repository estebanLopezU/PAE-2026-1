# Cuestionario «Liderazgo y Grupos de Interés» — Evaluación de actores en GOVStake 360

**Plataforma:** GOVStake 360 · **Menú:** «Evaluar actores» · **Rutas:** `/evaluacion` (formulario) y `/evaluacion/resultados` (resultados)
**Agregado:** diciembre de 2026

---

## 1. Qué es

Es la versión digital del cuestionario en papel del proyecto *Liderazgo y Grupos de Interés*
(Doctorado en Ingeniería — Industria y Organizaciones, Universidad Nacional de Colombia).
Se adaptó para que lo responda **cualquier persona**, no solo directivos universitarios, y para
que evalúe **cualquier actor** registrado en GOVStake 360: los actores propios y las entidades
públicas que llegan de Interoperabilidad X-Road.

Con las respuestas, la plataforma calcula **el promedio de cada actor** entre todas las personas
que lo evaluaron y lo clasifica con el modelo de Mitchell et al. (1997) que ya usa GOVStake.

## 2. Qué se hizo

| Parte | Qué se agregó |
|---|---|
| Instrumento | `BackendGovstacke/app/cuestionario/instrumento.py`: preguntas, escalas, las 12 situaciones de liderazgo, definiciones de poder, legitimidad, urgencia y frecuencia, y las **ramas** que se evalúan de cada tipo de actor |
| Base de datos | Dos tablas nuevas, que se crean solas al arrancar el servidor: `encuestas_stakeholder` (persona y respuestas) y `encuestas_actor` (calificaciones de cada actor por rama) |
| API | `BackendGovstacke/app/api/v1/endpoints/encuestas.py`, con prefijo `/api/v1/encuestas` (ver la sección 8) |
| Correo | `BackendGovstacke/app/services/notificaciones.py`: confirmación al correo de quien responde (opcional, por SMTP) |
| Formulario | `FrontendGovstacke/src/pages/EvaluarActores.jsx` (6 pasos) |
| Resultados | `FrontendGovstacke/src/pages/ResultadosEvaluacion.jsx` (resultados anónimos, mis encuestas, respuestas para el administrador) |
| Pruebas | `BackendGovstacke/tests/test_encuestas.py` (7 pruebas) |

## 3. Cómo se responde (los 6 pasos)

1. **Tus datos.** Persona natural o jurídica; nombre (o razón social); sexo (o NIT si es persona
   jurídica); correo, donde llegan las notificaciones; fecha, que se registra sola; situación laboral
   (directivo, profesional, técnico, contratista, estudiante, no trabaja, pensionado…); cargo actual;
   organización y edad. Los **estudios** (pregrado, especialización, maestría, doctorado, con su
   universidad) y los **cargos anteriores** se agregan con el botón «Adicionar». También se pide el
   tiempo de servicio acumulado y la **distancia jerárquica** al máximo directivo:

   | Niveles | Ejemplos |
   |---|---|
   | 0 | Es el máximo directivo: presidente, alcalde, gobernador, rector, gerente general |
   | 1 | Reporta directamente al máximo directivo: ministro, secretario de despacho, vicerrector |
   | 2 | Director, jefe de oficina, decano o subdirector |
   | 3 | Coordinador, jefe de grupo o de área |
   | 4 | Profesional, asesor o docente sin cargo directivo |
   | 5 o más | Técnico, asistencial, operativo, contratista o practicante |

2. **Tu cargo (opcional).** «Teniendo en cuenta su papel actual como *[el cargo que escribió]*…»:
   responsabilidades y autonomía sobre dinero, personas, infraestructura, información y decisiones;
   relaciones internas (ascendentes, descendentes, laterales) y externas (salientes, entrantes).
3. **Liderazgo (opcional).** Las 12 situaciones de *Preferencias en la conducción de grupos*
   (Hersey y Blanchard, versión Self). Se elige una alternativa (A, B, C o D) por situación.
4. **Instrucciones.** Definiciones de poder, legitimidad, urgencia y frecuencia de los intentos de
   influencia, antes de calificar.
5. **Evaluar actores.** Se buscan y agregan **uno o varios actores**. Cada actor muestra sus
   **ramas** (sus grupos de interés) y en cada rama se califican poder, legitimidad, urgencia y
   frecuencia en la escala **3 Alta · 2 Media · 1 Baja · 0 Nula**. Hay que calificar todas las
   ramas del actor.
6. **Revisar y guardar.** Resumen, autorización del tratamiento de datos (Ley 1581 de 2012) y el
   botón Guardar, que pregunta: **«¿Estás seguro de guardar los cambios?»**. Si la persona
   responde que no, vuelve al formulario sin guardar nada.

Las secciones 2 y 3 tienen el botón «Omitir esta sección».

### Ramas por tipo de actor

- **Universidades:** las 11 del formulario original (taxonomía de Vieira, 2012): directivas,
  Gobierno, profesores, estudiantes, grupos de investigación, financiadores, graduados,
  administrativos, empresas, sociedad en general y medio ambiente.
- **Entidades públicas** (por ejemplo Presidencia de la República, y todas las que llegan de
  X-Road): alta dirección, Gobierno nacional, Congreso, entes de control, servidores y contratistas,
  ciudadanía, gobiernos territoriales, empresas y gremios, medios, organizaciones sociales y
  veedurías, y cooperación internacional.
- Gobierno local, gobierno departamental, concejo, entes de control, veedurías, organizaciones
  sociales, ciudadanía, servidores públicos, empresas, medios y cooperación tienen cada uno su
  propia lista. Un tipo nuevo sin lista usa la de entidad pública.

## 4. Qué ve cada rol

| | Usuario (`viewer`) | Administrador (`admin`) |
|---|---|---|
| Responder el cuestionario y evaluar actores | ✅ | ✅ |
| Ver y editar **sus propias** encuestas («Mis encuestas») | ✅ (editar cuando pasan 24 h) | ✅ |
| **Borrar** sus propias encuestas (derecho de supresión, Ley 1581) | ✅ | ✅ (también la de un titular que lo pida) |
| Ver **resultados anónimos**: promedios por actor y por rama, clasificación de Mitchell, relevancia, liderazgo sugerido, perfil del cargo y estilos de liderazgo agregados | ✅ | ✅ |
| Descargar los resultados en PDF | ✅ | ✅ |
| Ver **las respuestas de cada persona con sus datos personales** (nombre, correo, cargo, estudios, cargos, liderazgo y cada calificación) | ❌ | ✅ (pestaña «Respuestas de usuarios») |

Responder el cuestionario es **la única escritura permitida al rol usuario** en GOVStake 360; el
resto de la plataforma sigue siendo de solo lectura para ese rol.

**Anonimato.** Los resultados que ve el usuario no traen nombres ni correos. La distribución
demográfica (tipo de persona, sexo, edad, situación laboral) solo aparece cuando hay al menos
**3 encuestas**, para que nadie pueda ser reconocido. Este mínimo se cambia con la variable
`ENCUESTA_MUESTRA_MINIMA`.

## 5. Cómo se calculan los resultados

- Para cada actor y cada rama se promedian poder, legitimidad, urgencia y frecuencia entre todas
  las encuestas que evaluaron ese actor (escala 0–3).
- El **promedio general del actor** junta todas sus ramas y todas las encuestas.
- Con esos promedios se obtiene la **clasificación de Mitchell**: cada atributo se redondea a su
  nivel (0,5 sube), y de ahí salen la identificación (Definitivo, Dominante, Peligroso…) y el estado
  (Latente, Expectante, Definitivo).
- La **relevancia** usa los pesos de la tesis (poder 43,33 %, legitimidad 33,33 %, urgencia
  23,33 %) sobre los promedios sin redondear, y se ubica en los rangos de la Tabla 4.5.
- El **liderazgo sugerido** sale de la relevancia y de la frecuencia (regla de
  `modelo/expresiones.py`).
- **Liderazgo situacional:** cada alternativa A–D de las 12 situaciones corresponde a un estilo:
  E1 Dirigir, E2 Persuadir, E3 Participar o E4 Delegar. Se reporta el estilo principal y el
  secundario de cada persona. *La clave se armó a partir del texto de cada alternativa; conviene
  validarla con la clave de calificación de la tesis.* Está en `SITUACIONES_LIDERAZGO`, campo
  `estilos`.

**Prueba experimental (24-dic-2026, en local):** una persona sintética (directora en el Ministerio
del Interior) evaluó a Presidencia de la República con la cuenta de usuario. Resultado: poder 2,09 ·
legitimidad 2,45 · urgencia 2,09 · frecuencia 1,91, clasificación **Definitivo**, relevancia **2,21
(Alta)** y liderazgo sugerido **Decisión conjunta**. Las cifras se verificaron a mano y la encuesta
sintética se borró después; no llegó a producción.

## 6. Actualización automática (cada 5 minutos)

- **Resultados:** la página vuelve a pedir los datos de la pestaña abierta **cada 5 minutos**, sin
  recargar, y también con el enlace «Actualizar ahora». Así se ven las encuestas que otras personas
  van respondiendo. Junto al título se muestra la hora de la última actualización.
- **Formulario:** la lista de actores se vuelve a pedir cada 5 minutos **sin borrar lo que la
  persona lleva respondido**. Así aparecen las entidades nuevas que trae la sincronización con
  Interoperabilidad X-Road, que corre sola cada 24 horas (`INTEROP_SYNC_HORAS`) o cuando el
  administrador la lanza a mano.
- La sincronización nunca borra actores. Si una entidad se desactiva, deja de aparecer en el
  formulario, pero sus evaluaciones anteriores siguen contando en los resultados.

## 7. Guardado, edición y correo

- Las encuestas y todas las calificaciones quedan en la base de datos de producción (PostgreSQL en
  Neon). No se pierden al recargar, al cerrar sesión ni cuando Render reinicia el servidor.
- **Edición:** quien respondió puede editar su encuesta cuando pasan **24 horas** desde el último
  guardado. Al editar, el plazo vuelve a empezar. Se cambia con `ENCUESTA_HORAS_EDICION`.
- **Correo de confirmación:** se envía a la dirección que la persona escribió, cuando el servidor
  tiene SMTP configurado. Sin esa configuración, el formulario funciona igual y la pantalla avisa que
  el correo no está activo. Variables (en Render, servicio `govstake-api`):

  | Variable | Ejemplo con Gmail |
  |---|---|
  | `SMTP_HOST` | `smtp.gmail.com` |
  | `SMTP_PORT` | `587` |
  | `SMTP_USER` | la cuenta de Gmail |
  | `SMTP_PASSWORD` | una *contraseña de aplicación* de Google (no la contraseña normal) |
  | `SMTP_FROM` | opcional; por defecto, `SMTP_USER` |

## 8. API

Todas las rutas exigen iniciar sesión.

| Método y ruta | Quién | Qué hace |
|---|---|---|
| `GET /api/v1/encuestas/instrumento` | usuario y admin | Preguntas, escalas, actores activos y ramas por tipo |
| `POST /api/v1/encuestas` | usuario y admin | Guarda una encuesta (uno o varios actores) |
| `GET /api/v1/encuestas/mias` | usuario y admin | Encuestas hechas con la cuenta propia |
| `GET /api/v1/encuestas/{id}` | quien la hizo o admin | Detalle de una encuesta |
| `PUT /api/v1/encuestas/{id}` | quien la hizo | Edita la encuesta (responde 423 si no han pasado 24 h) |
| `GET /api/v1/encuestas/resultados` | usuario y admin | Promedios anónimos por actor y resumen general |
| `GET /api/v1/encuestas/resultados/{actor_id}` | usuario y admin | Promedios de un actor por rama |
| `GET /api/v1/encuestas/admin/respuestas` | solo admin | Todas las respuestas con datos personales |

## 9. Limitaciones conocidas

- **Cuentas compartidas.** «Mis encuestas» agrupa las encuestas por la cuenta con la que se inició
  sesión. Si varias personas usan la misma cuenta de usuario, se ven y pueden editar las encuestas
  de las demás. Para el uso real conviene crear una cuenta por persona.
- **Correo sin configurar** hasta definir las variables `SMTP_*` en Render.
- **Clave del liderazgo situacional** pendiente de validar con la tesis (ver la sección 5).
