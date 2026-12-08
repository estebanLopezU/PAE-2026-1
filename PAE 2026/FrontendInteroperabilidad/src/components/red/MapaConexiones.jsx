// Los marcadores usan claves estables: si se recrearan al pasar el cursor, el clic se perderia.
// Vista en mapa de la red: solo el territorio de Colombia, con el nucleo en la capital,
// los sectores en un anillo alrededor y cada entidad en su ubicacion.
import { useEffect, useMemo } from 'react'
import { MapContainer, CircleMarker, Polygon, Polyline, Tooltip, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { arco } from './geoRed'
import { CONTORNO_COLOMBIA } from './colombiaContorno'

const ORO = '#FBBF24'

function Controlador({ mapaRef, enfoque, limites }) {
  const mapa = useMap()
  useEffect(() => {
    mapaRef.current = mapa
    return () => {
      mapaRef.current = null
    }
  }, [mapa, mapaRef])
  // Encaja toda la red al abrir y cada vez que cambia el tamaño del recuadro.
  useEffect(() => {
    const encajar = () => {
      mapa.invalidateSize()
      mapa.setMaxBounds(limites)
      mapa.setMinZoom(0)
      mapa.fitBounds(limites, { animate: false })
      mapa.setMinZoom(mapa.getZoom())
    }
    encajar()
    const observador = new ResizeObserver(encajar)
    observador.observe(mapa.getContainer())
    return () => observador.disconnect()
  }, [mapa, limites])
  useEffect(() => {
    if (enfoque) mapa.flyTo(enfoque.posicion, Math.max(mapa.getZoom(), enfoque.zoom), { duration: 0.8 })
  }, [enfoque, mapa])
  return null
}

const idDe = (extremo) => (typeof extremo === 'object' ? extremo.id : extremo)

export default function MapaConexiones({
  nodos,
  enlaces,
  posiciones,
  limites,
  estrecho = false,
  nodosResaltados,
  enlacesResaltados,
  seleccion,
  enfoque,
  mapaRef,
  onSeleccionar,
  onPasar,
}) {
  const porId = useMemo(() => new Map(nodos.map((n) => [n.id, n])), [nodos])

  const trazos = useMemo(
    () =>
      enlaces
        .map((enlace, i) => {
          const origen = porId.get(idDe(enlace.source))
          const destino = porId.get(idDe(enlace.target))
          const a = origen && posiciones.get(origen.id)
          const b = destino && posiciones.get(destino.id)
          if (!a || !b) return null
          const deNucleo = enlace.type === 'structural' && origen.level === 'root'
          const deSector = enlace.type === 'structural' && !deNucleo
          return {
            enlace,
            puntos: enlace.type === 'data' ? arco(a, b, i) : [a, b],
            clase: deNucleo ? 'nucleo' : deSector ? 'sector' : 'datos',
            color: deNucleo ? ORO : deSector ? origen.color || '#94A3B8' : '#3B82F6',
          }
        })
        .filter(Boolean),
    [enlaces, porId, posiciones],
  )

  const hayResaltado = nodosResaltados.size > 0 || enlacesResaltados.size > 0
  const estado = (nodo) => {
    const elegido = Boolean(seleccion && seleccion.id === nodo.id)
    const resaltado = nodosResaltados.has(nodo)
    return { elegido, resaltado, atenuado: hayResaltado && !resaltado }
  }
  const eventos = (nodo) => ({
    click: () => onSeleccionar(nodo),
    mouseover: () => onPasar(nodo),
    mouseout: () => onPasar(null),
  })

  const nucleo = nodos.find((n) => n.level === 'root')
  const estadoNucleo = nucleo ? estado(nucleo) : null
  const sectores = nodos.filter((n) => n.level === 'hub' && posiciones.has(n.id))
  const entidades = nodos.filter((n) => n.level === 'entity' && posiciones.has(n.id))

  return (
    <MapContainer
      bounds={limites}
      maxBoundsViscosity={1}
      zoomSnap={0.05}
      zoomDelta={0.5}
      maxZoom={12}
      zoomControl={false}
      attributionControl={false}
      className="mapa-red h-full w-full"
      style={{ background: '#050a18', zIndex: 0 }}
    >
      <Controlador mapaRef={mapaRef} enfoque={enfoque} limites={limites} />

      {/* Solo el territorio de Colombia */}
      <Polygon
        positions={CONTORNO_COLOMBIA.map((anillo) => [anillo])}
        interactive={false}
        className="territorio-colombia"
        pathOptions={{ color: '#3B82F6', weight: 1.4, opacity: 0.75, fillColor: '#1E3A8A', fillOpacity: 0.22 }}
      />

      {trazos.map(({ enlace, puntos, clase, color }, i) => {
        const activo = enlacesResaltados.has(enlace)
        const base = clase === 'nucleo' ? 0.4 : clase === 'sector' ? 0.13 : 0.3
        return (
          <Polyline
            key={`${i}-${activo ? 'a' : hayResaltado ? 'd' : 'n'}`}
            positions={puntos}
            interactive={false}
            className={activo && clase === 'datos' ? 'flujo-conexion' : undefined}
            pathOptions={{
              color: activo && clase === 'datos' ? '#60A5FA' : color,
              weight: activo ? (clase === 'datos' ? 2.6 : 1.8) : clase === 'nucleo' ? 1.2 : 1,
              opacity: activo ? 0.95 : hayResaltado ? 0.04 : base,
            }}
          />
        )
      })}

      {/* Nucleo: un halo sobre la capital, debajo de las entidades para no taparlas */}
      {nucleo && posiciones.has(nucleo.id) && (
        <CircleMarker
          center={posiciones.get(nucleo.id)}
          radius={estrecho ? 16 : 26}
          pathOptions={{
            color: estadoNucleo.elegido ? '#FFFFFF' : ORO,
            weight: estadoNucleo.elegido ? 2.5 : 1.6,
            opacity: estadoNucleo.atenuado ? 0.3 : 0.95,
            fillColor: ORO,
            fillOpacity: estadoNucleo.atenuado ? 0.05 : 0.16,
          }}
          eventHandlers={eventos(nucleo)}
        >
          <Tooltip
            permanent
            direction={estrecho ? 'bottom' : 'right'}
            offset={estrecho ? [0, 16] : [26, 0]}
            className={`rotulo-red rotulo-nucleo ${estrecho ? 'rotulo-chico' : ''}`}
          >
            {nucleo.name}
          </Tooltip>
        </CircleMarker>
      )}

      {entidades.map((nodo) => {
        const e = estado(nodo)
        return (
          <CircleMarker
            key={nodo.id}
            center={posiciones.get(nodo.id)}
            radius={(e.elegido ? 8 : e.resaltado ? 6 : 4.5) * (estrecho ? 0.75 : 1)}
            pathOptions={{
              color: e.elegido ? '#FFFFFF' : '#0B1220',
              weight: e.elegido ? 2.5 : 0.8,
              fillColor: nodo.color || '#3B82F6',
              fillOpacity: e.atenuado ? 0.18 : 0.95,
              opacity: e.atenuado ? 0.2 : 1,
            }}
            eventHandlers={eventos(nodo)}
          >
            <Tooltip direction="auto" offset={[8, 0]} opacity={1} className="etiqueta-red">
              <strong>{nodo.acronym || nodo.name}</strong>
              {nodo.acronym ? ` · ${nodo.name}` : ''}
              <br />
              {nodo.sector} · {nodo.department || 'Sin departamento'}
            </Tooltip>
          </CircleMarker>
        )
      })}

      {sectores.map((nodo) => {
        const e = estado(nodo)
        const color = nodo.color || '#10B981'
        const pos = posiciones.get(nodo.id)
        const izquierda = pos[1] < -73.6
        const arriba = pos[0] > 4.4
        // En celular el rotulo va arriba o abajo del sector para no salirse por los lados.
        const direccion = estrecho ? (arriba ? 'top' : 'bottom') : izquierda ? 'left' : 'right'
        const desplazamiento = estrecho ? [0, arriba ? -9 : 9] : [izquierda ? -12 : 12, 0]
        return (
          <CircleMarker
            key={nodo.id}
            center={pos}
            radius={(e.elegido ? 13 : 10) * (estrecho ? 0.7 : 1)}
            pathOptions={{
              color: e.elegido ? '#FFFFFF' : color,
              weight: e.elegido ? 2.5 : estrecho ? 3 : 5,
              opacity: e.elegido ? 1 : e.atenuado ? 0.1 : 0.35,
              fillColor: color,
              fillOpacity: e.atenuado ? 0.25 : 1,
            }}
            eventHandlers={eventos(nodo)}
          >
            <Tooltip
              permanent
              direction={direccion}
              offset={desplazamiento}
              className={`rotulo-red ${estrecho ? 'rotulo-chico' : ''}`}
            >
              {nodo.name}
            </Tooltip>
          </CircleMarker>
        )
      })}
    </MapContainer>
  )
}
