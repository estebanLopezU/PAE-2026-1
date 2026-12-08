// Vista en mapa de la red: solo Colombia, con sus departamentos, el nucleo en la capital,
// los sectores en un anillo alrededor y cada entidad en su ubicacion.
// Los marcadores usan claves estables: si se recrearan al pasar el cursor, el clic se perderia.
import { useEffect, useMemo, useState } from 'react'
import { MapContainer, CircleMarker, Polygon, Polyline, Tooltip, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { arco, claveDepartamento } from './geoRed'
import { DEPARTAMENTOS_COLOMBIA } from './departamentosColombia'

const ORO = '#FBBF24'
const DURACION_ENTRADA = 3400

function Controlador({ mapaRef, enfoque, limites, inclinado }) {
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
  // Inclinado, el arrastre y el zoom no coinciden con el cursor: se bloquean y se muestra todo.
  useEffect(() => {
    const controles = [mapa.dragging, mapa.scrollWheelZoom, mapa.doubleClickZoom, mapa.touchZoom, mapa.boxZoom, mapa.keyboard]
    controles.forEach((c) => c && (inclinado ? c.disable() : c.enable()))
    if (inclinado) mapa.fitBounds(limites, { animate: false })
  }, [inclinado, mapa, limites])
  return null
}

const idDe = (extremo) => (typeof extremo === 'object' ? extremo.id : extremo)

export default function MapaConexiones({
  nodos,
  enlaces,
  posiciones,
  limites,
  estrecho = false,
  inclinado = false,
  departamentos = [],
  nodosResaltados,
  enlacesResaltados,
  seleccion,
  enfoque,
  mapaRef,
  onSeleccionar,
  onPasar,
  onDepartamento,
}) {
  const porId = useMemo(() => new Map(nodos.map((n) => [n.id, n])), [nodos])

  // Los elementos creados durante la entrada aparecen en cascada; los posteriores, sin animar.
  const [entrando, setEntrando] = useState(true)
  useEffect(() => {
    const t = setTimeout(() => setEntrando(false), DURACION_ENTRADA)
    return () => clearTimeout(t)
  }, [])
  const entra = (paso) => (entrando ? `aparece ap-${Math.min(14, Math.max(0, Math.round(paso)))}` : '')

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
            i,
            puntos: enlace.type === 'data' ? arco(a, b, i) : [a, b],
            clase: deNucleo ? 'nucleo' : deSector ? 'sector' : 'datos',
            color: deNucleo ? ORO : deSector ? origen.color || '#94A3B8' : '#3B82F6',
            // La velocidad del pulso depende del protocolo de la conexion.
            ritmo: enlace.protocol === 'REST' ? 'rapido' : enlace.protocol === 'SOAP' ? 'lento' : 'medio',
          }
        })
        .filter(Boolean),
    [enlaces, porId, posiciones],
  )

  const infoDepartamentos = useMemo(() => {
    const porClave = new Map(departamentos.map((d) => [claveDepartamento(d.nombre), d]))
    const maximo = Math.max(1, ...departamentos.map((d) => d.total))
    return DEPARTAMENTOS_COLOMBIA.map((d) => {
      const dato = porClave.get(claveDepartamento(d.nombre))
      const total = dato?.total || 0
      return { ...d, dato, total, intensidad: total ? 0.14 + 0.5 * Math.sqrt(total / maximo) : 0.05 }
    })
  }, [departamentos])

  const hayResaltado = nodosResaltados.size > 0 || enlacesResaltados.size > 0
  const departamentoElegido = seleccion?.level === 'departamento' ? claveDepartamento(seleccion.name) : ''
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
  const radioNucleo = estrecho ? 16 : 26

  return (
    <div className={`escena-mapa ${inclinado ? 'escena-inclinada' : ''}`}>
      <MapContainer
        bounds={limites}
        maxBoundsViscosity={1}
        zoomSnap={0.05}
        zoomDelta={0.5}
        maxZoom={12}
        zoomControl={false}
        attributionControl={false}
        className="mapa-red h-full w-full"
        style={{ background: 'transparent', zIndex: 0 }}
      >
        <Controlador mapaRef={mapaRef} enfoque={enfoque} limites={limites} inclinado={inclinado} />

        {/* Departamentos: mas intenso cuantas mas entidades tiene */}
        {infoDepartamentos.map((d) => {
          const elegido = departamentoElegido && claveDepartamento(d.nombre) === departamentoElegido
          const estilo = {
            color: elegido ? '#7DD3FC' : '#3B82F6',
            weight: elegido ? 2.2 : 0.8,
            opacity: elegido ? 1 : 0.55,
            fillColor: elegido ? '#38BDF8' : '#2563EB',
            fillOpacity: elegido ? 0.45 : d.intensidad,
          }
          return (
            <Polygon
              key={`${d.nombre}-${elegido ? 'e' : 'n'}`}
              positions={d.anillos}
              className={`departamento ${entra(0)}`}
              pathOptions={estilo}
              eventHandlers={{
                mouseover: (ev) => ev.target.setStyle({ fillOpacity: Math.min(0.7, estilo.fillOpacity + 0.2), weight: 1.8, color: '#7DD3FC' }),
                mouseout: (ev) => ev.target.setStyle(estilo),
                click: () => d.dato && onDepartamento && onDepartamento(elegido ? '' : d.dato.nombre),
              }}
            >
              <Tooltip sticky className="etiqueta-red">
                <strong>{d.dato?.nombre || d.nombre}</strong>
                <br />
                {d.total ? `${d.total} ${d.total === 1 ? 'entidad' : 'entidades'} · clic para ver sus conexiones` : 'Sin entidades registradas'}
              </Tooltip>
            </Polygon>
          )
        })}

        {trazos.map(({ enlace, i, puntos, clase, color }) => {
          const activo = enlacesResaltados.has(enlace)
          const base = clase === 'nucleo' ? 0.4 : clase === 'sector' ? 0.1 : 0.22
          return (
            <Polyline
              key={`${i}-${activo ? 'a' : hayResaltado ? 'd' : 'n'}`}
              positions={puntos}
              interactive={false}
              className={entra(clase === 'nucleo' ? 3 : clase === 'sector' ? 10 : 12)}
              pathOptions={{
                color: activo && clase === 'datos' ? '#60A5FA' : color,
                weight: activo ? (clase === 'datos' ? 2.2 : 1.8) : clase === 'nucleo' ? 1.2 : 1,
                opacity: activo ? 0.9 : hayResaltado ? 0.04 : base,
              }}
            />
          )
        })}

        {/* Pulsos de datos que viajan por cada conexion */}
        {trazos
          .filter((t) => t.clase === 'datos' && (!hayResaltado || enlacesResaltados.has(t.enlace)))
          .map(({ enlace, i, puntos, ritmo }) => {
            const activo = enlacesResaltados.has(enlace)
            return (
              <Polyline
                key={`p-${i}-${activo ? 'a' : 'n'}`}
                positions={puntos}
                interactive={false}
                className={`pulso-datos pulso-${ritmo} pd-${i % 7} ${activo ? 'pulso-activo' : ''}`}
                pathOptions={{ color: activo ? '#E0F2FE' : '#7DD3FC', weight: activo ? 4 : 2.4, opacity: activo ? 1 : 0.85, lineCap: 'round' }}
              />
            )
          })}

        {/* Ondas que salen del nucleo */}
        {nucleo && posiciones.has(nucleo.id) && !estadoNucleo.atenuado &&
          [0, 1].map((k) => (
            <CircleMarker
              key={`onda-${k}`}
              center={posiciones.get(nucleo.id)}
              radius={radioNucleo}
              interactive={false}
              className={`onda-nucleo onda-${k}`}
              pathOptions={{ color: ORO, weight: 1.4, opacity: 0.9, fill: false }}
            />
          ))}

        {/* Nucleo: un halo sobre la capital, debajo de las entidades para no taparlas */}
        {nucleo && posiciones.has(nucleo.id) && (
          <CircleMarker
            center={posiciones.get(nucleo.id)}
            radius={radioNucleo}
            className={entra(2)}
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

        {entidades.map((nodo, k) => {
          const e = estado(nodo)
          return (
            <CircleMarker
              key={nodo.id}
              center={posiciones.get(nodo.id)}
              radius={(e.elegido ? 8 : e.resaltado ? 6 : 4.5) * (estrecho ? 0.75 : 1)}
              className={entra(7 + (k % 5))}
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

        {sectores.map((nodo, k) => {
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
              className={entra(4 + (k % 4))}
              pathOptions={{
                color: e.elegido ? '#FFFFFF' : color,
                weight: e.elegido ? 2.5 : estrecho ? 3 : 5,
                opacity: e.elegido ? 1 : e.atenuado ? 0.1 : 0.35,
                fillColor: color,
                fillOpacity: e.atenuado ? 0.25 : 1,
              }}
              eventHandlers={eventos(nodo)}
            >
              <Tooltip permanent direction={direccion} offset={desplazamiento} className={`rotulo-red ${estrecho ? 'rotulo-chico' : ''}`}>
                {nodo.name}
              </Tooltip>
            </CircleMarker>
          )
        })}
      </MapContainer>
    </div>
  )
}
