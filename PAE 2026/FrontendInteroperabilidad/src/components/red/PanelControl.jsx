// Ficha tipo centro de control de lo seleccionado en la red, con contadores animados.
import { useEffect, useRef, useState } from 'react'
import { Activity, X } from 'lucide-react'

function useContador(valor, duracion = 700) {
  const [mostrado, setMostrado] = useState(0)
  const desde = useRef(0)
  useEffect(() => {
    const inicio = performance.now()
    const origen = desde.current
    let cuadro
    const paso = (ahora) => {
      const t = Math.min(1, (ahora - inicio) / duracion)
      const suave = 1 - Math.pow(1 - t, 3)
      const actual = Math.round(origen + (valor - origen) * suave)
      setMostrado(actual)
      desde.current = actual
      if (t < 1) cuadro = requestAnimationFrame(paso)
    }
    cuadro = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(cuadro)
  }, [valor, duracion])
  return mostrado
}

function Cifra({ valor, etiqueta }) {
  const n = useContador(valor)
  return (
    <div className="rounded-xl border border-sky-400/15 bg-sky-400/5 px-2 py-2 text-center">
      <p className="font-mono text-xl font-bold tabular-nums text-sky-100">{n}</p>
      <p className="text-[9px] uppercase tracking-wider text-slate-400 leading-tight">{etiqueta}</p>
    </div>
  )
}

const TIPOS = { root: 'Núcleo central', hub: 'Sector estratégico', entity: 'Entidad', departamento: 'Departamento' }

export default function PanelControl({ resumen, onCerrar, className = '' }) {
  if (!resumen) return null
  const maximo = Math.max(1, ...resumen.protocolos.map((p) => p.total))
  return (
    <aside className={`panel-control rounded-2xl border border-sky-400/25 bg-slate-950/80 p-4 backdrop-blur-xl ${className}`} aria-live="polite">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-sky-300">
            <Activity className="h-3 w-3" /> {TIPOS[resumen.nivel] || 'Selección'}
          </p>
          <p className="mt-1 text-base font-extrabold leading-tight text-white">{resumen.nombre}</p>
          {resumen.detalle && <p className="mt-0.5 text-[11px] text-slate-400">{resumen.detalle}</p>}
        </div>
        <button onClick={onCerrar} aria-label="Quitar selección" className="rounded-lg border border-slate-700 p-1.5 text-slate-400 hover:text-white">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        <Cifra valor={resumen.conexiones} etiqueta="Conexiones" />
        <Cifra valor={resumen.entidades} etiqueta={resumen.etiquetaEntidades} />
        <Cifra valor={resumen.departamentos} etiqueta="Deptos." />
      </div>

      {resumen.protocolos.length > 0 && (
        <div className="mt-3 space-y-1.5">
          <p className="text-[9px] font-bold uppercase tracking-wider text-slate-500">Conexiones por protocolo</p>
          {resumen.protocolos.map((p) => (
            <div key={p.nombre} className="flex items-center gap-2 text-[11px]">
              <span className="w-12 shrink-0 text-slate-300">{p.nombre}</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
                <span className="barra-panel block h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-300" style={{ width: `${(p.total / maximo) * 100}%` }} />
              </span>
              <span className="w-6 text-right font-mono tabular-nums text-slate-300">{p.total}</span>
            </div>
          ))}
        </div>
      )}
      <p className="mt-3 text-[10px] text-slate-500">El detalle está en la tabla de abajo.</p>
    </aside>
  )
}
