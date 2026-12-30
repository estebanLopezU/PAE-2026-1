import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { AlertOctagon, AlertTriangle, ArrowRight, BrainCircuit, CheckCircle2, Info, ListTodo, Plus, Sparkles } from 'lucide-react'
import SugerenciaIA, { motivoDeAviso } from './SugerenciaIA'

export const NIVELES = {
  critical: { etiqueta: 'Urgente', color: '#ef4444', icono: AlertOctagon },
  warning: { etiqueta: 'Atención', color: '#f59e0b', icono: AlertTriangle },
  info: { etiqueta: 'Seguimiento', color: '#60a5fa', icono: Info },
}

const FILTROS = [
  ['todas', 'Todas'],
  ['critical', 'Urgentes'],
  ['warning', 'Atención'],
  ['info', 'Seguimiento'],
]

export default function BandejaAcciones({ acciones = [] }) {
  const [filtro, setFiltro] = useState('todas')
  const [todas, setTodas] = useState(false)
  const [abierta, setAbierta] = useState(null)
  const { isAdmin } = useAuth()
  const admin = isAdmin()
  const conteo = useMemo(() => acciones.reduce((c, a) => ({ ...c, [a.nivel]: (c[a.nivel] || 0) + 1 }), {}), [acciones])
  const filtradas = filtro === 'todas' ? acciones : acciones.filter((a) => a.nivel === filtro)
  const visibles = todas ? filtradas : filtradas.slice(0, 6)

  return (
    <section aria-labelledby="bandeja-titulo">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="bandeja-titulo" className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#fca5a5]">
          <ListTodo className="h-4 w-4" aria-hidden="true" /> Qué atender hoy
        </h2>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar acciones">
          {FILTROS.map(([clave, texto]) => {
            const n = clave === 'todas' ? acciones.length : conteo[clave] || 0
            const activo = filtro === clave
            return (
              <button
                key={clave}
                type="button"
                onClick={() => { setFiltro(clave); setTodas(false) }}
                aria-pressed={activo}
                className={`gs-foco rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition-colors ${
                  activo ? 'border-[#ef4444]/60 bg-[#ef4444]/15 text-white' : 'border-[#3f3f46] text-[#a1a1aa] hover:text-white'
                }`}
              >
                {texto} <span className="tabular-nums opacity-70">{n}</span>
              </button>
            )
          })}
        </div>
      </div>

      {visibles.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-10 text-center">
          <CheckCircle2 className="h-8 w-8 text-[#10b981]" aria-hidden="true" />
          <p className="text-sm font-bold text-white">Nada pendiente en esta categoría</p>
          <p className="text-xs text-[#a1a1aa]">Los compromisos, alertas y contactos están al día.</p>
        </div>
      ) : (
        <ol className="space-y-2">
          {visibles.map((a, i) => {
            const n = NIVELES[a.nivel] || NIVELES.info
            const Icono = n.icono
            // Quien solo consulta no crea registros: ve la lista filtrada por el actor.
            const puedeCrear = a.crea && admin
            const destino = a.crea && !admin ? a.ruta.replace('&nuevo=1', '') : a.ruta
            const texto = a.crea && !admin ? 'Ver' : a.boton || 'Abrir'
            return (
              <li
                key={a.id}
                className="gs-accion animate-rise group flex flex-wrap items-start gap-3 rounded-xl border border-[#3f3f46] bg-white/[0.03] p-3 transition-colors hover:border-[color:var(--acento)] hover:bg-white/[0.06]"
                style={{ '--acento': n.color, animationDelay: `${Math.min(i, 8) * 45}ms` }}
              >
                <span className="mt-0.5 rounded-lg p-1.5" style={{ background: `${n.color}1f` }}>
                  <Icono className="h-4 w-4" style={{ color: n.color }} aria-hidden="true" />
                </span>
                <div className="min-w-[11rem] flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-white">
                    <span className="sr-only">{n.etiqueta}: </span>
                    {a.titulo}
                  </p>
                  <p className="mt-0.5 text-xs text-[#a1a1aa]">{a.detalle}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    {a.prioridad != null && (
                      <span
                        className="gs-chip-prioridad rounded-full border border-[#3f3f46] px-2 py-0.5 text-[10px] font-semibold tabular-nums text-[#d4d4d8]"
                        title={`Índice de prioridad: 50 % riesgo (${a.factores_prioridad.riesgo}) y 50 % relevancia de Mitchell (${a.factores_prioridad.relevancia})`}
                      >
                        Prioridad {a.prioridad}
                        <span className="sr-only"> de 100: riesgo {a.factores_prioridad.riesgo}, relevancia {a.factores_prioridad.relevancia}</span>
                      </span>
                    )}
                    {a.fuente === 'modelo' && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#a855f7]/40 bg-[#a855f7]/10 px-2 py-0.5 text-[10px] font-semibold text-[#d8b4fe]">
                        <BrainCircuit className="h-3 w-3" aria-hidden="true" /> Aprendizaje automático
                      </span>
                    )}
                    {a.actor_id && motivoDeAviso(a.id) && (
                      <button
                        type="button"
                        onClick={() => setAbierta((x) => (x === a.id ? null : a.id))}
                        aria-expanded={abierta === a.id}
                        className="gs-foco inline-flex items-center gap-1 rounded-full border border-[#a855f7]/40 px-2 py-0.5 text-[10px] font-semibold text-[#d8b4fe] hover:bg-[#a855f7]/15"
                      >
                        <Sparkles className="h-3 w-3" aria-hidden="true" /> {abierta === a.id ? 'Ocultar sugerencia' : 'Sugerencia IA'}
                      </button>
                    )}
                  </div>
                  {abierta === a.id && <SugerenciaIA actorId={a.actor_id} motivo={motivoDeAviso(a.id)} admin={admin} />}
                </div>
                <Link
                  to={destino}
                  className={`gs-foco ml-auto mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider hover:text-white ${puedeCrear ? 'border-[color:var(--acento)]/60 bg-[color:var(--acento)]/10 text-white' : 'border-[#3f3f46] text-[#d4d4d8] hover:border-[color:var(--acento)]'}`}
                  aria-label={`${texto}: ${a.titulo}`}
                >
                  {puedeCrear && <Plus className="h-3 w-3" aria-hidden="true" />}
                  {texto} <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              </li>
            )
          })}
        </ol>
      )}
      {filtradas.length > 6 && (
        <button
          type="button"
          onClick={() => setTodas((t) => !t)}
          className="gs-foco mt-3 w-full rounded-lg border border-dashed border-[#3f3f46] py-2 text-[11px] font-bold uppercase tracking-wider text-[#a1a1aa] hover:border-[#ef4444]/50 hover:text-white"
          aria-expanded={todas}
        >
          {todas ? 'Mostrar menos' : `Ver ${filtradas.length - 6} más`}
        </button>
      )}
    </section>
  )
}
