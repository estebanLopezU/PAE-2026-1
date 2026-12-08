import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, ArrowUp, MousePointerClick, X } from 'lucide-react'
import { etiquetaTipo } from '../../constants/actores'
import {
  CUADRANTES,
  EJES,
  VISTAS,
  cuadranteDe,
  etiquetaEje,
  iniciales,
  lecturaCuadrantes,
  repartoCuadrantes,
  resumenMapa,
} from '../../services/mapaActores'

const ANCHO = 900
const ALTO = 500
const M = { izq: 62, der: 22, arr: 22, aba: 56 }
const W = ANCHO - M.izq - M.der
const H = ALTO - M.arr - M.aba

const px = (v) => M.izq + (Math.max(0, Math.min(100, Number(v) || 0)) / 100) * W
const py = (v) => M.arr + H - (Math.max(0, Math.min(100, Number(v) || 0)) / 100) * H

const TONO = {
  alto_alto: { relleno: 'rgba(239,68,68,0.10)', texto: '#fca5a5' },
  alto_bajo: { relleno: 'rgba(249,115,22,0.07)', texto: '#fdba74' },
  bajo_alto: { relleno: 'rgba(56,189,248,0.07)', texto: '#7dd3fc' },
  bajo_bajo: { relleno: 'rgba(148,163,184,0.05)', texto: '#cbd5e1' },
}

// Esquina del lienzo que ocupa cada cuadrante.
const CAJA = {
  bajo_alto: { x: M.izq, y: M.arr },
  alto_alto: { x: M.izq + W / 2, y: M.arr },
  bajo_bajo: { x: M.izq, y: M.arr + H / 2 },
  alto_bajo: { x: M.izq + W / 2, y: M.arr + H / 2 },
}

function Selector({ etiqueta, valor, onChange }) {
  return (
    <label className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[#a1a1aa]">
      {etiqueta}
      <select
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-[#3f3f46] bg-[#0e0e11] px-2 py-1.5 text-[11px] font-semibold normal-case text-[#e4e4e7] focus:border-[#ef4444]/60 focus:outline-none"
      >
        {EJES.map((e) => (
          <option key={e.key} value={e.key}>
            {e.label}
          </option>
        ))}
      </select>
    </label>
  )
}

/**
 * Mapa de actores sobre dos ejes a elegir. Cada burbuja es un actor; al cambiar
 * de vista las burbujas se desplazan a su nueva posición.
 */
export default function MapaDinamico({ puntos = [], prioridades, ordenPrioridad, ejeX, ejeY, onEjes }) {
  const [activo, setActivo] = useState(null)
  const [fijo, setFijo] = useState(null)
  const [apagadas, setApagadas] = useState([])
  const [montado, setMontado] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setMontado(true), 60)
    return () => clearTimeout(t)
  }, [])

  const valorados = useMemo(() => puntos.filter((p) => !p.sin_percepcion), [puntos])
  const sinValorar = puntos.length - valorados.length

  const lectura = useMemo(() => lecturaCuadrantes(ejeX, ejeY), [ejeX, ejeY])
  const reparto = useMemo(() => repartoCuadrantes(valorados, ejeX, ejeY), [valorados, ejeX, ejeY])
  const nombreX = etiquetaEje(ejeX)
  const nombreY = etiquetaEje(ejeY)
  const vista = VISTAS.find((v) => v.x === ejeX && v.y === ejeY)

  const burbujas = useMemo(() => {
    // Las más grandes se dibujan primero para que no tapen a las pequeñas.
    const orden = [...valorados].sort((a, b) => (b.influencia || 0) - (a.influencia || 0))
    const vistos = new Map()
    return orden.map((p, i) => {
      // Dos actores con los mismos valores se separan un poco para que ambos se vean.
      const clave = `${Math.round(p[ejeX])}-${Math.round(p[ejeY])}`
      const repetido = vistos.get(clave) || 0
      vistos.set(clave, repetido + 1)
      const giro = repetido * 2.4
      return {
        ...p,
        x: px(p[ejeX]) + (repetido ? Math.cos(giro) * 16 : 0),
        y: py(p[ejeY]) + (repetido ? Math.sin(giro) * 16 : 0),
        r: 11 + ((p.influencia || 0) / 100) * 13,
        color: (prioridades[p.nivel_prioridad] || prioridades.monitoreo).color,
        orden: i,
      }
    })
  }, [valorados, ejeX, ejeY, prioridades])

  const idElegido = fijo ?? activo
  const elegido = burbujas.find((b) => b.id === idElegido) || null
  const cuadranteElegido = elegido ? cuadranteDe(elegido, ejeX, ejeY) : null

  const alternar = (clave) => setApagadas((a) => (a.includes(clave) ? a.filter((c) => c !== clave) : [...a, clave]))

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#a1a1aa]">
            Mapa dinámico · {nombreX} × {nombreY}
          </h2>
          <p className="mt-1 text-sm font-semibold text-white">{vista ? vista.pregunta : `¿Cómo se relacionan ${nombreX.toLowerCase()} y ${nombreY.toLowerCase()}?`}</p>
          <p className="mt-1 text-[11px] text-[#a1a1aa]">
            Cada burbuja es un actor. Más a la derecha, más {nombreX.toLowerCase()}; más arriba, más {nombreY.toLowerCase()}. El tamaño es su
            influencia y el color, su prioridad.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Selector etiqueta="Horizontal" valor={ejeX} onChange={(v) => onEjes(v, ejeY)} />
          <Selector etiqueta="Vertical" valor={ejeY} onChange={(v) => onEjes(ejeX, v)} />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Vistas del mapa">
        {VISTAS.map((v) => {
          const activa = v.x === ejeX && v.y === ejeY
          return (
            <button
              key={v.clave}
              type="button"
              onClick={() => onEjes(v.x, v.y)}
              aria-pressed={activa}
              title={v.pregunta}
              className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-all ${
                activa
                  ? 'border-[#ef4444]/60 bg-[#ef4444]/15 text-white shadow-[0_0_18px_rgba(239,68,68,0.25)]'
                  : 'border-[#3f3f46] text-[#a1a1aa] hover:border-[#f97316]/50 hover:text-white'
              }`}
            >
              {v.nombre}
            </button>
          )
        })}
      </div>

      {valorados.length === 0 ? (
        <p className="py-24 text-center text-sm text-[#a1a1aa]">Aún no hay actores valorados para ubicar en el mapa.</p>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[1fr_270px]">
          <div className="gs-mapa relative overflow-hidden rounded-xl border border-white/5 bg-black/30">
            <svg
              viewBox={`0 0 ${ANCHO} ${ALTO}`}
              className="h-auto w-full"
              role="img"
              aria-label={`Mapa de ${valorados.length} actores según ${nombreX} y ${nombreY}. ${resumenMapa(valorados, ejeX, ejeY)}`}
              onMouseLeave={() => setActivo(null)}
            >
              {CUADRANTES.map((c) => {
                const { x, y } = CAJA[c]
                const resaltado = cuadranteElegido === c
                const derecha = c.startsWith('alto')
                const arriba = c.endsWith('alto')
                return (
                  <g key={c}>
                    <rect x={x} y={y} width={W / 2} height={H / 2} fill={TONO[c].relleno} />
                    {resaltado && <rect x={x + 1} y={y + 1} width={W / 2 - 2} height={H / 2 - 2} fill="none" stroke={TONO[c].texto} strokeOpacity="0.35" strokeDasharray="4 5" />}
                    <text
                      x={derecha ? x + W / 2 - 12 : x + 12}
                      y={arriba ? y + 20 : y + H / 2 - 26}
                      textAnchor={derecha ? 'end' : 'start'}
                      fontSize="13"
                      fontWeight="700"
                      fill={TONO[c].texto}
                      opacity="0.9"
                    >
                      {lectura[c][0]}
                    </text>
                    <text
                      x={derecha ? x + W / 2 - 12 : x + 12}
                      y={arriba ? y + 36 : y + H / 2 - 10}
                      textAnchor={derecha ? 'end' : 'start'}
                      fontSize="11"
                      fill="#a1a1aa"
                    >
                      {reparto[c]} {reparto[c] === 1 ? 'actor' : 'actores'}
                    </text>
                  </g>
                )
              })}

              {[25, 75].map((v) => (
                <g key={v} stroke="rgba(255,255,255,0.05)" strokeDasharray="2 6">
                  <line x1={px(v)} y1={M.arr} x2={px(v)} y2={M.arr + H} />
                  <line x1={M.izq} y1={py(v)} x2={M.izq + W} y2={py(v)} />
                </g>
              ))}
              <line x1={px(50)} y1={M.arr} x2={px(50)} y2={M.arr + H} stroke="#71717a" strokeDasharray="5 5" />
              <line x1={M.izq} y1={py(50)} x2={M.izq + W} y2={py(50)} stroke="#71717a" strokeDasharray="5 5" />
              <rect x={M.izq} y={M.arr} width={W} height={H} fill="none" stroke="#3f3f46" />

              {[0, 25, 50, 75, 100].map((v) => (
                <g key={v} fontSize="10" fill="#71717a">
                  <text x={px(v)} y={M.arr + H + 16} textAnchor="middle">{v}</text>
                  <text x={M.izq - 8} y={py(v) + 3} textAnchor="end">{v}</text>
                </g>
              ))}
              <text x={M.izq} y={ALTO - 12} fontSize="10" fill="#71717a">menos</text>
              <text x={M.izq + W / 2} y={ALTO - 12} textAnchor="middle" fontSize="12" fontWeight="700" fill="#e4e4e7">{nombreX} →</text>
              <text x={M.izq + W} y={ALTO - 12} textAnchor="end" fontSize="10" fill="#71717a">más</text>
              <text transform={`translate(16 ${M.arr + H / 2}) rotate(-90)`} textAnchor="middle" fontSize="12" fontWeight="700" fill="#e4e4e7">{nombreY} →</text>

              {elegido && (
                <g stroke={elegido.color} strokeOpacity="0.55" strokeDasharray="3 4" style={{ pointerEvents: 'none' }}>
                  <line x1={elegido.x} y1={elegido.y} x2={elegido.x} y2={M.arr + H} />
                  <line x1={M.izq} y1={elegido.y} x2={elegido.x} y2={elegido.y} />
                </g>
              )}

              {burbujas.map((b) => {
                const apagada = apagadas.includes(b.nivel_prioridad) || (idElegido !== null && idElegido !== b.id)
                const esElegida = idElegido === b.id
                return (
                  <g
                    key={b.id}
                    className="gs-burbuja cursor-pointer outline-none"
                    style={{
                      transform: `translate(${montado ? b.x : px(50)}px, ${montado ? b.y : py(50)}px)`,
                      opacity: !montado ? 0 : apagada ? 0.22 : 1,
                      transitionDelay: montado ? `${Math.min(b.orden * 35, 500)}ms` : '0ms',
                    }}
                    tabIndex={0}
                    role="button"
                    aria-label={`${b.nombre}: ${nombreX} ${Math.round(b[ejeX])}, ${nombreY} ${Math.round(b[ejeY])}, prioridad ${(prioridades[b.nivel_prioridad] || prioridades.monitoreo).label}`}
                    aria-pressed={fijo === b.id}
                    onMouseEnter={() => setActivo(b.id)}
                    onFocus={() => setActivo(b.id)}
                    onBlur={() => setActivo(null)}
                    onClick={() => setFijo((f) => (f === b.id ? null : b.id))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        setFijo((f) => (f === b.id ? null : b.id))
                      }
                    }}
                  >
                    {b.nivel_prioridad === 'prioridad_alta' && <circle r={b.r} fill="none" stroke={b.color} strokeWidth="2" className="gs-pulso" />}
                    <circle r={b.r + (esElegida ? 5 : 0)} fill={b.color} opacity={esElegida ? 0.28 : 0} style={{ transition: 'all 0.25s' }} />
                    <circle r={b.r} fill={b.color} fillOpacity="0.82" stroke={esElegida ? '#ffffff' : '#09090b'} strokeWidth={esElegida ? 2 : 1.5} />
                    <text y="3.5" textAnchor="middle" fontSize={b.r > 17 ? 10 : 9} fontWeight="800" fill="#1a0505" style={{ pointerEvents: 'none' }}>
                      {iniciales(b.nombre)}
                    </text>
                    {esElegida && (
                      <text
                        y={b.y < M.arr + 60 ? b.r + 16 : -b.r - 9}
                        textAnchor={b.x > M.izq + W - 120 ? 'end' : b.x < M.izq + 120 ? 'start' : 'middle'}
                        fontSize="12"
                        fontWeight="700"
                        fill="#ffffff"
                        style={{ paintOrder: 'stroke', stroke: '#09090b', strokeWidth: 4, pointerEvents: 'none' }}
                      >
                        {b.nombre.length > 34 ? b.nombre.slice(0, 33) + '…' : b.nombre}
                      </text>
                    )}
                  </g>
                )
              })}
            </svg>
          </div>

          <aside className="text-xs">
            {elegido ? (
              <div key={elegido.id} className="animate-rise rounded-xl border border-white/10 bg-white/5 p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-bold leading-snug text-white">{elegido.nombre}</p>
                  {fijo === elegido.id && (
                    <button type="button" onClick={() => setFijo(null)} aria-label="Quitar selección" className="text-[#a1a1aa] hover:text-white">
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <p className="mt-0.5 text-[11px] uppercase tracking-wider text-[#a1a1aa]">{etiquetaTipo(elegido.tipo)}</p>
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-bold" style={{ color: elegido.color, background: `${elegido.color}22` }}>
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: elegido.color }} />
                  Prioridad {(prioridades[elegido.nivel_prioridad] || prioridades.monitoreo).label.toLowerCase()} · índice {Number(elegido.indice_priorizacion ?? 0).toFixed(1)}
                </p>
                <div className="mt-3 rounded-lg border p-3" style={{ borderColor: `${TONO[cuadranteElegido].texto}44`, background: TONO[cuadranteElegido].relleno }}>
                  <p className="font-bold" style={{ color: TONO[cuadranteElegido].texto }}>{lectura[cuadranteElegido][0]}</p>
                  <p className="mt-1 leading-relaxed text-[#d4d4d8]">{lectura[cuadranteElegido][1]}</p>
                </div>
                <dl className="mt-3 space-y-2">
                  {EJES.map((e) => {
                    const enEje = e.key === ejeX || e.key === ejeY
                    return (
                      <div key={e.key}>
                        <div className={`flex justify-between text-[11px] ${enEje ? 'font-bold text-white' : 'text-[#a1a1aa]'}`}>
                          <dt>{e.label}{e.key === ejeX ? ' →' : e.key === ejeY ? ' ↑' : ''}</dt>
                          <dd className="tabular-nums">{Math.round(elegido[e.key] || 0)}</dd>
                        </div>
                        <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/10">
                          <div className="gs-barra h-full rounded-full" style={{ width: `${Math.max(0, Math.min(100, elegido[e.key] || 0))}%`, background: elegido.color, opacity: enEje ? 1 : 0.5 }} />
                        </div>
                      </div>
                    )
                  })}
                </dl>
              </div>
            ) : (
              <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                <p className="flex items-center gap-2 font-bold text-white">
                  <MousePointerClick className="h-4 w-4 text-[#f97316]" aria-hidden="true" /> Cómo leer el mapa
                </p>
                <p className="mt-2 leading-relaxed text-[#d4d4d8]">{resumenMapa(valorados, ejeX, ejeY)}</p>
                <ul className="mt-3 space-y-2.5">
                  {['alto_alto', 'alto_bajo', 'bajo_alto', 'bajo_bajo'].map((c) => (
                    <li key={c} className="flex gap-2">
                      <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: TONO[c].texto }} />
                      <span>
                        <span className="font-bold" style={{ color: TONO[c].texto }}>{lectura[c][0]}</span>
                        <span className="text-[#71717a]"> · {reparto[c]}</span>
                        <span className="mt-0.5 block leading-relaxed text-[#a1a1aa]">{lectura[c][1]}</span>
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 border-t border-white/5 pt-3 text-[11px] text-[#a1a1aa]">Pasa el cursor por una burbuja o tócala para fijarla.</p>
              </div>
            )}
          </aside>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-2 border-t border-white/5 pt-3">
        <span className="mr-1 text-[10px] uppercase tracking-wider text-[#71717a]">Prioridad</span>
        {ordenPrioridad
          .filter((clave) => clave !== 'monitoreo')
          .map((clave) => {
            const n = valorados.filter((p) => p.nivel_prioridad === clave).length
            const apagada = apagadas.includes(clave)
            return (
              <button
                key={clave}
                type="button"
                onClick={() => alternar(clave)}
                aria-pressed={!apagada}
                title={apagada ? 'Mostrar' : 'Atenuar'}
                className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition-all ${apagada ? 'border-transparent text-[#52525b] line-through' : 'border-white/10 text-[#d4d4d8] hover:border-white/30'}`}
              >
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: prioridades[clave].color, opacity: apagada ? 0.3 : 1 }} />
                {prioridades[clave].label}
                <span className="font-mono text-[10px] text-[#71717a]">{n}</span>
              </button>
            )
          })}
        <span className="ml-auto flex items-center gap-3 text-[10px] text-[#71717a]">
          <span className="flex items-center gap-1"><ArrowRight className="h-3 w-3" aria-hidden="true" /> {nombreX}: {EJES.find((e) => e.key === ejeX)?.ayuda}</span>
          <span className="hidden items-center gap-1 md:flex"><ArrowUp className="h-3 w-3" aria-hidden="true" /> {nombreY}: {EJES.find((e) => e.key === ejeY)?.ayuda}</span>
        </span>
      </div>

      {sinValorar > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-3">
          <div className="flex max-w-[260px] flex-wrap gap-[3px]" aria-hidden="true">
            {Array.from({ length: Math.min(sinValorar, 124) }).map((_, i) => (
              <span key={i} className="gs-titila h-1.5 w-1.5 rounded-full bg-[#94a3b8]" style={{ animationDelay: `${(i % 12) * 0.25}s` }} />
            ))}
          </div>
          <p className="min-w-[220px] flex-1 text-[11px] leading-relaxed text-[#a1a1aa]">
            <span className="font-bold text-[#e4e4e7]">{sinValorar} entidades en espera.</span> Todavía no tienen valoración, así que no
            se ubican en el mapa. Entrarán cuando se valoren en la prueba piloto con ciudadanos.
          </p>
        </div>
      )}
    </div>
  )
}
