/**
 * Traductor de la plataforma (español → inglés / portugués).
 *
 * La interfaz se escribe en español. Este módulo traduce lo que aparece en
 * pantalla usando un diccionario (traducciones.json) y un observador del DOM:
 * textos, placeholders, títulos, etiquetas de accesibilidad, gráficos SVG y
 * ventanas emergentes de los mapas. Para lo que no pasa por el DOM (PDF,
 * avisos, lienzos) se usa la función `tr()`.
 *
 * Reglas:
 * - Los textos con números variables se buscan con los números cambiados por
 *   {x} y se rellenan en el mismo orden.
 * - Las claves con {x} también funcionan como plantilla para cualquier valor.
 * - Lo que no está en el diccionario (nombres de entidades, datos oficiales)
 *   se deja tal cual: no se inventan traducciones.
 * - Un elemento con translate="no" o la clase "notranslate" no se traduce.
 */
import diccionario from './traducciones.json'

export const IDIOMAS = [
  { codigo: 'es', corto: 'ES', nombre: 'Español', locale: 'es-CO' },
  { codigo: 'en', corto: 'EN', nombre: 'English', locale: 'en-US' },
  { codigo: 'pt', corto: 'PT', nombre: 'Português', locale: 'pt-BR' },
]
const CLAVE = 'pae_idioma'
const CODIGOS = IDIOMAS.map((i) => i.codigo)

function idiomaInicial() {
  try {
    const url = new URLSearchParams(window.location.search).get('lang')
    if (CODIGOS.includes(url)) {
      localStorage.setItem(CLAVE, url)
      return url
    }
    const guardado = localStorage.getItem(CLAVE)
    if (CODIGOS.includes(guardado)) return guardado
    const nav = (navigator.language || 'es').slice(0, 2).toLowerCase()
    return CODIGOS.includes(nav) ? nav : 'es'
  } catch {
    return 'es'
  }
}

let idioma = typeof window === 'undefined' ? 'es' : idiomaInicial()

export const idiomaActual = () => idioma
export const localeActual = () => (IDIOMAS.find((i) => i.codigo === idioma) || IDIOMAS[0]).locale

// ── Índices del diccionario ───────────────────────────────────────────────
const NUM = /\d+(?:[.,]\d+)*/g
const indices = {}

function escaparRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function indice(lang) {
  if (indices[lang]) return indices[lang]
  const tabla = diccionario[lang] || {}
  const exacto = new Map()
  const minusculas = new Map()
  const plantillas = []
  for (const [es, otro] of Object.entries(tabla)) {
    const clave = es.replace(/\s+/g, ' ').trim()
    exacto.set(clave, otro)
    minusculas.set(clave.toLowerCase(), otro)
    if (clave.includes('{x}')) {
      const fijas = clave.split('{x}')
      // Solo plantillas con bastante texto fijo: «{x} de {x}» casaría con
      // nombres propios como «Ministerio de Educación».
      if ((fijas.join('').match(/[A-Za-zÁÉÍÓÚáéíóúñÑ]/g) || []).length < 8) continue
      const partes = fijas.map(escaparRegex)
      plantillas.push({ re: new RegExp('^' + partes.join('([\\s\\S]+?)') + '$'), otro })
    }
  }
  // Primero las plantillas más específicas (más texto fijo).
  plantillas.sort((a, b) => b.re.source.length - a.re.source.length)
  indices[lang] = { exacto, minusculas, plantillas, cache: new Map() }
  return indices[lang]
}

function rellenar(plantilla, valores) {
  let i = 0
  return plantilla.replace(/\{x\}/g, () => (i < valores.length ? valores[i++] : ''))
}

function conMismaMayuscula(origen, traduccion) {
  if (origen === origen.toUpperCase() && /[A-ZÁÉÍÓÚÑ]/.test(origen)) return traduccion.toUpperCase()
  if (origen[0] && origen[0] === origen[0].toUpperCase()) return traduccion[0].toUpperCase() + traduccion.slice(1)
  return traduccion
}

/** Traduce un texto suelto al idioma activo (o al indicado). */
export function tr(texto, lang = idioma) {
  if (lang === 'es' || typeof texto !== 'string' || !texto) return texto
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(texto)
  const nucleo = m[2].replace(/\s+/g, ' ')
  if (!nucleo || !/[A-Za-zÁÉÍÓÚáéíóúñÑ]/.test(nucleo)) return texto
  const idx = indice(lang)
  let res = idx.cache.get(nucleo)
  if (res === undefined) {
    res = buscar(nucleo, idx)
    if (idx.cache.size > 5000) idx.cache.clear()
    idx.cache.set(nucleo, res)
  }
  if (res === null && m[2].includes('\n')) {
    // Celdas con varias líneas (por ejemplo, norma y tema): línea por línea.
    const lineas = m[2].split('\n')
    const trad = lineas.map((l) => tr(l, lang))
    if (trad.some((t, k) => t !== lineas[k])) return m[1] + trad.join('\n') + m[3]
  }
  return res === null ? texto : m[1] + res + m[3]
}

function buscar(s, idx) {
  if (idx.exacto.has(s)) return idx.exacto.get(s)
  const min = idx.minusculas.get(s.toLowerCase())
  if (min) return conMismaMayuscula(s, min)
  const numeros = s.match(NUM)
  if (numeros) {
    const conX = s.replace(NUM, '{x}')
    if (idx.exacto.has(conX)) return rellenar(idx.exacto.get(conX), numeros)
    const minX = idx.minusculas.get(conX.toLowerCase())
    if (minX) return rellenar(conMismaMayuscula(conX, minX), numeros)
  }
  for (const p of idx.plantillas) {
    const r = p.re.exec(s)
    // Los valores cortos capturados solo se traducen si son una entrada exacta
    // (un nivel, un sector): los nombres propios se dejan como están. Los
    // largos (frases que arma el servidor) se buscan completas.
    if (r) return rellenar(p.otro, r.slice(1).map((v) => (v.length > 40 ? buscar(v.trim(), idx) ?? v : exacto(v, idx))))
  }
  // Listas separadas por comas en las que cada elemento está en el diccionario.
  if (s.includes(', ')) {
    const items = s.split(', ')
    const trad = items.map((i) => exacto(i, idx))
    if (trad.every((t, k) => t !== items[k])) return trad.join(', ')
  }
  // Enumeraciones con punto y coma que arma el servidor.
  if (s.includes('; ')) {
    const items = s.split('; ')
    const trad = items.map((i) => buscar(i, idx))
    if (trad.every((t) => t !== null)) return trad.join('; ')
  }
  // Párrafos armados con varias frases: se traduce frase por frase.
  const frases = s.split(/(?<=[.!?])\s+(?=[¿¡A-ZÁÉÍÓÚÑ«"0-9])/)
  if (frases.length > 1) {
    let alguna = false
    const unidas = frases.map((f) => {
      const t = buscar(f, idx)
      if (t !== null) alguna = true
      return t === null ? f : t
    })
    if (alguna) return unidas.join(' ')
  }
  return null
}

function exacto(v, idx) {
  const [, antes, t, despues] = /^(\s*)([\s\S]*?)(\s*)$/.exec(v)
  let r = idx.exacto.get(t)
  if (r === undefined) {
    const min = idx.minusculas.get(t.toLowerCase())
    if (min) r = conMismaMayuscula(t, min)
  }
  if (r === undefined) {
    // Fragmentos con cifras («y 124 por valorar»): misma búsqueda exacta con {x}.
    const numeros = t.match(NUM)
    const conX = numeros && t.replace(NUM, '{x}')
    const otro = conX && (idx.exacto.get(conX) ?? idx.minusculas.get(conX.toLowerCase()))
    if (otro) r = rellenar(conMismaMayuscula(conX, otro), numeros)
  }
  return r === undefined ? v : antes + r + despues
}

// ── Traducción del DOM ────────────────────────────────────────────────────
const ATRIBUTOS = ['placeholder', 'title', 'aria-label', 'alt', 'aria-description']
const textos = new WeakMap() // nodo de texto → { es, puesto }
const atributos = new WeakMap() // elemento → { [atributo]: { es, puesto } }
const EXCLUIR = 'script,style,textarea,code,pre,[translate="no"],.notranslate'

function excluido(el) {
  return !el || (el.closest && el.closest(EXCLUIR))
}

function traducirTexto(nodo) {
  if (excluido(nodo.parentElement)) return
  const valor = nodo.nodeValue
  let reg = textos.get(nodo)
  if (!reg || valor !== reg.puesto) {
    reg = { es: valor, puesto: valor }
    textos.set(nodo, reg)
  }
  const nuevo = idioma === 'es' ? reg.es : tr(reg.es)
  reg.puesto = nuevo
  if (nuevo !== valor) nodo.nodeValue = nuevo
}

function traducirAtributos(el) {
  if (excluido(el)) return
  for (const a of ATRIBUTOS) {
    if (!el.hasAttribute(a)) continue
    const valor = el.getAttribute(a)
    let mapa = atributos.get(el)
    if (!mapa) atributos.set(el, (mapa = {}))
    let reg = mapa[a]
    if (!reg || valor !== reg.puesto) reg = mapa[a] = { es: valor, puesto: valor }
    const nuevo = idioma === 'es' ? reg.es : tr(reg.es)
    reg.puesto = nuevo
    if (nuevo !== valor) el.setAttribute(a, nuevo)
  }
}

function recorrer(raiz) {
  if (!raiz) return
  if (raiz.nodeType === 3) return traducirTexto(raiz)
  if (raiz.nodeType !== 1 && raiz.nodeType !== 9 && raiz.nodeType !== 11) return
  if (raiz.nodeType === 1) traducirAtributos(raiz)
  const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT)
  let n
  while ((n = w.nextNode())) {
    if (n.nodeType === 3) traducirTexto(n)
    else traducirAtributos(n)
  }
}

let observador = null

/** Arranca la traducción automática del documento. Se llama una vez en main.jsx. */
export function iniciarTraductor() {
  if (typeof window === 'undefined' || observador) return
  document.documentElement.lang = idioma
  observador = new MutationObserver((cambios) => {
    for (const c of cambios) {
      if (c.type === 'characterData') traducirTexto(c.target)
      else if (c.type === 'attributes') traducirAtributos(c.target)
      else c.addedNodes.forEach(recorrer)
    }
  })
  observador.observe(document.documentElement, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ATRIBUTOS,
  })
  recorrer(document.documentElement)
}

const oyentes = new Set()
/** Avisa cuando cambia el idioma (para lienzos, gráficos o textos calculados). */
export function alCambiarIdioma(fn) {
  oyentes.add(fn)
  return () => oyentes.delete(fn)
}

export function cambiarIdioma(nuevo) {
  if (!CODIGOS.includes(nuevo) || nuevo === idioma) return
  idioma = nuevo
  try {
    localStorage.setItem(CLAVE, nuevo)
  } catch {
    /* sin almacenamiento: el cambio dura hasta recargar */
  }
  document.documentElement.lang = nuevo
  recorrer(document.documentElement)
  oyentes.forEach((fn) => fn(nuevo))
}

/** Añade ?lang= a un enlace hacia otra plataforma del proyecto. */
export function conIdioma(url) {
  if (!url || idioma === 'es') return url
  try {
    const u = new URL(url, window.location.href)
    u.searchParams.set('lang', idioma)
    return u.toString()
  } catch {
    return url
  }
}

/**
 * Envuelve un documento jsPDF para que todo su texto salga en el idioma activo.
 * Traduce antes de partir en líneas, para que el texto partido ya esté traducido.
 */
export function pdfTraducido(doc) {
  if (idioma === 'es') return doc
  const texto = doc.text.bind(doc)
  const partir = doc.splitTextToSize.bind(doc)
  const unir = (t) => (Array.isArray(t) ? t.map((x) => tr(x)) : tr(t))
  doc.text = (t, ...resto) => texto(unir(t), ...resto)
  doc.splitTextToSize = (t, ...resto) => partir(tr(t), ...resto)
  return doc
}

/** Traduce las celdas de las opciones de jspdf-autotable. */
export function tablaTraducida(opciones) {
  if (idioma === 'es') return opciones
  const celda = (c) =>
    typeof c === 'string' ? tr(c) : c && typeof c === 'object' && typeof c.content === 'string' ? { ...c, content: tr(c.content) } : c
  const filas = (f) => (Array.isArray(f) ? f.map((fila) => (Array.isArray(fila) ? fila.map(celda) : fila)) : f)
  return { ...opciones, head: filas(opciones.head), body: filas(opciones.body), foot: filas(opciones.foot) }
}

/** Frase traducida partida en palabras, para los titulares animados palabra por palabra. */
export function palabras(frase) {
  return tr(frase).split(' ')
}

/** El portal arma sus animaciones al cargar: al cambiar de idioma se recarga. */
export function recargarEnIdioma() {
  const url = new URL(window.location.href)
  url.searchParams.delete('lang')
  window.location.replace(url.toString())
}
