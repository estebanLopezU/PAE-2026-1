import { useId, useState } from 'react'
import { BarChart3, Table2 } from 'lucide-react'

/**
 * Envuelve una gráfica con su alternativa en tabla. Quien usa lector de
 * pantalla o prefiere leer los números puede cambiar de vista con el botón.
 */
export default function VistaDatos({ titulo, columnas, filas, children }) {
  const [tabla, setTabla] = useState(false)
  const id = useId()
  return (
    <div>
      <div className="mb-2 flex justify-end">
        <button
          type="button"
          onClick={() => setTabla((t) => !t)}
          aria-pressed={tabla}
          aria-controls={id}
          className="gs-foco inline-flex items-center gap-1.5 rounded-md border border-[#3f3f46] px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#a1a1aa] hover:border-[#ef4444]/50 hover:text-white"
        >
          {tabla ? <BarChart3 className="h-3 w-3" aria-hidden="true" /> : <Table2 className="h-3 w-3" aria-hidden="true" />}
          {tabla ? 'Ver gráfica' : 'Ver como tabla'}
        </button>
      </div>
      <div id={id}>
        {tabla ? (
          <div className="max-h-80 overflow-auto rounded-lg border border-[#3f3f46]">
            <table className="tabla-movil min-w-full text-left text-xs">
              <caption className="sr-only">{titulo}</caption>
              <thead className="sticky top-0 bg-[#18181b]">
                <tr>
                  {columnas.map((c) => (
                    <th key={c.clave} scope="col" className="px-3 py-2 font-bold uppercase tracking-wider text-[#a1a1aa]">{c.etiqueta}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3f3f46]/60">
                {filas.length === 0 ? (
                  <tr><td colSpan={columnas.length} className="px-3 py-4 text-center text-[#a1a1aa]">Sin datos</td></tr>
                ) : (
                  filas.map((f, i) => (
                    <tr key={i}>
                      {columnas.map((c) => (
                        <td key={c.clave} className="px-3 py-2 tabular-nums text-[#e4e4e7]">{f[c.clave] ?? '—'}</td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  )
}
