import { Scale } from 'lucide-react'
import GlassCard from '../common/GlassCard'
import { MARCO_NORMATIVO } from '../../constants/marcoNormativo'

// Leyes, decretos y resoluciones que aplica la plataforma, y cómo las cumple.
export default function MarcoNormativo() {
  return (
    <GlassCard className="p-6 border-slate-700/50">
      <div className="mb-4 flex items-center gap-3">
        <Scale className="h-5 w-5 text-blue-400" aria-hidden="true" />
        <div>
          <h2 className="text-lg font-bold text-white">Marco normativo</h2>
          <p className="text-xs text-slate-400">Normas colombianas que aplica la plataforma y cómo las cumple.</p>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="tabla-movil w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-700 text-[11px] uppercase tracking-wider text-slate-400">
              <th scope="col" className="py-2 pr-4">Norma</th>
              <th scope="col" className="py-2 pr-4">Qué exige</th>
              <th scope="col" className="py-2">Cómo lo cumple la plataforma</th>
            </tr>
          </thead>
          <tbody>
            {MARCO_NORMATIVO.map((n) => (
              <tr key={n.norma} className="border-b border-slate-800 align-top">
                <td className="py-3 pr-4">
                  <p className="font-semibold text-white">{n.norma}</p>
                  <p className="text-xs text-blue-300">{n.tema}</p>
                </td>
                <td className="py-3 pr-4 text-slate-300">{n.exige}</td>
                <td className="py-3 text-slate-300">{n.aplica}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-[11px] text-slate-500">
        Referencia informativa para el proyecto académico; no reemplaza la asesoría jurídica de cada entidad.
      </p>
    </GlassCard>
  )
}
