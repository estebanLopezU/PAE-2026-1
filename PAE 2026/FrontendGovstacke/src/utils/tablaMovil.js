/**
 * Tablas en celular: las que llevan la clase «tabla-movil» se muestran como
 * tarjetas (ver estilos). Aquí se copia el título de cada columna, ya
 * traducido, a sus celdas (data-etiqueta), para que cada dato diga qué es.
 */
let pendiente = false

function etiquetar() {
  pendiente = false
  document.querySelectorAll('table.tabla-movil').forEach((tabla) => {
    const titulos = [...tabla.querySelectorAll('thead th')].map((th) => th.textContent.trim())
    tabla.querySelectorAll('tbody tr').forEach((fila) => {
      let i = 0
      for (const celda of fila.children) {
        const t = titulos[i] || ''
        if (celda.getAttribute('data-etiqueta') !== t) celda.setAttribute('data-etiqueta', t)
        i += celda.colSpan || 1
      }
    })
  })
}

export function iniciarTablasMovil() {
  if (typeof window === 'undefined' || typeof MutationObserver === 'undefined') return
  const programar = () => {
    if (pendiente) return
    pendiente = true
    requestAnimationFrame(etiquetar)
  }
  new MutationObserver(programar).observe(document.body, { childList: true, subtree: true, characterData: true })
  programar()
}
