import { BrainCircuit, CheckCircle2, Hourglass } from 'lucide-react'

/** Estado del modelo de aprendizaje automático que estima si un compromiso se cumplirá a tiempo. */
export default function ModeloAprendizaje({ modelo }) {
  if (!modelo) return null
  const pct = Math.min(100, Math.round(((modelo.ejemplos || 0) / (modelo.minimo || 30)) * 100))
  const maxPeso = Math.max(...(modelo.factores || []).map((f) => Math.abs(f.peso)), 0.0001)
  return (
    <section aria-labelledby="modelo-titulo" className="grid gap-5 md:grid-cols-[1.2fr_1fr]">
      <div>
        <h2 id="modelo-titulo" className="mb-1 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#d8b4fe]">
          <BrainCircuit className="h-4 w-4" aria-hidden="true" /> Aprendizaje automático
        </h2>
        <p className="text-xs text-[#a1a1aa]">{modelo.objetivo || 'Estimar qué compromisos abiertos tienen riesgo de no cumplirse a tiempo.'}</p>
        <p className={`mt-3 flex items-start gap-2 text-sm ${modelo.listo ? 'text-[#6ee7b7]' : 'text-[#fcd34d]'}`}>
          {modelo.listo ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> : <Hourglass className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />}
          <span>{modelo.mensaje}</span>
        </p>
        {!modelo.listo && (
          <div className="mt-3">
            <div className="h-2 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={modelo.ejemplos || 0} aria-valuemin={0} aria-valuemax={modelo.minimo || 30} aria-label="Compromisos cerrados para entrenar">
              <div className="h-full rounded-full bg-gradient-to-r from-[#a855f7] to-[#ef4444] transition-all" style={{ width: `${pct}%` }} />
            </div>
            <p className="mt-1.5 text-[11px] text-[#8f8f99]">
              {modelo.ejemplos || 0} de {modelo.minimo || 30} compromisos cerrados · {modelo.a_tiempo || 0} a tiempo · {modelo.tarde || 0} tarde.
              Cada compromiso que marques como cumplido (o que venza) enseña al modelo.
            </p>
          </div>
        )}
        <p className="mt-3 text-[10px] text-[#71717a]">{modelo.algoritmo || 'Regresión logística con validación cruzada'}. Solo se activa si acierta claramente más que la línea base.</p>
      </div>
      <div>
        {modelo.listo && modelo.factores?.length > 0 ? (
          <>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#a1a1aa]">Lo que más pesa en el modelo</p>
            <ul className="space-y-2">
              {modelo.factores.map((f) => (
                <li key={f.rasgo} className="text-xs">
                  <div className="mb-0.5 flex justify-between gap-2 text-[#d4d4d8]">
                    <span>{f.nombre}</span>
                    <span className={f.peso > 0 ? 'text-[#6ee7b7]' : 'text-[#fca5a5]'}>{f.peso > 0 ? 'ayuda a cumplir' : 'aumenta el riesgo'}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/10">
                    <div className="h-full rounded-full" style={{ width: `${(Math.abs(f.peso) / maxPeso) * 100}%`, background: f.peso > 0 ? '#10b981' : '#ef4444' }} />
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[10px] text-[#71717a]">Exactitud {Math.round(modelo.metricas.exactitud * 100)} % · línea base {Math.round(modelo.metricas.linea_base * 100)} %</p>
          </>
        ) : (
          <div className="rounded-xl border border-dashed border-[#3f3f46] p-4 text-xs text-[#a1a1aa]">
            <p className="mb-1 font-semibold text-[#d4d4d8]">Qué aprenderá</p>
            <p>Con la prioridad, el plazo, la valoración del actor y su historia de interacciones y compromisos, estimará qué compromisos abiertos podrían no cumplirse a tiempo y los mostrará en «Qué atender hoy».</p>
          </div>
        )}
      </div>
    </section>
  )
}
