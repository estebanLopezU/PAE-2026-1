import { useEffect, useRef, useState } from 'react'
import { ClipboardCheck, Handshake, History, Loader2, MessageSquare, X } from 'lucide-react'
import { actorsApi } from '../../services/api'
import { localeActual } from '../../i18n/traductor'

const TIPOS = {
  valoracion: { icono: ClipboardCheck, color: '#3b82f6', etiqueta: 'Valoración' },
  interaccion: { icono: MessageSquare, color: '#10b981', etiqueta: 'Interacción' },
  compromiso: { icono: Handshake, color: '#f59e0b', etiqueta: 'Compromiso' },
}

export default function HistorialActor({ actor, onCerrar }) {
  const [eventos, setEventos] = useState(null)
  const [error, setError] = useState('')
  const cerrarRef = useRef(null)
  const alCerrar = useRef(onCerrar)
  alCerrar.current = onCerrar

  useEffect(() => {
    cerrarRef.current?.focus()
    actorsApi.historial(actor.id).then((r) => setEventos(r.data.eventos)).catch(() => setError('No se pudo cargar el historial.'))
    const esc = (e) => e.key === 'Escape' && alCerrar.current()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [actor.id])

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-labelledby="historial-titulo">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onCerrar} />
      <aside className="gs-cajon relative flex h-full w-full max-w-md flex-col border-l border-[#3f3f46] bg-[#111113] p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-2 font-mono text-[10px] tracking-[0.25em] text-[#ef4444]"><History className="h-3.5 w-3.5" /> TRAZABILIDAD</p>
            <h2 id="historial-titulo" className="mt-1 text-lg font-bold text-white">{actor.nombre}</h2>
          </div>
          <button ref={cerrarRef} onClick={onCerrar} className="gs-foco rounded-lg p-1.5 text-[#a1a1aa] hover:text-white" aria-label="Cerrar historial">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-6 flex-1 overflow-y-auto pr-1">
          {error && <p className="text-sm text-[#fca5a5]">{error}</p>}
          {!eventos && !error && <p className="flex items-center gap-2 text-sm text-[#a1a1aa]"><Loader2 className="h-4 w-4 animate-spin" /> Cargando…</p>}
          {eventos && eventos.length === 0 && <p className="text-sm text-[#a1a1aa]">Este actor aún no tiene valoraciones, interacciones ni compromisos registrados.</p>}
          {eventos && eventos.length > 0 && (
            <ol className="relative ml-3 border-l border-[#3f3f46]">
              {eventos.map((e, i) => {
                const t = TIPOS[e.tipo] || TIPOS.interaccion
                const Icono = t.icono
                return (
                  <li key={i} className="mb-5 ml-5">
                    <span className="absolute -left-3 flex h-6 w-6 items-center justify-center rounded-full border border-[#3f3f46] bg-[#18181b]">
                      <Icono className="h-3.5 w-3.5" style={{ color: t.color }} aria-hidden="true" />
                    </span>
                    <p className="text-[11px] text-[#71717a]">
                      <time dateTime={e.fecha}>{new Date(e.fecha).toLocaleString(localeActual(), { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</time>
                      {e.por ? ` · ${e.por}` : ''}
                    </p>
                    <p className="text-sm font-bold text-white"><span className="sr-only">{t.etiqueta}: </span>{e.titulo}</p>
                    {e.detalle && <p className="text-xs text-[#a1a1aa]">{e.detalle}</p>}
                  </li>
                )
              })}
            </ol>
          )}
        </div>
      </aside>
    </div>
  )
}
