/**
 * De dónde sale cada cifra de la plataforma. Se muestra junto a los indicadores
 * y en la página «Metodología y fuentes», para que quien lea un número sepa si
 * es oficial, si lo calcula la plataforma o si falta verificarlo.
 */

/** Fuente de cada indicador del tablero. */
export const FUENTES = {
  entidades: 'Catálogo armado en el proyecto con datos públicos de cada entidad.',
  estadoXroad:
    'Estado registrado en la plataforma. Aún no se ha cruzado con la lista oficial de la Agencia Nacional Digital.',
  tasa: 'Conectadas ÷ entidades del catálogo de la plataforma; no es la cobertura nacional.',
  servicios: 'Servicios de intercambio registrados en la plataforma.',
  madurez:
    'Estimación automática con los criterios del Modelo de Madurez de MinTIC; no reemplaza el autodiagnóstico oficial.',
}

/** Cifras oficiales de contexto, con su fuente. */
export const CONTEXTO_OFICIAL = [
  {
    cifra: '130',
    texto: 'entidades usan X-Road en Colombia',
    fuente: 'MinTIC · Informe de rendición de cuentas 2025',
    url: 'https://mintic.gov.co/micrositios/rendicion-cuentas/2025/874/articles-401380_recurso_20251030.pdf',
  },
  {
    cifra: '111',
    texto: 'entidades usaban X-Road en 2023',
    fuente: 'DNP · Documento CONPES 4144',
    url: 'https://colaboracion.dnp.gov.co/CDT/Conpes/Econ%C3%B3micos/4144.pdf',
  },
  {
    cifra: '36 %',
    texto: 'de las entidades nacionales no se había beneficiado del servicio de interoperabilidad',
    fuente: 'FURAG 2022, citado en el CONPES 4144',
    url: 'https://colaboracion.dnp.gov.co/CDT/Conpes/Econ%C3%B3micos/4144.pdf',
  },
]

/** Qué tan respaldado está cada dato: se usa en la tabla de la metodología. */
export const ORIGEN_DATOS = [
  {
    dato: 'Indicadores FURAG e ITA de cada entidad',
    origen: 'Oficial',
    detalle: 'Función Pública (FURAG) y Procuraduría (ITA), consultados en datos.gov.co. Cada evidencia enlaza a su registro.',
  },
  {
    dato: 'Datos de contacto, sector y ubicación',
    origen: 'Público',
    detalle: 'Sitios web y registros públicos de cada entidad, recopilados en el proyecto.',
  },
  {
    dato: 'Estado de vinculación a X-Road',
    origen: 'Por verificar',
    detalle: 'Registrado en la plataforma; falta cruzarlo con la lista oficial de la Agencia Nacional Digital, que administra X-Road.',
  },
  {
    dato: 'Servicios de intercambio',
    origen: 'De ejemplo',
    detalle: 'Generados para la demostración. Se reemplazan por los publicados en X-Road cuando llegue el inventario de la Agencia Nacional Digital.',
  },
  {
    dato: 'Conexiones entre entidades (red)',
    origen: 'De ejemplo',
    detalle: 'Generadas para la demostración. Se reemplazan por las reales (qué entidad consume qué servicio) con el inventario de la Agencia Nacional Digital.',
  },
  {
    dato: 'Madurez por dominio y nivel',
    origen: 'Calculado',
    detalle: 'Calificación oficial del MinTIC donde exista; si no, estimación automática con los criterios y pesos del Modelo de Madurez, a partir de los datos anteriores.',
  },
  {
    dato: 'Probabilidad de conexión (Análisis IA)',
    origen: 'Calculado',
    detalle: 'Modelo que aprende de las entidades marcadas como conectadas. Es una estimación y requiere revisión humana.',
  },
]
