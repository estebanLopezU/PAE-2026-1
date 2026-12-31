import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { CheckCircle2, ChevronLeft, ChevronRight, ClipboardList, Loader2, Plus, Search, ShieldCheck, Trash2, X } from 'lucide-react'
import GlassCard from '../components/common/GlassCard'
import { encuestasApi } from '../services/api'
import { localeActual } from '../i18n/traductor'
import { useAuth } from '../contexts/AuthContext'
import VerificarCorreo from '../components/cuestionario/VerificarCorreo'
import { leerCorreoVerificado } from '../utils/correoVerificado'

const PASOS = ['Tus datos', 'Tu cargo', 'Liderazgo', 'Instrucciones', 'Evaluar actores', 'Revisar y guardar']
const ATRIBUTOS = [
  { clave: 'poder', corto: 'Poder' },
  { clave: 'legitimidad', corto: 'Legitimidad' },
  { clave: 'urgencia', corto: 'Urgencia' },
  { clave: 'frecuencia', corto: 'Frecuencia' },
]
const ESTUDIO_VACIO = { nivel: 'pregrado', titulo: '', institucion: '', en_curso: false }
const CARGO_VACIO = { cargo: '', organizacion: '', anos: '', actual: false }

const FORM_INICIAL = {
  tipo_persona: 'natural',
  nombre: '',
  nit: '',
  sexo: '',
  email: '',
  cargo_actual: '',
  situacion_laboral: '',
  organizacion: '',
  rango_edad: '',
  distancia_jerarquica: null,
  anos_organizacion: '',
  anos_cargo: '',
  estudios: [{ ...ESTUDIO_VACIO }],
  cargos: [],
  perfil_cargo: {},
  liderazgo: {},
  actores: [],
  ramas: {},
  consentimiento: false,
}

const input = 'mt-1 w-full rounded-lg border border-[#3f3f46] bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-[#f97316]'
const etiqueta = 'text-sm font-bold text-white'

function Campo({ id, label, opcional, children }) {
  return (
    <div>
      <label htmlFor={id} className={etiqueta}>
        {label} {opcional && <span className="font-normal text-[#a1a1aa]">(opcional)</span>}
      </label>
      {children}
    </div>
  )
}

/** Botones 3-2-1-0 (Alta, Media, Baja, Nula) para una calificación. */
function Escala({ nombre, valor, onChange, escala, compacta = false }) {
  return (
    <div role="radiogroup" aria-label={nombre} className="flex gap-1">
      {escala.map((op) => {
        const activo = valor === op.valor
        return (
          <button
            key={op.valor}
            type="button"
            role="radio"
            aria-checked={activo}
            title={`${op.etiqueta} (${op.valor})`}
            onClick={() => onChange(activo ? undefined : op.valor)}
            className={`rounded-md border text-xs font-bold transition ${compacta ? 'h-7 w-7' : 'h-8 min-w-[3.25rem] px-2'} ${
              activo ? 'border-[#f97316] bg-[#f97316]/25 text-white' : 'border-[#3f3f46] text-[#a1a1aa] hover:border-[#f97316]/60'
            }`}
          >
            {compacta ? op.valor : `${op.etiqueta} ${op.valor}`}
          </button>
        )
      })}
    </div>
  )
}

function aEntrada(form) {
  const num = (v) => (v === '' || v === null || v === undefined ? null : Number(v))
  return {
    tipo_persona: form.tipo_persona,
    nombre: form.nombre.trim(),
    nit: form.tipo_persona === 'juridica' ? form.nit.trim() || null : null,
    sexo: form.tipo_persona === 'natural' ? form.sexo || null : null,
    email: form.email.trim(),
    cargo_actual: form.cargo_actual.trim() || null,
    situacion_laboral: form.situacion_laboral,
    organizacion: form.organizacion.trim() || null,
    rango_edad: form.rango_edad || null,
    distancia_jerarquica: form.distancia_jerarquica,
    anos_organizacion: num(form.anos_organizacion),
    anos_cargo: num(form.anos_cargo),
    estudios: form.estudios.filter((e) => e.titulo.trim() && e.institucion.trim()),
    cargos: form.cargos.filter((c) => c.cargo.trim()).map((c) => ({ ...c, anos: Number(c.anos) || 0, organizacion: c.organizacion || null })),
    perfil_cargo: Object.keys(form.perfil_cargo).length ? form.perfil_cargo : null,
    liderazgo: Object.keys(form.liderazgo).length ? form.liderazgo : null,
    evaluaciones: form.actores.map((id) => ({ actor_id: id, ramas: form.ramas[id] || {} })),
    consentimiento: form.consentimiento,
  }
}

function desdeDetalle(d) {
  const ramas = {}
  d.evaluaciones.forEach((ev) => { ramas[ev.actor_id] = ev.ramas })
  return {
    ...FORM_INICIAL,
    tipo_persona: d.tipo_persona,
    nombre: d.nombre || '',
    nit: d.nit || '',
    sexo: d.sexo || '',
    email: d.email || '',
    cargo_actual: d.cargo_actual || '',
    situacion_laboral: d.situacion_laboral || '',
    organizacion: d.organizacion || '',
    rango_edad: d.rango_edad || '',
    distancia_jerarquica: d.distancia_jerarquica,
    anos_organizacion: d.anos_organizacion ?? '',
    anos_cargo: d.anos_cargo ?? '',
    estudios: d.estudios?.length ? d.estudios : [{ ...ESTUDIO_VACIO }],
    cargos: d.cargos || [],
    perfil_cargo: d.perfil_cargo || {},
    liderazgo: d.liderazgo || {},
    actores: d.evaluaciones.map((ev) => ev.actor_id),
    ramas,
    consentimiento: true,
  }
}

export default function EvaluarActores() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const editarId = params.get('editar')
  const [inst, setInst] = useState(null)
  const [form, setForm] = useState(FORM_INICIAL)
  const [paso, setPaso] = useState(0)
  const [error, setError] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [confirmar, setConfirmar] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [hecho, setHecho] = useState(null)
  const { esVisitante } = useAuth()
  const sinCuenta = esVisitante()
  // Desde la entrada libre se responde verificando el correo con un código.
  const [correoVerificado, setCorreoVerificado] = useState(() => leerCorreoVerificado()?.email || null)
  useEffect(() => {
    if (correoVerificado && !editarId) setForm((f) => (f.email ? f : { ...f, email: correoVerificado }))
  }, [correoVerificado, editarId])

  useEffect(() => {
    document.title = 'Evaluar actores · GOVStake 360'
    const cargas = [encuestasApi.instrumento()]
    if (editarId) cargas.push(encuestasApi.ver(editarId))
    Promise.all(cargas)
      .then(([i, d]) => {
        setInst(i.data)
        if (d) {
          if (!d.data.editable) setError(`Esta encuesta solo se puede editar desde el ${new Date(d.data.editable_desde).toLocaleString(localeActual())}.`)
          setForm(desdeDetalle(d.data))
        }
      })
      .catch((err) => {
        const d = err?.response?.data?.detail
        setError(typeof d === 'string' ? d : 'No se pudo cargar el cuestionario. Intenta de nuevo en un momento.')
      })
  }, [editarId])

  // Cada 5 minutos se vuelve a pedir la lista de actores, para que aparezcan las
  // entidades nuevas que trae la sincronización con Interoperabilidad. Solo se
  // reemplazan actores y ramas: lo que la persona ya respondió no se toca.
  useEffect(() => {
    const id = setInterval(() => {
      encuestasApi.instrumento()
        .then((r) => setInst((prev) => (prev ? { ...prev, actores: r.data.actores, ramas_por_tipo: r.data.ramas_por_tipo } : prev)))
        .catch(() => {})
    }, 5 * 60 * 1000)
    return () => clearInterval(id)
  }, [])

  const set = (campo, valor) => setForm((f) => ({ ...f, [campo]: valor }))
  const actoresPorId = useMemo(() => Object.fromEntries((inst?.actores || []).map((a) => [a.id, a])), [inst])
  const ramasDe = (id) => inst?.ramas_por_tipo?.[actoresPorId[id]?.tipo] || []
  const papel = form.cargo_actual.trim() || inst?.situaciones_laborales.find((s) => s.clave === form.situacion_laboral)?.etiqueta || 'su papel actual'

  const faltantesActor = (id) => {
    const r = form.ramas[id] || {}
    return ramasDe(id).reduce((n, rama) => n + ATRIBUTOS.filter((a) => r[rama.clave]?.[a.clave] === undefined).length, 0)
  }

  const validarPaso = (p) => {
    if (p === 0) {
      if (form.nombre.trim().length < 2) return 'Escribe tu nombre (o la razón social).'
      if (form.tipo_persona === 'natural' && !form.sexo) return 'Indica el sexo (puedes elegir «Prefiero no decirlo»).'
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) return 'Escribe un correo válido: ahí te llegará la confirmación.'
      if (!form.situacion_laboral) return 'Elige tu situación laboral.'
      if (sinCuenta && correoVerificado !== form.email.trim().toLowerCase()) return 'Verifica tu correo con el código antes de seguir.'
    }
    if (p === 4) {
      if (!form.actores.length) return 'Elige al menos un actor para evaluar.'
      const pendiente = form.actores.find((id) => faltantesActor(id) > 0)
      if (pendiente) return `Faltan ${faltantesActor(pendiente)} calificaciones en «${actoresPorId[pendiente]?.nombre}».`
    }
    if (p === 5 && !form.consentimiento) return 'Debes autorizar el tratamiento de tus datos para guardar.'
    return ''
  }

  const avanzar = () => {
    const msg = validarPaso(paso)
    setError(msg)
    if (!msg) {
      setPaso((p) => Math.min(p + 1, PASOS.length - 1))
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const pedirGuardar = () => {
    for (const p of [0, 4, 5]) {
      const msg = validarPaso(p)
      if (msg) { setError(msg); setPaso(p); return }
    }
    setError('')
    setConfirmar(true)
  }

  const guardar = async () => {
    setGuardando(true)
    try {
      const datos = aEntrada(form)
      const r = editarId ? await encuestasApi.editar(editarId, datos) : await encuestasApi.crear(datos)
      setHecho(r.data)
      setConfirmar(false)
    } catch (err) {
      const d = err?.response?.data?.detail
      setError(typeof d === 'string' ? d : 'No se pudo guardar. Revisa los datos e intenta de nuevo.')
      setConfirmar(false)
    } finally {
      setGuardando(false)
    }
  }

  const calificarRama = (actorId, rama, atributo, valor) => {
    setForm((f) => {
      const actual = { ...(f.ramas[actorId] || {}) }
      const fila = { ...(actual[rama] || {}) }
      if (valor === undefined) delete fila[atributo]
      else fila[atributo] = valor
      actual[rama] = fila
      return { ...f, ramas: { ...f.ramas, [actorId]: actual } }
    })
  }

  if (!inst) {
    return (
      <div className="p-8">
        {error ? <p className="text-sm text-[#fca5a5]">{error}</p> : <p className="flex items-center gap-2 text-sm text-[#a1a1aa]"><Loader2 className="h-4 w-4 animate-spin" /> Cargando cuestionario…</p>}
      </div>
    )
  }

  if (hecho) {
    return (
      <div className="mx-auto max-w-2xl p-6 lg:p-10">
        <GlassCard className="p-8" role="status">
          <CheckCircle2 className="h-8 w-8 text-[#6ee7b7]" aria-hidden="true" />
          <h1 className="mt-3 text-2xl font-bold text-white">{hecho.mensaje}</h1>
          <p className="mt-3 text-sm text-[#d4d4d8]">
            Podrás editarla desde el <strong>{new Date(hecho.editable_desde).toLocaleString(localeActual(), { dateStyle: 'long', timeStyle: 'short' })}</strong>
          </p>
          <p className="mt-2 text-sm text-[#a1a1aa]">
            {hecho.notificacion === 'pendiente' ? `Te enviamos una confirmación a ${form.email}.` : 'El envío de correos de confirmación aún no está configurado en la plataforma.'}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/evaluacion/resultados" className="rounded-xl bg-gradient-to-r from-[#ef4444] to-[#f97316] px-4 py-2.5 text-sm font-bold text-white">Ver resultados</Link>
            <button type="button" onClick={() => { setHecho(null); setForm({ ...FORM_INICIAL, email: leerCorreoVerificado()?.email || '' }); setPaso(0); navigate('/evaluacion') }} className="rounded-xl border border-[#3f3f46] px-4 py-2.5 text-sm font-bold text-white">
              Responder otra encuesta
            </button>
          </div>
        </GlassCard>
      </div>
    )
  }

  const filtrados = inst.actores
    .filter((a) => !form.actores.includes(a.id))
    .filter((a) => `${a.nombre} ${a.tipo_nombre}`.toLowerCase().includes(busqueda.trim().toLowerCase()))
    .slice(0, 8)

  return (
    <div className="gs-cuestionario mx-auto max-w-5xl space-y-6 p-4 lg:p-8">
      <header>
        <p className="font-mono text-[10px] tracking-[0.3em] text-[#fdba74]">GOVSTAKE 360 · LIDERAZGO Y GRUPOS DE INTERÉS</p>
        <h1 className="mt-2 flex items-center gap-3 text-3xl font-bold text-white">
          <ClipboardList className="h-7 w-7 text-[#f97316]" aria-hidden="true" />
          {editarId ? 'Editar mi evaluación' : 'Evaluar actores'}
        </h1>
        <p className="mt-2 text-sm text-[#a1a1aa]">
          Cuestionario del proyecto «Liderazgo y Grupos de Interés». Puedes evaluar uno o varios actores. Las secciones de cargo y liderazgo son opcionales.
        </p>
        <Link to="/evaluacion/resultados" className="mt-2 inline-block text-sm font-bold text-[#fdba74] underline">Ver resultados y mis encuestas</Link>
      </header>

      <ol className="flex flex-wrap gap-2" aria-label="Pasos del cuestionario">
        {PASOS.map((nombre, i) => (
          <li key={nombre}>
            <button
              type="button"
              onClick={() => (i < paso ? setPaso(i) : null)}
              aria-current={i === paso ? 'step' : undefined}
              className={`rounded-full border px-3 py-1 text-xs font-bold ${
                i === paso ? 'border-[#f97316] bg-[#f97316]/20 text-white' : i < paso ? 'border-[#3f3f46] text-[#d4d4d8]' : 'border-[#3f3f46] text-[#71717a]'
              }`}
            >
              {i + 1}. {nombre}
            </button>
          </li>
        ))}
      </ol>

      {paso === 0 && (
        <GlassCard className="space-y-5 p-6">
          <h2 className="text-lg font-bold text-white">Datos de quien responde</h2>
          <fieldset>
            <legend className={etiqueta}>Tipo de persona</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {inst.tipos_persona.map((t) => (
                <button key={t.clave} type="button" aria-pressed={form.tipo_persona === t.clave} onClick={() => set('tipo_persona', t.clave)}
                  className={`rounded-lg border px-4 py-2 text-sm font-bold ${form.tipo_persona === t.clave ? 'border-[#f97316] bg-[#f97316]/20 text-white' : 'border-[#3f3f46] text-[#a1a1aa]'}`}>
                  {t.etiqueta}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-4 md:grid-cols-2">
            <Campo id="nombre" label={form.tipo_persona === 'natural' ? 'Nombre completo' : 'Razón social'}>
              <input id="nombre" className={input} value={form.nombre} onChange={(e) => set('nombre', e.target.value)} maxLength={200} />
            </Campo>
            {form.tipo_persona === 'natural' ? (
              <Campo id="sexo" label="Sexo">
                <select id="sexo" className={input} value={form.sexo} onChange={(e) => set('sexo', e.target.value)}>
                  <option value="">Elige…</option>
                  {inst.sexos.map((s) => <option key={s.clave} value={s.clave}>{s.etiqueta}</option>)}
                </select>
              </Campo>
            ) : (
              <Campo id="nit" label="NIT" opcional>
                <input id="nit" className={input} value={form.nit} onChange={(e) => set('nit', e.target.value)} maxLength={30} />
              </Campo>
            )}
            <Campo id="email" label="Correo electrónico">
              <input id="email" type="email" className={input} value={form.email} onChange={(e) => set('email', e.target.value)} maxLength={120} />
              <p className="mt-1 text-[11px] text-[#a1a1aa]">Te llegarán aquí las notificaciones de tu evaluación.</p>
              {sinCuenta && (
                <VerificarCorreo email={form.email} config={inst.verificacion} verificado={correoVerificado} onVerificado={setCorreoVerificado} />
              )}
            </Campo>
            <Campo id="fecha" label="Fecha">
              <input id="fecha" className={`${input} opacity-70`} value={new Date().toLocaleDateString(localeActual())} readOnly />
              <p className="mt-1 text-[11px] text-[#a1a1aa]">Se registra automáticamente al guardar.</p>
            </Campo>
            <Campo id="situacion" label="Situación laboral">
              <select id="situacion" className={input} value={form.situacion_laboral} onChange={(e) => set('situacion_laboral', e.target.value)}>
                <option value="">Elige…</option>
                {inst.situaciones_laborales.map((s) => <option key={s.clave} value={s.clave}>{s.etiqueta}</option>)}
              </select>
            </Campo>
            <Campo id="cargo" label="Cargo actual" opcional>
              <input id="cargo" className={input} value={form.cargo_actual} onChange={(e) => set('cargo_actual', e.target.value)} placeholder="Ej.: Profesional especializado, técnico, sin cargo…" maxLength={200} />
            </Campo>
            <Campo id="organizacion" label="Organización donde trabaja" opcional>
              <input id="organizacion" className={input} value={form.organizacion} onChange={(e) => set('organizacion', e.target.value)} maxLength={200} />
            </Campo>
            <Campo id="edad" label="Edad (años)" opcional>
              <select id="edad" className={input} value={form.rango_edad} onChange={(e) => set('rango_edad', e.target.value)}>
                <option value="">Elige…</option>
                {inst.rangos_edad.map((r) => <option key={r.clave} value={r.clave}>{r.etiqueta}</option>)}
              </select>
            </Campo>
          </div>

          <div>
            <h3 className={etiqueta}>Estudios</h3>
            <p className="text-xs text-[#a1a1aa]">Universidad o institución, pregrado y posgrados (especialización, maestría, doctorado).</p>
            <div className="mt-2 space-y-2">
              {form.estudios.map((e, i) => (
                <div key={i} className="grid gap-2 rounded-xl border border-[#3f3f46] p-3 md:grid-cols-[10rem_1fr_1fr_auto_auto]">
                  <select aria-label="Nivel" className={input} value={e.nivel} onChange={(ev) => set('estudios', form.estudios.map((x, j) => (j === i ? { ...x, nivel: ev.target.value } : x)))}>
                    {inst.niveles_estudio.map((n) => <option key={n.clave} value={n.clave}>{n.etiqueta}</option>)}
                  </select>
                  <input aria-label="Título" placeholder="Título" className={input} value={e.titulo} onChange={(ev) => set('estudios', form.estudios.map((x, j) => (j === i ? { ...x, titulo: ev.target.value } : x)))} />
                  <input aria-label="Universidad o institución" placeholder="Universidad o institución" className={input} value={e.institucion} onChange={(ev) => set('estudios', form.estudios.map((x, j) => (j === i ? { ...x, institucion: ev.target.value } : x)))} />
                  <label className="flex items-center gap-2 text-xs text-[#d4d4d8]">
                    <input type="checkbox" checked={e.en_curso} onChange={(ev) => set('estudios', form.estudios.map((x, j) => (j === i ? { ...x, en_curso: ev.target.checked } : x)))} /> En curso
                  </label>
                  <button type="button" aria-label="Quitar estudio" onClick={() => set('estudios', form.estudios.filter((_, j) => j !== i))} className="text-[#a1a1aa] hover:text-[#fca5a5]"><Trash2 className="h-4 w-4" /></button>
                </div>
              ))}
            </div>
            <button type="button" onClick={() => set('estudios', [...form.estudios, { ...ESTUDIO_VACIO, nivel: 'maestria' }])} className="mt-2 flex items-center gap-1 text-sm font-bold text-[#fdba74]">
              <Plus className="h-4 w-4" /> Adicionar estudio
            </button>
          </div>

          <div>
            <h3 className={etiqueta}>Tiempo de servicio acumulado</h3>
            <div className="mt-2 grid gap-4 md:grid-cols-2">
              <Campo id="anos_org" label="Años en la organización actual" opcional>
                <input id="anos_org" type="number" min={0} max={70} className={input} value={form.anos_organizacion} onChange={(e) => set('anos_organizacion', e.target.value)} />
              </Campo>
              <Campo id="anos_cargo" label="Años en el cargo actual" opcional>
                <input id="anos_cargo" type="number" min={0} max={70} className={input} value={form.anos_cargo} onChange={(e) => set('anos_cargo', e.target.value)} />
              </Campo>
            </div>
            <p className="mt-3 text-xs text-[#a1a1aa]">¿Has tenido otros cargos? Agrégalos con los años en cada uno.</p>
            <div className="mt-2 space-y-2">
              {form.cargos.map((c, i) => (
                <div key={i} className="grid gap-2 rounded-xl border border-[#3f3f46] p-3 md:grid-cols-[1fr_1fr_6rem_auto_auto]">
                  <input aria-label="Cargo" placeholder="Cargo" className={input} value={c.cargo} onChange={(ev) => set('cargos', form.cargos.map((x, j) => (j === i ? { ...x, cargo: ev.target.value } : x)))} />
                  <input aria-label="Organización" placeholder="Organización" className={input} value={c.organizacion || ''} onChange={(ev) => set('cargos', form.cargos.map((x, j) => (j === i ? { ...x, organizacion: ev.target.value } : x)))} />
                  <input aria-label="Años" type="number" min={0} max={70} placeholder="Años" className={input} value={c.anos} onChange={(ev) => set('cargos', form.cargos.map((x, j) => (j === i ? { ...x, anos: ev.target.value } : x)))} />
                  <label className="flex items-center gap-2 text-xs text-[#d4d4d8]">
                    <input type="checkbox" checked={c.actual} onChange={(ev) => set('cargos', form.cargos.map((x, j) => (j === i ? { ...x, actual: ev.target.checked } : x)))} /> Actual
                  </label>
                  <button type="button" aria-label="Quitar cargo" onClick={() => set('cargos', form.cargos.filter((_, j) => j !== i))} className="text-[#a1a1aa] hover:text-[#fca5a5]"><Trash2 className="h-4 w-4" /></button>
                </div>
              ))}
            </div>
            <button type="button" onClick={() => set('cargos', [...form.cargos, { ...CARGO_VACIO }])} className="mt-2 flex items-center gap-1 text-sm font-bold text-[#fdba74]">
              <Plus className="h-4 w-4" /> Adicionar cargo
            </button>
          </div>

          <fieldset>
            <legend className={etiqueta}>Distancia jerárquica al más alto directivo de su organización <span className="font-normal text-[#a1a1aa]">(opcional)</span></legend>
            <p className="text-xs text-[#a1a1aa]">¿Cuántos niveles hay entre su cargo y el máximo directivo?</p>
            <div className="mt-2 grid gap-2 md:grid-cols-2">
              {inst.distancia_jerarquica.map((d) => (
                <label key={d.valor} className={`flex cursor-pointer gap-3 rounded-xl border p-3 text-sm ${form.distancia_jerarquica === d.valor ? 'border-[#f97316] bg-[#f97316]/10' : 'border-[#3f3f46]'}`}>
                  <input type="radio" name="distancia" checked={form.distancia_jerarquica === d.valor} onChange={() => set('distancia_jerarquica', d.valor)} />
                  <span><strong className="text-white">{d.etiqueta} {d.valor === 1 ? 'nivel' : 'niveles'}</strong><span className="block text-xs text-[#a1a1aa]">{d.ejemplos}</span></span>
                </label>
              ))}
            </div>
            {form.distancia_jerarquica !== null && (
              <button type="button" onClick={() => set('distancia_jerarquica', null)} className="mt-2 text-xs text-[#a1a1aa] underline">No aplica / quitar respuesta</button>
            )}
          </fieldset>
        </GlassCard>
      )}

      {paso === 1 && (
        <GlassCard className="space-y-5 p-6">
          <div>
            <h2 className="text-lg font-bold text-white">Perfil de su cargo <span className="text-sm font-normal text-[#a1a1aa]">(opcional)</span></h2>
            <p className="mt-1 text-sm text-[#d4d4d8]">
              Teniendo en cuenta su papel actual como <strong className="text-[#fdba74]">{papel}</strong>, señale su valoración para cada categoría de estas cuatro variables. Puede dejar en blanco lo que no aplique.
            </p>
          </div>
          {inst.variables_cargo.map((v) => (
            <div key={v.clave} className="rounded-xl border border-[#3f3f46] p-4">
              <h3 className="font-bold text-white">{v.nombre}</h3>
              <p className="text-xs text-[#a1a1aa]">{v.pregunta}</p>
              <div className="mt-3 space-y-2">
                {v.categorias.map((c) => (
                  <div key={c.clave} className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm text-[#d4d4d8]">{c.nombre}</span>
                    <Escala
                      nombre={`${v.nombre}: ${c.nombre}`}
                      escala={inst.escala}
                      valor={form.perfil_cargo[v.clave]?.[c.clave]}
                      onChange={(val) => setForm((f) => {
                        const varActual = { ...(f.perfil_cargo[v.clave] || {}) }
                        if (val === undefined) delete varActual[c.clave]
                        else varActual[c.clave] = val
                        const perfil = { ...f.perfil_cargo, [v.clave]: varActual }
                        if (!Object.keys(varActual).length) delete perfil[v.clave]
                        return { ...f, perfil_cargo: perfil }
                      })}
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </GlassCard>
      )}

      {paso === 2 && (
        <GlassCard className="space-y-5 p-6">
          <div>
            <h2 className="text-lg font-bold text-white">Preferencias en la conducción de grupos <span className="text-sm font-normal text-[#a1a1aa]">(opcional)</span></h2>
            <p className="mt-1 text-sm text-[#d4d4d8]">
              Suponga que está involucrado en cada una de las siguientes situaciones. Lea cada una con cuidado, piense qué haría y elija <strong>solo una alternativa</strong>: la que mejor describe su comportamiento.
            </p>
            <p className="mt-1 text-[11px] text-[#71717a]">Adaptación del instrumento de Paul Hersey y Kenneth H. Blanchard (Teoría del Liderazgo Situacional).</p>
          </div>
          {inst.situaciones_liderazgo.map((s) => (
            <fieldset key={s.numero} className="rounded-xl border border-[#3f3f46] p-4">
              <legend className="px-1 text-sm font-bold text-white">Situación {s.numero}</legend>
              <p className="text-sm text-[#d4d4d8]">{s.situacion}</p>
              <div className="mt-3 space-y-2">
                {Object.entries(s.alternativas).map(([letra, texto]) => {
                  const marcada = form.liderazgo[s.numero] === letra
                  return (
                    <label key={letra} className={`flex cursor-pointer gap-3 rounded-lg border p-2 text-sm ${marcada ? 'border-[#f97316] bg-[#f97316]/10 text-white' : 'border-transparent text-[#d4d4d8] hover:border-[#3f3f46]'}`}>
                      <input type="radio" name={`sit-${s.numero}`} checked={marcada} onChange={() => set('liderazgo', { ...form.liderazgo, [s.numero]: letra })} />
                      <span><strong>{letra}.</strong> {texto}</span>
                    </label>
                  )
                })}
              </div>
            </fieldset>
          ))}
        </GlassCard>
      )}

      {paso === 3 && (
        <GlassCard className="space-y-4 p-6">
          <h2 className="text-lg font-bold text-white">Relevancia de los stakeholders · Instrucciones</h2>
          <p className="text-sm text-[#d4d4d8]">{inst.instrucciones_relevancia}</p>
          <div className="grid gap-3 md:grid-cols-2">
            {inst.atributos.map((a) => (
              <div key={a.clave} className="rounded-xl border border-[#3f3f46] p-4">
                <h3 className="font-bold text-[#fdba74]">{a.nombre}</h3>
                <p className="mt-1 text-sm text-[#d4d4d8]">{a.definicion}</p>
              </div>
            ))}
          </div>
          <p className="text-sm text-[#d4d4d8]">
            Escala: <strong>3 Alta</strong> · <strong>2 Media</strong> · <strong>1 Baja</strong> · <strong>0 Nula</strong>. Cada actor tiene sus propias ramas (grupos de interés); debe calificarlas todas.
          </p>
          <p className="text-[11px] text-[#71717a]">Con base en la taxonomía de Vieira (2012) y el modelo de Mitchell et al. (1997).</p>
        </GlassCard>
      )}

      {paso === 4 && (
        <div className="space-y-5">
          <GlassCard className="p-6">
            <h2 className="text-lg font-bold text-white">Elija los actores que va a evaluar</h2>
            <div className="relative mt-3">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717a]" aria-hidden="true" />
              <input aria-label="Buscar actor" className={`${input} mt-0 pl-9`} placeholder="Buscar por nombre o tipo, ej.: Presidencia" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
            </div>
            <ul className="mt-2 divide-y divide-[#3f3f46]/50">
              {filtrados.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 py-2">
                  <span className="text-sm text-white">{a.nombre} <span className="text-xs text-[#a1a1aa]">· {a.tipo_nombre}</span></span>
                  <button type="button" onClick={() => { set('actores', [...form.actores, a.id]); setBusqueda('') }} className="flex items-center gap-1 rounded-lg border border-[#f97316]/60 px-3 py-1 text-xs font-bold text-[#fdba74]">
                    <Plus className="h-3.5 w-3.5" /> Evaluar
                  </button>
                </li>
              ))}
              {!filtrados.length && <li className="py-2 text-sm text-[#a1a1aa]">No hay más actores con ese nombre.</li>}
            </ul>
          </GlassCard>

          {form.actores.map((id) => {
            const actor = actoresPorId[id]
            const ramas = ramasDe(id)
            const faltan = faltantesActor(id)
            return (
              <GlassCard key={id} className="p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[10px] tracking-[0.2em] text-[#a1a1aa]">STAKEHOLDER · {actor?.tipo_nombre?.toUpperCase()}</p>
                    <h3 className="text-xl font-bold text-white">{actor?.nombre}</h3>
                    <p className={`text-xs ${faltan ? 'text-[#fdba74]' : 'text-[#6ee7b7]'}`}>{faltan ? `Faltan ${faltan} calificaciones` : 'Completo'}</p>
                  </div>
                  <button type="button" onClick={() => set('actores', form.actores.filter((x) => x !== id))} className="flex items-center gap-1 text-xs text-[#a1a1aa] hover:text-[#fca5a5]">
                    <X className="h-4 w-4" /> Quitar
                  </button>
                </div>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[46rem] text-sm">
                    <thead>
                      <tr className="text-left text-[11px] uppercase tracking-wider text-[#a1a1aa]">
                        <th className="py-2 pr-3">Rama</th>
                        {ATRIBUTOS.map((a) => <th key={a.clave} className="px-1 py-2">{a.corto}<span className="block normal-case tracking-normal text-[10px]">3 · 2 · 1 · 0</span></th>)}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#3f3f46]/50">
                      {ramas.map((rama) => (
                        <tr key={rama.clave}>
                          <th scope="row" className="py-2 pr-3 text-left font-medium text-[#d4d4d8]">{rama.nombre}</th>
                          {ATRIBUTOS.map((a) => (
                            <td key={a.clave} className="px-1 py-2">
                              <Escala compacta escala={inst.escala} nombre={`${rama.nombre}: ${a.corto}`} valor={form.ramas[id]?.[rama.clave]?.[a.clave]} onChange={(v) => calificarRama(id, rama.clave, a.clave, v)} />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </GlassCard>
            )
          })}
        </div>
      )}

      {paso === 5 && (
        <GlassCard className="space-y-4 p-6">
          <h2 className="text-lg font-bold text-white">Revisar y guardar</h2>
          <dl className="grid gap-2 text-sm md:grid-cols-2">
            <div><dt className="text-[#a1a1aa]">Responde</dt><dd className="text-white">{form.nombre} · {form.tipo_persona === 'natural' ? 'Persona natural' : 'Persona jurídica'}</dd></div>
            <div><dt className="text-[#a1a1aa]">Correo</dt><dd className="text-white">{form.email}</dd></div>
            <div><dt className="text-[#a1a1aa]">Perfil del cargo</dt><dd className="text-white">{Object.keys(form.perfil_cargo).length ? 'Respondido' : 'Sin responder (opcional)'}</dd></div>
            <div><dt className="text-[#a1a1aa]">Liderazgo situacional</dt><dd className="text-white">{Object.keys(form.liderazgo).length} de 12 situaciones</dd></div>
            <div className="md:col-span-2"><dt className="text-[#a1a1aa]">Actores evaluados</dt><dd className="text-white">{form.actores.map((id) => actoresPorId[id]?.nombre).join(', ') || 'Ninguno'}</dd></div>
          </dl>
          <label className="flex items-start gap-3 rounded-xl border border-[#3f3f46] bg-white/5 p-4 text-sm text-[#d4d4d8]">
            <input type="checkbox" className="mt-1" checked={form.consentimiento} onChange={(e) => set('consentimiento', e.target.checked)} />
            <span>
              <ShieldCheck className="mr-1 inline h-4 w-4 text-[#6ee7b7]" aria-hidden="true" />
              Autorizo el tratamiento de mis datos personales para este estudio (Ley 1581 de 2012). Mis datos solo los verá el administrador de la plataforma; los demás usuarios verán los resultados de forma anónima y agregada.
            </span>
          </label>
          <p className="text-xs text-[#a1a1aa]">Después de guardar podrás editar tu encuesta cuando pasen {inst.horas_edicion} horas.</p>
        </GlassCard>
      )}

      {error && <p className="text-sm text-[#fca5a5]" role="alert">{error}</p>}

      <div className="flex flex-wrap justify-between gap-3">
        <button type="button" disabled={paso === 0} onClick={() => { setError(''); setPaso((p) => p - 1) }} className="flex items-center gap-1 rounded-xl border border-[#3f3f46] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40">
          <ChevronLeft className="h-4 w-4" /> Anterior
        </button>
        <div className="flex gap-3">
          {(paso === 1 || paso === 2) && (
            <button type="button" onClick={() => { setError(''); setPaso((p) => p + 1) }} className="rounded-xl px-4 py-2.5 text-sm font-bold text-[#a1a1aa] hover:text-white">
              Omitir esta sección
            </button>
          )}
          {paso < PASOS.length - 1 ? (
            <button type="button" onClick={avanzar} className="flex items-center gap-1 rounded-xl bg-gradient-to-r from-[#ef4444] to-[#f97316] px-5 py-2.5 text-sm font-bold text-white">
              Siguiente <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button type="button" onClick={pedirGuardar} className="rounded-xl bg-gradient-to-r from-[#ef4444] to-[#f97316] px-5 py-2.5 text-sm font-bold text-white">
              {editarId ? 'Guardar cambios' : 'Guardar evaluación'}
            </button>
          )}
        </div>
      </div>

      {confirmar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-labelledby="confirmar-titulo">
          <div className="w-full max-w-md rounded-2xl border border-[#3f3f46] bg-[#18181b] p-6">
            <h2 id="confirmar-titulo" className="text-lg font-bold text-white">¿Estás seguro de guardar los cambios?</h2>
            <p className="mt-2 text-sm text-[#d4d4d8]">
              Vas a guardar la evaluación de {form.actores.length === 1 ? '1 actor' : `${form.actores.length} actores`}. No podrás editarla hasta que pasen {inst.horas_edicion} horas.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button type="button" onClick={() => setConfirmar(false)} className="rounded-xl border border-[#3f3f46] px-4 py-2 text-sm font-bold text-white">No, volver</button>
              <button type="button" disabled={guardando} onClick={guardar} className="rounded-xl bg-gradient-to-r from-[#ef4444] to-[#f97316] px-4 py-2 text-sm font-bold text-white disabled:opacity-60">
                {guardando ? 'Guardando…' : 'Sí, guardar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
