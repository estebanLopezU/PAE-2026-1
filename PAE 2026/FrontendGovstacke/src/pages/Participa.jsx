import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Loader2, Megaphone, ShieldCheck, Star } from 'lucide-react'
import { participacionApi } from '../services/api'

export default function Participa() {
  const [estado, setEstado] = useState(null)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ actor_id: '', calificacion: 0, aspecto: 'general', comentario: '' })
  const [enviando, setEnviando] = useState(false)
  const [hecho, setHecho] = useState('')

  useEffect(() => {
    document.title = 'Evalúa a una entidad · GOVStake 360'
    participacionApi.estado().then((r) => setEstado(r.data)).catch(() => setError('No pudimos cargar la página. Intenta más tarde.'))
  }, [])

  const enviar = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.actor_id || !form.calificacion) return setError('Elige una entidad y una calificación de 1 a 5.')
    setEnviando(true)
    try {
      const r = await participacionApi.evaluar({ ...form, actor_id: Number(form.actor_id), comentario: form.comentario || null })
      setHecho(r.data?.mensaje || 'Gracias por tu valoración.')
      setForm({ actor_id: '', calificacion: 0, aspecto: 'general', comentario: '' })
    } catch (err) {
      setError(err?.response?.data?.detail || 'No se pudo registrar tu valoración.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#09090b] px-4 py-10 text-white">
      <main className="mx-auto max-w-xl">
        <p className="font-mono text-[10px] tracking-[0.3em] text-[#f472b6]">GOVSTAKE 360 · PARTICIPACIÓN CIUDADANA</p>
        <h1 className="mt-2 text-3xl font-bold">Evalúa a una entidad pública</h1>
        <p className="mt-3 text-sm text-[#a1a1aa]">
          Tu opinión ayuda a que las entidades sepan cómo las percibe la ciudadanía y a decidir cómo relacionarse mejor con ella.
        </p>
        <p className="mt-3 flex items-start gap-2 rounded-xl border border-[#3f3f46] bg-white/5 p-3 text-xs text-[#d4d4d8]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#10b981]" aria-hidden="true" />
          Es anónimo: no pedimos nombre, correo ni documento, y no guardamos datos que te identifiquen. Solo se registra la calificación y el comentario que decidas escribir (sin datos personales, por favor).
        </p>

        {!estado && !error && <p className="mt-8 flex items-center gap-2 text-sm text-[#a1a1aa]"><Loader2 className="h-4 w-4 animate-spin" /> Cargando…</p>}

        {estado && !estado.piloto_activo && (
          <div className="mt-8 rounded-2xl border border-[#f472b6]/40 bg-[#f472b6]/10 p-6">
            <Megaphone className="h-6 w-6 text-[#f9a8d4]" aria-hidden="true" />
            <h2 className="mt-3 text-lg font-bold">La prueba piloto está en preparación</h2>
            <p className="mt-2 text-sm text-[#e4e4e7]">Muy pronto podrás valorar aquí a las entidades públicas. Vuelve a esta página cuando se abra la convocatoria.</p>
          </div>
        )}

        {estado?.piloto_activo && (hecho ? (
          <div className="mt-8 rounded-2xl border border-[#10b981]/40 bg-[#10b981]/10 p-6" role="status">
            <CheckCircle2 className="h-6 w-6 text-[#6ee7b7]" aria-hidden="true" />
            <p className="mt-3 font-bold">{hecho}</p>
            <button type="button" onClick={() => setHecho('')} className="mt-4 text-sm font-bold text-[#6ee7b7] underline">Evaluar otra entidad</button>
          </div>
        ) : (
          <form onSubmit={enviar} className="mt-8 space-y-5 rounded-2xl border border-[#3f3f46] bg-white/[0.03] p-6">
            <div>
              <label htmlFor="entidad" className="text-sm font-bold">Entidad</label>
              <select id="entidad" value={form.actor_id} onChange={(e) => setForm({ ...form, actor_id: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#3f3f46] bg-black/40 px-3 py-2 text-sm outline-none focus:border-[#f472b6]">
                <option value="">Elige una entidad…</option>
                {estado.entidades.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="aspecto" className="text-sm font-bold">¿Qué quieres evaluar?</label>
              <select id="aspecto" value={form.aspecto} onChange={(e) => setForm({ ...form, aspecto: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#3f3f46] bg-black/40 px-3 py-2 text-sm outline-none focus:border-[#f472b6]">
                {estado.aspectos.map((a) => <option key={a.clave} value={a.clave}>{a.etiqueta}</option>)}
              </select>
            </div>
            <fieldset>
              <legend className="text-sm font-bold">Calificación</legend>
              <div className="mt-2 flex gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <label key={n} className="cursor-pointer">
                    <input type="radio" name="calificacion" value={n} checked={form.calificacion === n} onChange={() => setForm({ ...form, calificacion: n })} className="peer sr-only" />
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#3f3f46] peer-checked:border-[#f472b6] peer-checked:bg-[#f472b6]/20 peer-focus-visible:ring-2 peer-focus-visible:ring-[#f472b6]">
                      <Star className={`h-5 w-5 ${form.calificacion >= n ? 'fill-[#fbbf24] text-[#fbbf24]' : 'text-[#71717a]'}`} aria-hidden="true" />
                      <span className="sr-only">{n} de 5</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div>
              <label htmlFor="comentario" className="text-sm font-bold">Comentario <span className="font-normal text-[#a1a1aa]">(opcional)</span></label>
              <textarea id="comentario" maxLength={500} rows={3} value={form.comentario} onChange={(e) => setForm({ ...form, comentario: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#3f3f46] bg-black/40 px-3 py-2 text-sm outline-none focus:border-[#f472b6]" />
              <p className="text-right text-[11px] text-[#71717a]">{form.comentario.length}/500</p>
            </div>
            {error && <p className="text-sm text-[#fca5a5]" role="alert">{error}</p>}
            <button type="submit" disabled={enviando} className="w-full rounded-xl bg-gradient-to-r from-[#ec4899] to-[#f97316] px-4 py-3 text-sm font-bold disabled:opacity-60">
              {enviando ? 'Enviando…' : 'Enviar valoración'}
            </button>
          </form>
        ))}
        {error && !estado && <p className="mt-6 text-sm text-[#fca5a5]">{error}</p>}
        <p className="mt-10 text-center text-xs text-[#71717a]"><Link to="/que-es-govstake" className="underline">¿Qué es GOVStake 360?</Link></p>
      </main>
    </div>
  )
}
