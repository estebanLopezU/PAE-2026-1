import { Link } from 'react-router-dom'
import { FlaskConical } from 'lucide-react'

// Aviso para los datos que aún son de demostración. Se retira cuando llegue el
// inventario oficial de la Agencia Nacional Digital (ver «Metodología y fuentes»).
const TEXTOS = {
  servicios:
    'Datos de ejemplo: los servicios de intercambio de esta sección se generaron para la demostración. Se reemplazan por los publicados en X-Road cuando llegue el inventario de la Agencia Nacional Digital.',
  red:
    'Datos de ejemplo: las conexiones entre entidades se generaron para la demostración. Se reemplazan por las reales (qué entidad consume qué servicio) cuando llegue el inventario de la Agencia Nacional Digital.',
}

export default function AvisoEjemplo({ tipo = 'servicios', className = '' }) {
  return (
    <div
      role="note"
      className={`flex flex-wrap items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs leading-relaxed text-amber-100 ${className}`}
    >
      <FlaskConical className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-300" aria-hidden="true" />
      <p className="min-w-[12rem] flex-1">{TEXTOS[tipo]}</p>
      <Link to="/metodologia" className="w-full pl-7 font-semibold text-amber-300 underline-offset-2 hover:underline sm:w-auto sm:pl-0">
        Metodología y fuentes
      </Link>
    </div>
  )
}
