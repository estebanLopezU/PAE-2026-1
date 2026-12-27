import { useState } from 'react'
import { Loader2, Trash2 } from 'lucide-react'

// Borrado en dos pasos, sin ventanas del navegador: el primer clic pide
// confirmar en el mismo lugar. Lo usan las respuestas propias (derecho de
// supresión, Ley 1581 de 2012).
export default function BotonBorrar({ etiqueta = 'Borrar', onBorrar }) {
  const [paso, setPaso] = useState('inicio')
  const borrar = async () => {
    setPaso('borrando')
    try {
      await onBorrar()
    } catch {
      setPaso('error')
    }
  }
  if (paso === 'confirmar' || paso === 'error') {
    return (
      <span className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-[#fca5a5]">{paso === 'error' ? 'No se pudo borrar. ¿Reintentar?' : '¿Seguro? No se puede deshacer.'}</span>
        <button type="button" onClick={borrar} className="rounded-lg bg-[#ef4444] px-3 py-1.5 font-bold text-white">Sí, borrar</button>
        <button type="button" onClick={() => setPaso('inicio')} className="rounded-lg px-3 py-1.5 text-[#a1a1aa] hover:text-white">Cancelar</button>
      </span>
    )
  }
  return (
    <button type="button" disabled={paso === 'borrando'} onClick={() => setPaso('confirmar')}
      className="flex items-center gap-1 rounded-xl border border-[#ef4444]/50 px-4 py-2 text-sm font-bold text-[#fca5a5] disabled:opacity-50">
      {paso === 'borrando' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />} {etiqueta}
    </button>
  )
}
