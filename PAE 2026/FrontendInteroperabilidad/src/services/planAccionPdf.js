// Plan de accion en PDF de una entidad, para entregarselo. Funcion pura:
// recibe el perfil que devuelve /ai/entidad/{id} y devuelve el documento.
import jsPDF from 'jspdf'
import { C, crearLienzo, encabezadosYPies, limpiar } from './informePdf'
import { pdfTraducido } from '../i18n/traductor'

const MARGEN = 16
const ESTADOS = { connected: 'Conectada a X-Road', pending: 'En proceso de vinculación', not_connected: 'Sin vincular' }
const SEGUIMIENTO = { pendiente: 'Pendiente', en_curso: 'En curso', cumplida: 'Cumplida' }
const decimal = (n) => (Number(n) || 0).toFixed(1).replace('.', ',')

export function nombreDelPlan(perfil, fecha = new Date()) {
  const nombre = String(perfil.nombre || 'entidad')
    .normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase()
  return `plan_de_accion_${nombre}_${fecha.toISOString().slice(0, 10)}.pdf`
}

// `elegidas`: claves de las acciones marcadas en el simulador (opcional).
export function construirPlan(perfil, { generadoEn = new Date().toISOString(), elegidas = null } = {}) {
  const doc = pdfTraducido(new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4', compress: true }))
  const l = crearLienzo(doc)
  doc.setProperties({ title: `Plan de acción - ${limpiar(perfil.nombre)}`, creator: 'X-Road Colombia - PAE 2026' })

  l.fuente(8.5, 'bold')
  l.color(C.azul)
  doc.text(limpiar('PLAN DE ACCIÓN DE INTEROPERABILIDAD'), MARGEN, l.y)
  l.y += 8
  l.fuente(18, 'bold')
  l.color(C.marino)
  doc.splitTextToSize(limpiar(perfil.nombre), 178).forEach((linea) => {
    doc.text(linea, MARGEN, l.y)
    l.y += 8
  })
  l.parrafo([perfil.sector, perfil.departamento, ESTADOS[perfil.estado] || ESTADOS.not_connected].filter(Boolean).join('  ·  '), { color: C.suave })
  l.y += 2

  const registrada = perfil.registrada
  l.tarjetas([
    { valor: perfil.probabilidad === null ? '-' : `${Math.round(perfil.probabilidad)} %`, etiqueta: 'Parecido con las conectadas', nota: 'Según el modelo de la plataforma' },
    { valor: registrada ? `${Math.round(registrada.puntaje)} / 100` : '-', etiqueta: 'Última evaluación', nota: registrada ? `Nivel ${registrada.nivel} · ${registrada.nivel_nombre}` : 'Sin evaluación registrada', color: C.verde },
    { valor: `${decimal(perfil.calidad?.porcentaje)} %`, etiqueta: 'Datos completos', nota: `${perfil.calidad?.completos ?? 0} de ${perfil.calidad?.revisados ?? 0} datos revisados`, color: C.ambar },
  ])

  l.subtitulo('Situación actual')
  l.parrafo(perfil.voz)

  l.subtitulo('Qué hacer, en orden de impacto', 40)
  if (perfil.acciones.length) {
    l.tabla(
      ['#', 'Acción', 'Qué falta hoy', 'Lineamiento', 'Puntos', 'Estado'],
      perfil.acciones.map((a, i) => [
        String(i + 1), a.accion, a.detalle, a.lineamientos.join(', '), `+${decimal(a.ganancia)}`,
        SEGUIMIENTO[a.seguimiento?.estado] || SEGUIMIENTO.pendiente,
      ]),
      { columnStyles: { 0: { cellWidth: 7 }, 3: { cellWidth: 25 }, 4: { halign: 'right', cellWidth: 15 }, 5: { cellWidth: 19 } } },
    )
    const claves = elegidas && elegidas.length ? elegidas : perfil.acciones.slice(0, 3).map((a) => a.clave)
    const suma = perfil.acciones.filter((a) => claves.includes(a.clave)).reduce((t, a) => t + a.ganancia, 0)
    const final = Math.min(100, perfil.estimacion.puntaje + suma)
    l.aviso(
      elegidas && elegidas.length ? `Con las ${claves.length} acciones elegidas en el simulador` : `Con las ${claves.length} primeras acciones`,
      `La madurez estimada por datos pasaría de ${decimal(perfil.estimacion.puntaje)} a ${decimal(final)} puntos sobre 100. Los puntos de cada acción salen de la fórmula de estimación de la plataforma, organizada según los lineamientos del Marco de Interoperabilidad de MinTIC.`,
      C.verde,
    )
  } else {
    l.aviso('Sin pendientes', 'La entidad cumple todos los criterios que la plataforma puede medir con sus datos.', C.verde)
  }

  if (perfil.calidad?.faltan?.length) {
    l.subtitulo('Datos que faltan por registrar en la plataforma', 20)
    l.vinetas(perfil.calidad.faltan.map((f) => `${f.campo}: ${f.detalle}`))
  }

  if (perfil.comparacion?.length) {
    l.subtitulo('Frente a las entidades ya conectadas', 30)
    l.tabla(
      ['Dato', 'Esta entidad', 'Conectadas (mediana)'],
      perfil.comparacion.map((c) => [c.nombre, decimal(c.valor), decimal(c.conectadas)]),
      { columnStyles: { 1: { halign: 'right', cellWidth: 32 }, 2: { halign: 'right', cellWidth: 40 } } },
    )
    if (perfil.parecidas?.length) {
      l.parrafo(`Entidades conectadas con datos parecidos, que pueden servir de referencia: ${perfil.parecidas.join(', ')}.`, { color: C.suave, tam: 8.8 })
    }
  }

  l.aviso(
    'Cómo leer este documento',
    'Es una orientación generada automáticamente con los datos registrados en la plataforma en la fecha indicada. La madurez estimada no reemplaza el autodiagnóstico oficial de MinTIC, y el parecido con las entidades conectadas no es una garantía ni una fecha de conexión.',
  )

  encabezadosYPies(doc, { generadoEn }, { titulo: 'Plan de acción por entidad', desde: 1 })
  return doc
}

export default construirPlan
