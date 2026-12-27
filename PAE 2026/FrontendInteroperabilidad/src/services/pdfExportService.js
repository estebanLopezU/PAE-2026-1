// Exporta el informe PDF de la plataforma: reune los datos por paginas (el API
// limita cuantos registros entrega por consulta) y delega el dibujo en informePdf.
import api, { authApi } from './api'
import { construirInforme } from './informePdf'

const TAMANO_PAGINA = 100
const MAX_PAGINAS = 100

// Trae todos los registros de un listado paginado con skip/limit.
export async function traerTodo(ruta, parametros = {}) {
  const todos = []
  for (let pagina = 0; pagina < MAX_PAGINAS; pagina += 1) {
    const { data } = await api.get(ruta, {
      params: { ...parametros, skip: pagina * TAMANO_PAGINA, limit: TAMANO_PAGINA },
    })
    const lote = Array.isArray(data) ? data : data?.items || []
    todos.push(...lote)
    const total = Array.isArray(data) ? null : data?.total
    if (lote.length < TAMANO_PAGINA || (total !== null && total !== undefined && todos.length >= total)) break
  }
  return todos
}

export async function recopilarDatos({ sector = '' } = {}) {
  const [entidades, servicios, evaluaciones, usuario, ia, fuentes] = await Promise.all([
    traerTodo('/entities/'),
    traerTodo('/services/'),
    traerTodo('/maturity/assessments'),
    authApi.me().then((r) => r.data?.user || r.data).catch(() => null),
    // El capitulo de IA es de toda la plataforma: no se incluye al filtrar por sector.
    sector ? null : api.get('/ai/panorama').then((r) => r.data).catch(() => null),
    // Evidencias oficiales (FURAG, ITA, datos.gov.co) tal como estan al pulsar el boton.
    api.get('/fuentes-oficiales/resumen').then((r) => r.data).catch(() => null),
  ])

  if (!sector) return { entidades, servicios, evaluaciones, usuario, ia, fuentes, sector: '', generadoEn: new Date().toISOString() }

  const delSector = entidades.filter((e) => e.sector_name === sector)
  const ids = new Set(delSector.map((e) => e.id))
  return {
    entidades: delSector,
    servicios: servicios.filter((s) => ids.has(s.entity_id)),
    evaluaciones: evaluaciones.filter((e) => ids.has(e.entity_id)),
    fuentes: fuentesDelSector(fuentes, ids),
    usuario,
    sector,
    generadoEn: new Date().toISOString(),
  }
}

// Recalcula la cobertura de las fuentes oficiales solo con las entidades del sector.
export function fuentesDelSector(fuentes, ids) {
  if (!fuentes) return null
  const entidades = (fuentes.entidades || []).filter((e) => ids.has(e.entity_id))
  return {
    ...fuentes,
    entidades,
    total_entidades: entidades.length,
    con_furag: entidades.filter((e) => e.furag_gobierno_digital != null).length,
    con_ita: entidades.filter((e) => e.ita != null).length,
    con_datos_abiertos: entidades.filter((e) => e.datasets).length,
    sin_evidencia: entidades.filter((e) => e.furag_gobierno_digital == null && e.ita == null && !e.datasets).length,
  }
}

export function nombreDelArchivo(fecha = new Date(), sector = '') {
  const dia = fecha.toISOString().slice(0, 10)
  const sufijo = sector
    ? `_${sector.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase()}`
    : ''
  return `informe_plataforma_interoperabilidad${sufijo}_${dia}.pdf`
}

export async function exportComprehensivePDF(onProgress, opciones = {}) {
  const estado = (mensaje) => onProgress && onProgress(mensaje)

  estado('Reuniendo datos...')
  const datos = await recopilarDatos(opciones)
  if (!datos.entidades.length) {
    throw new Error('No hay entidades para incluir en el informe.')
  }

  estado('Generando PDF...')
  const doc = construirInforme(datos)
  const archivo = nombreDelArchivo(new Date(datos.generadoEn), datos.sector)
  doc.save(archivo)

  estado('')
  return { success: true, filename: archivo, paginas: doc.getNumberOfPages() }
}

export default exportComprehensivePDF
