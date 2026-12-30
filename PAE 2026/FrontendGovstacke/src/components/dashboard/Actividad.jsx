import { Link } from 'react-router-dom'
import { Bell, Handshake, CheckCircle2, MessageSquareHeart, UserPlus, RefreshCcw, History } from 'lucide-react'
import { haceCuanto } from '../../services/actividad'
import { localeActual } from '../../i18n/traductor'

const ESTILOS = {
  alerta: { icono: Bell, color: '#ef4444' },
  compromiso: { icono: Handshake, color: '#f59e0b' },
  compromiso_cumplido: { icono: CheckCircle2, color: '#10b981' },
  relacionamiento: { icono: MessageSquareHeart, color: '#a78bfa' },
  actor: { icono: UserPlus, color: '#f97316' },
  sincronizacion: { icono: RefreshCcw, color: '#3b82f6' },
}

/** Línea de tiempo con lo último que se registró en la plataforma. */
export default function Actividad({ eventos = [] }) {
  if (eventos.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-10 text-center text-sm text-[#a1a1aa]">
        <History className="h-8 w-8 opacity-40" />
        Todavía no hay actividad registrada.
      </div>
    )
  }
  return (
    <ol className="relative space-y-1">
      <span className="absolute bottom-3 left-[15px] top-3 w-px bg-gradient-to-b from-white/15 to-transparent" aria-hidden="true" />
      {eventos.map((e, i) => {
        const { icono: Icono, color } = ESTILOS[e.tipo] || ESTILOS.actor
        return (
          <li key={e.clave} className="animate-rise" style={{ animationDelay: `${i * 60}ms` }}>
            <Link to={e.ruta} className="group relative flex items-start gap-3 rounded-lg px-1 py-2 transition-colors hover:bg-white/5">
              <span className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border bg-[#0f0f12]" style={{ borderColor: `${color}66` }}>
                <Icono className="h-4 w-4" style={{ color }} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-[#e4e4e7] group-hover:text-white">{e.titulo}</span>
                <span className="block truncate text-[11px] text-[#a1a1aa]">{e.detalle}</span>
              </span>
              <time dateTime={e.fecha.toISOString()} title={e.fecha.toLocaleString(localeActual())} className="shrink-0 pt-0.5 text-[11px] tabular-nums text-[#a1a1aa]">
                {haceCuanto(e.fecha)}
              </time>
            </Link>
          </li>
        )
      })}
    </ol>
  )
}
