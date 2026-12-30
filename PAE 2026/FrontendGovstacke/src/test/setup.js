import { vi } from 'vitest'

// Almacenamiento en memoria para las pruebas: segun la version de Node, jsdom
// no siempre expone un localStorage utilizable.
function crearAlmacen() {
  let datos = new Map()
  return {
    getItem: (clave) => (datos.has(clave) ? datos.get(clave) : null),
    setItem: (clave, valor) => datos.set(clave, String(valor)),
    removeItem: (clave) => datos.delete(clave),
    clear: () => { datos = new Map() },
    key: (indice) => [...datos.keys()][indice] ?? null,
    get length() { return datos.size },
  }
}

vi.stubGlobal('localStorage', crearAlmacen())

// Las pruebas verifican los textos en español, el idioma base de la plataforma.
localStorage.setItem('pae_idioma', 'es')
