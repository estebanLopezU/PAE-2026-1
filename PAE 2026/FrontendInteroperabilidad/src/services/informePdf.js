// Construccion del informe PDF de la plataforma. Funcion pura: recibe los datos
// ya consultados y devuelve el documento, para poder probarla sin navegador.
import jsPDF from 'jspdf'
import { MARCO_NORMATIVO } from '../constants/marcoNormativo'
import { localeActual, pdfTraducido, tablaTraducida, tr } from '../i18n/traductor'
import autoTable from 'jspdf-autotable'
import { CONTEXTO_OFICIAL } from '../constants/fuentes'

const ANCHO = 210
const ALTO = 297
const MARGEN = 16
const UTIL = ANCHO - MARGEN * 2
const ARRIBA = 28
const ABAJO = 20

export const C = {
  marino: [15, 32, 72],
  azul: [37, 99, 235],
  celeste: [219, 234, 254],
  texto: [30, 41, 59],
  suave: [100, 116, 139],
  linea: [226, 232, 240],
  cebra: [248, 250, 252],
  blanco: [255, 255, 255],
  verde: [22, 163, 74],
  ambar: [217, 119, 6],
  rojo: [220, 38, 38],
  amarilloBandera: [252, 209, 22],
  azulBandera: [0, 56, 147],
  rojoBandera: [206, 17, 38],
}

export const NIVELES = {
  1: { nombre: 'Inicial', color: C.rojo },
  2: { nombre: 'Básico', color: C.ambar },
  3: { nombre: 'Intermedio', color: C.azul },
  4: { nombre: 'Avanzado', color: C.verde },
}

const ESTADOS = {
  connected: 'Conectada',
  pending: 'En proceso',
  not_connected: 'Sin conexión',
}

const EVALUADORES_AUTOMATICOS = ['Estimación automática', 'Sistema Automático']

// Las fuentes estandar del PDF solo cubren Latin-1: se normaliza lo demas.
export function limpiar(valor) {
  if (valor === null || valor === undefined) return ''
  return String(valor)
    .replace(/[–—−]/g, '-')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, '...')
    .replace(/[•●]/g, '·')
    .replace(/[^\u0009\u000A -~ -ÿ]/g, '')
}

const numero = (n) => new Intl.NumberFormat(localeActual()).format(Number(n) || 0)
const decimal = (n) => (Number(n) || 0).toFixed(1).replace('.', ',')
const porcentaje = (parte, total) => (total ? `${decimal((parte * 100) / total)} %` : '0,0 %')
const tope100 = (n) => Math.max(0, Math.min(100, Number(n) || 0))
const promedio = (lista) => (lista.length ? lista.reduce((a, b) => a + b, 0) / lista.length : 0)

function contar(lista, clave) {
  const mapa = new Map()
  lista.forEach((item) => {
    const k = (typeof clave === 'function' ? clave(item) : item[clave]) || 'Sin dato'
    mapa.set(k, (mapa.get(k) || 0) + 1)
  })
  return [...mapa.entries()].sort((a, b) => b[1] - a[1])
}

// ─────────────────────────────────────────────────────────────────────────────
// Calculos del informe (exportado para pruebas)
// ─────────────────────────────────────────────────────────────────────────────
export function resumirDatos(datos) {
  const entidades = datos.entidades || []
  const servicios = datos.servicios || []
  const evaluaciones = datos.evaluaciones || []

  // Ultima evaluacion de cada entidad.
  const ultimas = new Map()
  ;[...evaluaciones]
    .sort((a, b) => String(b.assessment_date || '').localeCompare(String(a.assessment_date || '')) || (b.id || 0) - (a.id || 0))
    .forEach((e) => {
      if (!ultimas.has(e.entity_id)) ultimas.set(e.entity_id, e)
    })
  const vigentes = [...ultimas.values()]

  const conectadas = entidades.filter((e) => e.xroad_status === 'connected')
  const pendientes = entidades.filter((e) => e.xroad_status === 'pending')
  const sinConexion = entidades.filter((e) => !['connected', 'pending'].includes(e.xroad_status))
  const activos = servicios.filter((s) => (s.status || 'active') === 'active')

  const porNivel = [1, 2, 3, 4].map((n) => ({
    nivel: n,
    cantidad: vigentes.filter((e) => e.overall_level === n).length,
  }))

  const dominios = [
    ['Político-legal', 'legal_domain_score'],
    ['Organizacional', 'organizational_domain_score'],
    ['Semántico', 'semantic_domain_score'],
    ['Técnico', 'technical_domain_score'],
  ].map(([nombre, campo]) => ({
    nombre,
    valor: promedio(vigentes.map((e) => tope100(e[campo]))),
  }))

  const sectores = contar(entidades, 'sector_name').map(([nombre, total]) => {
    const delSector = entidades.filter((e) => (e.sector_name || 'Sin dato') === nombre)
    const con = delSector.filter((e) => e.xroad_status === 'connected').length
    const puntajes = delSector.map((e) => ultimas.get(e.id)?.overall_score).filter((v) => v !== undefined)
    return { nombre, total, conectadas: con, madurez: promedio(puntajes.map(Number)) }
  })

  const automaticas = vigentes.filter((e) => EVALUADORES_AUTOMATICOS.includes(e.assessor_name)).length

  return {
    totalEntidades: entidades.length,
    conectadas: conectadas.length,
    pendientes: pendientes.length,
    sinConexion: sinConexion.length,
    listaPendientes: [...pendientes, ...sinConexion],
    totalServicios: servicios.length,
    serviciosActivos: activos.length,
    serviciosPorProtocolo: contar(servicios, 'protocol'),
    serviciosPorCategoria: contar(servicios, 'category'),
    serviciosPorEstado: contar(servicios, (s) => s.status || 'active'),
    conDocumentacion: activos.filter((s) => s.documentation_url).length,
    conEstandarSemantico: activos.filter((s) => s.semantic_standard).length,
    conEstandarSeguridad: activos.filter((s) => s.security_standard).length,
    conPruebas: activos.filter((s) => s.last_test_date).length,
    evaluadas: vigentes.length,
    madurezPromedio: promedio(vigentes.map((e) => tope100(e.overall_score))),
    porNivel,
    dominios,
    sectores,
    departamentos: contar(entidades, (e) => e.department || 'Sin dato'),
    automaticas,
    deReferencia: vigentes.length - automaticas,
    ranking: [...vigentes].sort((a, b) => (b.overall_score || 0) - (a.overall_score || 0)),
    ultimas,
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Piezas de maquetacion
// ─────────────────────────────────────────────────────────────────────────────
export function crearLienzo(doc) {
  const l = { doc, y: ARRIBA }

  l.color = (c) => doc.setTextColor(...c)
  l.fuente = (tam, estilo = 'normal') => {
    doc.setFont('helvetica', estilo)
    doc.setFontSize(tam)
  }
  l.pagina = () => {
    doc.addPage()
    l.y = ARRIBA
  }
  l.reservar = (alto) => {
    if (l.y + alto > ALTO - ABAJO) l.pagina()
  }

  l.seccion = (num, titulo, descripcion) => {
    l.pagina()
    doc.setFillColor(...C.azul)
    doc.rect(MARGEN, l.y - 5.5, 1.6, 9, 'F')
    l.fuente(8.5, 'bold')
    l.color(C.azul)
    doc.text(limpiar(`SECCIÓN ${num}`), MARGEN + 5, l.y - 1.5)
    l.fuente(17, 'bold')
    l.color(C.marino)
    doc.text(limpiar(titulo), MARGEN + 5, l.y + 5.5)
    l.y += 13
    if (descripcion) l.parrafo(descripcion, { color: C.suave })
    l.y += 1
  }

  // `reserva`: alto del bloque que sigue, para no separar el titulo de su contenido.
  l.subtitulo = (texto, reserva = 14) => {
    l.reservar(Math.min(reserva + 11, ALTO - ARRIBA - ABAJO))
    l.y += 3
    l.fuente(11.5, 'bold')
    l.color(C.marino)
    doc.text(limpiar(texto), MARGEN, l.y)
    doc.setDrawColor(...C.linea)
    doc.setLineWidth(0.3)
    doc.line(MARGEN, l.y + 2, ANCHO - MARGEN, l.y + 2)
    l.y += 8
  }

  l.parrafo = (texto, { color = C.texto, tam = 9.5, ancho = UTIL, x = MARGEN, estilo = 'normal' } = {}) => {
    l.fuente(tam, estilo)
    l.color(color)
    const lineas = doc.splitTextToSize(limpiar(texto), ancho)
    const alto = tam * 0.46
    lineas.forEach((linea) => {
      l.reservar(alto)
      doc.text(linea, x, l.y)
      l.y += alto
    })
    l.y += 2.2
  }

  l.vinetas = (items) => {
    items.forEach((item) => {
      l.fuente(9.5)
      const lineas = doc.splitTextToSize(limpiar(item), UTIL - 6)
      l.reservar(lineas.length * 4.4 + 1)
      doc.setFillColor(...C.azul)
      doc.circle(MARGEN + 1.4, l.y - 1.2, 0.8, 'F')
      l.color(C.texto)
      lineas.forEach((linea) => {
        doc.text(linea, MARGEN + 6, l.y)
        l.y += 4.4
      })
      l.y += 1.2
    })
    l.y += 1.5
  }

  l.aviso = (titulo, texto, color = C.azul) => {
    l.fuente(9)
    const lineas = doc.splitTextToSize(limpiar(texto), UTIL - 12)
    const alto = lineas.length * 4.2 + 12
    l.reservar(alto + 3)
    doc.setFillColor(...C.cebra)
    doc.roundedRect(MARGEN, l.y, UTIL, alto, 1.5, 1.5, 'F')
    doc.setFillColor(...color)
    doc.rect(MARGEN, l.y, 1.4, alto, 'F')
    l.fuente(9, 'bold')
    l.color(color)
    doc.text(limpiar(titulo), MARGEN + 6, l.y + 6)
    l.fuente(9)
    l.color(C.texto)
    doc.text(lineas, MARGEN + 6, l.y + 11)
    l.y += alto + 5
  }

  l.tabla = (cabecera, filas, opciones = {}) => {
    autoTable(doc, tablaTraducida({
      startY: l.y,
      head: [cabecera.map(limpiar)],
      body: filas.map((fila) => fila.map(limpiar)),
      margin: { top: ARRIBA, bottom: ABAJO, left: MARGEN, right: MARGEN },
      theme: 'plain',
      styles: {
        font: 'helvetica',
        fontSize: 8.5,
        cellPadding: { top: 2, bottom: 2, left: 2.5, right: 2.5 },
        textColor: C.texto,
        lineColor: C.linea,
        lineWidth: { bottom: 0.2 },
        overflow: 'linebreak',
        valign: 'middle',
      },
      headStyles: {
        fillColor: C.marino,
        textColor: C.blanco,
        fontStyle: 'bold',
        fontSize: 8,
        lineWidth: 0,
      },
      alternateRowStyles: { fillColor: C.cebra },
      rowPageBreak: 'avoid',
      ...opciones,
    }))
    l.y = doc.lastAutoTable.finalY + 7
  }

  // Barras horizontales: [{ etiqueta, valor, color, texto }]
  l.barras = (items, { maximo, anchoEtiqueta = 46 } = {}) => {
    const tope = maximo || Math.max(1, ...items.map((i) => i.valor))
    const anchoBarra = UTIL - anchoEtiqueta - 30
    items.forEach((item) => {
      l.reservar(8)
      l.fuente(8.8)
      l.color(C.texto)
      doc.text(doc.splitTextToSize(limpiar(item.etiqueta), anchoEtiqueta - 2)[0], MARGEN, l.y + 3.4)
      doc.setFillColor(...C.linea)
      doc.roundedRect(MARGEN + anchoEtiqueta, l.y, anchoBarra, 4.6, 1, 1, 'F')
      const ancho = Math.max(0, Math.min(1, item.valor / tope)) * anchoBarra
      if (ancho > 0.6) {
        doc.setFillColor(...(item.color || C.azul))
        doc.roundedRect(MARGEN + anchoEtiqueta, l.y, Math.max(ancho, 2), 4.6, 1, 1, 'F')
      }
      l.fuente(8.8, 'bold')
      l.color(C.marino)
      doc.text(limpiar(item.texto ?? numero(item.valor)), ANCHO - MARGEN, l.y + 3.5, { align: 'right' })
      l.y += 7.4
    })
    l.y += 3
  }

  // Tarjetas de indicadores: [{ valor, etiqueta, nota }]
  l.tarjetas = (items, columnas = 3) => {
    const hueco = 4
    const ancho = (UTIL - hueco * (columnas - 1)) / columnas
    const alto = 25
    items.forEach((item, i) => {
      const col = i % columnas
      if (col === 0) l.reservar(alto + hueco)
      const x = MARGEN + col * (ancho + hueco)
      doc.setFillColor(...C.blanco)
      doc.setDrawColor(...C.linea)
      doc.setLineWidth(0.3)
      doc.roundedRect(x, l.y, ancho, alto, 2, 2, 'FD')
      doc.setFillColor(...(item.color || C.azul))
      doc.rect(x, l.y + 4, 1.2, alto - 8, 'F')
      l.fuente(17, 'bold')
      l.color(C.marino)
      doc.text(limpiar(item.valor), x + 6, l.y + 11.5)
      l.fuente(8.3, 'bold')
      l.color(C.texto)
      doc.text(limpiar(item.etiqueta), x + 6, l.y + 17)
      if (item.nota) {
        l.fuente(7.2)
        l.color(C.suave)
        doc.text(doc.splitTextToSize(limpiar(item.nota), ancho - 9)[0], x + 6, l.y + 21.3)
      }
      if (col === columnas - 1 || i === items.length - 1) l.y += alto + hueco
    })
    l.y += 2
  }

  return l
}

function portada(doc, datos, r) {
  doc.setFillColor(...C.marino)
  doc.rect(0, 0, ANCHO, ALTO, 'F')

  // Franja con los colores de la bandera
  doc.setFillColor(...C.amarilloBandera)
  doc.rect(0, 0, ANCHO, 5, 'F')
  doc.setFillColor(...C.azulBandera)
  doc.rect(0, 5, ANCHO, 2.5, 'F')
  doc.setFillColor(...C.rojoBandera)
  doc.rect(0, 7.5, ANCHO, 2.5, 'F')

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  doc.setTextColor(147, 197, 253)
  doc.text(limpiar('X-ROAD COLOMBIA  ·  PLATAFORMA DE INTEROPERABILIDAD'), MARGEN + 4, 62)

  doc.setTextColor(...C.blanco)
  doc.setFontSize(34)
  const [tituloA, tituloB] = tr('Informe de la|plataforma').split('|')
  doc.text(tituloA, MARGEN + 4, 84)
  doc.text(tituloB, MARGEN + 4, 98)

  doc.setFillColor(...C.azul)
  doc.rect(MARGEN + 4, 106, 34, 1.4, 'F')

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(12)
  doc.setTextColor(203, 213, 225)
  doc.text(
    doc.splitTextToSize(
      limpiar('Estado de la interoperabilidad entre entidades públicas: conexión a X-Road, servicios de intercambio y madurez según el Marco de Interoperabilidad de MinTIC.'),
      150,
    ),
    MARGEN + 4,
    118,
  )

  // Indicadores de portada
  const cifras = [
    [numero(r.totalEntidades), 'Entidades'],
    [numero(r.conectadas), 'Conectadas a X-Road'],
    [numero(r.serviciosActivos), 'Servicios activos'],
    [`${decimal(r.madurezPromedio)}`, 'Madurez promedio (0-100)'],
  ]
  const ancho = (UTIL - 8 - 9) / 4
  cifras.forEach(([valor, etiqueta], i) => {
    const x = MARGEN + 4 + i * (ancho + 3)
    doc.setFillColor(24, 46, 96)
    doc.roundedRect(x, 150, ancho, 30, 2, 2, 'F')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(20)
    doc.setTextColor(...C.blanco)
    doc.text(limpiar(valor), x + 5, 164)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.6)
    doc.setTextColor(191, 219, 254)
    doc.text(doc.splitTextToSize(limpiar(etiqueta), ancho - 8), x + 5, 171)
  })

  // Ficha del documento
  const fecha = new Date(datos.generadoEn)
  const ficha = [
    ['Fecha de generación', fecha.toLocaleString(localeActual(), { dateStyle: 'long', timeStyle: 'short' })],
    ['Generado por', datos.usuario?.role === 'publico' ? 'Visitante del portal de datos abiertos' : datos.usuario?.name ? `${datos.usuario.name} (${datos.usuario.role === 'admin' ? 'Administrador' : 'Usuario'})` : 'Usuario de la plataforma'],
    ['Alcance', datos.sector ? `Sector ${datos.sector}` : 'Todas las entidades registradas'],
    ['Clasificación', datos.usuario?.role === 'admin' ? 'Uso interno - no distribuir sin autorización' : 'Información pública (sin datos personales de contacto)'],
  ]
  let y = 214
  ficha.forEach(([clave, valor]) => {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8)
    doc.setTextColor(147, 197, 253)
    doc.text(limpiar(clave.toUpperCase()), MARGEN + 4, y)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    doc.setTextColor(...C.blanco)
    doc.text(limpiar(valor), MARGEN + 60, y)
    doc.setDrawColor(40, 62, 110)
    doc.setLineWidth(0.2)
    doc.line(MARGEN + 4, y + 3.5, ANCHO - MARGEN - 4, y + 3.5)
    y += 10
  })

  doc.setFontSize(8)
  doc.setTextColor(148, 163, 184)
  doc.text(
    limpiar('Proyecto académico PAE 2026. Documento generado automáticamente; no es una publicación oficial de MinTIC.'),
    MARGEN + 4,
    ALTO - 16,
  )
}

export function encabezadosYPies(doc, datos, { titulo = 'Informe de la plataforma de interoperabilidad', desde = 2 } = {}) {
  const total = doc.getNumberOfPages()
  const fecha = new Date(datos.generadoEn).toLocaleDateString(localeActual(), { dateStyle: 'medium' })
  for (let p = desde; p <= total; p += 1) {
    doc.setPage(p)
    // Encabezado
    doc.setFillColor(...C.marino)
    doc.rect(0, 0, ANCHO, 13, 'F')
    doc.setFillColor(...C.amarilloBandera)
    doc.rect(0, 13, ANCHO * 0.5, 0.8, 'F')
    doc.setFillColor(...C.azulBandera)
    doc.rect(ANCHO * 0.5, 13, ANCHO * 0.25, 0.8, 'F')
    doc.setFillColor(...C.rojoBandera)
    doc.rect(ANCHO * 0.75, 13, ANCHO * 0.25, 0.8, 'F')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8.5)
    doc.setTextColor(...C.blanco)
    doc.text(limpiar(`X-ROAD COLOMBIA  ·  ${titulo}`), MARGEN, 8.3)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(191, 219, 254)
    doc.text(limpiar(fecha), ANCHO - MARGEN, 8.3, { align: 'right' })

    // Pie
    doc.setDrawColor(...C.linea)
    doc.setLineWidth(0.3)
    doc.line(MARGEN, ALTO - 13, ANCHO - MARGEN, ALTO - 13)
    doc.setFontSize(7.5)
    doc.setTextColor(...C.suave)
    doc.text(limpiar('Uso interno · Las cifras de madurez son estimaciones, no el autodiagnóstico oficial de MinTIC'), MARGEN, ALTO - 8)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(...C.marino)
    doc.text(limpiar(`Página ${p} de ${total}`), ANCHO - MARGEN, ALTO - 8, { align: 'right' })
  }
}

// Capitulo de analisis con IA. `ia` es la respuesta de /ai/panorama.
function capituloIA(l, ia, num) {
  const { modelo, proyeccion, calidad } = ia
  l.seccion(num, 'Análisis con IA', 'Qué entidades están más cerca de conectarse y qué mejoras se repiten, según un modelo entrenado con los datos de la plataforma.')
  const ultimo = proyeccion?.disponible ? proyeccion.puntos[proyeccion.puntos.length - 1] : null
  l.tarjetas([
    { valor: modelo?.entrenado ? `${decimal(modelo.exactitud)} %` : 'Sin modelo', etiqueta: 'Aciertos del modelo', nota: modelo?.entrenado ? `Sin modelo: ${decimal(modelo.linea_base)} %` : 'Datos insuficientes' },
    { valor: ultimo ? `${decimal(ultimo.probable)} %` : '-', etiqueta: 'Conexión en 12 meses', nota: ultimo ? `Entre ${decimal(ultimo.conservador)} % y ${decimal(ultimo.optimista)} %` : 'Sin proyección', color: C.verde },
    { valor: calidad?.promedio === null || calidad?.promedio === undefined ? '-' : `${decimal(calidad.promedio)} %`, etiqueta: 'Datos completos', nota: 'Promedio por entidad', color: C.ambar },
  ])
  if (modelo?.entrenado) {
    l.parrafo(`El modelo (${modelo.algoritmo}) aprendió de ${numero(modelo.muestras)} entidades, ${numero(modelo.conectadas)} de ellas conectadas, y se probó ${modelo.pliegues} veces sobre entidades que no había visto. ${modelo.lectura}`)
    l.subtitulo('En qué se fija el modelo', modelo.factores.length * 8)
    l.barras(modelo.factores.map((f) => ({ etiqueta: f.nombre, valor: f.peso, texto: `${decimal(f.peso)} %` })), { maximo: 100, anchoEtiqueta: 78 })
  } else {
    l.aviso('Modelo sin entrenar', modelo?.motivo || 'No hay datos suficientes para entrenar el modelo.', C.ambar)
  }

  if (proyeccion?.disponible) {
    l.subtitulo('Proyección de entidades conectadas', 50)
    l.tabla(
      ['Momento', 'Conservador', 'Probable', 'Optimista'],
      proyeccion.puntos.map((p) => [
        p.etiqueta,
        `${p.entidades.conservador} (${decimal(p.conservador)} %)`,
        `${p.entidades.probable} (${decimal(p.probable)} %)`,
        `${p.entidades.optimista} (${decimal(p.optimista)} %)`,
      ]),
    )
    l.parrafo(proyeccion.supuesto, { color: C.suave, tam: 8.8 })
  }

  const candidatas = (ia.candidatas || []).slice(0, 12)
  if (candidatas.length) {
    l.subtitulo('Entidades más cerca de conectarse', 40)
    l.tabla(
      ['Entidad', 'Sector', 'Parecido con las conectadas', 'Primera acción'],
      candidatas.map((c) => [c.nombre, c.sector || '-', c.probabilidad === null ? '-' : `${decimal(c.probabilidad)} %`, c.primera_accion || '-']),
      { columnStyles: { 2: { halign: 'right', cellWidth: 30 } } },
    )
  }

  const sectores = (ia.prioridad_sectores || []).slice(0, 10)
  if (sectores.length) {
    l.subtitulo('A qué sector acompañar primero', 40)
    l.parrafo('Sectores ordenados por cuántas de sus entidades sin conectar podrían hacerlo, según el modelo.', { color: C.suave, tam: 8.8 })
    l.tabla(
      ['Sector', 'Sin conectar', 'Podrían conectarse', 'Parecido medio'],
      sectores.map((s) => [s.nombre, numero(s.pendientes), decimal(s.esperadas), `${decimal(s.parecido_medio)} %`]),
      { columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } } },
    )
  }

  if ((ia.acciones_frecuentes || []).length) {
    l.subtitulo('Recomendaciones que más se repiten', 40)
    l.tabla(
      ['Recomendación', 'Lineamiento', 'Entidades', 'Puntos que aporta'],
      ia.acciones_frecuentes.map((a) => [a.accion, a.lineamientos.join(', '), numero(a.entidades), `+${decimal(a.ganancia_media)}`]),
      { columnStyles: { 2: { halign: 'right', cellWidth: 20 }, 3: { halign: 'right', cellWidth: 26 } } },
    )
  }

  const faltantes = (calidad?.campos_faltantes || []).slice(0, 10)
  if (faltantes.length) {
    l.subtitulo('Datos que faltan por registrar', 40)
    l.tabla(
      ['Dato', 'Entidades a las que les falta'],
      faltantes.map((c) => [c.campo, numero(c.entidades)]),
      { columnStyles: { 1: { halign: 'right', cellWidth: 50 } } },
    )
  }

  l.aviso(
    'Cómo leer este capítulo',
    'El porcentaje de cada entidad indica cuánto se parecen sus datos a los de las entidades ya conectadas; no es una fecha ni una garantía de conexión. Las cifras se recalculan con los datos del momento en que se genera el informe.',
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Documento
// ─────────────────────────────────────────────────────────────────────────────
function capituloFuentes(l, f, num) {
  const fechaTxt = f.ultima_actualizacion
    ? new Date(f.ultima_actualizacion).toLocaleString(localeActual(), { dateStyle: 'long', timeStyle: 'short' })
    : 'todavía no se han consultado'
  l.seccion(num, 'Evidencias oficiales', 'Lo que publican fuentes oficiales sobre las entidades registradas. La plataforma las consulta sola cada día en sus APIs públicas.')
  l.tarjetas([
    { valor: `${numero(f.con_furag)} de ${numero(f.total_entidades)}`, etiqueta: 'Con puntaje FURAG', nota: 'Función Pública · Gobierno Digital', color: C.verde },
    { valor: `${numero(f.con_ita)} de ${numero(f.total_entidades)}`, etiqueta: 'Con medición ITA', nota: 'Procuraduría · portal de transparencia', color: C.verde },
    { valor: `${numero(f.con_datos_abiertos)} de ${numero(f.total_entidades)}`, etiqueta: 'Con datos abiertos', nota: 'Datasets en datos.gov.co', color: C.azul },
  ])
  l.parrafo(`Última actualización de las fuentes: ${fechaTxt}. ${numero(f.sin_evidencia)} entidades no aparecen en ninguna de las tres fuentes.`, { color: C.suave })

  const con = (f.entidades || []).filter((e) => e.furag_gobierno_digital != null || e.ita != null || e.datasets)
  const valor = (n) => (n === null || n === undefined ? '-' : decimal(n))
  if (con.length) {
    l.subtitulo('Datos oficiales por entidad', 40)
    l.tabla(
      ['Entidad', 'FURAG Gob. Digital', 'Serv. ciudadanos digitales', 'ITA transparencia', 'Datasets'],
      con.map((e) => [
        e.nombre,
        e.furag_gobierno_digital != null ? `${valor(e.furag_gobierno_digital)} (${e.furag_vigencia})` : '-',
        valor(e.furag_servicios_ciudadanos),
        e.ita != null ? `${valor(e.ita)} (${e.ita_periodo})` : '-',
        e.datasets ? numero(e.datasets) : '-',
      ]),
      { columnStyles: { 0: { cellWidth: 62 }, 1: { halign: 'center' }, 2: { halign: 'center' }, 3: { halign: 'center' }, 4: { halign: 'center', cellWidth: 20 } } },
    )
  }
  const sin = (f.entidades || []).filter((e) => !con.includes(e))
  if (sin.length) {
    l.subtitulo('Entidades sin evidencia oficial', 20)
    l.parrafo(sin.map((e) => e.nombre).join(' · '))
  }
  l.subtitulo('Cómo leer estas cifras', 50)
  l.vinetas([
    'FURAG: puntaje de 0 a 100 de la entidad en la Política de Gobierno Digital (MIPG), medido por Función Pública. "Servicios ciudadanos digitales" es el subíndice donde está la interoperabilidad. Fuente: datos.gov.co, dataset daed-z4fw.',
    'ITA: Índice de Transparencia y Acceso a la Información de la Procuraduría, de 0 a 100. Mide la sección de transparencia del portal web de la entidad (Ley 1712 de 2014). Fuente: datos.gov.co, dataset im79-n45d.',
    'Datasets: conjuntos de datos publicados a nombre de la entidad en el Portal de Datos Abiertos.',
    'En la plataforma, cada dato trae el enlace al registro original para verificarlo.',
  ])
  l.aviso(
    'Lo que estas fuentes no dicen',
    'No son el autodiagnóstico del Modelo de Madurez de Interoperabilidad de MinTIC ni el registro de X-Road de la Agencia Nacional Digital. Esos datos no son públicos y se solicitan por derecho de petición; hasta entonces, el estado de conexión y la madurez de este informe son los registrados en la plataforma.',
    C.ambar,
  )
}

export function construirInforme(datos) {
  const doc = pdfTraducido(new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4', compress: true }))
  const r = resumirDatos(datos)
  const l = crearLienzo(doc)
  const entidades = datos.entidades || []

  doc.setProperties({
    title: 'Informe de la plataforma de interoperabilidad',
    subject: 'Estado de la interoperabilidad entre entidades públicas',
    creator: 'X-Road Colombia - PAE 2026',
  })

  portada(doc, datos, r)

  // ── Contenido ──────────────────────────────────────────────────────────────
  // Las secciones opcionales (evidencias oficiales e IA) corren la numeracion de las siguientes.
  const fuentes = datos.fuentes && datos.fuentes.total_entidades ? datos.fuentes : null
  let siguiente = 7
  const nFuentes = fuentes ? String(siguiente++) : null
  const nIA = datos.ia ? String(siguiente++) : null
  const nMetodologia = String(siguiente++)
  const nPolitica = String(siguiente++)
  const secciones = [
    ['1', 'Resumen ejecutivo', 'Las cifras principales y lo que significan.'],
    ['2', 'Conexión a X-Road', 'Qué entidades ya intercambian información y cuáles faltan.'],
    ['3', 'Madurez de interoperabilidad', 'Niveles y dominios del Marco de Interoperabilidad.'],
    ['4', 'Servicios de intercambio', 'Qué servicios existen y qué tan documentados están.'],
    ['5', 'Directorio de entidades', 'Listado completo con estado, madurez y servicios.'],
    ['6', 'Entidades por conectar', 'Las que aún no intercambian información por X-Road.'],
    ...(fuentes ? [[nFuentes, 'Evidencias oficiales', 'FURAG, ITA (portal de transparencia) y datos.gov.co.']] : []),
    ...(datos.ia ? [[nIA, 'Análisis con IA', 'Predicción de conexión, prioridades y datos que faltan.']] : []),
    [nMetodologia, 'Metodología y límites', 'De dónde salen los datos y cómo leerlos.'],
    [nPolitica, 'Política de seguridad y uso', 'Cómo manejar este documento y la plataforma.'],
  ]
  l.pagina()
  l.fuente(8.5, 'bold')
  l.color(C.azul)
  doc.text('CONTENIDO', MARGEN, l.y - 1.5)
  l.fuente(17, 'bold')
  l.color(C.marino)
  doc.text(limpiar('Qué encontrará en este informe'), MARGEN, l.y + 6)
  l.y += 18
  secciones.forEach(([num, titulo, nota]) => {
    doc.setFillColor(...C.celeste)
    doc.roundedRect(MARGEN, l.y - 5, 9, 9, 1.5, 1.5, 'F')
    l.fuente(10, 'bold')
    l.color(C.azul)
    doc.text(num, MARGEN + 4.5, l.y + 1, { align: 'center' })
    l.fuente(11, 'bold')
    l.color(C.marino)
    doc.text(limpiar(titulo), MARGEN + 14, l.y - 0.5)
    l.fuente(8.8)
    l.color(C.suave)
    doc.text(limpiar(nota), MARGEN + 14, l.y + 4)
    doc.setDrawColor(...C.linea)
    doc.setLineWidth(0.2)
    doc.line(MARGEN, l.y + 8, ANCHO - MARGEN, l.y + 8)
    l.y += secciones.length > 9 ? 13 : datos.ia ? 14 : 15
  })

  // ── 1. Resumen ejecutivo ───────────────────────────────────────────────────
  l.seccion('1', 'Resumen ejecutivo', 'Fotografía de la plataforma en la fecha de generación de este documento.')
  l.tarjetas([
    { valor: numero(r.totalEntidades), etiqueta: 'Entidades registradas', nota: 'Activas en la plataforma' },
    { valor: numero(r.conectadas), etiqueta: 'Conectadas a X-Road', nota: porcentaje(r.conectadas, r.totalEntidades) + ' del total', color: C.verde },
    { valor: numero(r.pendientes + r.sinConexion), etiqueta: 'Por conectar', nota: 'En proceso o sin conexión', color: C.ambar },
    { valor: numero(r.serviciosActivos), etiqueta: 'Servicios activos', nota: `${numero(r.totalServicios)} registrados en total` },
    { valor: decimal(r.madurezPromedio), etiqueta: 'Madurez promedio', nota: 'Puntaje de 0 a 100', color: C.azul },
    { valor: numero(r.sectores.length), etiqueta: 'Sectores', nota: `${numero(r.departamentos.length)} departamentos` },
  ])

  const sectorLider = r.sectores[0]
  const dominioDebil = [...r.dominios].sort((a, b) => a.valor - b.valor)[0]
  const dominioFuerte = [...r.dominios].sort((a, b) => b.valor - a.valor)[0]
  const nivelMayor = [...r.porNivel].sort((a, b) => b.cantidad - a.cantidad)[0]
  l.subtitulo('Hallazgos principales')
  l.vinetas([
    `${numero(r.conectadas)} de ${numero(r.totalEntidades)} entidades (${porcentaje(r.conectadas, r.totalEntidades)}) figuran como conectadas a X-Road; ${numero(r.pendientes + r.sinConexion)} siguen por conectar.`,
    sectorLider
      ? `El sector con más entidades es ${sectorLider.nombre}, con ${numero(sectorLider.total)}, de las cuales ${numero(sectorLider.conectadas)} están conectadas.`
      : 'No hay entidades clasificadas por sector.',
    r.evaluadas
      ? `La madurez promedio es ${decimal(r.madurezPromedio)} sobre 100. El nivel más frecuente es ${NIVELES[nivelMayor.nivel].nombre}, con ${numero(nivelMayor.cantidad)} entidades.`
      : 'Todavía no hay evaluaciones de madurez registradas.',
    r.evaluadas
      ? `El dominio más fuerte es el ${dominioFuerte.nombre.toLowerCase()} (${decimal(dominioFuerte.valor)}) y el más débil el ${dominioDebil.nombre.toLowerCase()} (${decimal(dominioDebil.valor)}).`
      : 'Sin evaluaciones no es posible comparar dominios.',
    `De ${numero(r.serviciosActivos)} servicios activos, ${numero(r.conDocumentacion)} tienen documentación publicada y ${numero(r.conEstandarSeguridad)} declaran un estándar de seguridad.`,
  ])
  l.aviso(
    'Cómo leer estas cifras',
    'Los datos provienen de lo registrado en la plataforma, que es un prototipo académico: no se consultan en línea desde X-Road ni desde MinTIC. La madurez es una estimación y no reemplaza el autodiagnóstico oficial que cada entidad diligencia. La sección 7 explica el detalle.',
  )

  // ── 2. Conexion a X-Road ───────────────────────────────────────────────────
  l.seccion('2', 'Conexión a X-Road', 'X-Road es la plataforma por la que las entidades públicas colombianas intercambian información de forma segura.')
  l.subtitulo('Estado de conexión')
  l.barras([
    { etiqueta: 'Conectadas', valor: r.conectadas, color: C.verde, texto: `${numero(r.conectadas)} · ${porcentaje(r.conectadas, r.totalEntidades)}` },
    { etiqueta: 'En proceso', valor: r.pendientes, color: C.ambar, texto: `${numero(r.pendientes)} · ${porcentaje(r.pendientes, r.totalEntidades)}` },
    { etiqueta: 'Sin conexión', valor: r.sinConexion, color: C.rojo, texto: `${numero(r.sinConexion)} · ${porcentaje(r.sinConexion, r.totalEntidades)}` },
  ], { maximo: r.totalEntidades || 1 })

  l.subtitulo('Por sector')
  l.tabla(
    ['Sector', 'Entidades', 'Conectadas', 'Cobertura', 'Madurez promedio'],
    r.sectores.map((s) => [s.nombre, numero(s.total), numero(s.conectadas), porcentaje(s.conectadas, s.total), s.madurez ? decimal(s.madurez) : '-']),
    { columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' } } },
  )

  l.subtitulo('Por departamento', Math.min(r.departamentos.length, 12) * 7.4 + 10)
  l.barras(r.departamentos.slice(0, 12).map(([nombre, total]) => ({ etiqueta: nombre, valor: total })))
  if (r.departamentos.length > 12) {
    l.parrafo(`Se muestran los 12 departamentos con más entidades, de ${numero(r.departamentos.length)} con registro.`, { color: C.suave, tam: 8.5 })
  }

  // ── 3. Madurez ─────────────────────────────────────────────────────────────
  l.seccion('3', 'Madurez de interoperabilidad', 'Qué tan preparada está cada entidad para intercambiar información, según los cuatro dominios del Marco de Interoperabilidad de MinTIC.')
  l.subtitulo('Entidades por nivel')
  l.barras(
    r.porNivel.map((n) => ({
      etiqueta: `Nivel ${n.nivel} · ${NIVELES[n.nivel].nombre}`,
      valor: n.cantidad,
      color: NIVELES[n.nivel].color,
      texto: `${numero(n.cantidad)} · ${porcentaje(n.cantidad, r.evaluadas)}`,
    })),
    { maximo: Math.max(1, ...r.porNivel.map((n) => n.cantidad)) },
  )
  l.parrafo('Los niveles corresponden al puntaje global: Inicial de 0 a 24, Básico de 25 a 49, Intermedio de 50 a 74 y Avanzado de 75 a 100.', { color: C.suave, tam: 8.5 })

  l.subtitulo('Promedio por dominio', 36)
  l.barras(r.dominios.map((d) => ({ etiqueta: d.nombre, valor: d.valor, texto: `${decimal(d.valor)} / 100` })), { maximo: 100 })
  l.tabla(
    ['Dominio', 'Qué mide'],
    [
      ['Político-legal', 'Normas y acuerdos que permiten intercambiar información, y manejo de datos confidenciales y personales.'],
      ['Organizacional', 'Liderazgo, responsables y procesos adecuados para prestar servicios de intercambio.'],
      ['Semántico', 'Uso de un lenguaje común y documentación de los servicios.'],
      ['Técnico', 'Uso de servicios ciudadanos digitales, diseño, pruebas y despliegue de servicios e infraestructura.'],
    ],
    { columnStyles: { 0: { cellWidth: 38, fontStyle: 'bold' } } },
  )

  const nombreDe = (ev) => ev.entity_name || entidades.find((e) => e.id === ev.entity_id)?.name || `Entidad ${ev.entity_id}`
  const filaRanking = (ev, i) => [
    String(i + 1),
    nombreDe(ev),
    decimal(tope100(ev.overall_score)),
    NIVELES[ev.overall_level]?.nombre || '-',
    decimal(tope100(ev.legal_domain_score)),
    decimal(tope100(ev.organizational_domain_score)),
    decimal(tope100(ev.semantic_domain_score)),
    decimal(tope100(ev.technical_domain_score)),
  ]
  const estiloRanking = {
    columnStyles: {
      0: { cellWidth: 9, halign: 'right' },
      2: { halign: 'right', fontStyle: 'bold' },
      4: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'right' },
      7: { halign: 'right' },
    },
  }
  const cabeceraRanking = ['#', 'Entidad', 'Puntaje', 'Nivel', 'Legal', 'Organiz.', 'Semánt.', 'Técnico']
  if (r.ranking.length) {
    l.subtitulo('Las 10 entidades con mayor madurez', 78)
    l.tabla(cabeceraRanking, r.ranking.slice(0, 10).map(filaRanking), estiloRanking)
    l.subtitulo('Las 10 entidades con menor madurez', 78)
    const cola = r.ranking.slice(-10).reverse()
    l.tabla(cabeceraRanking, cola.map(filaRanking), estiloRanking)
  }

  // ── 4. Servicios ───────────────────────────────────────────────────────────
  l.seccion('4', 'Servicios de intercambio', 'Los servicios son los puntos por los que una entidad entrega o recibe información de otra.')
  l.tarjetas([
    { valor: numero(r.totalServicios), etiqueta: 'Servicios registrados' },
    { valor: numero(r.serviciosActivos), etiqueta: 'Activos', color: C.verde, nota: porcentaje(r.serviciosActivos, r.totalServicios) + ' del total' },
    { valor: numero(r.totalServicios - r.serviciosActivos), etiqueta: 'Inactivos o en desarrollo', color: C.ambar },
  ])
  l.subtitulo('Por protocolo')
  l.barras(r.serviciosPorProtocolo.map(([nombre, total]) => ({ etiqueta: nombre, valor: total, texto: `${numero(total)} · ${porcentaje(total, r.totalServicios)}` })))
  l.subtitulo('Por categoría', Math.min(r.serviciosPorCategoria.length, 10) * 7.4 + 6)
  l.barras(r.serviciosPorCategoria.slice(0, 10).map(([nombre, total]) => ({ etiqueta: nombre, valor: total })))
  l.subtitulo('Calidad de la información registrada', 46)
  l.parrafo('Proporción de los servicios activos que tienen cada dato diligenciado. Son la evidencia con la que se estima la madurez.', { color: C.suave, tam: 8.8 })
  l.barras(
    [
      ['Documentación publicada', r.conDocumentacion],
      ['Estándar semántico declarado', r.conEstandarSemantico],
      ['Estándar de seguridad declarado', r.conEstandarSeguridad],
      ['Con prueba registrada', r.conPruebas],
    ].map(([etiqueta, valor]) => ({ etiqueta, valor, texto: `${numero(valor)} · ${porcentaje(valor, r.serviciosActivos)}` })),
    { maximo: r.serviciosActivos || 1, anchoEtiqueta: 62 },
  )

  // ── 5. Directorio ──────────────────────────────────────────────────────────
  l.seccion('5', 'Directorio de entidades', `Las ${numero(entidades.length)} entidades registradas, en orden alfabético.`)
  l.tabla(
    ['Entidad', 'Sigla', 'NIT', 'Sector', 'Departamento', 'X-Road', 'Madurez', 'Serv.'],
    [...entidades]
      .sort((a, b) => String(a.name).localeCompare(String(b.name), 'es'))
      .map((e) => [
        e.name,
        e.acronym || '-',
        e.nit || '-',
        e.sector_name || '-',
        e.department || '-',
        ESTADOS[e.xroad_status] || 'Sin conexión',
        e.maturity_level ? `${e.maturity_level} · ${NIVELES[e.maturity_level]?.nombre || ''}` : '-',
        numero(e.services_count),
      ]),
    {
      styles: { fontSize: 7.4, cellPadding: { top: 1.6, bottom: 1.6, left: 2, right: 2 }, textColor: C.texto, lineColor: C.linea, lineWidth: { bottom: 0.2 }, overflow: 'linebreak', valign: 'middle', font: 'helvetica' },
      headStyles: { fillColor: C.marino, textColor: C.blanco, fontStyle: 'bold', fontSize: 7.4, lineWidth: 0 },
      columnStyles: {
        0: { cellWidth: 42 },
        1: { cellWidth: 21 },
        2: { cellWidth: 19 },
        3: { cellWidth: 20 },
        4: { cellWidth: 25 },
        5: { cellWidth: 19 },
        6: { cellWidth: 21 },
        7: { cellWidth: 11, halign: 'right' },
      },
      didParseCell: (celda) => {
        if (celda.section !== 'body' || celda.column.index !== 5) return
        const texto = celda.cell.raw
        celda.cell.styles.fontStyle = 'bold'
        celda.cell.styles.textColor = texto === 'Conectada' ? C.verde : texto === 'En proceso' ? C.ambar : C.rojo
      },
    },
  )

  // ── 6. Por conectar ────────────────────────────────────────────────────────
  l.seccion('6', 'Entidades por conectar', 'Entidades que figuran en la plataforma como no conectadas a X-Road, ordenadas por sector.')
  if (r.listaPendientes.length) {
    l.tabla(
      ['Entidad', 'Sector', 'Departamento', 'Estado', 'Madurez'],
      [...r.listaPendientes]
        .sort((a, b) => String(a.sector_name).localeCompare(String(b.sector_name), 'es') || String(a.name).localeCompare(String(b.name), 'es'))
        .map((e) => [
          e.name,
          e.sector_name || '-',
          e.department || '-',
          ESTADOS[e.xroad_status] || 'Sin conexión',
          e.maturity_level ? `${e.maturity_level} · ${NIVELES[e.maturity_level]?.nombre || ''}` : '-',
        ]),
      { columnStyles: { 0: { cellWidth: 62 }, 3: { cellWidth: 24 }, 4: { cellWidth: 26 } } },
    )
    l.subtitulo('Pasos sugeridos para avanzar', 30)
    l.vinetas([
      'Designar en cada entidad un responsable de los servicios de intercambio de información.',
      'Identificar y documentar la normatividad que soporta cada intercambio.',
      'Caracterizar los servicios según los lineamientos del Marco de Interoperabilidad y adoptar el lenguaje común.',
      'Diagnosticar la infraestructura tecnológica y adelantar la vinculación a X-Road ante la Agencia Nacional Digital.',
    ])
  } else {
    l.aviso('Sin pendientes', 'Todas las entidades registradas figuran como conectadas a X-Road.', C.verde)
  }

  // ── Evidencias oficiales ──────────────────────────────────────────────────
  if (fuentes) capituloFuentes(l, fuentes, nFuentes)

  // ── IA y metodologia ───────────────────────────────────────────────────────
  if (datos.ia) capituloIA(l, datos.ia, nIA)

  l.seccion(nMetodologia, 'Metodología y límites', 'Para interpretar correctamente las cifras de este informe.')
  l.subtitulo('Origen de los datos')
  l.vinetas([
    'Las entidades, los servicios y su estado de conexión son los registrados en la base de datos de la plataforma por sus administradores.',
    'La plataforma no está conectada al X-Road de Colombia ni a sistemas de MinTIC: el estado "conectada" es el que declara quien registra la entidad.',
    'Las evidencias oficiales (FURAG de Función Pública, ITA de la Procuraduría y catálogo de datos.gov.co) se consultan solas en sus APIs públicas cada día; no se escriben a mano.',
    'Los servicios asignados automáticamente a una entidad nueva salen de un catálogo base de la plataforma y deben verificarse contra el catálogo oficial.',
  ])
  l.subtitulo('Contexto oficial')
  l.vinetas(CONTEXTO_OFICIAL.map((c) => `${c.cifra} ${c.texto} (${c.fuente}).`))
  l.parrafo('Las entidades de este informe son un catálogo armado en el proyecto, no la lista oficial de X-Road: su estado de vinculación está pendiente de verificar con la Agencia Nacional Digital.', { color: C.suave })
  l.subtitulo('Cómo se estima la madurez')
  l.parrafo('El modelo oficial de MinTIC es un autodiagnóstico: cada entidad responde un formato por lineamiento, en cuatro dominios y cinco niveles (Ausente, Inicial, Intermedio, Consolidado e Institucionalizado). La plataforma no aplica ese cuestionario. Calcula una estimación con la evidencia registrada, organizada en los mismos cuatro dominios, y la expresa en cuatro niveles.')
  l.tabla(
    ['Dominio', 'Evidencia que se usa'],
    [
      ['Técnico', 'Estado de conexión a X-Road, protocolo de los servicios, pruebas registradas, URL de acceso y código de miembro.'],
      ['Semántico', 'Estándar semántico y de datos declarados, documentación y descripción de los servicios.'],
      ['Organizacional', 'Responsable de TI identificado, número de servicios activos y canales institucionales.'],
      ['Político-legal', 'Vinculación formal a X-Road y estándar de seguridad declarado en los servicios.'],
    ],
    { columnStyles: { 0: { cellWidth: 38, fontStyle: 'bold' } } },
  )
  l.parrafo('El puntaje global es el promedio simple de los cuatro dominios. Los pesos y umbrales son una decisión del proyecto, porque MinTIC no publica una fórmula de puntuación.')
  l.aviso(
    'Composición de las evaluaciones de este informe',
    `${numero(r.automaticas)} de las ${numero(r.evaluadas)} evaluaciones vigentes son estimaciones automáticas calculadas por la plataforma. Las otras ${numero(r.deReferencia)} son datos de referencia cargados al crear la plataforma o evaluaciones registradas manualmente, y no siguen necesariamente la misma fórmula.`,
    C.ambar,
  )
  l.subtitulo('Marco de referencia', 20)
  l.vinetas([
    'Marco de Interoperabilidad para Gobierno Digital y su Modelo de Madurez (MinTIC).',
    'Decreto 620 de 2020: servicios ciudadanos digitales, entre ellos la interoperabilidad.',
    'Decreto 767 de 2022: Política de Gobierno Digital.',
    'Decreto 1078 de 2015 (Decreto Único Reglamentario del sector TIC), donde se compilan las dos normas anteriores.',
  ])

  // ── 8. Seguridad ───────────────────────────────────────────────────────────
  l.seccion(nPolitica, 'Política de seguridad y uso', 'Reglas para manejar este documento y la información de la plataforma.')
  if (datos.usuario?.role === 'admin') {
    l.aviso(
      'Clasificación: uso interno',
      'Este informe contiene información institucional de entidades públicas. Compártalo solo con personas que lo necesiten para su trabajo y no lo publique sin autorización del responsable de la plataforma.',
      C.rojo,
    )
  } else {
    l.aviso(
      'Clasificación: información pública',
      'Este informe se generó desde el portal de datos abiertos y no incluye datos personales de contacto. Puede compartirlo citando la plataforma y la fecha de generación. Los datos de X-Road marcados como de demostración no son cifras oficiales.',
      C.ambar,
    )
  }
  l.subtitulo('Manejo de este documento')
  l.vinetas([
    'Guárdelo en equipos o repositorios institucionales protegidos con contraseña; evite memorias USB y correos personales.',
    'Si debe enviarlo, use canales institucionales y verifique el destinatario antes de enviar.',
    'No lo modifique: si necesita cifras actualizadas, genere un informe nuevo desde la plataforma.',
    'Elimine las copias que ya no necesite. Si lo imprime, destruya el papel al terminar.',
    'El documento indica en la portada quién lo generó y cuándo: usted responde por las copias que comparta.',
  ])
  l.subtitulo('Acceso a la plataforma')
  l.vinetas([
    'Las cuentas son personales. No comparta su contraseña ni deje la sesión abierta en equipos de uso común.',
    'El rol Usuario solo consulta y descarga reportes. El rol Administrador además registra y modifica entidades, servicios y evaluaciones.',
    'Use contraseñas largas y distintas a las de otros servicios. Cámbiela si sospecha que alguien más la conoce.',
    'Cierre sesión al terminar. La sesión caduca sola pasado un tiempo y hay que volver a ingresar.',
  ])
  l.subtitulo('Protección de datos personales')
  l.parrafo('El directorio puede incluir nombre, correo y teléfono de responsables de tecnología de las entidades. Esos datos se usan únicamente para la coordinación institucional de la interoperabilidad, conforme a la Ley 1581 de 2012 de protección de datos personales. No los use para fines distintos ni los entregue a terceros.')
  l.subtitulo('Medidas técnicas de la plataforma', 62)
  l.tabla(
    ['Medida', 'Para qué sirve'],
    [
      ['Autenticación con credenciales y sesión con vencimiento', 'Solo entran personas autorizadas y la sesión no queda abierta indefinidamente.'],
      ['Contraseñas almacenadas cifradas (bcrypt)', 'Nadie, ni el administrador, puede leer las contraseñas.'],
      ['Control por roles', 'Las acciones de escritura exigen rol Administrador.'],
      ['Bloqueo por intentos fallidos y límite de solicitudes', 'Dificulta adivinar contraseñas y saturar el servicio.'],
      ['Conexión cifrada (HTTPS) y cabeceras de seguridad', 'Protege la información en tránsito y reduce ataques desde el navegador.'],
      ['Registro de accesos', 'Permite revisar quién ingresó y cuándo.'],
    ],
    { columnStyles: { 0: { cellWidth: 72, fontStyle: 'bold' } } },
  )
  l.subtitulo('Si ocurre un incidente', 30)
  l.vinetas([
    'Si pierde este documento, lo envió a quien no debía o sospecha un acceso no autorizado, avise de inmediato al administrador de la plataforma.',
    'Indique qué ocurrió, cuándo y qué información estaba involucrada. No intente ocultarlo ni resolverlo por su cuenta.',
    'El acceso no autorizado a sistemas y la violación de datos personales son delitos en Colombia (Ley 1273 de 2009).',
  ])
  l.subtitulo('Marco normativo que aplica la plataforma', 40)
  l.tabla(
    ['Norma', 'Qué exige', 'Cómo lo cumple la plataforma'],
    MARCO_NORMATIVO.map((n) => [`${n.norma}\n${n.tema}`, n.exige, n.aplica]),
    { columnStyles: { 0: { cellWidth: 52, fontStyle: 'bold' } } },
  )
  l.parrafo('Referencia informativa para el proyecto académico; no reemplaza la asesoría jurídica de cada entidad.')

  encabezadosYPies(doc, datos)
  return doc
}

export default construirInforme
