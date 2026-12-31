import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, Loader2, MailCheck } from 'lucide-react'
import { encuestasApi } from '../../services/api'
import { guardarCorreoVerificado } from '../../utils/correoVerificado'
import { localeActual } from '../../i18n/traductor'

/**
 * Verifica el correo de quien responde el cuestionario sin cuenta: casilla
 * «No soy un robot» (Google reCAPTCHA v2) y un código de 6 dígitos que llega
 * al correo. Nunca se pide la contraseña del correo.
 */
const SCRIPT_ID = 'recaptcha-api'

function cargarRecaptcha(idioma) {
  return new Promise((resolve, reject) => {
    if (window.grecaptcha?.render) return resolve(window.grecaptcha)
    window.__recaptchaListo = () => resolve(window.grecaptcha)
    if (document.getElementById(SCRIPT_ID)) return
    const s = document.createElement('script')
    s.id = SCRIPT_ID
    s.src = `https://www.google.com/recaptcha/api.js?onload=__recaptchaListo&render=explicit&hl=${idioma}`
    s.async = true
    s.defer = true
    s.onerror = reject
    document.head.appendChild(s)
  })
}

function idiomaRecaptcha() {
  const l = (localeActual() || 'es').toLowerCase()
  if (l.startsWith('pt')) return 'pt-BR'
  if (l.startsWith('en')) return 'en'
  return 'es'
}

const valido = (email) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())

export default function VerificarCorreo({ email, config, verificado, onVerificado }) {
  const caja = useRef(null)
  const widget = useRef(null)
  const [robot, setRobot] = useState('')
  const [fallaRecaptcha, setFallaRecaptcha] = useState(false)
  const [enviadoA, setEnviadoA] = useState('')
  const [codigo, setCodigo] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')

  const siteKey = config?.recaptcha_site_key
  const correo = email.trim().toLowerCase()
  const listo = verificado && verificado === correo

  useEffect(() => {
    if (!siteKey || listo || widget.current !== null) return
    let vivo = true
    cargarRecaptcha(idiomaRecaptcha())
      .then((g) => {
        if (!vivo || !caja.current || widget.current !== null) return
        widget.current = g.render(caja.current, {
          sitekey: siteKey,
          theme: document.documentElement.classList.contains('tema-claro') ? 'light' : 'dark',
          callback: (t) => setRobot(t),
          'expired-callback': () => setRobot(''),
        })
      })
      .catch(() => setFallaRecaptcha(true))
    return () => { vivo = false }
  }, [siteKey, listo])

  // Si cambia el correo, el código enviado ya no sirve.
  useEffect(() => { if (enviadoA && enviadoA !== correo) { setEnviadoA(''); setCodigo(''); setAviso('') } }, [correo, enviadoA])

  const detalle = (err, defecto) => {
    const d = err?.response?.data?.detail
    return typeof d === 'string' ? d : defecto
  }

  const pedirCodigo = async () => {
    setError('')
    if (!valido(email)) return setError('Escribe un correo válido.')
    if (siteKey && !robot) return setError('Marca la casilla «No soy un robot».')
    setOcupado(true)
    try {
      await encuestasApi.solicitarCodigo(correo, robot || null)
      setEnviadoA(correo)
      setAviso('Te enviamos el código de 6 dígitos. Revisa tu bandeja de entrada y también la carpeta de spam.')
    } catch (err) {
      setError(detalle(err, 'No se pudo enviar el código. Intenta de nuevo.'))
    } finally {
      setOcupado(false)
      setRobot('')
      if (widget.current !== null) window.grecaptcha?.reset(widget.current)
    }
  }

  const confirmar = async () => {
    setError('')
    if (!/^\d{6}$/.test(codigo.trim())) return setError('El código tiene 6 dígitos.')
    setOcupado(true)
    try {
      const r = await encuestasApi.confirmarCodigo(correo, codigo.trim())
      guardarCorreoVerificado(r.data.email, r.data.constancia)
      widget.current = null
      onVerificado(r.data.email)
    } catch (err) {
      setError(detalle(err, 'No se pudo comprobar el código.'))
    } finally {
      setOcupado(false)
    }
  }

  if (listo) {
    return (
      <p className="mt-2 flex items-center gap-2 text-xs font-bold text-[#6ee7b7]" role="status">
        <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Correo verificado
      </p>
    )
  }

  if (config && !config.disponible) {
    return (
      <p className="mt-2 rounded-lg border border-[#f97316]/40 bg-[#f97316]/10 p-3 text-xs text-[#fed7aa]">
        La verificación por correo aún no está activa en la plataforma. Escríbele al administrador o entra con tu cuenta.
      </p>
    )
  }

  return (
    <div className="mt-3 space-y-3 rounded-xl border border-[#3f3f46] bg-white/5 p-3 sm:p-4">
      <p className="flex items-start gap-2 text-xs text-[#d4d4d8]">
        <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#fdba74]" aria-hidden="true" />
        <span>Para responder sin cuenta, verifica tu correo: te enviamos un código de 6 dígitos. Nunca te pediremos la contraseña de tu correo.</span>
      </p>
      {siteKey && (
        <div>
          <div ref={caja} className="max-w-full overflow-x-auto" />
          {fallaRecaptcha && <p className="text-xs text-[#fca5a5]">No se pudo cargar «No soy un robot». Revisa tu conexión y recarga la página.</p>}
        </div>
      )}
      <button
        type="button"
        onClick={pedirCodigo}
        disabled={ocupado}
        className="inline-flex items-center gap-2 rounded-lg border border-[#f97316]/60 px-3 py-2 text-xs font-bold text-white hover:bg-[#f97316]/20 disabled:opacity-60"
      >
        {ocupado && !enviadoA && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {enviadoA ? 'Enviar otro código' : 'Enviar código'}
      </button>
      {aviso && <p className="text-xs text-[#a1a1aa]" role="status">{aviso}</p>}
      {enviadoA && (
        <div className="flex flex-wrap items-end gap-2">
          <div>
            <label htmlFor="codigo-verificacion" className="text-xs font-bold text-white">Código</label>
            <input
              id="codigo-verificacion"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))}
              className="mt-1 block w-32 rounded-lg border border-[#3f3f46] bg-black/40 px-3 py-2 text-center font-mono text-lg tracking-[0.3em] text-white outline-none focus:border-[#f97316]"
            />
          </div>
          <button
            type="button"
            onClick={confirmar}
            disabled={ocupado}
            className="rounded-lg bg-gradient-to-r from-[#ef4444] to-[#f97316] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-60"
          >
            {ocupado ? 'Comprobando…' : 'Verificar'}
          </button>
        </div>
      )}
      {error && <p className="text-xs text-[#fca5a5]" role="alert">{error}</p>}
    </div>
  )
}
