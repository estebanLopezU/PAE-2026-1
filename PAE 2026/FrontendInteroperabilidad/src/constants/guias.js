/**
 * Guía de cada sección de la plataforma de Interoperabilidad X-Road: se muestra
 * al entrar a la página. Responde qué hace la sección, con qué datos se arma,
 * qué se necesita antes, cómo se usa y qué puede hacer cada rol. Cada guía
 * tiene además un video tutorial narrado (public/tutoriales/<video>.mp4).
 */

export const GUIAS = {
  '/dashboard': {
    titulo: 'Dashboard',
    video: 'interop-dashboard',
    que: 'Es el centro de mando: muestra en una pantalla cómo va la conexión de las entidades públicas a X-Road, el sistema de intercambio de datos del Estado colombiano.',
    conforma: [
      'Indicadores: total de entidades, conectadas a X-Road, pendientes (en plan de vinculación), tasa de conexión, servicios activos y madurez promedio.',
      'Bajo cada indicador, su fuente; y el «Contexto oficial»: cuántas entidades usan X-Road en el país según MinTIC, con enlace a cada documento.',
      'Flujo por sector: cuántas entidades conectadas y pendientes tiene cada sector.',
      'Red de interconexión X-Road: el grafo de qué entidades intercambian datos entre sí (vista de red, mapa, 3D y recorrido guiado).',
      'Ruta de integración: las entidades marcadas como pendientes de vinculación en la plataforma, con la nota de avance que registre el administrador (no se estiman fechas: no hay fuente oficial).',
    ],
    antes: 'Nada: se arma con el catálogo de entidades, servicios y evaluaciones de madurez que ya tiene la plataforma.',
    pasos: [
      'Filtra por sector para ver solo su situación.',
      'Haz clic en una entidad o un sector de la red para ver sus conexiones.',
      'Usa «Exportar reporte plataforma» para descargar el informe completo en PDF.',
    ],
    usuario: 'Ve todo el tablero y descarga el informe en PDF.',
    admin: 'Lo mismo.',
    siguiente: { ruta: '/entidades', texto: 'Ir a Entidades' },
  },
  '/entidades': {
    titulo: 'Entidades',
    video: 'interop-entidades',
    que: 'Es el directorio de las entidades públicas del ecosistema: ministerios, alcaldías, gobernaciones, universidades, superintendencias…',
    conforma: [
      'Ficha de cada entidad: nombre, sigla, NIT, departamento, sector, nivel de madurez y número de servicios.',
      'Estado en X-Road: conectada, en proceso de vinculación o sin conexión.',
      'Los servicios que expone cada entidad.',
    ],
    antes: 'Nada. Estas entidades son las mismas que GOVStake 360 sincroniza como actores cada 24 horas.',
    pasos: [
      'Busca por nombre, sigla o NIT, o filtra por sector y estado de conexión.',
      'Pulsa el ícono de servicios de una tarjeta para ver qué servicios ofrece.',
      'Avanza entre páginas con los números de abajo.',
    ],
    usuario: 'Consulta el directorio y los servicios.',
    admin: 'Además registra entidades nuevas con «Registrar nodo»; la plataforma les estima la madurez y les asigna servicios.',
    siguiente: { ruta: '/matriz', texto: 'Ver la Matriz de servicios' },
  },
  '/matriz': {
    titulo: 'Matriz de servicios',
    video: 'interop-matriz',
    que: 'Es el catálogo de los servicios de intercambio de datos: qué entidad ofrece cada servicio, de qué tipo es y por qué protocolo funciona.',
    conforma: [
      'Contadores por protocolo: REST, SOAP y X-Road.',
      'Tabla de servicios: nombre, entidad proveedora, categoría (consulta, validación, trámite, autenticación…), protocolo y estado operativo.',
    ],
    antes: 'Nada: los servicios ya están registrados para cada entidad.',
    pasos: [
      'Filtra por protocolo o por categoría.',
      'Usa «Restablecer filtros» para volver a ver todo.',
    ],
    usuario: 'Consulta el catálogo.',
    admin: 'Lo mismo.',
    siguiente: { ruta: '/mapa', texto: 'Ver el Mapa' },
  },
  '/mapa': {
    titulo: 'Mapa interactivo',
    video: 'interop-mapa',
    que: 'Ubica en el mapa de Colombia la sede de cada entidad, con un color según su estado de conexión a X-Road, y sus servicios de intercambio a su alrededor.',
    conforma: [
      'Contadores: entidades, conectadas, en proceso y no conectadas, según el estado registrado.',
      'Mapa con grupos de entidades cercanas (el número dice cuántas son y el anillo, sus estados); al acercar se separan.',
      'Ficha de la entidad elegida: ubicación oficial, estado y verificación, sector, madurez y servicios, que se dibujan como rombos morados a su alrededor.',
      'Lista de entidades del mapa y, aparte, las que aún no tienen ubicación.',
    ],
    antes: 'Nada: usa la ubicación oficial de cada entidad (Directorio del MinTIC), que se actualiza sola cada día.',
    pasos: [
      'Busca una entidad, sigla o municipio, o filtra por sector y estado.',
      'Haz clic en un grupo para acercar, o en una entidad del mapa o de la lista para abrir su ficha.',
      'Usa «Ver como lista» para ver todas en tarjetas y «Ver en el mapa» para volver a ubicarlas.',
    ],
    usuario: 'Consulta el mapa.',
    admin: 'Lo mismo.',
    siguiente: { ruta: '/evaluacion', texto: 'Ver la Evaluación de madurez' },
  },
  '/evaluacion': {
    titulo: 'Evaluación de madurez',
    video: 'interop-evaluacion',
    que: 'Muestra qué tan preparada está cada entidad para interoperar, según el Marco de Interoperabilidad del MinTIC.',
    conforma: [
      'Puntaje global de 0 a 100 y nivel: inicial, básico, intermedio o avanzado.',
      'Los cuatro dominios del marco: legal, organizacional, semántico y técnico.',
      'Evidencias oficiales: el puntaje de la entidad en el FURAG (Función Pública), su ITA de transparencia (Procuraduría) y sus datasets en datos.gov.co, cada uno con el enlace al registro original. Se actualizan solas cada día.',
      'Matriz de criterios: cada criterio con su valor, su porcentaje, su interpretación y su respaldo oficial («Con evidencia oficial» o «Sin evidencia oficial»).',
      'Registro histórico de evaluaciones de todas las entidades.',
    ],
    antes: 'Elegir una entidad. Si no tiene evaluación registrada, aparece «Protocolo de evaluación pendiente». El puntaje global es el registrado en la plataforma, no una calificación oficial: para eso están las evidencias oficiales.',
    pasos: [
      'Elige la entidad en «Entidad en análisis».',
      'Revisa las evidencias oficiales y abre «Ver registro oficial» para comprobar cada dato en la fuente.',
      'En la matriz de criterios, mira cuáles tienen respaldo oficial y cuáles no.',
      'Baja al registro histórico para comparar con otras entidades.',
    ],
    usuario: 'Consulta las evaluaciones y las evidencias oficiales, y abre los enlaces a las fuentes.',
    admin: 'Lo mismo, y puede pulsar «Actualizar ahora» para consultar las fuentes oficiales sin esperar la actualización diaria; en Análisis IA puede unificar la escala de madurez con la estimación automática.',
    siguiente: { ruta: '/reportes', texto: 'Ir a Reportes' },
  },
  '/reportes': {
    titulo: 'Reportes',
    video: 'interop-reportes',
    que: 'Descarga los datos del ecosistema en archivos de Excel (.xlsx) y resume las brechas más comunes.',
    conforma: [
      'Tres descargas: registro de entidades, matriz de servicios y métricas de madurez (MinTIC).',
      'Análisis de brechas: las acciones que más entidades tienen pendientes y a cuántas afecta cada una.',
    ],
    antes: 'Nada: los reportes se generan en el momento con los datos actuales.',
    pasos: [
      'Pulsa «Descargar» en el reporte que necesites.',
      'Revisa las brechas para priorizar el acompañamiento.',
    ],
    usuario: 'Descarga los reportes.',
    admin: 'Lo mismo.',
    siguiente: { ruta: '/analisis-ia', texto: 'Ir a Análisis IA' },
  },
  '/analisis-ia': {
    titulo: 'Análisis IA',
    video: 'interop-analisis-ia',
    que: 'Un modelo aprende de las entidades ya conectadas para estimar cuáles están más cerca de conectarse y qué debe hacer cada una para avanzar.',
    conforma: [
      'Situación hoy y proyección a 12 meses (escenarios conservador, probable y optimista).',
      'Cómo se entrenó el modelo: porcentaje de aciertos en entidades que no vio, algoritmo y en qué datos se fija.',
      'Niveles de madurez y hallazgos explicados en palabras.',
      'Las entidades más cerca de conectarse y, por entidad, por qué tiene ese porcentaje y qué hacer en orden de impacto.',
    ],
    antes: 'Nada: el modelo se entrena solo con los datos registrados. Las cifras son estimaciones y requieren revisión humana.',
    pasos: [
      'Lee la proyección y los hallazgos.',
      'En «Las más cerca de conectarse» toca una entidad, o elígela en «Análisis por entidad».',
      'Revisa las acciones recomendadas y marca cuáles piensa cumplir para simular su nueva madurez.',
    ],
    usuario: 'Consulta el análisis y simula acciones.',
    admin: 'Además reentrena el modelo, unifica la escala de madurez y registra el seguimiento de cada acción (pendiente, en curso o cumplida).',
    siguiente: { ruta: '/dashboard', texto: 'Volver al Dashboard' },
  },
}

export function guiaDe(pathname) {
  // «/» es el inicio: con sesión abierta lleva al Dashboard.
  const ruta = (pathname || '').replace(/(.)\/+$/, '$1') || '/'
  return GUIAS[ruta === '/' ? '/dashboard' : ruta] || null
}
