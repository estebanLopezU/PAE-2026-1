import { useMemo, useState } from 'react'
import { MapPinned } from 'lucide-react'
import VistaDatos from '../common/VistaDatos'
import { GRUPOS } from '../dashboard/RedActores'
import { DEPARTAMENTOS_COLOMBIA } from '../../constants/departamentosColombia'
import { tr } from '../../i18n/traductor'

const ALIAS = { guajira: 'la guajira', 'valle': 'valle del cauca', 'norte santander': 'norte de santander' }

export function claveDepartamento(nombre = '') {
  let s = String(nombre).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  s = s.replace('departamento del', '').replace('departamento de', '').trim().replace(/\s+/g, ' ')
  if (s.includes('bogota')) return 'bogota'
  if (s.includes('san andres')) return 'san andres'
  return ALIAS[s] || s
}

const W = 420
const H = 520
const ES_ISLA = (d) => claveDepartamento(d.nombre) === 'san andres'

function proyector(deps) {
  let minLa = 90, maxLa = -90, minLo = 180, maxLo = -180
  for (const d of deps) for (const r of d.anillos) for (const [la, lo] of r) {
    minLa = Math.min(minLa, la); maxLa = Math.max(maxLa, la); minLo = Math.min(minLo, lo); maxLo = Math.max(maxLo, lo)
  }
  const k = Math.min((W - 20) / (maxLo - minLo), (H - 20) / (maxLa - minLa))
  const ox = (W - (maxLo - minLo) * k) / 2
  const oy = (H - (maxLa - minLa) * k) / 2
  return ([la, lo]) => [ox + (lo - minLo) * k, oy + (maxLa - la) * k]
}

function trazo(anillos, p) {
  return anillos.map((r) => r.map((punto, i) => `${i ? 'L' : 'M'}${p(punto).map((n) => n.toFixed(1)).join(' ')}`).join(' ') + 'Z').join(' ')
}

export default function MapaDepartamentos({ departamentos = [] }) {
  const [foco, setFoco] = useState(null)
  const datos = useMemo(() => {
    const m = {}
    for (const d of departamentos) {
      const c = claveDepartamento(d.nombre || d.clave)
      const previo = m[c]
      m[c] = previo ? { ...previo, total: previo.total + d.total } : { ...d, clave: c }
    }
    return m
  }, [departamentos])
  const max = Math.max(1, ...Object.values(datos).map((d) => d.total))

  const formas = useMemo(() => {
    const continente = DEPARTAMENTOS_COLOMBIA.filter((d) => !ES_ISLA(d))
    const p = proyector(continente)
    const isla = DEPARTAMENTOS_COLOMBIA.find(ES_ISLA)
    const salida = continente.map((d) => ({ nombre: d.nombre, clave: claveDepartamento(d.nombre), d: trazo(d.anillos, p) }))
    if (isla) {
      // Recuadro para San Andrés, Providencia y Santa Catalina.
      let minLa = 90, maxLa = -90, minLo = 180, maxLo = -180
      for (const r of isla.anillos) for (const [la, lo] of r) { minLa = Math.min(minLa, la); maxLa = Math.max(maxLa, la); minLo = Math.min(minLo, lo); maxLo = Math.max(maxLo, lo) }
      const k = 46 / Math.max(maxLo - minLo, maxLa - minLa)
      const pi = ([la, lo]) => [22 + (lo - minLo) * k, 22 + (maxLa - la) * k]
      salida.push({ nombre: isla.nombre, clave: 'san andres', d: trazo(isla.anillos, pi), isla: true })
    }
    return salida
  }, [])

  const colorDe = (clave) => {
    const d = datos[clave]
    if (!d) return 'rgba(255,255,255,0.04)'
    const t = 0.25 + 0.75 * (d.total / max)
    return `rgba(239, 68, 68, ${t.toFixed(2)})`
  }
  const enfocado = foco ? { nombre: formas.find((f) => f.clave === foco)?.nombre, ...(datos[foco] || { total: 0, grupos: {} }) } : null
  const ranking = Object.values(datos).sort((a, b) => b.total - a.total)
  const conDepartamento = ranking.reduce((s, d) => s + d.total, 0)

  return (
    <section aria-labelledby="mapa-titulo">
      <h2 id="mapa-titulo" className="mb-3 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#a1a1aa]">
        <MapPinned className="h-4 w-4" aria-hidden="true" /> Actores por departamento
      </h2>
      <VistaDatos
        titulo="Actores por departamento"
        columnas={[{ clave: 'nombre', etiqueta: 'Departamento' }, { clave: 'total', etiqueta: 'Actores' }, { clave: 'valorados', etiqueta: 'Valorados' }]}
        filas={ranking.map((d) => ({ nombre: d.nombre, total: d.total, valorados: d.total - (d.grupos?.sin_valorar || 0) }))}
      >
        <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-[1fr_190px]">
          <div className="relative">
            <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto h-auto w-full max-w-[400px]" role="img" aria-label={`Mapa de Colombia con actores en ${ranking.length} departamentos`}>
              <rect x="8" y="8" width="76" height="76" rx="8" fill="none" stroke="#3f3f46" strokeDasharray="3 3" />
              {formas.map((f) => (
                <path
                  key={f.nombre}
                  d={f.d}
                  fill={colorDe(f.clave)}
                  stroke={foco === f.clave ? '#fff' : '#52525b'}
                  strokeWidth={foco === f.clave ? 1.6 : 0.6}
                  className="gs-depto cursor-pointer"
                  tabIndex={0}
                  aria-label={`${f.nombre}: ${tr(`${datos[f.clave]?.total || 0} actores`)}`}
                  onMouseEnter={() => setFoco(f.clave)}
                  onMouseLeave={() => setFoco(null)}
                  onFocus={() => setFoco(f.clave)}
                  onBlur={() => setFoco(null)}
                />
              ))}
            </svg>
            <div className="pointer-events-none absolute bottom-2 right-2 rounded-lg border border-[#3f3f46] bg-[#09090b]/85 px-3 py-2 text-xs backdrop-blur" aria-live="polite">
              {enfocado ? (
                <>
                  <p className="font-bold text-white">{enfocado.nombre}</p>
                  <p className="text-[#a1a1aa]">{enfocado.total} actor{enfocado.total === 1 ? '' : 'es'}</p>
                  {Object.entries(enfocado.grupos || {}).map(([g, n]) => (
                    <p key={g} className="flex items-center gap-1.5 text-[11px] text-[#d4d4d8]">
                      <span className="h-2 w-2 rounded-full" style={{ background: GRUPOS[g]?.color || '#71717a' }} />
                      {GRUPOS[g]?.etiqueta || 'Sin valorar'}: {n}
                    </p>
                  ))}
                </>
              ) : (
                <p className="text-[#a1a1aa]">Elige un departamento</p>
              )}
            </div>
          </div>
          <div>
            <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#a1a1aa]">Con más actores</p>
            {ranking.length === 0 ? (
              <p className="text-xs text-[#a1a1aa]">Los actores aún no tienen departamento registrado.</p>
            ) : (
              <ol className="space-y-1.5">
                {ranking.slice(0, 7).map((d, i) => (
                  <li key={d.clave} className="flex items-center gap-2 text-xs">
                    <span className="w-4 font-mono text-[#71717a]">{i + 1}</span>
                    <span className="flex-1 truncate text-[#e4e4e7]">{d.nombre}</span>
                    <span className="font-mono tabular-nums text-[#fca5a5]">{d.total}</span>
                  </li>
                ))}
              </ol>
            )}
            <div className="mt-4 h-2 rounded-full" style={{ background: 'linear-gradient(90deg, rgba(239,68,68,.25), rgba(239,68,68,1))' }} aria-hidden="true" />
            <div className="mt-1 flex justify-between text-[10px] text-[#71717a]"><span>1</span><span>{max}</span></div>
            <p className="mt-3 text-[10px] leading-relaxed text-[#71717a]">{conDepartamento} actores con departamento. Límites: geoBoundaries (CC BY 4.0).</p>
          </div>
        </div>
      </VistaDatos>
    </section>
  )
}
