// Vista en mapa de la red: cada entidad en su ubicacion y sus conexiones como arcos.
import { useEffect, useMemo } from 'react'
import { MapContainer, TileLayer, CircleMarker, Polyline, Tooltip, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { arco, ubicarNodos } from './geoRed'

const CENTRO_COLOMBIA = [4.6, -73.6]
const ZOOM_INICIAL = 6

function Controlador({ mapaRef, enfoque }) {
  const mapa = useMap()
  useEffect(() => {
    mapaRef.current = mapa
    return () => {
      mapaRef.current = null
    }
  }, [mapa, mapaRef])
  useEffect(() => {
    if (enfoque) mapa.flyTo(enfoque.posicion, Math.max(mapa.getZoom(), enfoque.zoom), { duration: 0.8 })
  }, [enfoque, mapa])
  return null
}

const idDe = (extremo) => (typeof extremo === 'object' ? extremo.id : extremo)

export default function MapaConexiones({
  nodos,
  enlaces,
  nodosResaltados,
  enlacesResaltados,
  seleccion,
  enfoque,
  mapaRef,
  onSeleccionar,
  onPasar,
}) {
  const ubicados = useMemo(() => ubicarNodos(nodos), [nodos])
  const porId = useMemo(() => new Map(ubicados.map((n) => [n.nodo.id, n])), [ubicados])

  const arcos = useMemo(
    () =>
      enlaces
        .map((enlace, i) => {
          const a = porId.get(idDe(enlace.source))
          const b = porId.get(idDe(enlace.target))
          if (!a || !b) return null
          return { enlace, puntos: arco(a.posicion, b.posicion, i) }
        })
        .filter(Boolean),
    [enlaces, porId],
  )

  const hayResaltado = nodosResaltados.size > 0 || enlacesResaltados.size > 0

  return (
    <MapContainer
      center={CENTRO_COLOMBIA}
      zoom={ZOOM_INICIAL}
      minZoom={5}
      maxZoom={14}
      zoomControl={false}
      attributionControl
      className="mapa-red h-full w-full"
      style={{ background: '#050a18', zIndex: 0 }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        className="teselas-oscuras"
      />
      <Controlador mapaRef={mapaRef} enfoque={enfoque} />

      {arcos.map(({ enlace, puntos }, i) => {
        const activo = enlacesResaltados.has(enlace)
        return (
          <Polyline
            key={`${i}-${activo ? 'a' : hayResaltado ? 'd' : 'n'}`}
            positions={puntos}
            interactive={false}
            className={activo ? 'flujo-conexion' : undefined}
            pathOptions={{
              color: activo ? '#60A5FA' : '#3B82F6',
              weight: activo ? 2.6 : 1,
              opacity: activo ? 0.95 : hayResaltado ? 0.05 : 0.28,
            }}
          />
        )
      })}

      {ubicados.map(({ nodo, posicion }) => {
        const elegido = seleccion && seleccion.id === nodo.id
        const resaltado = nodosResaltados.has(nodo)
        const atenuado = hayResaltado && !resaltado
        const color = nodo.color || '#3B82F6'
        return (
          <CircleMarker
            key={`${nodo.id}-${elegido ? 'e' : resaltado ? 'r' : atenuado ? 'a' : 'n'}`}
            center={posicion}
            radius={elegido ? 9 : resaltado ? 7 : 5}
            pathOptions={{
              color: elegido ? '#FFFFFF' : color,
              weight: elegido ? 2.5 : 1,
              fillColor: color,
              fillOpacity: atenuado ? 0.2 : 0.9,
              opacity: atenuado ? 0.25 : 1,
            }}
            eventHandlers={{
              click: () => onSeleccionar(nodo),
              mouseover: () => onPasar(nodo),
              mouseout: () => onPasar(null),
            }}
          >
            <Tooltip direction="auto" offset={[8, 0]} opacity={1} className="etiqueta-red">
              <strong>{nodo.acronym || nodo.name}</strong>
              {nodo.acronym ? ` · ${nodo.name}` : ''}
              <br />
              {nodo.department || 'Sin departamento'}
            </Tooltip>
          </CircleMarker>
        )
      })}
    </MapContainer>
  )
}
