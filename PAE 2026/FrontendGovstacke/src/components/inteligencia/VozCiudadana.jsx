import { ExternalLink, Megaphone, ShieldCheck, Users } from 'lucide-react'
import VistaDatos from '../common/VistaDatos'

const PASOS = [
  ['Se abre el formulario', 'Una página pública donde la ciudadanía califica de 1 a 5 a cada entidad.'],
  ['Anónimo por diseño', 'No se pide nombre, correo ni documento; solo la calificación y un comentario opcional.'],
  ['Se compara', 'Con al menos la muestra mínima, el tablero contrasta la mirada ciudadana con la institucional.'],
]

export default function VozCiudadana({ voz, listo }) {
  if (!voz) return null
  const { piloto_activo: activo, total_evaluaciones: total, brechas = [], muestra_minima: minima } = voz
  return (
    <section aria-labelledby="voz-titulo">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="voz-titulo" className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#f9a8d4]">
          <Megaphone className="h-4 w-4" aria-hidden="true" /> Voz ciudadana
        </h2>
        <span
          className={`rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
            activo ? 'border-[#10b981]/50 bg-[#10b981]/10 text-[#6ee7b7]' : 'border-[#f472b6]/40 bg-[#f472b6]/10 text-[#f9a8d4]'
          }`}
        >
          {activo ? 'Piloto abierto' : 'Piloto en preparación'}
        </span>
      </div>

      {brechas.length === 0 ? (
        <>
          <p className="text-sm text-[#d4d4d8]">
            {total > 0
              ? `Hay ${total} valoraciones ciudadanas; ninguna entidad alcanza aún la muestra mínima de ${minima} para comparar.`
              : 'Aquí se verá dónde la percepción ciudadana y la valoración institucional no coinciden. No se muestran cifras hasta que existan valoraciones reales.'}
          </p>
          <ol className="mt-4 space-y-3">
            {PASOS.map(([t, d], i) => (
              <li key={t} className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#f472b6]/50 font-mono text-[11px] text-[#f9a8d4]">{i + 1}</span>
                <div>
                  <p className="text-xs font-bold text-white">{t}</p>
                  <p className="text-[11px] text-[#a1a1aa]">{d}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <a
              href="/participa"
              target="_blank"
              rel="noreferrer"
              className="gs-foco inline-flex items-center gap-1.5 rounded-lg border border-[#f472b6]/50 px-3 py-1.5 text-xs font-bold text-[#f9a8d4] hover:bg-[#f472b6]/10"
            >
              Ver página ciudadana <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
            <span className="flex items-center gap-1 text-[11px] text-[#71717a]"><ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Datos mínimos, sin identificación</span>
          </div>
        </>
      ) : (
        <VistaDatos
          titulo="Percepción ciudadana frente a valoración institucional"
          columnas={[{ clave: 'nombre', etiqueta: 'Entidad' }, { clave: 'ciudadana', etiqueta: 'Ciudadana' }, { clave: 'institucional', etiqueta: 'Institucional' }, { clave: 'brecha', etiqueta: 'Brecha' }, { clave: 'evaluaciones', etiqueta: 'Valoraciones' }]}
          filas={brechas}
        >
          <ul className="space-y-3">
            {brechas.map((b) => (
              <li key={b.actor_id}>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-bold text-white">{b.nombre}</span>
                  <span className="flex items-center gap-1 text-[#a1a1aa]"><Users className="h-3 w-3" aria-hidden="true" />{b.evaluaciones}</span>
                </div>
                {[['Ciudadana', b.ciudadana, '#f472b6'], ['Institucional', b.institucional, '#a78bfa']].map(([t, v, c]) => (
                  <div key={t} className="mt-1 flex items-center gap-2">
                    <span className="w-20 text-[10px] uppercase tracking-wider text-[#a1a1aa]">{t}</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                      <div className="gs-barra h-full rounded-full" style={{ width: `${listo && v !== null ? v : 0}%`, background: c }} />
                    </div>
                    <span className="w-8 text-right font-mono text-[11px] tabular-nums text-white">{v === null ? '—' : Math.round(v)}</span>
                  </div>
                ))}
                {b.brecha !== null && (
                  <p className="mt-1 text-[11px]" style={{ color: Math.abs(b.brecha) >= 20 ? '#fca5a5' : '#a1a1aa' }}>
                    Brecha {b.brecha > 0 ? '+' : ''}{b.brecha} puntos {Math.abs(b.brecha) >= 20 ? '· revisar' : ''}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </VistaDatos>
      )}
    </section>
  )
}
