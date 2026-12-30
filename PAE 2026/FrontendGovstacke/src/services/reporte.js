// Archivos descargables del módulo de reportes. Se generan en el navegador con
// los mismos datos que se ven en pantalla.
import { etiquetaPrioridad, etiquetaTipo } from '../constants/actores'
import { localeActual, tr } from '../i18n/traductor'

const MITCHELL = {
  definitivo: 'Definitivo',
  expectante_dominante: 'Expectante · dominante',
  expectante_peligroso: 'Expectante · peligroso',
  expectante_dependiente: 'Expectante · dependiente',
  latente_inactivo: 'Latente · inactivo',
  latente_discrecional: 'Latente · discrecional',
  latente_demandante: 'Latente · demandante',
  no_relevante: 'No relevante',
}

export const etiquetaMitchell = (clave) => MITCHELL[clave] || String(clave || '').replace(/_/g, ' ')

const numero = (v) => (v === null || v === undefined || v === '' ? '' : String(Math.round(Number(v) * 100) / 100).replace('.', ','))

function celda(valor) {
  let texto = String(valor ?? '')
  // Evita que una hoja de cálculo interprete el texto como fórmula.
  if (/^[=+\-@]/.test(texto)) texto = `'${texto}`
  return /[";\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto
}

/** CSV con punto y coma y coma decimal, que es como lo abre Excel en español. */
export function csvActores(actores) {
  const cabecera = ['Actor', 'Tipo', 'Estado de valoración', 'Clasificación Mitchell', 'Prioridad', 'Índice de priorización', 'Índice de relacionamiento', 'Riesgo de conflicto', 'Posición', 'Expresión sugerida', 'Compromisos', 'Alertas']
  const filas = actores.map((a) => {
    const sin = Boolean(a.sin_valorar)
    return [
      a.nombre,
      etiquetaTipo(a.tipo),
      sin ? 'Sin valorar' : 'Valorado',
      sin ? '' : etiquetaMitchell(a.tipo_mitchell),
      sin ? '' : etiquetaPrioridad(a.nivel_prioridad),
      sin ? '' : numero(a.indice_priorizacion),
      sin ? '' : numero(a.indice_relacionamiento),
      sin ? '' : numero(a.riesgo_conflicto),
      sin ? '' : numero(a.posicion),
      sin ? '' : a.expresion_sugerida || '',
      a.compromisos ?? 0,
      a.alertas ?? 0,
    ]
  })
  return [cabecera, ...filas].map((f) => f.map(celda).join(';')).join('\r\n')
}

export function textoResumen(data, fecha = new Date()) {
  const r = data?.resumen || {}
  const lineas = [
    'GOVStake 360 · Resumen ejecutivo',
    `Generado el ${fecha.toLocaleDateString(localeActual(), { day: 'numeric', month: 'long', year: 'numeric' })}`,
    '',
    `Actores registrados: ${r.total_actores ?? 0}`,
    `Actores valorados: ${r.actores_valorados ?? 0}`,
    `Pendientes de valoración: ${r.pendientes_evaluacion ?? 0}`,
    `Definitivos: ${r.actores_definitivos ?? 0}`,
    `Con riesgo de conflicto alto: ${r.actores_riesgo_alto ?? 0}`,
    `Compromisos abiertos: ${r.compromisos_pendientes ?? 0}`,
    `Alertas sin leer: ${r.alertas_activas ?? 0}`,
    `Índice de relacionamiento promedio (actores valorados): ${numero(r.indice_relacionamiento_promedio)}`,
    '',
    'RECOMENDACIONES',
  ]
  ;(data?.recomendaciones || []).forEach((rec, i) => {
    lineas.push('', `${i + 1}. [${String(rec.severidad || '').toUpperCase()}] ${rec.titulo}`, `   ${rec.detalle}`)
    if (rec.actores?.length) lineas.push(`   Actores: ${rec.actores.join(', ')}`)
  })
  return lineas.map((l) => tr(l)).join('\r\n')
}

export function descargar(nombre, contenido, tipo) {
  // El BOM hace que Excel lea bien las tildes.
  const blob = new Blob(['﻿', contenido], { type: `${tipo};charset=utf-8` })
  const url = URL.createObjectURL(blob)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombre
  document.body.appendChild(enlace)
  enlace.click()
  enlace.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
