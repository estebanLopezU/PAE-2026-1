import { Link } from 'react-router-dom'
import { ArrowRight, FileCheck2, Handshake, SlidersHorizontal, Users } from 'lucide-react'
import Contador from '../common/Contador'

/**
 * El ciclo de gestión de grupos de interés, con el dato real de cada etapa.
 * Una etapa sin datos se ve apagada: muestra dónde se detiene el ciclo.
 */
export default function CicloGobernanza({ actores = 0, valorados = 0, interacciones = 0, compromisos = 0, alertas = 0 }) {
  const etapas = [
    { clave: 'caracterizar', titulo: 'Caracterizar', icono: Users, color: '#f97316', valor: actores, unidad: actores === 1 ? 'actor registrado' : 'actores registrados', ruta: '/actores' },
    { clave: 'priorizar', titulo: 'Priorizar', icono: SlidersHorizontal, color: '#ef4444', valor: valorados, unidad: valorados === 1 ? 'actor valorado' : 'actores valorados', ruta: '/matriz' },
    { clave: 'relacionar', titulo: 'Relacionar', icono: Handshake, color: '#38bdf8', valor: interacciones, unidad: interacciones === 1 ? 'interacción registrada' : 'interacciones registradas', ruta: '/relacionamientos' },
    // Sin compromisos todavía, la etapa se apoya en las alertas que ya se generaron.
    compromisos > 0
      ? { clave: 'auditar', titulo: 'Auditar', icono: FileCheck2, color: '#10b981', valor: compromisos, unidad: `${compromisos === 1 ? 'compromiso' : 'compromisos'} · ${alertas} ${alertas === 1 ? 'alerta' : 'alertas'} sin leer`, ruta: '/compromisos' }
      : { clave: 'auditar', titulo: 'Auditar', icono: FileCheck2, color: '#10b981', valor: alertas, unidad: `${alertas === 1 ? 'alerta' : 'alertas'} sin leer · sin compromisos`, ruta: '/alertas' },
  ]
  const activas = etapas.filter((e) => e.valor > 0).length

  return (
    <section aria-label="Ciclo de gestión de grupos de interés" className="gs-ciclo relative">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#a1a1aa]">Ciclo de gestión de grupos de interés</h2>
        <p className="text-[11px] text-[#71717a]">{activas} de 4 etapas con datos</p>
      </div>
      <ol className="relative grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {/* Línea por la que viaja el dato de una etapa a la siguiente. */}
        <li aria-hidden="true" className="gs-ciclo-linea pointer-events-none absolute left-[6%] right-[6%] top-[38px] hidden xl:block">
          <span className="gs-ciclo-dato" />
          <span className="gs-ciclo-dato" style={{ animationDelay: '-2.3s' }} />
          <span className="gs-ciclo-dato" style={{ animationDelay: '-4.6s' }} />
        </li>
        {etapas.map((e, i) => {
          const Icono = e.icono
          const activa = e.valor > 0
          return (
            <li key={e.clave} className="gs-ciclo-paso relative" style={{ animationDelay: `${i * 110}ms` }}>
              <Link
                to={e.ruta}
                className={`group relative flex h-full items-center gap-4 rounded-2xl border bg-[#131316]/85 p-4 backdrop-blur-md transition-all hover:-translate-y-0.5 ${activa ? 'border-white/10 hover:border-white/30' : 'border-dashed border-white/10 opacity-70 hover:opacity-100'}`}
                style={{ '--acento': e.color }}
              >
                <span className="relative flex h-11 w-11 shrink-0 items-center justify-center">
                  {activa && <span className="gs-ciclo-anillo absolute inset-0 rounded-full" aria-hidden="true" />}
                  <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-[#09090b]" style={{ boxShadow: `inset 0 0 0 1px ${e.color}66` }}>
                    <Icono className="h-4 w-4" style={{ color: e.color }} aria-hidden="true" />
                  </span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em]" style={{ color: e.color }}>
                    <span className="font-mono text-[#52525b]">0{i + 1}</span> {e.titulo}
                  </span>
                  <span className="mt-0.5 flex items-baseline gap-1.5">
                    <span className="text-2xl font-bold tabular-nums text-white">{activa ? <Contador valor={e.valor} /> : '—'}</span>
                    <span className="truncate text-[11px] text-[#a1a1aa]">{activa ? e.unidad : 'aún sin datos'}</span>
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#52525b] transition-all group-hover:translate-x-0.5 group-hover:text-white" aria-hidden="true" />
              </Link>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
