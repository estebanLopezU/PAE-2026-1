# Guías de uso y video tutoriales por sección

**Plataformas:** GOVStake 360 e Interoperabilidad X-Road · **Fecha:** 25 de diciembre de 2026

## 1. Qué se hizo y para qué

Antes, cada sección de las dos plataformas se abría sin explicar qué hacía, de dónde salían sus
datos ni qué hacía falta para que mostrara algo. Por ejemplo, la Matriz de GOVStake sale vacía
hasta que el administrador valora a los actores, y no había forma de saberlo.

Ahora, al entrar a cualquier sección de las dos plataformas aparece arriba una tarjeta
**«¿Cómo funciona…?»** con:

| Parte | Qué dice |
|---|---|
| Qué hace | La función de la sección, en una o dos frases |
| Con qué se arma | De dónde salen los datos y cómo se calculan |
| **Qué se necesita antes** (recuadro naranja) | Qué tiene que existir para que la sección muestre algo |
| Cómo se usa | Los pasos |
| Usuario / Administrador | Qué puede hacer cada rol; el rol de quien mira aparece marcado con «(tú)» |
| Siguiente paso | Enlace a la sección que conviene ver después; las guías forman un recorrido |
| **Ver video tutorial** | Abre, dentro de la misma tarjeta, el video narrado de esa sección |

La primera vez que alguien entra a una sección, la guía se muestra abierta. Con **«Entendido,
plegar guía»** queda como una barra pequeña («— ver la guía y el video tutorial») que se puede
volver a abrir cuando se quiera. El navegador recuerda qué guías ya leyó cada persona.

## 2. Los 19 video tutoriales

Cada video empieza con la portada **«Explicación paso a paso de…»** y la va narrando una voz
colombiana. Mientras habla, se ve la plataforma en uso: un cursor naranja hace los clics, lo que
se está explicando se resalta y la narración aparece en subtítulos, así que se entiende también
sin sonido. Cada video tiene dos partes:

1. **Paso a paso:** cómo se usa la sección, qué muestra cada bloque y qué hace cada rol.
2. **«Parte 2 · A fondo»:** de dónde sale cada dato, quién lo registra o lo califica, y qué regla o
   fórmula lo transforma. Cada tema se plantea como una pregunta («¿De dónde salen las alertas?»,
   «¿Quién las genera y cuándo?») y se responde sobre una pizarra que muestra la regla o la fórmula
   exacta y marca cada línea mientras se narra. Cuando sirve, termina con un ejemplo real de la
   pantalla. Por ejemplo: «esta alerta crítica de la veeduría salió porque su riesgo de conflicto
   se valoró en 75».

Al final, una tarjeta indica qué video conviene ver después.

### GOVStake 360 (13 videos, `FrontendGovstacke/public/tutoriales/`)

| Video | Sección | Duración | Paso a paso | A fondo (preguntas) |
|---|---|---|---|---|
| `govstake-dashboard` | Ingreso y Dashboard | 8:42 | Acceso, «Qué atender hoy», indicadores, Mitchell, semáforo, mapa, informe PDF | Cadena de datos completa · reglas de «Qué atender hoy» · fórmula del semáforo · índice de relacionamiento, señales inusuales, voz ciudadana, AgentGD |
| `govstake-fundamentos` | Fundamentos | 4:31 | Etapas, modelo SLX, calculadora de relevancia | Escala de 4 niveles, traducción 0–100, pesos 13/30 · 10/30 · 7/30, rangos, ponderación propia |
| `govstake-actores` | Actores | 5:02 | El administrador **valora** a la Presidencia; historial | Origen de cada actor (registro o sincronización) y quién califica · a dónde va cada variable |
| `govstake-matriz` | Matriz y Mapa | 4:27 | Prioridades, cobertura, mapa y cuadrantes | Fórmula del índice de priorización con ejemplo · cómo se ubica cada burbuja |
| `govstake-mitchell` | Mitchell | 4:49 | Tipos, código PLU, relevancia, liderazgo, sincronización | Cómo se decide el tipo · reglas de la expresión de liderazgo y su % de confianza |
| `govstake-compromisos` | Compromisos | 4:30 | Filtros y vencidos; el administrador crea uno | Cuándo queda vencido y qué avisos genera · cómo aprende el modelo de cumplimiento |
| `govstake-relacionamientos` | Relacionamiento | 3:20 | Bitácora; el administrador registra una mesa técnica | Qué cambia en la plataforma al registrar una interacción |
| `govstake-alertas` | Alertas | 4:44 | Niveles, «Revisar ahora», marcar como leída | Qué valor dispara cada alerta · **alertas por cambio** entre valoraciones (posición, riesgo, clasificación) · quién las genera y cuándo, con tres ejemplos reales (uno, «de 55 a 32») |
| `govstake-protocolo` | Protocolo | 3:09 | Protocolo base y ajustes de la veeduría | De dónde sale el protocolo y qué valor produce cada ajuste |
| `govstake-reportes` | Reportes | 3:11 | Resumen, recomendaciones, descargas | Qué regla produce cada recomendación |
| `govstake-evaluar` | Evaluar actores | 4:37 | El cuestionario completo hasta guardarlo | Origen del instrumento, estilo de liderazgo, ramas, a dónde van las calificaciones |
| `govstake-resultados` | Resultados de la evaluación | 3:04 | Promedios anónimos, ramas, «Mis encuestas» | Cómo se calculan los promedios, la clasificación y la relevancia, con el ejemplo de la Presidencia |
| `govstake-validacion` | Validar la plataforma | 4:00 | Perfil, las 18 afirmaciones, consentimiento, envío y resultados | Cómo se calculan los puntajes (criterios 0–100 y SUS) · quién ve las respuestas y para qué sirven |

### Interoperabilidad X-Road (7 videos, `FrontendInteroperabilidad/public/tutoriales/`)

| Video | Sección | Duración | Paso a paso | A fondo (preguntas) |
|---|---|---|---|---|
| `interop-dashboard` | Ingreso y Dashboard | 4:38 | Acceso, indicadores, sector, red, ruta de integración, PDF con evidencias oficiales | De dónde sale cada indicador (tasa = conectadas ÷ total) · red, ruta de integración (sin fechas estimadas) y reporte (se arma al pulsar el botón, con las evidencias oficiales) |
| `interop-entidades` | Entidades | 3:29 | Fichas, búsqueda, filtros; el administrador registra una entidad | De dónde sale cada entidad y quién la actualiza · qué se recalcula solo |
| `interop-matriz` | Matriz de servicios | 2:11 | Protocolos y filtros | De dónde sale cada servicio y cómo alimenta la madurez |
| `interop-mapa` | Mapa interactivo | 2:02 | Contadores, colores, «Rastrear entidad» | De dónde salen la ubicación y el color de cada marcador |
| `interop-evaluacion` | Evaluación de madurez | 5:36 | Puntaje (no oficial), dominios, evidencias oficiales con «Ver registro oficial», criterios con respaldo oficial, historial | Pesos de cada criterio en los 4 dominios y niveles · quién evalúa · de dónde salen las evidencias (FURAG, ITA, datos.gov.co), actualización diaria y lo que no dicen |
| `interop-reportes` | Reportes | 2:36 | Descargas en Excel y brechas | Cómo se generan los Excel, su clasificación A–D y el análisis de brechas |
| `interop-analisis-ia` | Análisis IA | 4:07 | Proyección, modelo, hallazgos, candidatas, simulador | Cómo aprende el modelo y de dónde sale cada % · proyección y acciones |

En total suman unos 76 minutos y pesan 81 MB (57 MB los de GOVStake y 24 MB los de
Interoperabilidad). Están a 1280 × 720 en MP4 (H.264 con audio AAC), un formato que se
reproduce en cualquier navegador.

### Botón «¿Preguntas?» (las dos plataformas)

Abajo a la derecha de cada página, encima de la burbuja del asistente, está el botón
**«¿Preguntas?»**. Abre un panel con las 35 preguntas a fondo (23 de GOVStake y 12 de
Interoperabilidad), agrupadas por sección. Primero aparecen las de la sección donde está la
persona, y un buscador filtra por palabra («alertas», «semáforo», «quién califica»…). Cada
pregunta se despliega con:

- **La respuesta escrita:** las mismas líneas de la pizarra, con las fórmulas resaltadas.
- **«Ver la respuesta en video»:** reproduce solo el tramo del video tutorial que responde esa
  pregunta y se detiene al terminar.

Los tiempos de cada tramo no se escriben a mano. El grabador anota en qué segundo empieza y
termina cada respuesta, y `exportar_preguntas.py` genera `public/tutoriales/preguntas.json`. Así,
si se vuelve a grabar un video, los tramos se actualizan solos. Lo ven tanto el usuario como el
administrador, porque solo explica, no modifica nada.

## 3. Cómo se grabaron

- **Datos.** Los videos se grabaron en una **copia local con datos de ejemplo**, nunca en producción.
  En GOVStake se usaron actores de Tunja y Boyacá, tres entidades sincronizadas sin valorar,
  compromisos e interacciones. En Interoperabilidad, el catálogo de 124 entidades y sus servicios
  del script de siembra. Por eso las cifras de los videos pueden diferir de las de producción.
  Las cuentas que aparecen son las de demostración.
- **Herramientas** (en `PAE 2026/herramientas/tutoriales/`):
  - Playwright graba el navegador.
  - edge-tts genera la voz neuronal `es-CO-SalomeNeural`.
  - ffmpeg mezcla la voz con el video.
  - Cada guion es código: si una pantalla cambia, el video se vuelve a generar con un comando.
    El `README.md` de esa carpeta explica cómo.

## 4. Auditoría de cada video

Cada video se auditó de dos formas.

**1. Automática, durante la grabación.** Cada paso narrado exige que ciertos textos estén
visibles en pantalla en ese momento (por ejemplo, «Variables de análisis» cuando se dice que se
abre la valoración). Si un clic falla o un texto no aparece, la grabación queda marcada con
error. Después se revisan:

- la duración;
- que haya pista de video y de audio;
- el volumen de la voz.

**2. A ojo.** Para cada video se generó una hoja con un cuadro por cada paso narrado, y se
comprobó que lo que dice la voz coincide con lo que se ve.

En la primera pasada, la auditoría encontró y permitió corregir estos problemas:

| Problema encontrado | Corrección |
|---|---|
| El backend de prueba volvía a sembrar los actores de ejemplo al reiniciar y salían duplicados (23 en vez de 13) | Limpieza automática tras cada reinicio (`limpiar_gs.py`) |
| Botones con otro nombre («Nuevo compromiso», «Nuevo registro») y filtros de Entidades ocultos tras «Filtros» | Selectores corregidos en los guiones |
| Burbujas con animación de pulso que el grabador no podía «estabilizar» | Desplazamiento y clic tolerantes a animaciones |
| Elementos duplicados ocultos (menú móvil) que tapaban la verificación | Solo se buscan elementos visibles |
| En Interoperabilidad la ruta del Dashboard es `/dashboard`, no `/` | La guía responde en las dos rutas |
| Las opciones de entidades de Evaluación están en mayúsculas | Selección por texto sin importar mayúsculas |
| Saltos de página porque se editaba código mientras se grababa | Grabación final sin tocar archivos |
| Fechas en formato estadounidense en los formularios | Navegador de grabación en español de Colombia |
| Al escribir la Parte 2 contra el código se vio que el video y la guía de Relacionamiento decían que las interacciones alimentan el «índice de relacionamiento»; ese índice sale solo de la valoración | Corregidos el video y la guía: las interacciones alimentan el tiempo sin contacto (semáforo, «Qué atender hoy», señales) |
| En Entidades la narración decía que al registrar una entidad se le asignan servicios, pero en pantalla salían 0 (solo se asignan si queda conectada) | Narración corregida y video regrabado |
| (27 dic. 2026) La ruta de integración del Dashboard de Interoperabilidad mostraba fechas fijas ya vencidas (T2–T4 2026), y la madurez promedio contaba dos veces a las entidades reevaluadas e ignoraba el filtro por sector | Madurez corregida (última evaluación de cada entidad). Las fechas estimadas y la «justificación técnica» se **quitaron**: salían de una regla y de un nivel de madurez sin fuente oficial. La tabla muestra solo el estado registrado y las notas del administrador. Video `interop-dashboard` regrabado |
| (27 dic. 2026) Las alertas por **cambio** de posición, riesgo y clasificación eran un requisito del PAE sin implementar, y faltaba la validación del prototipo | Código nuevo y videos `govstake-alertas` (regrabado) y `govstake-validacion` (nuevo); `govstake-evaluar` y `govstake-resultados` regrabados para enlazar con la validación |
| (27 dic. 2026) La evaluación de madurez no mostraba ninguna evidencia oficial de cada entidad | Conexión a FURAG, ITA (portal de transparencia) y datos.gov.co, con actualización diaria (`FUENTES_OFICIALES_INTEROPERABILIDAD.md`). Videos `interop-evaluacion` (con pizarra nueva «¿De dónde salen las evidencias oficiales?») e `interop-dashboard` regrabados |

**Resultado de la grabación final:** los 20 videos tienen video y audio y pasaron todas las
verificaciones automáticas, sin errores ni textos faltantes. El volumen medio está entre −21,6 y
−22,8 dB, sin saturación. También se revisaron a ojo. En la Parte 2 se comprobó, además, que cada
cifra narrada coincide con el código y con lo que muestra la pantalla. Por ejemplo, la Alcaldía de
Tunja aparece con código 332, relevancia 2,77 y «Delegación», como lo calcula la pizarra.

Además, se comprobó en el navegador que el botón «Ver video tutorial» reproduce el video en las
dos plataformas, y hay pruebas automáticas que lo verifican:

- `FrontendGovstacke/src/test/guias.test.js` comprueba que cada opción del menú tiene su guía
  completa y su video.
- `FrontendInteroperabilidad/src/test/guias.test.js` hace lo mismo para Interoperabilidad.
- En las dos plataformas, los enlaces de «siguiente paso» llevan a secciones con guía y cada
  archivo de video existe.
- `src/test/preguntas.test.js`, en las dos plataformas, comprueba que cada video tiene al menos una
  pregunta con su tramo y que los tramos no se cruzan.
- En el navegador se comprobó que cada respuesta arranca en su tramo y se detiene al terminar, en
  modo oscuro y claro.

## 5. Archivos

| Archivo | Qué es |
|---|---|
| `FrontendGovstacke/src/constants/guias.js` | Textos de las 12 guías de GOVStake y el video de cada una |
| `FrontendGovstacke/src/components/common/GuiaSeccion.jsx` | La tarjeta con el reproductor (se monta en `Layout.jsx`) |
| `FrontendInteroperabilidad/src/constants/guias.js` | Textos de las 7 guías de Interoperabilidad |
| `FrontendInteroperabilidad/src/components/common/GuiaSeccion.jsx` | La tarjeta con el reproductor (se monta en `Layout.jsx`) |
| `*/src/components/common/PreguntasPanel.jsx` | El botón «¿Preguntas?» y su panel (se monta en `Layout.jsx`) |
| `*/public/tutoriales/preguntas.json` | Las preguntas, sus respuestas y el tramo de video de cada una (lo genera `exportar_preguntas.py`) |
| `*/public/tutoriales/*.mp4` | Los videos. Van como archivos normales, no por Git LFS, porque Vercel no descarga LFS (ver `PAE 2026/.gitattributes`) |
| `PAE 2026/herramientas/tutoriales/` | Grabador, guiones, auditoría, preparación de datos y `huellas.py` (aviso de videos desactualizados) |

## 6. Cómo saber si un video quedó desactualizado

Los videos no se actualizan solos. Para que no queden viejos sin que nadie lo note,
`PAE 2026/herramientas/tutoriales/huellas.py` sabe qué pantalla y qué reglas del backend
explica cada video, y `huellas.json` guarda cómo estaban esos archivos al grabarlo.

Con cada push, el workflow «Pruebas» de GitHub (tarea «Videos tutoriales al día») muestra
una advertencia por cada video cuya pantalla o regla cambió, con el nombre del video que hay
que regrabar. No bloquea el despliegue. Tras regrabar, se ejecuta
`python huellas.py registrar <video>` y el aviso desaparece.

## 7. Limitaciones

- Las cifras de los videos vienen de la copia de ejemplo; en producción los números son otros.
- Si cambia una pantalla, el video correspondiente queda desactualizado hasta que se vuelva a
  grabar con el script. El aviso automático de la sección 6 indica cuál.
- La voz es sintética (neuronal). Los subtítulos están incrustados en la imagen: no se pueden
  desactivar.
