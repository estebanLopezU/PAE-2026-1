import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, ArrowLeft } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import imgMazo from '../assets/mazo.webp'
import logoGovstake from '../assets/logo-govstake.png'
import SelectorIdioma from '../components/common/SelectorIdioma'
import { conIdioma } from '../i18n/traductor'
import imgBase from '../assets/mazo-base.webp'

function LoginBackground() {
  const stars = useMemo(
    () =>
      Array.from({ length: 60 }, (_, i) => ({
        id: i,
        size: Math.random() * 1.4 + 0.6,
        top: Math.random() * 70,
        left: Math.random() * 100,
        dur: Math.random() * 3 + 2.5,
        delay: Math.random() * 4,
      })),
    []
  )
  const shoots = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => ({
        id: i,
        top: Math.random() * 45 + 5,
        left: Math.random() * 40 + 55,
        dur: Math.random() * 6 + 8,
        delay: Math.random() * 14,
      })),
    []
  )
  return (
    <>
      <div className="aurora-field">
        <div className="aurora-warp">
          <div className="aurora a1" />
          <div className="aurora a2" />
          <div className="aurora a3" />
          <div className="aurora a4" />
        </div>
      </div>
      <div className="stars-dim">
        {stars.map((s) => (
          <span
            key={s.id}
            style={{
              width: `${s.size}px`,
              height: `${s.size}px`,
              top: `${s.top}%`,
              left: `${s.left}%`,
              animation: `twinkleDim ${s.dur}s ease-in-out ${s.delay}s infinite`,
            }}
          />
        ))}
      </div>
      <div className="shooting-field">
        {shoots.map((s) => (
          <div
            key={s.id}
            className="shoot"
            style={{
              top: `${s.top}%`,
              left: `${s.left}%`,
              animationDuration: `${s.dur}s`,
              animationDelay: `${s.delay}s`,
            }}
          />
        ))}
      </div>
      <div className="grain" />
    </>
  )
}

// Mazo de juez: GOVStake evalúa a las entidades. El mazo golpea cada pocos
// segundos y la base suelta una onda.
function MazoJuez() {
  return (
    <div className="mazo-juez" aria-hidden="true">
      <img className="mazo-base" src={imgBase} alt="" draggable="false" />
      <span className="mazo-onda" />
      <span className="mazo-onda mazo-onda-2" />
      <img className="mazo-cabeza" src={imgMazo} alt="" draggable="false" />
    </div>
  )
}

export default function LoginPage() {
  const { login, entrarComoVisitante } = useAuth()
  const navigate = useNavigate()
  const [accessType, setAccessType] = useState(null) // 'admin' | 'usuario'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // Usuario: entrada libre, consulta y descarga sin correo ni contraseña.
  const entrarLibre = async () => {
    setError('')
    setLoading(true)
    try {
      await entrarComoVisitante()
      navigate('/dashboard')
    } catch {
      setError('No se pudo entrar en este momento. Inténtalo de nuevo en unos segundos.')
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const user = await login(email, password)
      const esAdmin = user.role === 'admin'
      if (accessType === 'admin' && !esAdmin) {
        setError('Esta cuenta no es de administrador: entra con «¿Tienes cuenta para responder el cuestionario?».')
        setLoading(false)
        return
      }
      if (accessType === 'usuario' && esAdmin) {
        setError('Esta cuenta es de administrador. Selecciona "Administrador" para ingresar.')
        setLoading(false)
        return
      }
      navigate('/dashboard')
    } catch (err) {
      setError(err.message || 'Error al iniciar sesión')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <LoginBackground />
      <MazoJuez />
      <div className="stage">
      <SelectorIdioma style={{ position: 'fixed', top: 18, right: 18, zIndex: 40 }} />
      <a className="back-portal-btn" href={conIdioma(import.meta.env.VITE_PORTAL_URL || 'http://localhost:3000')} style={{ zIndex: 40, position: 'fixed', top: 18, left: 18, display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.55rem 1rem', borderRadius: 8, background: 'rgba(26,10,10,0.8)', border: '1px solid #3f3f46', color: '#c9a0a0', fontSize: '0.82rem', textDecoration: 'none', backdropFilter: 'blur(6px)' }}>
        <ArrowLeft className="h-4 w-4" /> Volver al portal
      </a>

      <img className="logo-acceso" src={logoGovstake} alt="Logo de GOVStake 360" width="84" height="84"
        style={{ width: 84, height: 84, marginBottom: 16, filter: 'drop-shadow(0 8px 24px rgba(249, 115, 22, 0.35))' }} />
      <div className="badge">LABGT · COLOMBIA · GOV</div>

      <h1>
        GOV<span>STAKE</span>360
      </h1>
      <p className="subtitle">SISTEMA DE GESTIÓN DE GRUPOS DE INTERÉS PÚBLICOS</p>

      <div className="card">
        <div className="card-head">
          <div className="tag">ACCESO</div>
          <div className="desc">
            {accessType
              ? accessType === 'admin'
                ? 'Acceso completo · Administrador'
                : 'Cuenta para responder el cuestionario'
              : 'Selecciona tu tipo de acceso'}
          </div>
        </div>

        {!accessType ? (
          <div className="grid grid-cols-1 gap-3">
            <button
              type="button"
              onClick={entrarLibre}
              disabled={loading}
              className="group flex items-center gap-4 rounded-xl border border-[#3f3f46] bg-black/40 p-4 text-left transition-all hover:border-[#f97316]/70 hover:bg-[#f97316]/5 disabled:opacity-60"
            >
              <span className="flex h-11 w-11 flex-none items-center justify-center rounded-lg bg-[#f97316]/10 text-xl">👤</span>
              <span>
                <span className="block text-sm font-bold text-white">Usuario</span>
                <span className="block text-xs text-[#a1a1aa]">Entra libremente: consulta y descarga, sin registrarte</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => { setAccessType('admin'); setError('') }}
              className="group flex items-center gap-4 rounded-xl border border-[#3f3f46] bg-black/40 p-4 text-left transition-all hover:border-[#ef4444]/70 hover:bg-[#ef4444]/5"
            >
              <span className="flex h-11 w-11 flex-none items-center justify-center rounded-lg bg-[#ef4444]/10 text-xl">🛡️</span>
              <span>
                <span className="block text-sm font-bold text-white">Administrador</span>
                <span className="block text-xs text-[#a1a1aa]">Con correo y contraseña: registra y modifica</span>
              </span>
            </button>
            {error && (
              <p role="alert" className="rounded-lg border border-[#ef4444]/40 bg-[#ef4444]/10 px-3 py-2 text-center text-xs text-[#fca5a5]">
                {error}
              </p>
            )}
            <p className="mt-1 text-center text-[11px] text-[#a1a1aa]">
              Portal de datos abiertos: no se piden datos personales para consultar.
            </p>
            <button
              type="button"
              onClick={() => { setAccessType('usuario'); setError('') }}
              className="text-center text-[11px] text-[#fdba74] underline-offset-2 hover:underline"
            >
              ¿Tienes cuenta para responder el cuestionario? Inicia sesión
            </button>
          </div>
        ) : (
        <>
        <button
          type="button"
          onClick={() => { setAccessType(null); setError('') }}
          className="mb-4 text-xs text-[#a1a1aa] transition-colors hover:text-white"
          style={{ display: 'inline-block' }}
        >
          ← Cambiar tipo de acceso
        </button>

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="user">Usuario o correo</label>
            <div className="field-input">
              <input
                id="user"
                type="email"
                placeholder="tu@entidad.gov.co"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="pass">Contraseña</label>
            <div className="field-input">
              <input
                id="pass"
                type={showPass ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="eye-toggle"
                aria-label="Mostrar contraseña"
                onClick={() => setShowPass((v) => !v)}
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && (
            <p className="mb-4 rounded-lg border border-[#ef4444]/40 bg-[#ef4444]/10 px-3 py-2 text-center text-xs text-[#fca5a5]">
              {error}
            </p>
          )}

          <button className="submit" type="submit" disabled={loading}>
            {loading ? 'VERIFICANDO…' : 'ACCEDER'}
          </button>
        </form>

        <p className="foot-note">
          {accessType === 'admin'
            ? 'Acceso para quien administra la plataforma.'
            : 'Para responder el cuestionario o validar la plataforma. Pide tu cuenta al administrador.'}
        </p>
        </>
        )}
      </div>
      </div>
    </>
  )
}