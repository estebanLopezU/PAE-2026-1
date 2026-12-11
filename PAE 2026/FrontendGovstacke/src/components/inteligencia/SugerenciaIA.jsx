import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Sparkles, RefreshCw, AlertTriangle, PenLine } from 'lucide-react'
import { dashboardApi } from '../../services/api'

/** Motivo de la sugerencia a partir del identificador del aviso («sin-compromiso-12» → «sin-compromiso»). */
export function motivoDeAviso(id = '') {
  const m = id.match(/^(sin-compromiso|sin-contacto|vencido|vence|alerta|valoracion|modelo)-/)
  return m ? m[1] : null
}

/** Ruta al formulario con la propuesta ya escrita como borrador. */
function rutaBorrador(actorId, s) {
  const texto = [s.objetivo, ...(s.pasos || []).map((p, i) => `${i + 1}. ${p}`)].filter(Boolean).join('\n')
  const p = new URLSearchParams({ actor: String(actorId), nuevo: '1', descripcion: texto })
  if (s.tipo === 'contacto') return `/relacionamientos?${p}`
  p.set('titulo', s.titulo)
  return `/compromisos?${p}`
}

export default function SugerenciaIA({ actorId, motivo, admin }) {
  const [estado, setEstado] = useState({ cargando: true })

  const pedir = () => {
    setEstado({ cargando: true })
    dashboardApi.sugerencia(actorId, motivo)
      .then((r) => setEstado({ datos: r.data }))
      .catch((e) => setEstado({ error: e?.response?.data?.detail || 'No se pudo obtener la sugerencia.' }))
  }
  useEffect(pedir, [actorId, motivo]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="gs-sugerencia mt-2 rounded-xl border border-[#a855f7]/30 bg-[#a855f7]/[0.06] p-3 text-xs" aria-live="polite">
      <p className="mb-2 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#d8b4fe]">
        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Sugerencia de AgentGD
      </p>
      {estado.cargando && (
        <p className="flex items-center gap-2 text-[#a1a1aa]"><RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> Analizando el caso…</p>
      )}
      {estado.error && (
        <div className="flex flex-wrap items-center gap-2 text-[#fcd34d]">
          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" /> {estado.error}
          <button type="button" onClick={pedir} className="gs-foco rounded border border-[#3f3f46] px-2 py-0.5 text-[10px] font-bold uppercase text-[#d4d4d8] hover:text-white">Reintentar</button>
        </div>
      )}
      {estado.datos && (() => {
        const s = estado.datos.sugerencia
        return (
          <>
            <p className="text-sm font-bold text-white">{s.titulo}</p>
            {s.canal && <p className="mt-0.5 text-[11px] uppercase tracking-wider text-[#c4b5fd]">{s.tipo === 'contacto' ? 'Contacto' : 'Compromiso'} · {s.canal}</p>}
            {s.objetivo && <p className="mt-1.5 text-[#d4d4d8]">{s.objetivo}</p>}
            {s.pasos?.length > 0 && (
              <ol className="mt-1.5 list-decimal space-y-0.5 pl-5 text-[#d4d4d8]">
                {s.pasos.map((p) => <li key={p}>{p}</li>)}
              </ol>
            )}
            {s.por_que && <p className="mt-1.5 text-[#a1a1aa]"><span className="font-semibold text-[#c4b5fd]">Por qué: </span>{s.por_que}</p>}
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[10px] text-[#8f8f99]">{estado.datos.aviso}</p>
              {admin && (
                <Link to={rutaBorrador(actorId, s)} className="gs-foco inline-flex items-center gap-1 rounded-lg border border-[#a855f7]/50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white hover:bg-[#a855f7]/15">
                  <PenLine className="h-3 w-3" aria-hidden="true" /> Usar como borrador
                </Link>
              )}
            </div>
          </>
        )
      })()}
    </div>
  )
}
