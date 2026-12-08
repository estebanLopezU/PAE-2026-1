import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { TIPO_LABELS } from '../../constants/actores'

const ANCHO = 760
const ALTO = 440
const CX = ANCHO / 2
const CY = ALTO / 2

export const GRUPOS = {
  definitivo: { etiqueta: 'Definitivo', color: '#ef4444' },
  expectante: { etiqueta: 'Expectante', color: '#f97316' },
  latente: { etiqueta: 'Latente', color: '#3b82f6' },
  no_relevante: { etiqueta: 'No relevante', color: '#94a3b8' },
}

export function grupoDe(tipoMitchell = '') {
  const t = String(tipoMitchell)
  if (t.startsWith('definitivo')) return 'definitivo'
  if (t.startsWith('expectante')) return 'expectante'
  if (t.startsWith('latente')) return 'latente'
  return 'no_relevante'
}

/** Un actor está sin valorar cuando no tiene ninguna de sus variables. */
export function sinValorar(a) {
  return !['poder', 'legitimidad', 'urgencia', 'influencia', 'interes'].some((k) => Number(a[k]) > 0)
}

function corto(nombre, n = 22) {
  return nombre.length > n ? nombre.slice(0, n - 1) + '…' : nombre
}

/**
 * Red de actores alrededor de la entidad. Los actores valorados van en el
 * anillo interior (tamaño = influencia, color = clasificación de Mitchell);
 * los que aún no se valoran aparecen como puntos tenues en el anillo exterior.
 */
export default function RedActores({ actores = [] }) {
  const [activo, setActivo] = useState(null)

  const { valorados, pendientes, rx, ry } = useMemo(() => {
    const v = actores.filter((a) => !sinValorar(a)).sort((a, b) => (b.influencia || 0) - (a.influencia || 0))
    const p = actores.filter(sinValorar)
    // Sin anillo exterior, el interior aprovecha todo el lienzo.
    const rx = p.length ? 215 : 255
    const ry = p.length ? 140 : 172
    const nodos = v.map((a, i) => {
      const angulo = -Math.PI / 2 + (i / Math.max(v.length, 1)) * 2 * Math.PI
      // Con muchos actores se alternan dos radios para que no se pisen.
      const factor = v.length > 14 && i % 2 ? 0.72 : 1
      return {
        ...a,
        x: CX + Math.cos(angulo) * rx * factor,
        y: CY + Math.sin(angulo) * ry * factor,
        r: 7 + ((a.influencia || 0) / 100) * 11,
        grupo: grupoDe(a.tipo_mitchell),
        derecha: Math.cos(angulo) >= 0,
      }
    })
    const puntos = p.map((a, i) => {
      const angulo = (i / Math.max(p.length, 1)) * 2 * Math.PI
      return { id: a.id, x: CX + Math.cos(angulo) * 352, y: CY + Math.sin(angulo) * 200, retraso: (i % 12) * 0.25 }
    })
    return { valorados: nodos, pendientes: puntos, rx, ry }
  }, [actores])

  const elegido = valorados.find((n) => n.id === activo) || null
  const conEtiquetas = valorados.length <= 16

  if (actores.length === 0) {
    return <p className="py-10 text-center text-sm text-[#a1a1aa]">Aún no hay actores registrados.</p>
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_230px]">
      <div className="gs-red relative overflow-hidden rounded-xl border border-white/5 bg-black/30">
        <svg viewBox={`0 0 ${ANCHO} ${ALTO}`} className="h-auto w-full" role="img" aria-label={`Red de ${valorados.length} actores valorados alrededor de la entidad${pendientes.length ? ` y ${pendientes.length} por valorar` : ''}`}>
          <defs>
            <radialGradient id="gs-nucleo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fbbf24" />
              <stop offset="100%" stopColor="#f97316" />
            </radialGradient>
            <radialGradient id="gs-halo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(239,68,68,0.28)" />
              <stop offset="100%" stopColor="rgba(239,68,68,0)" />
            </radialGradient>
          </defs>

          <ellipse cx={CX} cy={CY} rx={rx} ry={ry} fill="none" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 6" />
          {pendientes.length > 0 && (
            <ellipse cx={CX} cy={CY} rx="352" ry="200" fill="none" stroke="rgba(255,255,255,0.04)" strokeDasharray="2 8" />
          )}
          <circle cx={CX} cy={CY} r="120" fill="url(#gs-halo)" className="gs-respira" />

          {pendientes.map((p) => (
            <circle key={p.id} cx={p.x} cy={p.y} r="2.6" fill="#94a3b8" className="gs-titila" style={{ animationDelay: `${p.retraso}s` }} />
          ))}

          {valorados.map((n, i) => {
            const color = GRUPOS[n.grupo].color
            const apagado = activo !== null && activo !== n.id
            return (
              <line
                key={`l-${n.id}`}
                x1={CX}
                y1={CY}
                x2={n.x}
                y2={n.y}
                stroke={color}
                strokeWidth={1 + ((n.poder || 0) / 100) * 1.6}
                strokeDasharray="5 7"
                className="gs-flujo"
                style={{ opacity: apagado ? 0.12 : 0.55, animationDelay: `${(i % 6) * -0.4}s` }}
              />
            )
          })}

          <circle cx={CX} cy={CY} r="26" fill="url(#gs-nucleo)" style={{ filter: 'drop-shadow(0 0 14px rgba(249,115,22,0.7))' }} />
          <text x={CX} y={CY + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#1a0505">Entidad</text>

          {valorados.map((n) => {
            const color = GRUPOS[n.grupo].color
            const apagado = activo !== null && activo !== n.id
            return (
              <g
                key={n.id}
                tabIndex={0}
                role="button"
                aria-label={`${n.nombre}: ${GRUPOS[n.grupo].etiqueta}, influencia ${Math.round(n.influencia || 0)}`}
                onMouseEnter={() => setActivo(n.id)}
                onFocus={() => setActivo(n.id)}
                onClick={() => setActivo(n.id)}
                className="cursor-pointer outline-none"
                style={{ opacity: apagado ? 0.35 : 1, transition: 'opacity 0.25s' }}
              >
                <circle cx={n.x} cy={n.y} r={n.r + 5} fill={color} opacity={activo === n.id ? 0.3 : 0.12} />
                <circle cx={n.x} cy={n.y} r={n.r} fill={color} stroke="#09090b" strokeWidth="1.5" />
                {(conEtiquetas || activo === n.id) && (
                  <text
                    x={n.x + (n.derecha ? n.r + 8 : -n.r - 8)}
                    y={n.y + 4}
                    textAnchor={n.derecha ? 'start' : 'end'}
                    fontSize="11"
                    fill={activo === n.id ? '#ffffff' : '#d4d4d8'}
                    fontWeight={activo === n.id ? 700 : 500}
                    style={{ paintOrder: 'stroke', stroke: '#09090b', strokeWidth: 3 }}
                  >
                    {corto(n.nombre)}
                  </text>
                )}
              </g>
            )
          })}
        </svg>
      </div>

      <div className="flex flex-col gap-3 text-xs">
        {elegido ? (
          <div className="animate-rise rounded-xl border border-white/10 bg-white/5 p-4" key={elegido.id}>
            <p className="text-sm font-bold text-white">{elegido.nombre}</p>
            <p className="mt-0.5 text-[11px] text-[#a1a1aa]">{TIPO_LABELS[elegido.tipo] || elegido.tipo}</p>
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-bold" style={{ background: `${GRUPOS[elegido.grupo].color}22`, color: GRUPOS[elegido.grupo].color }}>
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: GRUPOS[elegido.grupo].color }} />
              {GRUPOS[elegido.grupo].etiqueta}
            </p>
            <dl className="mt-3 space-y-2">
              {[
                ['Poder', elegido.poder],
                ['Legitimidad', elegido.legitimidad],
                ['Urgencia', elegido.urgencia],
                ['Influencia', elegido.influencia],
                ['Interés', elegido.interes],
              ].map(([nombre, valor]) => (
                <div key={nombre}>
                  <div className="flex justify-between text-[11px] text-[#d4d4d8]">
                    <dt>{nombre}</dt>
                    <dd className="tabular-nums">{Math.round(valor || 0)}</dd>
                  </div>
                  <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/10">
                    <div className="gs-barra h-full rounded-full" style={{ width: `${Math.max(0, Math.min(100, valor || 0))}%`, background: GRUPOS[elegido.grupo].color }} />
                  </div>
                </div>
              ))}
            </dl>
            <Link to="/actores" className="mt-4 inline-block text-[11px] font-bold text-[#f97316] hover:text-white">
              Ver en Actores →
            </Link>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-white/10 p-4 text-[#a1a1aa]">
            Pasa el cursor o toca un actor para ver sus variables.
          </div>
        )}

        <ul className="space-y-1.5 text-[#d4d4d8]">
          <li className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-gradient-to-br from-[#fbbf24] to-[#f97316]" /> Entidad (centro)
          </li>
          {Object.entries(GRUPOS)
            .filter(([clave]) => valorados.some((n) => n.grupo === clave))
            .map(([clave, g]) => (
              <li key={clave} className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full" style={{ background: g.color }} /> {g.etiqueta}
              </li>
            ))}
          {pendientes.length > 0 && (
            <li className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#94a3b8]" /> {pendientes.length} por valorar en el piloto
            </li>
          )}
          <li className="pt-1 text-[11px] text-[#a1a1aa]">Tamaño = influencia · grosor de la línea = poder</li>
        </ul>
      </div>
    </div>
  )
}
