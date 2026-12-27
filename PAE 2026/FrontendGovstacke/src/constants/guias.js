/**
 * Guía de cada sección de GOVStake 360: se muestra al entrar a la página para
 * que nadie se pierda. Cada guía responde:
 *  - que:      qué hace la sección, en una o dos frases.
 *  - conforma: con qué datos se arma.
 *  - antes:    qué tiene que existir antes para que la sección muestre algo.
 *  - pasos:    cómo se usa.
 *  - usuario / admin: qué puede hacer cada rol.
 *  - siguiente: a qué sección conviene ir después.
 *  - video:    video tutorial narrado (public/tutoriales/<video>.mp4).
 *
 * La palabra clave en casi todas es «valoración»: el administrador califica a
 * cada actor en Actores → «Valorar» (poder, legitimidad, urgencia, interés,
 * influencia, riesgo de conflicto…). Sin valoración, un actor existe pero no
 * entra a la matriz, al mapa, a Mitchell ni a los reportes.
 */

const VALORACION =
  'Que el administrador haya valorado a los actores en Actores → «Valorar». Las entidades que llegan de Interoperabilidad X-Road entran sin valorar: aparecen como «Sin valoración» o «Monitoreo» hasta que alguien las califique.'

export const GUIAS = {
  '/dashboard': {
    titulo: 'Dashboard',
    video: 'govstake-dashboard',
    que: 'Es la vista general: resume en una sola pantalla cómo está la gestión de todos los grupos de interés y qué conviene atender primero.',
    conforma: [
      'Contadores: actores registrados, stakeholders definitivos, interacciones, compromisos pendientes y alertas sin leer.',
      '«Qué atender hoy»: bandeja con compromisos por vencer, alertas y actores sin contacto, ordenada por prioridad; la IA puede sugerir cómo atender cada caso.',
      'Ciclo de gestión: Caracterizar (registrar) → Priorizar (valorar) → Relacionar (interacciones) → Auditar (compromisos y alertas).',
      'Gráficas: índice de relacionamiento, clasificación Mitchell, mapa poder × interés, top 5 de priorización, riesgo de conflicto, actores por departamento, pulso de los últimos 30 días y percepción ciudadana.',
    ],
    antes: `${VALORACION} Las gráficas de compromisos e interacciones se llenan cuando se registran en sus secciones.`,
    pasos: [
      'Mira primero «Qué atender hoy»: ahí está lo urgente.',
      'Haz clic en un paso del ciclo o en una tarjeta para ir a la sección correspondiente.',
      'Usa «Informe ejecutivo» para obtener una versión imprimible (PDF).',
    ],
    usuario: 'Ve todo el tablero y puede descargar el informe.',
    admin: 'Además ve los atajos para registrar compromisos e interacciones cuando aún no hay.',
    siguiente: { ruta: '/actores', texto: 'Ir a Actores' },
  },
  '/modelo': {
    titulo: 'Fundamentos',
    video: 'govstake-fundamentos',
    que: 'Explica la teoría en la que se basa GOVStake 360: el modelo de Mitchell (poder, legitimidad y urgencia) y el doctorado «Liderazgo y grupos de interés» de la Universidad Nacional.',
    conforma: [
      'La escala de cuatro niveles (nula, baja, media, alta) y los 64 casos posibles (código PLU).',
      'La ponderación de los atributos, los rangos de relevancia y las expresiones de liderazgo (autocracia, consulta, decisión conjunta, delegación).',
      'La metodología en cinco etapas y el modelo SLX.',
    ],
    antes: 'Nada: es una sección de consulta, siempre está completa.',
    pasos: [
      'Léela antes de valorar actores para entender qué significa cada calificación.',
      'Usa el simulador de ponderación para ver cómo cambian los pesos.',
    ],
    usuario: 'Consulta toda la teoría.',
    admin: 'Lo mismo; le sirve como referencia al valorar.',
    siguiente: { ruta: '/actores', texto: 'Ir a Actores' },
  },
  '/actores': {
    titulo: 'Actores',
    video: 'govstake-actores',
    que: 'Es el registro de todos los grupos de interés (entidades, organizaciones, veedurías, medios, ciudadanía…) y el lugar donde se valoran. Todo lo demás de la plataforma sale de aquí.',
    conforma: [
      'Actores creados a mano y entidades públicas sincronizadas desde Interoperabilidad X-Road.',
      'Ficha de cada actor: tipo, institución, ubicación, contacto.',
      'Variables de análisis: poder, legitimidad, urgencia y frecuencia de intentos de influencia (escala nula-baja-media-alta), más interés, influencia, posición, riesgo de conflicto, participación y otras.',
      'Historial de cada actor: sus valoraciones, interacciones y compromisos en el tiempo.',
    ],
    antes: 'Nada para ver la lista. Para que el actor aparezca en Matriz, Mitchell y Reportes hay que valorarlo.',
    pasos: [
      'Busca o filtra por tipo de actor.',
      'Pulsa «Valorar» (o «Ver variables») para ver o editar sus calificaciones.',
      'Pulsa el reloj para ver su historial.',
    ],
    usuario: 'Ve la lista, las variables y el historial (solo lectura).',
    admin: 'Crea y elimina actores y registra la valoración; al guardarla se recalculan la matriz, Mitchell y las alertas.',
    siguiente: { ruta: '/matriz', texto: 'Ver la Matriz y Mapa' },
  },
  '/matriz': {
    titulo: 'Matriz y Mapa',
    video: 'govstake-matriz',
    que: 'Ordena a los actores según cuánto conviene atenderlos. Muestra dónde se concentran el poder, la legitimidad y la influencia de la red.',
    conforma: [
      'Índice de priorización (0 a 100): promedio de poder, legitimidad, influencia e interés del actor.',
      'Niveles: Alta (75 o más, gestión inmediata), Media (50 a 74, seguimiento cercano), Baja (25 a 49, vigilancia periódica) y Monitoreo (menos de 25 o sin valorar).',
      'Mapa dinámico de burbujas: cada burbuja es un actor; su posición y su tamaño dependen de sus variables.',
      'Composición por prioridad y por tipo, actores de mayor influencia, riesgo de conflicto y cobertura de evaluación.',
    ],
    antes: VALORACION,
    pasos: [
      'Pasa el cursor por una burbuja (o tócala) para ver el detalle del actor.',
      'En la tabla de la matriz, busca y ordena por índice, nombre o riesgo.',
      'Revisa «Cobertura de evaluación» para saber cuántos actores faltan por valorar.',
    ],
    usuario: 'Consulta la matriz y el mapa.',
    admin: 'Lo mismo; para mover a un actor de nivel hay que cambiar su valoración en Actores.',
    siguiente: { ruta: '/mitchell', texto: 'Ver la clasificación Mitchell' },
  },
  '/mitchell': {
    titulo: 'Mitchell',
    video: 'govstake-mitchell',
    que: 'Clasifica a cada actor según los tres atributos de Mitchell: poder, legitimidad y urgencia. De ahí sale qué tan relevante es y qué estilo de liderazgo conviene usar con él.',
    conforma: [
      'Tipo de stakeholder: Definitivo (los tres atributos), Expectante (dos: dominante, peligroso o dependiente), Latente (uno: inactivo, discrecional o demandante) o No relevante.',
      'Código PLU (por ejemplo 323), relevancia ponderada de 0 a 3 y su rango (nula a alta).',
      'Expresión de liderazgo sugerida, según la relevancia y la frecuencia de intentos de influencia.',
      'Estado de la sincronización con el catálogo de entidades públicas de X-Road.',
    ],
    antes: `${VALORACION} Un actor sin valorar aparece como «Sin valoración» y no recibe recomendación, para no inventar una percepción que nadie registró.`,
    pasos: [
      'Filtra por tipo de stakeholder para ver, por ejemplo, solo los definitivos.',
      'Lee la expresión sugerida de cada actor: es una recomendación y el líder puede cambiarla.',
    ],
    usuario: 'Consulta la clasificación.',
    admin: 'Además puede forzar la sincronización con X-Road (se hace sola cada 24 horas).',
    siguiente: { ruta: '/protocolo', texto: 'Ver el Protocolo de participación' },
  },
  '/compromisos': {
    titulo: 'Compromisos',
    video: 'govstake-compromisos',
    que: 'Lleva la cuenta de lo que la entidad acordó con cada actor, con su fecha límite y su estado, para que nada se quede sin cumplir.',
    conforma: [
      'Cada compromiso: actor, qué se acordó, fecha, fecha límite, prioridad y estado (pendiente, en progreso, cumplido o cancelado). Si pasa la fecha límite sin cumplirse, se marca como vencido.',
      'Los compromisos vencidos o por vencer generan alertas y aparecen en «Qué atender hoy» del Dashboard.',
    ],
    antes: 'Que existan actores. No hace falta valorarlos para registrar compromisos.',
    pasos: [
      'Filtra por estado o actor para revisar lo pendiente.',
      'Cambia el estado a medida que se avanza; al cerrarlos se alimenta el modelo de aprendizaje del Dashboard.',
    ],
    usuario: 'Ve el historial de compromisos.',
    admin: 'Crea, actualiza y elimina compromisos.',
    siguiente: { ruta: '/relacionamientos', texto: 'Ir a Relacionamiento' },
  },
  '/relacionamientos': {
    titulo: 'Relacionamiento',
    video: 'govstake-relacionamientos',
    que: 'Es la bitácora de cada contacto con un actor: qué se trató, por qué canal y qué resultó.',
    conforma: [
      'Cada interacción: actor, tipo (reunión, consulta, mesa técnica, audiencia pública, oficio, correo, llamada, evento…), fecha, tema y resultado o acuerdo.',
      'Alimenta el «tiempo sin contacto» (semáforo de riesgo, «Qué atender hoy» y señales inusuales del Dashboard) y el resumen de la semana. El índice de relacionamiento no se calcula con estas interacciones, sino con la valoración del administrador.',
    ],
    antes: 'Que existan actores. No hace falta valorarlos.',
    pasos: [
      'Registra cada contacto justo después de hacerlo (si no pones fecha se usa la de hoy).',
      'Filtra por actor para ver la historia de la relación.',
    ],
    usuario: 'Ve la bitácora.',
    admin: 'Registra y elimina interacciones.',
    siguiente: { ruta: '/alertas', texto: 'Ver las Alertas' },
  },
  '/alertas': {
    titulo: 'Alertas',
    video: 'govstake-alertas',
    que: 'Avisa automáticamente qué actores requieren atención, para no tener que revisarlos uno por uno.',
    conforma: [
      'Reglas sobre la valoración: riesgo de conflicto alto (70 o más, crítica) o moderado (50 o más), posición desfavorable, baja participación, alta urgencia, alta frecuencia de intentos de influencia, y actores de mucho poder e influencia.',
      'Cambios entre una valoración y la siguiente: posición que empeora o mejora 20 puntos o más, riesgo de conflicto que sube 20 puntos o más, y cambio de clasificación de Mitchell (por ejemplo, de definitivo a expectante).',
      'Compromisos vencidos que siguen abiertos (los que están por vencer aparecen en «Qué atender hoy» del Dashboard).',
      'Niveles: crítica, advertencia e información.',
    ],
    antes: `${VALORACION} Las alertas se generan solas al guardar una valoración; el botón «Revisar ahora» evalúa de nuevo a todos los actores valorados.`,
    pasos: [
      'Atiende primero las críticas.',
      'Marca como leída cada alerta revisada (o todas a la vez).',
    ],
    usuario: 'Ve las alertas.',
    admin: 'Además usa «Revisar ahora» y marca alertas como leídas.',
    siguiente: { ruta: '/protocolo', texto: 'Ver el Protocolo de participación' },
  },
  '/protocolo': {
    titulo: 'Protocolo',
    video: 'govstake-protocolo',
    que: 'Dice cómo relacionarse con cada actor: por qué canales, con qué frecuencia y qué cuidar, según su tipo y su valoración.',
    conforma: [
      'Un protocolo base por tipo de actor (ciudadanía, veedurías, concejo, medios, universidades, entidades públicas…).',
      'Canales recomendados e indicadores de seguimiento.',
      'Ajustes según la valoración del actor (por ejemplo, más cercanía si tiene mucho poder o riesgo de conflicto).',
    ],
    antes: 'Elegir un actor. El protocolo base sale siempre; los «Ajustes según su valoración» solo aparecen si el actor está valorado.',
    pasos: [
      'Selecciona un actor en la lista.',
      'Revisa los canales y los ajustes, y úsalos al planear la siguiente interacción.',
    ],
    usuario: 'Consulta los protocolos.',
    admin: 'Lo mismo.',
    siguiente: { ruta: '/reportes', texto: 'Ir a Reportes' },
  },
  '/reportes': {
    titulo: 'Reportes',
    video: 'govstake-reportes',
    que: 'Reúne la información para tomar decisiones y la deja lista para descargar.',
    conforma: [
      'Reporte ejecutivo: totales, distribución Mitchell, prioridades, índice de relacionamiento y riesgo de conflicto.',
      'Tabla por actor con su tipo Mitchell, prioridad, índice de relacionamiento y riesgo.',
      'Descargas: resumen en texto (.txt) y tabla de actores en CSV (se abre en Excel). El informe imprimible en PDF está en el Dashboard → «Informe ejecutivo».',
    ],
    antes: `${VALORACION} Los actores sin valorar aparecen como «Sin valorar · entrará al reporte cuando tenga valoración».`,
    pasos: [
      'Revisa el resumen y la tabla.',
      'Descarga el TXT o el CSV para compartir o analizar.',
    ],
    usuario: 'Consulta y descarga los reportes.',
    admin: 'Lo mismo.',
    siguiente: { ruta: '/evaluacion', texto: 'Ir a Evaluar actores' },
  },
  '/evaluacion': {
    titulo: 'Evaluar actores',
    video: 'govstake-evaluar',
    que: 'Es el cuestionario «Liderazgo y Grupos de Interés»: cualquier persona con cuenta evalúa uno o varios actores, y la plataforma promedia lo que responden todos.',
    conforma: [
      'Paso 1: datos de quien responde (persona natural o jurídica, estudios, cargos, distancia jerárquica).',
      'Pasos 2 y 3 (opcionales): perfil del cargo y 12 situaciones de liderazgo.',
      'Paso 4: instrucciones. Paso 5: elegir actores y calificar cada una de sus ramas (poder, legitimidad, urgencia y frecuencia, de 0 a 3). Paso 6: revisar, autorizar datos y guardar.',
    ],
    antes: 'Nada: los actores no necesitan estar valorados. Cada actor ya trae sus ramas según su tipo.',
    pasos: [
      'Avanza con «Siguiente»; puedes omitir las secciones opcionales.',
      'Califica todas las ramas de cada actor que agregues.',
      'Al guardar, confirma. Podrás editar tu encuesta cuando pasen 24 horas.',
    ],
    usuario: 'Responde el cuestionario y edita o borra sus propias encuestas (junto con «Validar la plataforma», es lo único que el rol usuario puede guardar).',
    admin: 'También puede responderlo.',
    siguiente: { ruta: '/evaluacion/resultados', texto: 'Ver los resultados' },
  },
  '/evaluacion/resultados': {
    titulo: 'Resultados de la evaluación',
    video: 'govstake-resultados',
    que: 'Muestra el promedio de todas las personas que evaluaron cada actor, con su clasificación de Mitchell.',
    conforma: [
      'Promedio por actor y por rama de poder, legitimidad, urgencia y frecuencia.',
      'Clasificación (Definitivo, Expectante…), relevancia, rango y liderazgo sugerido calculados con esos promedios.',
      'Perfil del cargo y estilos de liderazgo agregados; datos demográficos anónimos desde 3 encuestas.',
      'Se actualiza solo cada 5 minutos.',
    ],
    antes: 'Que al menos una persona haya respondido el cuestionario en «Evaluar actores».',
    pasos: [
      'Abre un actor para ver el detalle de cada rama.',
      'En «Mis encuestas» ves, editas o borras las tuyas; usa «Descargar PDF» para guardar los resultados.',
    ],
    usuario: 'Ve resultados anónimos (sin nombres ni correos) y sus propias encuestas.',
    admin: 'Además ve «Respuestas de usuarios» con los datos personales de cada persona.',
    siguiente: { ruta: '/validacion', texto: 'Validar la plataforma' },
  },
  '/validacion': {
    titulo: 'Validar la plataforma',
    video: 'govstake-validacion',
    que: 'Cuestionario corto para calificar qué tan útil, clara y trazable es GOVStake 360 y cuánto aporta a la toma de decisiones: es la validación del prototipo que pide el PAE.',
    conforma: [
      'Los cuatro criterios del PAE (utilidad, claridad, trazabilidad y valor para decidir), con dos afirmaciones cada uno, de 1 (muy en desacuerdo) a 5 (muy de acuerdo).',
      'La Escala de Usabilidad del Sistema (SUS): diez afirmaciones estándar que dan un puntaje de 0 a 100; 68 es el promedio de referencia.',
      'Resultados agregados: puntaje de cada criterio (0 a 100), usabilidad y promedio por afirmación; el desglose por perfil aparece desde 3 respuestas.',
    ],
    antes: 'Nada: conviene haber recorrido antes las demás secciones para calificar con conocimiento.',
    pasos: [
      'Elige tu perfil, responde las 18 afirmaciones y autoriza el uso anónimo de tus respuestas.',
      'Envía. Puedes volver y editar tu validación cuando quieras; en «Resultados» ves el consolidado.',
    ],
    usuario: 'Responde, edita o borra su propia validación (no se pide el nombre) y ve los resultados agregados.',
    admin: 'Además ve los comentarios libres de quienes validaron.',
    siguiente: { ruta: '/dashboard', texto: 'Volver al Dashboard' },
  },
}

export function guiaDe(pathname) {
  const ruta = (pathname || '').replace(/\/+$/, '') || '/dashboard'
  return GUIAS[ruta] || null
}
