import { useNavigate } from 'react-router-dom'
import { LogIn } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'

/**
 * Para el visitante de la entrada libre: puede ver el cuestionario, pero
 * responderlo se guarda a nombre de una persona, así que pide cuenta.
 */
const TEXTOS = {
  cuestionario: 'Estás en la entrada libre: puedes ver el cuestionario, pero para responderlo necesitas una cuenta. Pídela al administrador de la plataforma.',
  validacion: 'Estás en la entrada libre: puedes ver la validación, pero para responderla necesitas una cuenta. Pídela al administrador de la plataforma.',
}

export default function AvisoCuenta({ tipo = 'cuestionario' }) {
  const { esVisitante, logout } = useAuth()
  const navigate = useNavigate()
  if (!esVisitante()) return null
  return (
    <div role="note" className="mb-6 flex flex-wrap items-center gap-3 rounded-xl border border-[#f97316]/40 bg-[#f97316]/10 px-4 py-3 text-sm text-[#fed7aa]">
      <p className="min-w-[12rem] flex-1">{TEXTOS[tipo]}</p>
      <button
        type="button"
        onClick={() => { logout(); navigate('/login') }}
        className="inline-flex items-center gap-2 rounded-lg border border-[#f97316]/60 px-3 py-1.5 text-xs font-bold text-white hover:bg-[#f97316]/20"
      >
        <LogIn className="h-4 w-4" aria-hidden="true" /> Iniciar sesión
      </button>
    </div>
  )
}
