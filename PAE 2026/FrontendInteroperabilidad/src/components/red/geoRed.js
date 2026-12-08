// Calculos de la vista en mapa de la red (sin dependencias, para poder probarlos).

// Capital de cada departamento: se usa cuando una entidad no tiene coordenadas.
const CAPITALES = {
  amazonas: [-4.21, -69.94], antioquia: [6.25, -75.57], arauca: [7.08, -70.76], atlantico: [10.97, -74.8],
  bogota: [4.61, -74.08], bolivar: [10.4, -75.51], boyaca: [5.54, -73.36], caldas: [5.07, -75.52],
  caqueta: [1.61, -75.61], casanare: [5.34, -72.4], cauca: [2.44, -76.61], cesar: [10.47, -73.25],
  choco: [5.69, -76.66], cordoba: [8.75, -75.88], cundinamarca: [4.61, -74.08], guainia: [3.87, -67.92],
  guaviare: [2.57, -72.64], huila: [2.93, -75.29], guajira: [11.54, -72.91], magdalena: [11.24, -74.2],
  meta: [4.14, -73.63], narino: [1.21, -77.28], santander: [7.12, -73.12], nortedesantander: [7.89, -72.5],
  putumayo: [1.15, -76.65], quindio: [4.53, -75.68], risaralda: [4.81, -75.7], sanandres: [12.58, -81.7],
  sucre: [9.3, -75.4], tolima: [4.44, -75.23], valle: [3.45, -76.53], vaupes: [1.25, -70.23], vichada: [6.19, -67.49],
}

export function capitalDe(departamento) {
  if (!departamento) return null
  const d = String(departamento).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z]/g, '')
  if (d.includes('bogota')) return CAPITALES.bogota
  if (d.includes('sanandres')) return CAPITALES.sanandres
  if (d.includes('guajira')) return CAPITALES.guajira
  if (d.includes('valle')) return CAPITALES.valle
  if (d.includes('santander') && d !== 'santander') return CAPITALES.nortedesantander
  return CAPITALES[d] || null
}

// [lat, lng] de una entidad: sus coordenadas o, si no tiene, la capital de su departamento.
export function coordenadasDe(nodo) {
  const lat = nodo.latitude
  const lng = nodo.longitude
  if (lat !== null && lat !== undefined && lng !== null && lng !== undefined && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng))) {
    return [Number(lat), Number(lng)]
  }
  return capitalDe(nodo.department)
}

// Devuelve [{ nodo, posicion: [lat, lng] }] para los nodos que se pueden ubicar.
// Las entidades que comparten el mismo punto se separan en un circulo pequeño.
export function ubicarNodos(nodos) {
  const grupos = new Map()
  nodos.forEach((nodo) => {
    const c = coordenadasDe(nodo)
    if (!c) return
    const clave = `${c[0].toFixed(3)},${c[1].toFixed(3)}`
    if (!grupos.has(clave)) grupos.set(clave, { centro: c, miembros: [] })
    grupos.get(clave).miembros.push(nodo)
  })

  const resultado = []
  grupos.forEach(({ centro, miembros }) => {
    miembros.forEach((nodo, i) => {
      if (miembros.length === 1) {
        resultado.push({ nodo, posicion: centro })
        return
      }
      const angulo = (i / miembros.length) * 2 * Math.PI
      const radio = Math.min(0.3, 0.03 + miembros.length * 0.006)
      resultado.push({ nodo, posicion: [centro[0] + Math.sin(angulo) * radio, centro[1] + Math.cos(angulo) * radio] })
    })
  })
  return resultado
}

// El nucleo va en la capital y los sectores en un anillo alrededor del pais.
export const NUCLEO = [4.61, -74.08]
const CENTRO_ANILLO = [4.4, -73.6]

// En pantallas angostas (celular) el anillo se hace alto y estrecho para que quepa.
export function anilloPara(estrecho = false) {
  const rLat = estrecho ? 11.6 : 10.2
  const rLng = estrecho ? 8.2 : 11.2
  const mLat = estrecho ? 2.4 : 1.2
  const mLng = estrecho ? 1.6 : 2.2
  return {
    rLat,
    rLng,
    limites: [
      [CENTRO_ANILLO[0] - rLat - mLat, CENTRO_ANILLO[1] - rLng - mLng],
      [CENTRO_ANILLO[0] + rLat + mLat, CENTRO_ANILLO[1] + rLng + mLng],
    ],
  }
}
export const LIMITES_RED = anilloPara(false).limites

// Posicion en el mapa de todos los nodos del grafo: Map(id -> [lat, lng]).
export function posicionesEnMapa(nodos, estrecho = false) {
  const mapa = new Map()
  const { rLat, rLng } = anilloPara(estrecho)
  ubicarNodos(nodos.filter((n) => n.level === 'entity')).forEach(({ nodo, posicion }) => mapa.set(nodo.id, posicion))
  const sectores = nodos.filter((n) => n.level === 'hub')
  sectores.forEach((hub, i) => {
    const angulo = (i / sectores.length) * 2 * Math.PI - Math.PI / 2
    mapa.set(hub.id, [CENTRO_ANILLO[0] - Math.sin(angulo) * rLat, CENTRO_ANILLO[1] + Math.cos(angulo) * rLng])
  })
  nodos.filter((n) => n.level === 'root').forEach((n) => mapa.set(n.id, NUCLEO))
  return mapa
}

// Arco suave entre dos puntos (curva cuadratica), como lista de [lat, lng].
export function arco(desde, hasta, indice = 0, pasos = 18) {
  const [lat1, lng1] = desde
  const [lat2, lng2] = hasta
  const dLat = lat2 - lat1
  const dLng = lng2 - lng1
  const distancia = Math.hypot(dLat, dLng)
  if (distancia < 1e-6) return [desde, hasta]
  // El punto de control se aparta de la recta; se alterna el lado para que
  // dos conexiones entre las mismas ciudades no queden una sobre otra.
  const lado = indice % 2 === 0 ? 1 : -1
  const curvatura = 0.18 * lado
  const cLat = (lat1 + lat2) / 2 - dLng * curvatura
  const cLng = (lng1 + lng2) / 2 + dLat * curvatura
  const puntos = []
  for (let k = 0; k <= pasos; k += 1) {
    const t = k / pasos
    const u = 1 - t
    puntos.push([u * u * lat1 + 2 * u * t * cLat + t * t * lat2, u * u * lng1 + 2 * u * t * cLng + t * t * lng2])
  }
  return puntos
}

const idDe = (extremo) => String(typeof extremo === 'object' ? extremo.id : extremo)

// Entidades conectadas con un conjunto de entidades (una sola o todo un departamento).
// Devuelve [{ node, linkCount, protocolos }] ordenado por numero de conexiones.
export function conexionesDe(idsMiembros, nodos, enlaces) {
  const miembros = new Set([...idsMiembros].map(String))
  const porId = new Map(nodos.map((n) => [String(n.id), n]))
  const conectadas = new Map()
  enlaces.forEach((enlace) => {
    if (enlace.type && enlace.type !== 'data') return
    const origen = idDe(enlace.source)
    const destino = idDe(enlace.target)
    let otro = null
    if (miembros.has(origen) && !miembros.has(destino)) otro = destino
    else if (miembros.has(destino) && !miembros.has(origen)) otro = origen
    if (!otro) return
    const nodo = porId.get(otro)
    if (!nodo || (nodo.level && nodo.level !== 'entity')) return
    if (!conectadas.has(otro)) conectadas.set(otro, { node: nodo, linkCount: 0, protocolos: new Set() })
    const fila = conectadas.get(otro)
    fila.linkCount += 1
    if (enlace.protocol) fila.protocolos.add(enlace.protocol)
  })
  return [...conectadas.values()]
    .map((fila) => ({ ...fila, protocolos: [...fila.protocolos].sort() }))
    .sort((a, b) => b.linkCount - a.linkCount || String(a.node.name).localeCompare(String(b.node.name), 'es'))
}

// Departamentos presentes en los nodos, con su numero de entidades.
export function departamentosDe(nodos) {
  const cuenta = new Map()
  nodos.forEach((n) => {
    if (!n.department) return
    cuenta.set(n.department, (cuenta.get(n.department) || 0) + 1)
  })
  return [...cuenta.entries()]
    .map(([nombre, total]) => ({ nombre, total }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
}
