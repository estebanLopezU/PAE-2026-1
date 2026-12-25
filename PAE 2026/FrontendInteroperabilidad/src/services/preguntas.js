/** Utilidades del panel «¿Preguntas?»: tiempos y texto de las respuestas. */

/** 83.4 → «1:23». */
export function formatoTiempo(segundos) {
  const s = Math.max(0, Math.round(Number(segundos) || 0))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** Parte un texto con **resaltados** en trozos { texto, fuerte }. */
export function trozos(texto) {
  return String(texto || '')
    .split(/(\*\*[^*]+\*\*)/)
    .filter(Boolean)
    .map((t) => (t.startsWith('**') && t.endsWith('**') ? { texto: t.slice(2, -2), fuerte: true } : { texto: t, fuerte: false }))
}

/** El texto sin marcas, para buscar. */
export function textoPlano(texto) {
  return String(texto || '').replace(/\*\*/g, '').replace(/^=\s*/, '')
}
