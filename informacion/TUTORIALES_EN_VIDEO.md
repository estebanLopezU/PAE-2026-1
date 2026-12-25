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
sin sonido. Al final, una tarjeta indica qué video conviene ver después.

### GOVStake 360 (12 videos, `FrontendGovstacke/public/tutoriales/`)

| Video | Sección | Duración | Qué muestra |
|---|---|---|---|
| `govstake-dashboard` | Ingreso y Dashboard | 3:50 | Tipos de acceso, ingreso como usuario, «Qué atender hoy», ciclo de gestión, indicadores, Mitchell, semáforo de riesgo, mapa, informe PDF |
| `govstake-fundamentos` | Fundamentos | 2:16 | Etapas, modelo SLX, calculadora de relevancia (pesos 43,3 % / 33,3 % / 23,3 %) |
| `govstake-actores` | Actores | 3:02 | Entidad sincronizada «sin valoración del líder»; el administrador **valora** a la Presidencia de la República; historial |
| `govstake-matriz` | Matriz y Mapa | 2:41 | Índice de priorización y niveles, cobertura de evaluación, mapa poder × interés y sus cuadrantes |
| `govstake-mitchell` | Mitchell | 2:10 | Tipos de stakeholder, código PLU, relevancia, expresión de liderazgo, sincronización con X-Road |
| `govstake-compromisos` | Compromisos | 2:06 | Filtros y vencidos; el administrador crea un compromiso |
| `govstake-relacionamientos` | Relacionamiento | 1:45 | Bitácora y filtro por actor; el administrador registra una mesa técnica |
| `govstake-alertas` | Alertas | 1:42 | Niveles y reglas, «Revisar ahora», marcar como leída |
| `govstake-protocolo` | Protocolo | 1:36 | Protocolo base por tipo y ajustes según la valoración |
| `govstake-reportes` | Reportes | 1:48 | Resumen ejecutivo, recomendaciones, reporte por actor, descargas |
| `govstake-evaluar` | Evaluar actores | 3:32 | El cuestionario completo, de los datos personales a la confirmación «¿seguro de guardar?» |
| `govstake-resultados` | Resultados de la evaluación | 1:50 | Promedios anónimos, detalle por rama, «Mis encuestas», refresco cada 5 minutos |

### Interoperabilidad X-Road (7 videos, `FrontendInteroperabilidad/public/tutoriales/`)

| Video | Sección | Duración | Qué muestra |
|---|---|---|---|
| `interop-dashboard` | Ingreso y Dashboard | 2:36 | Tipos de acceso, indicadores, filtro por sector, red de interconexión, ruta de integración, reporte PDF |
| `interop-entidades` | Entidades | 2:10 | Fichas, búsqueda, servicios de una entidad, filtros; el administrador registra una entidad |
| `interop-matriz` | Matriz de servicios | 1:16 | Protocolos REST, SOAP y X-Road; filtros por protocolo y categoría |
| `interop-mapa` | Mapa interactivo | 1:25 | Contadores, colores por estado, «Rastrear entidad», nodos en radar |
| `interop-evaluacion` | Evaluación de madurez | 1:31 | Puntaje global y nivel, cuatro dominios del MinTIC, matriz de criterios, historial |
| `interop-reportes` | Reportes | 1:19 | Tres descargas en Excel y análisis de brechas |
| `interop-analisis-ia` | Análisis IA | 2:18 | Proyección a 12 meses, cómo se entrenó el modelo, hallazgos, entidades más cerca de conectarse, simulador de acciones y seguimiento |

En total suman unos 41 minutos y pesan 48 MB (33 MB los de GOVStake y 15 MB los de
Interoperabilidad). Están a 1280 × 720 en MP4 (H.264 con audio AAC), un formato que se
reproduce en cualquier navegador.

## 3. Cómo se grabaron

- **Datos.** Los videos se grabaron en una **copia local con datos de ejemplo**, nunca en producción.
  En GOVStake se usaron actores de Tunja y Boyacá, tres entidades sincronizadas sin valorar,
  compromisos e interacciones. En Interoperabilidad, el catálogo de 124 entidades y 268 servicios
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

**Resultado de la grabación final:** los 19 videos tienen video y audio y pasaron todas las
verificaciones automáticas, sin errores ni textos faltantes. El volumen medio está entre −21,5 y
−22,9 dB, sin saturación. También se revisaron a ojo.

Además, se comprobó en el navegador que el botón «Ver video tutorial» reproduce el video en las
dos plataformas, y hay pruebas automáticas que lo verifican:

- `FrontendGovstacke/src/test/guias.test.js` comprueba que cada opción del menú tiene su guía
  completa y su video.
- `FrontendInteroperabilidad/src/test/guias.test.js` hace lo mismo para Interoperabilidad.
- En las dos plataformas, los enlaces de «siguiente paso» llevan a secciones con guía y cada
  archivo de video existe.

## 5. Archivos

| Archivo | Qué es |
|---|---|
| `FrontendGovstacke/src/constants/guias.js` | Textos de las 12 guías de GOVStake y el video de cada una |
| `FrontendGovstacke/src/components/common/GuiaSeccion.jsx` | La tarjeta con el reproductor (se monta en `Layout.jsx`) |
| `FrontendInteroperabilidad/src/constants/guias.js` | Textos de las 7 guías de Interoperabilidad |
| `FrontendInteroperabilidad/src/components/common/GuiaSeccion.jsx` | La tarjeta con el reproductor (se monta en `Layout.jsx`) |
| `*/public/tutoriales/*.mp4` | Los videos. Van como archivos normales, no por Git LFS, porque Vercel no descarga LFS (ver `PAE 2026/.gitattributes`) |
| `PAE 2026/herramientas/tutoriales/` | Grabador, guiones, auditoría y preparación de datos |

## 6. Limitaciones

- Las cifras de los videos vienen de la copia de ejemplo; en producción los números son otros.
- Si cambia una pantalla, el video correspondiente queda desactualizado hasta que se vuelva a
  grabar con el script.
- La voz es sintética (neuronal). Los subtítulos están incrustados en la imagen: no se pueden
  desactivar.
