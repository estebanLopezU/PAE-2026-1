import { Bot, Radar, Sparkles } from 'lucide-react'

const PREGUNTAS = [
  '¿Qué actores definitivos no tienen compromiso activo?',
  '¿Con quién no hemos tenido contacto en los últimos 90 días?',
  'Resume los riesgos principales de esta semana',
]

export function preguntarAgentGD(texto) {
  window.dispatchEvent(new CustomEvent('agentgd:preguntar', { detail: texto }))
}

export default function ResumenInteligente({ resumen = [], anomalias = [] }) {
  return (
    <section aria-labelledby="resumen-titulo" className="flex h-full flex-col">
      <h2 id="resumen-titulo" className="mb-3 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#fdba74]">
        <Sparkles className="h-4 w-4" aria-hidden="true" /> Resumen de la semana
      </h2>
      <ul className="space-y-2">
        {resumen.map((f, i) => (
          <li key={i} className="animate-rise flex gap-2 text-sm leading-relaxed text-[#e4e4e7]" style={{ animationDelay: `${i * 80}ms` }}>
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#f97316]" aria-hidden="true" />
            {f}
          </li>
        ))}
      </ul>

      <h3 className="mb-2 mt-5 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#a1a1aa]">
        <Radar className="h-3.5 w-3.5" aria-hidden="true" /> Señales inusuales
      </h3>
      {anomalias.length === 0 ? (
        <p className="text-xs text-[#71717a]">No se detectan cambios bruscos ni riesgos desatendidos.</p>
      ) : (
        <ul className="space-y-2">
          {anomalias.slice(0, 4).map((a, i) => (
            <li key={`${a.tipo}-${a.actor_id}-${i}`} className="rounded-lg border border-[#f59e0b]/30 bg-[#f59e0b]/5 px-3 py-2">
              <p className="text-xs font-bold text-white">{a.nombre}</p>
              <p className="text-[11px] text-[#d4d4d8]">{a.detalle}</p>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-auto pt-5">
        <p className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#a1a1aa]">
          <Bot className="h-3.5 w-3.5" aria-hidden="true" /> Pregúntale a AgentGD
        </p>
        <div className="flex flex-wrap gap-1.5">
          {PREGUNTAS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => preguntarAgentGD(p)}
              className="gs-foco rounded-full border border-[#f97316]/40 bg-[#f97316]/10 px-3 py-1 text-left text-[11px] text-[#fed7aa] transition-colors hover:bg-[#f97316]/20"
            >
              {p}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[10px] text-[#71717a]">Las respuestas de AgentGD se basan en los datos de la plataforma y requieren revisión humana.</p>
      </div>
    </section>
  )
}
