// Calculos de la vista en mapa de la red (sin dependencias, para poder probarlos).

const tieneUbicacion = (n) =>
  Number.isFinite(Number(n.latitude)) && Number.isFinite(Number(n.longitude)) && n.latitude !== null && n.longitude !== null

// Devuelve [{ nodo, posicion: [lat, lng] }] solo para nodos con coordenadas.
// Las entidades que comparten el mismo punto se separan en un circulo pequeño.
export function ubicarNodos(nodos) {
  const grupos = new Map()
  nodos.filter(tieneUbicacion).forEach((nodo) => {
    const clave = `${Number(nodo.latitude).toFixed(4)},${Number(nodo.longitude).toFixed(4)}`
    if (!grupos.has(clave)) grupos.set(clave, [])
    grupos.get(clave).push(nodo)
  })

  const resultado = []
  grupos.forEach((grupo) => {
    grupo.forEach((nodo, i) => {
      const lat = Number(nodo.latitude)
      const lng = Number(nodo.longitude)
      if (grupo.length === 1) {
        resultado.push({ nodo, posicion: [lat, lng] })
        return
      }
      const angulo = (i / grupo.length) * 2 * Math.PI
      const radio = 0.02
      resultado.push({ nodo, posicion: [lat + Math.sin(angulo) * radio, lng + Math.cos(angulo) * radio] })
    })
  })
  return resultado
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
