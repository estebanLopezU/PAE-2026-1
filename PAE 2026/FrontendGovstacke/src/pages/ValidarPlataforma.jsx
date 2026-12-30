import { useEffect, useState } from 'react'
import AvisoCuenta from '../components/common/AvisoCuenta'
import { BarChart3, CheckCircle2, ClipboardCheck, Loader2, MessageSquareText } from 'lucide-react'
import BotonBorrar from '../components/common/BotonBorrar'
import GlassCard from '../components/common/GlassCard'
import { useAuth } from '../contexts/AuthContext'
import { validacionApi } from '../services/api'

// Validación del prototipo por quienes lo usan: los cuatro criterios que pide el
// documento del PAE (utilidad, claridad, trazabilidad y valor para la toma de
// decisiones) más la Escala de Usabilidad del Sistema (SUS). Los resultados
// salen agregados del backend; aquí no se calcula ningún puntaje.

export function colorPuntaje(p) {
  if (p >= 75) return '#22c55e'
  if (p >= 50) return '#f59e0b'
  return '#ef4444'
}

export function completo(respuestas, instrumento) {
  if (!instrumento) return false
  const claves = [...instrumento.criterios.flatMap((c) => c.items), ...instrumento.sus].map((i) => i.clave)
  return claves.every((k) => respuestas[k] >= 1 && respuestas[k] <= 5)
}

function Barra({ valor }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
      <div className="h-full rounded-full" style={{ width: `${Math.max(2, valor)}%`, background: colorPuntaje(valor) }} />
    </div>
  )
}

function Afirmacion({ item, escala, valor, onChange }) {
  return (
    <fieldset className="rounded-xl border border-[#3f3f46] p-4">
      <legend className="sr-only">{item.texto}</legend>
      <p className="text-sm text-[#e4e4e7]" aria-hidden="true">{item.texto}</p>
      <div className="mt-3 grid grid-cols-5 gap-2">
        {escala.map((e) => (
          <label
            key={e.valor}
            className={`gs-foco flex cursor-pointer flex-col items-center gap-1 rounded-lg border px-1 py-2 text-center text-[10px] leading-tight transition-colors ${
              valor === e.valor ? 'border-[#f97316] bg-[#f97316]/15 text-white' : 'border-[#3f3f46] text-[#a1a1aa] hover:border-[#71717a]'
            }`}
          >
            <input type="radio" className="sr-only" name={item.clave} value={e.valor} checked={valor === e.valor} onChange={() => onChange(item.clave, e.valor)} />
            <span className="text-base font-bold">{e.valor}</span>
            <span className="hidden sm:block">{e.etiqueta}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function Formulario({ instrumento, previa, onGuardado, onBorrado }) {
  const [perfil, setPerfil] = useState(previa?.perfil || '')
  const [respuestas, setRespuestas] = useState(previa?.respuestas || {})
  const [comentario, setComentario] = useState(previa?.comentario || '')
  const [consentimiento, setConsentimiento] = useState(Boolean(previa))
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const marcar = (clave, valor) => setRespuestas((r) => ({ ...r, [clave]: valor }))
  const total = instrumento.criterios.reduce((n, c) => n + c.items.length, 0) + instrumento.sus.length
  const hechas = Object.keys(respuestas).length
  const listo = perfil && consentimiento && completo(respuestas, instrumento)

  const enviar = async (e) => {
    e.preventDefault()
    if (!listo) return
    setGuardando(true)
    setError('')
    try {
      const r = await validacionApi.guardar({ perfil, respuestas, comentario, consentimiento })
      onGuardado(r.data)
    } catch {
      setError('No se pudo guardar. Revisa que todas las afirmaciones tengan respuesta.')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form onSubmit={enviar} className="space-y-6">
      <GlassCard className="space-y-3 p-5">
        <label className="block text-sm font-bold text-white" htmlFor="perfil">¿Desde qué perfil usas la plataforma?</label>
        <select id="perfil" value={perfil} onChange={(e) => setPerfil(e.target.value)} className="gs-foco w-full rounded-lg border border-[#3f3f46] bg-[#18181b] p-2.5 text-sm text-white">
          <option value="">Selecciona tu perfil</option>
          {instrumento.perfiles.map((p) => <option key={p.valor} value={p.valor}>{p.etiqueta}</option>)}
        </select>
        <p className="text-xs text-[#a1a1aa]">No pedimos tu nombre: solo se guarda la cuenta con la que respondes, para que puedas editar tu respuesta.</p>
      </GlassCard>

      {instrumento.criterios.map((c) => (
        <GlassCard key={c.clave} className="space-y-3 p-5">
          <h2 className="text-lg font-bold text-white">{c.nombre}</h2>
          {c.items.map((i) => <Afirmacion key={i.clave} item={i} escala={instrumento.escala} valor={respuestas[i.clave]} onChange={marcar} />)}
        </GlassCard>
      ))}

      <GlassCard className="space-y-3 p-5">
        <h2 className="text-lg font-bold text-white">Usabilidad (escala SUS)</h2>
        <p className="text-xs text-[#a1a1aa]">Diez afirmaciones estándar para medir qué tan fácil es usar la plataforma. Algunas están redactadas en negativo a propósito.</p>
        {instrumento.sus.map((i) => <Afirmacion key={i.clave} item={i} escala={instrumento.escala} valor={respuestas[i.clave]} onChange={marcar} />)}
      </GlassCard>

      <GlassCard className="space-y-3 p-5">
        <label htmlFor="comentario" className="block text-sm font-bold text-white">¿Qué mejorarías? (opcional)</label>
        <textarea id="comentario" rows={3} maxLength={2000} value={comentario} onChange={(e) => setComentario(e.target.value)} className="gs-foco w-full rounded-lg border border-[#3f3f46] bg-[#18181b] p-2.5 text-sm text-white" />
        <label className="flex items-start gap-2 text-xs text-[#d4d4d8]">
          <input type="checkbox" className="mt-0.5" checked={consentimiento} onChange={(e) => setConsentimiento(e.target.checked)} />
          Autorizo usar mis respuestas, de forma agregada y anónima, para validar la plataforma en el informe académico del PAE.
        </label>
      </GlassCard>

      {error && <p className="text-sm text-red-300" role="alert">{error}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-xs text-[#a1a1aa]">{hechas} de {total} afirmaciones respondidas</p>
          {previa && <BotonBorrar etiqueta="Borrar mi validación" onBorrar={async () => { await validacionApi.borrar(); onBorrado() }} />}
        </div>
        <button type="submit" disabled={!listo || guardando} className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#ef4444] to-[#f97316] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50">
          {guardando ? <Loader2 className="h-4 w-4 animate-spin" /> : <ClipboardCheck className="h-4 w-4" />}
          {previa ? 'Actualizar mi validación' : 'Enviar validación'}
        </button>
      </div>
    </form>
  )
}

function Resultados({ datos }) {
  if (!datos) return null
  if (!datos.respuestas) {
    return <GlassCard className="p-5 text-sm text-[#a1a1aa]">Todavía nadie ha validado la plataforma. Los resultados aparecen con la primera respuesta.</GlassCard>
  }
  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-3">
        <GlassCard className="p-5">
          <p className="text-xs uppercase tracking-wider text-[#a1a1aa]">Personas que validaron</p>
          <p className="mt-1 text-3xl font-bold text-white">{datos.respuestas}</p>
        </GlassCard>
        <GlassCard className="p-5 md:col-span-2">
          <p className="text-xs uppercase tracking-wider text-[#a1a1aa]">Usabilidad (SUS, 0 a 100)</p>
          <p className="mt-1 text-3xl font-bold text-white">{datos.sus.puntaje} <span className="text-base font-semibold text-[#fdba74]">{datos.sus.lectura}</span></p>
          <p className="mt-1 text-xs text-[#a1a1aa]">68 es el promedio de referencia de la escala.</p>
        </GlassCard>
      </div>

      <GlassCard className="space-y-4 p-5">
        <h2 className="flex items-center gap-2 text-lg font-bold text-white"><BarChart3 className="h-5 w-5 text-[#f97316]" /> Criterios del PAE (0 a 100)</h2>
        {datos.criterios.map((c) => (
          <div key={c.clave}>
            <div className="mb-1 flex justify-between text-sm"><span className="text-[#e4e4e7]">{c.nombre}</span><span className="font-mono text-white">{c.puntaje}</span></div>
            <Barra valor={c.puntaje} />
          </div>
        ))}
        <p className="text-xs text-[#a1a1aa]">Cada criterio es el promedio de sus dos afirmaciones llevado a 0–100: (promedio − 1) ÷ 4 × 100.</p>
      </GlassCard>

      <GlassCard className="overflow-hidden">
        <h2 className="border-b border-[#3f3f46] p-5 text-lg font-bold text-white">Promedio por afirmación (1 a 5)</h2>
        <ul className="divide-y divide-[#3f3f46]/50">
          {datos.items.map((i) => (
            <li key={i.clave} className="flex items-center justify-between gap-4 px-5 py-3 text-sm">
              <span className="text-[#d4d4d8]">{i.texto}</span>
              <span className="shrink-0 font-mono text-white">{i.promedio.toFixed(2)}</span>
            </li>
          ))}
        </ul>
      </GlassCard>

      {datos.perfiles ? (
        <GlassCard className="p-5">
          <h2 className="mb-3 text-lg font-bold text-white">Perfiles</h2>
          <ul className="space-y-1 text-sm">{datos.perfiles.map((p) => <li key={p.perfil} className="flex justify-between text-[#d4d4d8]"><span>{p.perfil}</span><span className="font-mono text-white">{p.respuestas}</span></li>)}</ul>
        </GlassCard>
      ) : (
        <p className="text-xs text-[#a1a1aa]">El desglose por perfil aparece desde {datos.muestra_minima} respuestas, para que nadie sea reconocible.</p>
      )}

      {datos.comentarios && (
        <GlassCard className="p-5">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-white"><MessageSquareText className="h-5 w-5 text-[#f97316]" /> Comentarios (solo administrador)</h2>
          {datos.comentarios.length ? (
            <ul className="list-disc space-y-1 pl-5 text-sm text-[#d4d4d8]">{datos.comentarios.map((c, i) => <li key={i}>{c}</li>)}</ul>
          ) : <p className="text-sm text-[#a1a1aa]">Nadie ha dejado comentarios.</p>}
        </GlassCard>
      )}
    </div>
  )
}

export default function ValidarPlataforma() {
  const { user } = useAuth()
  const [pestana, setPestana] = useState('responder')
  const [instrumento, setInstrumento] = useState(null)
  const [previa, setPrevia] = useState(undefined)
  const [resultados, setResultados] = useState(null)
  const [aviso, setAviso] = useState('')
  const [error, setError] = useState('')

  useEffect(() => { document.title = 'Validar la plataforma · GOVStake 360' }, [])
  useEffect(() => {
    Promise.all([validacionApi.instrumento(), validacionApi.mia()])
      .then(([i, m]) => { setInstrumento(i.data); setPrevia(m.data) })
      .catch(() => setError('No se pudo cargar el cuestionario.'))
  }, [])
  useEffect(() => {
    if (pestana !== 'resultados') return
    validacionApi.resultados().then((r) => setResultados(r.data)).catch(() => setError('No se pudieron cargar los resultados.'))
  }, [pestana])

  const guardado = (datos) => {
    setPrevia(datos)
    setAviso(`¡Gracias! Tu validación quedó guardada (usabilidad ${datos.sus} de 100). Puedes editarla cuando quieras.`)
    setPestana('resultados')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const borrada = () => {
    setPrevia(null)
    setAviso('Tu validación quedó borrada. Si quieres, puedes responder de nuevo.')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 lg:p-8">
      <AvisoCuenta tipo="validacion" />
      <header>
        <p className="font-mono text-[10px] tracking-[0.3em] text-[#fdba74]">GOVSTAKE 360 · VALIDACIÓN DEL PROTOTIPO</p>
        <h1 className="mt-2 text-3xl font-bold text-white">Validar la plataforma</h1>
        <p className="mt-1 text-sm text-[#a1a1aa]">
          Califica qué tan útil, clara y trazable es GOVStake 360 y cuánto aporta a la toma de decisiones. Toma unos 5 minutos.
          {user?.role !== 'admin' && ' Es una de las dos cosas que el usuario puede escribir, junto con la evaluación de actores.'}
        </p>
      </header>

      <div className="flex gap-2" role="tablist">
        {[['responder', previa ? 'Mi validación' : 'Responder'], ['resultados', 'Resultados']].map(([k, n]) => (
          <button key={k} type="button" role="tab" aria-selected={pestana === k} onClick={() => setPestana(k)}
            className={`rounded-full px-4 py-1.5 text-sm font-bold ${pestana === k ? 'bg-[#f97316] text-white' : 'bg-white/5 text-[#a1a1aa] hover:text-white'}`}>{n}</button>
        ))}
      </div>

      {aviso && <p className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300" role="status"><CheckCircle2 className="h-4 w-4" /> {aviso}</p>}
      {error && <p className="text-sm text-red-300" role="alert">{error}</p>}

      {pestana === 'responder' && (instrumento && previa !== undefined
        ? <Formulario key={previa ? 'con' : 'sin'} instrumento={instrumento} previa={previa} onGuardado={guardado} onBorrado={borrada} />
        : !error && <Loader2 className="h-6 w-6 animate-spin text-[#f97316]" />)}
      {pestana === 'resultados' && <Resultados datos={resultados} />}
    </div>
  )
}
