// Vista 3D de la red: el nucleo al centro, los sectores en una esfera a su alrededor
// y las entidades orbitando cada sector. Gira sola y se puede mover con el dedo o el raton.
import { useEffect, useMemo, useRef } from 'react'
import ForceGraph3D from 'react-force-graph-3d'
import { tr } from '../../i18n/traductor'
import { posicionesEn3D } from './geoRed'

const ORO = '#FBBF24'
const idDe = (extremo) => String(typeof extremo === 'object' ? extremo.id : extremo)

export default function Red3D({ nodos, enlaces, ancho, alto, estrecho, idsResaltados, seleccionId, onSeleccionar, onPasar }) {
  const ref = useRef()

  // Copia propia: la vista 2D guarda sus posiciones dentro de los mismos nodos.
  const datos = useMemo(() => {
    const posiciones = posicionesEn3D(nodos)
    return {
      nodes: nodos.map((n) => {
        const [fx, fy, fz] = posiciones.get(n.id) || [0, 0, 0]
        return { id: n.id, name: n.name, acronym: n.acronym, level: n.level, color: n.color, fx, fy, fz, x: fx, y: fy, z: fz }
      }),
      links: enlaces.map((l) => ({ source: idDe(l.source), target: idDe(l.target), type: l.type, protocol: l.protocol })),
    }
  }, [nodos, enlaces])

  const colorSector = useMemo(() => new Map(nodos.filter((n) => n.level === 'hub').map((n) => [n.id, n.color])), [nodos])

  useEffect(() => {
    const grafo = ref.current
    if (!grafo) return undefined
    const controles = grafo.controls()
    controles.autoRotate = true
    controles.autoRotateSpeed = 0.9
    controles.enableDamping = true
    // Distancia suficiente para que toda la esfera quepa en el recuadro.
    grafo.cameraPosition({ x: 0, y: 160, z: estrecho ? 1850 : 1450 }, { x: 0, y: 0, z: 0 }, 0)
    // Deja de girar mientras la persona lo mueve, y retoma despues.
    let espera
    const pausar = () => {
      controles.autoRotate = false
      clearTimeout(espera)
      espera = setTimeout(() => {
        controles.autoRotate = true
      }, 4000)
    }
    controles.addEventListener('start', pausar)
    return () => {
      clearTimeout(espera)
      controles.removeEventListener('start', pausar)
    }
  }, [estrecho])

  const hayResaltado = idsResaltados.size > 0
  const atenuado = (id) => hayResaltado && !idsResaltados.has(id)
  const enlaceActivo = (l) => hayResaltado && idsResaltados.has(idDe(l.source)) && idsResaltados.has(idDe(l.target))

  return (
    <ForceGraph3D
      ref={ref}
      graphData={datos}
      width={ancho}
      height={alto}
      backgroundColor="rgba(0,0,0,0)"
      showNavInfo={false}
      controlType="orbit"
      enableNodeDrag={false}
      warmupTicks={0}
      cooldownTicks={0}
      nodeRelSize={4}
      nodeResolution={14}
      nodeOpacity={0.95}
      nodeVal={(n) => (n.id === seleccionId ? 2.2 : 1) * (n.level === 'root' ? 60 : n.level === 'hub' ? 16 : 2.2)}
      nodeColor={(n) => {
        if (atenuado(n.id)) return '#1E293B'
        if (n.id === seleccionId) return '#FFFFFF'
        return n.level === 'root' ? ORO : n.color || '#3B82F6'
      }}
      nodeLabel={(n) => (n.level === 'entity' && n.acronym ? `${n.acronym} · ${n.name}` : tr(n.name))}
      linkColor={(l) => {
        if (hayResaltado && !enlaceActivo(l)) return 'rgba(71,85,105,0.08)'
        if (l.type === 'data') return '#60A5FA'
        const origen = idDe(l.source)
        return origen === 'root' ? ORO : colorSector.get(origen) || '#94A3B8'
      }}
      linkOpacity={0.32}
      linkWidth={(l) => (enlaceActivo(l) ? 1.6 : 0)}
      linkDirectionalParticles={(l) => (l.type === 'data' && (!hayResaltado || enlaceActivo(l)) ? 2 : 0)}
      linkDirectionalParticleWidth={(l) => (enlaceActivo(l) ? 3.2 : 1.8)}
      linkDirectionalParticleSpeed={(l) => (l.protocol === 'REST' ? 0.011 : l.protocol === 'SOAP' ? 0.005 : 0.008)}
      linkDirectionalParticleColor={() => '#BAE6FD'}
      onNodeClick={(n) => onSeleccionar(n.id)}
      onNodeHover={(n) => onPasar(n ? n.id : null)}
    />
  )
}
