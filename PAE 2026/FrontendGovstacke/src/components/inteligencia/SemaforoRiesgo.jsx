import { Gauge } from 'lucide-react'
import VistaDatos from '../common/VistaDatos'
import { tr } from '../../i18n/traductor'

export const SEMAFORO = {
  rojo: { etiqueta: 'Alto', color: '#ef4444' },
  ambar: { etiqueta: 'Medio', color: '#f59e0b' },
  verde: { etiqueta: 'Bajo', color: '#10b981' },
}

function factores(f) {
  const partes = [`Conflicto ${f.riesgo_conflicto}`, `Urgencia ${f.urgencia}`]
  if (f.compromisos_vencidos) partes.push(`${f.compromisos_vencidos} vencido${f.compromisos_vencidos > 1 ? 's' : ''}`)
  partes.push(f.dias_sin_contacto === null ? 'sin contacto' : `${f.dias_sin_contacto} d sin contacto`)
  return partes.map((p) => tr(p)).join(' · ')
}

export default function SemaforoRiesgo({ riesgo, listo }) {
  const items = riesgo?.items || []
  const conteo = riesgo?.conteo || {}
  return (
    <section aria-labelledby="semaforo-titulo">
      <h2 id="semaforo-titulo" className="mb-1 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#a1a1aa]">
        <Gauge className="h-4 w-4" aria-hidden="true" /> Semáforo de riesgo
      </h2>
      <p className="mb-4 text-[11px] text-[#71717a]">Conflicto 35 % · urgencia 25 % · compromisos vencidos 20 % · tiempo sin contacto 20 %</p>
      <div className="mb-4 grid grid-cols-3 gap-2">
        {Object.entries(SEMAFORO).map(([clave, s]) => (
          <div key={clave} className="rounded-xl border border-[#3f3f46] bg-white/[0.03] px-3 py-2 text-center">
            <span className="mx-auto mb-1 block h-2.5 w-2.5 rounded-full" style={{ background: s.color, boxShadow: `0 0 12px ${s.color}` }} aria-hidden="true" />
            <p className="text-xl font-bold tabular-nums text-white">{conteo[clave] ?? 0}</p>
            <p className="text-[10px] uppercase tracking-wider text-[#a1a1aa]">Riesgo {s.etiqueta.toLowerCase()}</p>
          </div>
        ))}
      </div>
      {items.length === 0 ? (
        <p className="py-6 text-center text-sm text-[#a1a1aa]">Aún no hay actores valorados para calcular el riesgo.</p>
      ) : (
        <VistaDatos
          titulo="Actores con mayor riesgo"
          columnas={[{ clave: 'nombre', etiqueta: 'Actor' }, { clave: 'puntaje', etiqueta: 'Puntaje' }, { clave: 'nivel', etiqueta: 'Nivel' }, { clave: 'factores', etiqueta: 'Factores' }]}
          filas={items.map((r) => ({ nombre: r.nombre, puntaje: r.puntaje, nivel: SEMAFORO[r.semaforo].etiqueta, factores: factores(r.factores) }))}
        >
          <ul className="space-y-3">
            {items.map((r) => {
              const s = SEMAFORO[r.semaforo]
              return (
                <li key={r.actor_id}>
                  <div className="flex items-center justify-between gap-3">
                    <p className="min-w-0 truncate text-sm font-bold text-white">{r.nombre}</p>
                    <span className="shrink-0 font-mono text-xs font-bold tabular-nums" style={{ color: s.color }}>
                      {r.puntaje} <span className="sr-only">riesgo {s.etiqueta}</span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div className="gs-barra h-full rounded-full" style={{ width: `${listo ? r.puntaje : 0}%`, background: `linear-gradient(90deg, ${s.color}88, ${s.color})` }} />
                  </div>
                  <p className="mt-1 text-[11px] text-[#71717a]">{factores(r.factores)}</p>
                </li>
              )
            })}
          </ul>
        </VistaDatos>
      )}
    </section>
  )
}
