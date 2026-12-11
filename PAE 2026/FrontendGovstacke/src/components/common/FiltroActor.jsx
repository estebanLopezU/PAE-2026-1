import { useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Filter, X } from 'lucide-react'

/**
 * Lee el actor que llega desde el tablero (?actor=ID&nuevo=1).
 * `alAbrirNuevo` se llama una sola vez, cuando ya hay actores cargados,
 * y luego se quita `nuevo` de la URL para que recargar no reabra el formulario.
 */
export function useActorDeLaUrl({ listo, alAbrirNuevo }) {
  const [params, setParams] = useSearchParams()
  const actor = params.get('actor') || ''
  const nuevo = params.get('nuevo') === '1'
  const hecho = useRef(false)

  useEffect(() => {
    if (!listo || !nuevo || hecho.current) return
    hecho.current = true
    alAbrirNuevo?.(actor, { titulo: params.get('titulo') || '', descripcion: params.get('descripcion') || '' })
    const p = new URLSearchParams(params)
    p.delete('nuevo'); p.delete('titulo'); p.delete('descripcion')
    setParams(p, { replace: true })
  }, [listo, nuevo, actor, params, setParams, alAbrirNuevo])

  const quitar = () => {
    const p = new URLSearchParams(params)
    p.delete('actor')
    p.delete('nuevo')
    setParams(p, { replace: true })
  }
  return { actor, quitar, filtro: params.get('filtro') || '' }
}

export default function FiltroActor({ nombre, onQuitar }) {
  if (!nombre) return null
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <span className="inline-flex items-center gap-2 rounded-full border border-[#f97316]/50 bg-[#f97316]/10 px-3 py-1.5 font-semibold text-[#fed7aa]">
        <Filter className="h-3.5 w-3.5" aria-hidden="true" /> Solo: {nombre}
        <button type="button" onClick={onQuitar} className="gs-foco rounded-full p-0.5 hover:bg-white/10" aria-label="Quitar el filtro por actor">
          <X className="h-3.5 w-3.5" />
        </button>
      </span>
    </div>
  )
}
