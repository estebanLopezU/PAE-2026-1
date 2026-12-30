import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CircleDot, Pause, Play } from 'lucide-react'
import VistaDatos from '../common/VistaDatos'
import { GRUPOS } from '../dashboard/RedActores'
import { localeActual } from '../../i18n/traductor'

// Tres círculos de Mitchell: poder, legitimidad y urgencia.
const CIRCULOS = {
  poder: { cx: 195, cy: 165, color: '#ef4444', etiqueta: 'PODER', lx: 92, ly: 40 },
  legitimidad: { cx: 325, cy: 165, color: '#f97316', etiqueta: 'LEGITIMIDAD', lx: 428, ly: 40 },
  urgencia: { cx: 260, cy: 277, color: '#3b82f6', etiqueta: 'URGENCIA', lx: 260, ly: 418 },
}
const R = 122

// Zona de cada combinación de atributos, con su tipología.
const ZONAS = {
  poder: { x: 140, y: 135, nombre: 'Inactivo' },
  legitimidad: { x: 380, y: 135, nombre: 'Discrecional' },
  urgencia: { x: 260, y: 352, nombre: 'Exigente' },
  'legitimidad+poder': { x: 260, y: 108, nombre: 'Dominante' },
  'poder+urgencia': { x: 186, y: 245, nombre: 'Peligroso' },
  'legitimidad+urgencia': { x: 334, y: 245, nombre: 'Dependiente' },
  'legitimidad+poder+urgencia': { x: 260, y: 200, nombre: 'Definitivo' },
}

const claveZona = (presentes) => [...presentes].sort().join('+')
const dia = (iso) => iso.slice(0, 10)
const fechaLarga = (d) => new Date(`${d}T12:00:00`).toLocaleDateString(localeActual(), { day: 'numeric', month: 'short', year: 'numeric' })

function posiciones(estado) {
  const porZona = {}
  for (const a of estado) {
    const z = claveZona(a.presentes)
    if (!ZONAS[z]) continue
    ;(porZona[z] ||= []).push(a)
  }
  const salida = {}
  for (const [z, lista] of Object.entries(porZona)) {
    const base = ZONAS[z]
    const paso = lista.length > 24 ? 4.2 : 6.5
    lista
      .sort((a, b) => a.actor_id - b.actor_id)
      .forEach((a, i) => {
        const r = paso * Math.sqrt(i + (i ? 0.6 : 0))
        const ang = i * 2.399963
        salida[a.actor_id] = { x: base.x + r * Math.cos(ang), y: base.y + 14 + r * Math.sin(ang), denso: lista.length > 24 }
      })
  }
  return salida
}

export default function VennMitchell({ fotos = [], totalActores = 0 }) {
  const navigate = useNavigate()
  const fechas = useMemo(() => [...new Set(fotos.filter((f) => f.fecha).map((f) => dia(f.fecha)))].sort(), [fotos])
  const [indice, setIndice] = useState(null)
  const [reproduciendo, setReproduciendo] = useState(false)
  const [foco, setFoco] = useState(null)
  const temporizador = useRef(null)
  const actual = indice ?? fechas.length - 1

  const estadoEn = useMemo(() => {
    if (!fechas.length) return []
    const limite = fechas[actual]
    const ultimo = {}
    for (const f of fotos) {
      if (!f.fecha || dia(f.fecha) > limite) continue
      ultimo[f.actor_id] = f
    }
    return Object.values(ultimo).filter((f) => f.presentes.length > 0)
  }, [fotos, fechas, actual])

  const anterior = useMemo(() => {
    if (actual <= 0) return {}
    const limite = fechas[actual - 1]
    const ultimo = {}
    for (const f of fotos) if (f.fecha && dia(f.fecha) <= limite) ultimo[f.actor_id] = f
    return ultimo
  }, [fotos, fechas, actual])

  const pos = useMemo(() => posiciones(estadoEn), [estadoEn])
  const conteo = useMemo(() => estadoEn.reduce((c, a) => ({ ...c, [a.grupo]: (c[a.grupo] || 0) + 1 }), {}), [estadoEn])
  const cambios = actual > 0 ? estadoEn.filter((a) => anterior[a.actor_id] && anterior[a.actor_id].grupo !== a.grupo).length : 0
  const sinValorar = Math.max(totalActores - estadoEn.length, 0)

  useEffect(() => {
    if (!reproduciendo) return undefined
    temporizador.current = setInterval(() => {
      setIndice((i) => {
        const siguiente = (i ?? fechas.length - 1) + 1
        if (siguiente >= fechas.length) {
          setReproduciendo(false)
          return fechas.length - 1
        }
        return siguiente
      })
    }, 1100)
    return () => clearInterval(temporizador.current)
  }, [reproduciendo, fechas.length])

  const reproducir = () => {
    if (reproduciendo) return setReproduciendo(false)
    if (actual >= fechas.length - 1) setIndice(0)
    setReproduciendo(true)
  }

  const enfocado = estadoEn.find((a) => a.actor_id === foco)

  return (
    <section aria-labelledby="venn-titulo">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 id="venn-titulo" className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#a1a1aa]">
          <CircleDot className="h-4 w-4" aria-hidden="true" /> Mapa de Mitchell en el tiempo
        </h2>
        <div className="flex flex-wrap gap-3 text-[11px]">
          {['definitivo', 'expectante', 'latente'].map((g) => (
            <span key={g} className="flex items-center gap-1.5 text-[#d4d4d8]">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: GRUPOS[g].color }} aria-hidden="true" />
              {GRUPOS[g].etiqueta} <b className="tabular-nums text-white">{conteo[g] || 0}</b>
            </span>
          ))}
        </div>
      </div>

      <VistaDatos
        titulo="Actores por tipología de Mitchell"
        columnas={[{ clave: 'nombre', etiqueta: 'Actor' }, { clave: 'tipologia', etiqueta: 'Tipología' }, { clave: 'atributos', etiqueta: 'Atributos' }]}
        filas={estadoEn.map((a) => ({ nombre: a.nombre, tipologia: ZONAS[claveZona(a.presentes)]?.nombre, atributos: a.presentes.join(', ') }))}
      >
        <div className="relative">
          <svg viewBox="0 0 520 430" className="mx-auto h-auto w-full max-w-[560px]" role="img" aria-label={`Diagrama de Mitchell con ${estadoEn.length} actores valorados`}>
            <defs>
              {Object.entries(CIRCULOS).map(([k, c]) => (
                <radialGradient key={k} id={`venn-${k}`}>
                  <stop offset="0.55" stopColor={c.color} stopOpacity="0.05" />
                  <stop offset="1" stopColor={c.color} stopOpacity="0.2" />
                </radialGradient>
              ))}
            </defs>
            {Object.entries(CIRCULOS).map(([k, c]) => (
              <g key={k}>
                <circle cx={c.cx} cy={c.cy} r={R} fill={`url(#venn-${k})`} stroke={c.color} strokeOpacity="0.55" strokeWidth="1.5" className="gs-venn-aro" />
                <text x={c.lx} y={c.ly} textAnchor="middle" fill={c.color} fontSize="11" fontWeight="700" letterSpacing="3" fontFamily="ui-monospace, monospace">{c.etiqueta}</text>
              </g>
            ))}
            {Object.values(ZONAS).map((z) => (
              <text key={z.nombre} x={z.x} y={z.y - 8} textAnchor="middle" fill="#a1a1aa" fontSize="9.5" fontWeight="600" letterSpacing="0.5" opacity="0.85">{z.nombre.toUpperCase()}</text>
            ))}
            {estadoEn.map((a) => {
              const p = pos[a.actor_id]
              if (!p) return null
              const color = GRUPOS[a.grupo]?.color || '#94a3b8'
              const activo = foco === a.actor_id
              return (
                <g
                  key={a.actor_id}
                  className="gs-venn-punto"
                  style={{ transform: `translate(${p.x}px, ${p.y}px)` }}
                  tabIndex={0}
                  role="button"
                  aria-label={`${a.nombre}: ${ZONAS[claveZona(a.presentes)]?.nombre}`}
                  onMouseEnter={() => setFoco(a.actor_id)}
                  onMouseLeave={() => setFoco(null)}
                  onFocus={() => setFoco(a.actor_id)}
                  onBlur={() => setFoco(null)}
                  onClick={() => navigate('/mitchell')}
                  onKeyDown={(e) => e.key === 'Enter' && navigate('/mitchell')}
                >
                  <circle r={activo ? 9 : p.denso ? 3.6 : 5.2} fill={color} stroke="#09090b" strokeWidth="1.2" style={{ filter: `drop-shadow(0 0 ${activo ? 8 : 4}px ${color})` }} />
                </g>
              )
            })}
          </svg>
          <div className={`pointer-events-none absolute bottom-1 left-1 min-h-[44px] max-w-[46%] rounded-lg border border-[#3f3f46] bg-[#09090b]/80 px-3 py-2 text-xs backdrop-blur ${enfocado ? '' : 'hidden sm:block'}`} aria-live="polite">
            {enfocado ? (
              <>
                <p className="font-bold text-white">{enfocado.nombre}</p>
                <p className="text-[#a1a1aa]">{ZONAS[claveZona(enfocado.presentes)]?.nombre} · relevancia {Math.round(enfocado.relevancia || 0)}</p>
              </>
            ) : (
              <p className="text-[#a1a1aa]">Pasa el cursor o el foco por un punto</p>
            )}
          </div>
        </div>
      </VistaDatos>

      <div className="mt-3 rounded-xl border border-[#3f3f46] bg-white/[0.03] p-3">
        {fechas.length > 1 ? (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={reproducir}
              className="gs-foco rounded-full border border-[#ef4444]/50 p-2 text-[#ef4444] hover:bg-[#ef4444]/10"
              aria-label={reproduciendo ? 'Pausar recorrido' : 'Reproducir la evolución'}
            >
              {reproduciendo ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>
            <input
              type="range"
              min={0}
              max={fechas.length - 1}
              value={actual}
              onChange={(e) => { setReproduciendo(false); setIndice(Number(e.target.value)) }}
              className="gs-rango flex-1"
              aria-label="Fecha de la clasificación"
              aria-valuetext={fechaLarga(fechas[actual])}
            />
            <span className="w-28 shrink-0 text-right font-mono text-[11px] text-white">{fechaLarga(fechas[actual])}</span>
          </div>
        ) : (
          <p className="text-[11px] text-[#a1a1aa]">
            {fechas.length ? `Clasificación al ${fechaLarga(fechas[0])}. ` : ''}La línea de tiempo crece con cada nueva valoración: podrás ver cómo migran los actores entre tipologías.
          </p>
        )}
        <p className="mt-2 text-[11px] text-[#71717a]">
          {cambios > 0 ? `${cambios} actor${cambios > 1 ? 'es cambiaron' : ' cambió'} de grupo respecto a la fecha anterior. ` : ''}
          {sinValorar > 0 ? `${sinValorar} actores sin valorar no aparecen en el diagrama.` : ''}
        </p>
      </div>
    </section>
  )
}
