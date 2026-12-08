import { useEffect, useState } from 'react'
import Contador from '../common/Contador'

const RADIO = 44
const LARGO = 2 * Math.PI * RADIO

export function lecturaIndice(valor) {
  if (valor >= 70) return { texto: 'Bueno', color: '#10b981' }
  if (valor >= 40) return { texto: 'Medio', color: '#f59e0b' }
  return { texto: 'Bajo', color: '#ef4444' }
}

/** Medidor circular de 0 a 100 que se llena al aparecer. */
export default function Medidor({ valor = 0, etiqueta }) {
  const v = Math.max(0, Math.min(100, Number(valor) || 0))
  const { texto, color } = lecturaIndice(v)
  const [lleno, setLleno] = useState(0)

  useEffect(() => {
    const t = setTimeout(() => setLleno(v), 80)
    return () => clearTimeout(t)
  }, [v])

  return (
    <div className="flex items-center gap-4">
      <div className="relative h-28 w-28 shrink-0">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" role="img" aria-label={`${etiqueta}: ${v} de 100, ${texto}`}>
          <circle cx="50" cy="50" r={RADIO} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
          <circle
            cx="50"
            cy="50"
            r={RADIO}
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={LARGO}
            strokeDashoffset={LARGO * (1 - lleno / 100)}
            style={{ transition: 'stroke-dashoffset 1.1s cubic-bezier(0.22, 1, 0.36, 1)', filter: `drop-shadow(0 0 6px ${color}88)` }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-white">
            <Contador valor={v} decimales={1} />
          </span>
          <span className="text-[9px] uppercase tracking-widest text-[#a1a1aa]">de 100</span>
        </div>
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wider text-[#a1a1aa]">{etiqueta}</p>
        <p className="mt-1 inline-flex items-center gap-2 text-lg font-bold" style={{ color }}>
          <span className="h-2 w-2 rounded-full" style={{ background: color }} />
          {texto}
        </p>
        <p className="mt-1 text-xs text-[#a1a1aa]">Calidad general del relacionamiento con los actores valorados.</p>
      </div>
    </div>
  )
}
