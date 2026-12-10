import { ArrowDownRight, ArrowRight, ArrowUpRight } from 'lucide-react'
import Contador from '../common/Contador'

const SERIES = [
  { clave: 'interacciones', titulo: 'Interacciones', color: '#10b981', subirEsBueno: true },
  { clave: 'valoraciones', titulo: 'Valoraciones', color: '#3b82f6', subirEsBueno: true },
  { clave: 'compromisos', titulo: 'Compromisos nuevos', color: '#f59e0b', subirEsBueno: true },
  { clave: 'alertas', titulo: 'Alertas generadas', color: '#ef4444', subirEsBueno: false },
]

function Sparkline({ serie, color, etiqueta }) {
  const w = 120
  const h = 34
  const max = Math.max(1, ...serie)
  const paso = serie.length > 1 ? w / (serie.length - 1) : w
  const puntos = serie.map((v, i) => [i * paso, h - 3 - (v / max) * (h - 6)])
  const linea = puntos.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
  const area = `${linea} L${w} ${h} L0 ${h} Z`
  const id = `spark-${etiqueta}`
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-9 w-full" role="img" aria-label={`Últimas ${serie.length} semanas: ${serie.join(', ')}`}>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.35" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${id})`} />
      <path d={linea} fill="none" stroke={color} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" className="gs-trazo" />
      {puntos.length > 0 && <circle cx={puntos.at(-1)[0]} cy={puntos.at(-1)[1]} r="2.6" fill={color} />}
    </svg>
  )
}

function Variacion({ datos, subirEsBueno }) {
  const { actual, previo, variacion } = datos
  if (variacion === null) {
    return <span className="text-[11px] text-[#a1a1aa]">{actual ? 'Sin datos del periodo anterior' : 'Sin movimiento'}</span>
  }
  const sube = actual > previo
  const igual = actual === previo
  const bueno = igual ? null : sube === subirEsBueno
  const color = bueno === null ? '#a1a1aa' : bueno ? '#10b981' : '#ef4444'
  const Icono = igual ? ArrowRight : sube ? ArrowUpRight : ArrowDownRight
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-bold" style={{ color }}>
      <Icono className="h-3.5 w-3.5" aria-hidden="true" />
      {igual ? 'Igual' : `${sube ? '+' : ''}${variacion} %`}
      <span className="font-normal text-[#a1a1aa]">vs. 30 días previos ({previo})</span>
    </span>
  )
}

export default function Pulso({ tendencias }) {
  if (!tendencias) return null
  return (
    <section aria-label="Pulso de los últimos 30 días" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {SERIES.map(({ clave, titulo, color, subirEsBueno }, i) => {
        const d = tendencias[clave] || { actual: 0, previo: 0, variacion: null, serie: [] }
        return (
          <div
            key={clave}
            className="glass-card gs-vivo animate-rise rounded-2xl p-4"
            style={{ '--acento': color, animationDelay: `${i * 70}ms` }}
          >
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#a1a1aa]">{titulo} · 30 días</p>
            <div className="mt-1 flex items-end justify-between gap-3">
              <p className="text-3xl font-bold tracking-tight text-white"><Contador valor={d.actual} /></p>
              <div className="w-28"><Sparkline serie={d.serie} color={color} etiqueta={clave} /></div>
            </div>
            <div className="mt-1"><Variacion datos={d} subirEsBueno={subirEsBueno} /></div>
          </div>
        )
      })}
    </section>
  )
}
