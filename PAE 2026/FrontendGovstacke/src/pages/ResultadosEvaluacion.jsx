import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BarChart3, ChevronDown, ChevronUp, ClipboardList, Download, Loader2, Lock, Pencil, ShieldCheck, UserRound } from 'lucide-react'
import BotonBorrar from '../components/common/BotonBorrar'
import GlassCard from '../components/common/GlassCard'
import { useAuth } from '../contexts/AuthContext'
import { encuestasApi } from '../services/api'
import { localeActual } from '../i18n/traductor'

const ATR = [
  { clave: 'poder', nombre: 'Poder' },
  { clave: 'legitimidad', nombre: 'Legitimidad' },
  { clave: 'urgencia', nombre: 'Urgencia' },
  { clave: 'frecuencia', nombre: 'Frecuencia' },
]
const ESTILOS = { E1: 'Dirigir', E2: 'Persuadir', E3: 'Participar', E4: 'Delegar' }
// Cada cuánto se vuelven a pedir los resultados sin recargar la página.
export const REFRESCO_MS = 5 * 60 * 1000
const fecha = (iso) => (iso ? new Date(iso).toLocaleString(localeActual(), { dateStyle: 'medium', timeStyle: 'short' }) : '—')

function Barra({ valor, max = 3 }) {
  const pct = Math.max(0, Math.min(100, (valor / max) * 100))
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 w-20 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
        <div className="h-full rounded-full bg-gradient-to-r from-[#ef4444] to-[#f97316]" style={{ width: `${pct}%` }} />
      </div>
      <span className="font-mono text-xs text-white">{Number(valor).toFixed(2)}</span>
    </div>
  )
}

function DetalleActor({ actorId, version }) {
  const [d, setD] = useState(null)
  useEffect(() => { encuestasApi.resultadosActor(actorId).then((r) => setD(r.data)).catch(() => {}) }, [actorId, version])
  if (!d) return <p className="p-4 text-sm text-[#a1a1aa]"><Loader2 className="inline h-4 w-4 animate-spin" /> Cargando ramas…</p>
  return (
    <div className="overflow-x-auto p-4">
      <table className="w-full min-w-[44rem] text-sm">
        <thead>
          <tr className="text-left text-[11px] uppercase tracking-wider text-[#a1a1aa]">
            <th className="py-2 pr-3">Rama</th>
            {ATR.map((a) => <th key={a.clave} className="py-2 pr-3">{a.nombre}</th>)}
            <th className="py-2">Clasificación</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#3f3f46]/50">
          {d.ramas.map((r) => (
            <tr key={r.clave}>
              <th scope="row" className="py-2 pr-3 text-left font-medium text-[#d4d4d8]">{r.nombre}</th>
              {ATR.map((a) => <td key={a.clave} className="py-2 pr-3"><Barra valor={r.promedios[a.clave]} /></td>)}
              <td className="py-2 text-xs text-white">{r.clasificacion.identificacion} · {r.clasificacion.rango_etiqueta}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Resultados({ datos, version }) {
  const [abierto, setAbierto] = useState(null)
  const { resumen, actores } = datos
  const totalEstilos = Object.values(resumen.liderazgo.estilo_principal).reduce((a, b) => a + b, 0)
  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-3">
        <GlassCard className="p-5">
          <p className="text-xs uppercase tracking-wider text-[#a1a1aa]">Encuestas respondidas</p>
          <p className="mt-1 text-3xl font-bold text-white">{resumen.encuestas}</p>
        </GlassCard>
        <GlassCard className="p-5">
          <p className="text-xs uppercase tracking-wider text-[#a1a1aa]">Actores evaluados</p>
          <p className="mt-1 text-3xl font-bold text-white">{actores.length}</p>
        </GlassCard>
        <GlassCard className="p-5">
          <p className="text-xs uppercase tracking-wider text-[#a1a1aa]">Estilo de liderazgo predominante</p>
          {totalEstilos ? (
            <ul className="mt-2 space-y-1 text-sm">
              {Object.entries(resumen.liderazgo.estilo_principal).map(([k, n]) => (
                <li key={k} className="flex justify-between text-[#d4d4d8]"><span>{k} · {ESTILOS[k]}</span><span className="font-mono text-white">{n}</span></li>
              ))}
            </ul>
          ) : <p className="mt-2 text-sm text-[#a1a1aa]">Nadie ha respondido aún esa sección.</p>}
        </GlassCard>
      </div>

      <GlassCard className="overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-[#3f3f46] p-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-white"><BarChart3 className="h-5 w-5 text-[#f97316]" /> Promedio por actor</h2>
          <p className="text-xs text-[#a1a1aa]">Escala 0 (nula) a 3 (alta) · anónimo</p>
        </div>
        {!actores.length && <p className="p-5 text-sm text-[#a1a1aa]">Todavía no hay evaluaciones.</p>}
        <ul className="divide-y divide-[#3f3f46]/50">
          {actores.map((a) => {
            const c = a.clasificacion
            const open = abierto === a.actor_id
            return (
              <li key={a.actor_id}>
                <button type="button" onClick={() => setAbierto(open ? null : a.actor_id)} aria-expanded={open} className="grid w-full gap-3 p-5 text-left hover:bg-white/5 lg:grid-cols-[1.4fr_2.4fr_1.2fr_auto] lg:items-center">
                  <div>
                    <p className="font-bold text-white">{a.actor}</p>
                    <p className="text-xs text-[#a1a1aa]">{a.tipo_nombre} · {a.evaluaciones} {a.evaluaciones === 1 ? 'evaluación' : 'evaluaciones'}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                    {ATR.map((x) => (
                      <div key={x.clave}><p className="text-[10px] uppercase tracking-wider text-[#a1a1aa]">{x.nombre}</p><Barra valor={a.promedios[x.clave]} /></div>
                    ))}
                  </div>
                  <div className="text-sm">
                    <p className="font-bold text-[#fdba74]">{c.identificacion}{c.estado !== c.identificacion && <span className="font-normal text-[#a1a1aa]"> ({c.estado})</span>}</p>
                    <p className="text-xs text-[#d4d4d8]">Relevancia {c.relevancia.toFixed(2)} · {c.rango_etiqueta}</p>
                    {c.expresion_sugerida && <p className="text-xs text-[#d4d4d8]">Liderazgo sugerido: {c.expresion_sugerida.nombre}</p>}
                  </div>
                  {open ? <ChevronUp className="h-5 w-5 text-[#a1a1aa]" /> : <ChevronDown className="h-5 w-5 text-[#a1a1aa]" />}
                </button>
                {open && <DetalleActor actorId={a.actor_id} version={version} />}
              </li>
            )
          })}
        </ul>
      </GlassCard>

      {Object.keys(resumen.perfil_cargo).length > 0 && (
        <GlassCard className="p-5">
          <h2 className="text-lg font-bold text-white">Perfil del cargo de quienes respondieron (promedio)</h2>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            {Object.entries(resumen.perfil_cargo).map(([variable, cats]) => (
              <div key={variable} className="rounded-xl border border-[#3f3f46] p-3">
                <p className="text-sm font-bold text-white">{variable}</p>
                {Object.entries(cats).map(([cat, v]) => (
                  <div key={cat} className="mt-1 flex items-center justify-between text-xs text-[#d4d4d8]"><span>{cat}</span><Barra valor={v} /></div>
                ))}
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      <GlassCard className="p-5">
        <h2 className="text-lg font-bold text-white">Quiénes respondieron (anónimo)</h2>
        {resumen.demografia ? (
          <div className="mt-3 grid gap-4 text-sm md:grid-cols-4">
            {Object.entries(resumen.demografia).map(([campo, valores]) => (
              <div key={campo}>
                <p className="text-xs uppercase tracking-wider text-[#a1a1aa]">{campo.replace('_', ' ')}</p>
                {Object.entries(valores).map(([k, n]) => <p key={k} className="text-[#d4d4d8]">{k.replace('_', ' ')}: <span className="font-mono text-white">{n}</span></p>)}
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 flex items-center gap-2 text-sm text-[#a1a1aa]">
            <ShieldCheck className="h-4 w-4 text-[#6ee7b7]" /> Se muestra cuando haya al menos {resumen.muestra_minima} encuestas, para que nadie pueda ser reconocido.
          </p>
        )}
      </GlassCard>
    </div>
  )
}

function MisEncuestas({ items, verificar, onCambio }) {
  const navigate = useNavigate()
  if (verificar) return <GlassCard className="p-6 text-sm text-[#a1a1aa]">Para ver tus encuestas sin cuenta, verifica tu correo con el código en «Evaluar actores». <Link to="/evaluacion" className="font-bold text-[#fdba74] underline">Verificar mi correo</Link></GlassCard>
  if (!items.length) return <GlassCard className="p-6 text-sm text-[#a1a1aa]">Aún no has respondido encuestas con esta cuenta. <Link to="/evaluacion" className="font-bold text-[#fdba74] underline">Responder ahora</Link></GlassCard>
  return (
    <div className="space-y-3">
      {items.map((e) => (
        <GlassCard key={e.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <p className="font-bold text-white">Encuesta #{e.id} · {e.nombre}</p>
            <p className="text-xs text-[#a1a1aa]">Guardada: {fecha(e.creado_en)}{e.actualizado_en ? ` · Editada: ${fecha(e.actualizado_en)}` : ''}</p>
            <p className="mt-1 text-sm text-[#d4d4d8]">Actores: {e.evaluaciones.map((x) => x.actor).join(', ')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {e.editable ? (
              <button type="button" onClick={() => navigate(`/evaluacion?editar=${e.id}`)} className="flex items-center gap-1 rounded-xl border border-[#f97316]/60 px-4 py-2 text-sm font-bold text-[#fdba74]">
                <Pencil className="h-4 w-4" /> Editar
              </button>
            ) : (
              <p className="flex items-center gap-1 text-xs text-[#a1a1aa]"><Lock className="h-4 w-4" /> Editable desde {fecha(e.editable_desde)}</p>
            )}
            <BotonBorrar onBorrar={async () => { await encuestasApi.borrar(e.id); onCambio() }} />
          </div>
        </GlassCard>
      ))}
    </div>
  )
}

const ETIQUETA_SEXO = { hombre: 'Hombre', mujer: 'Mujer', otro: 'Otro', no_responde: 'Prefiere no decirlo' }

function Respuestas({ items }) {
  const [abierta, setAbierta] = useState(null)
  const [inst, setInst] = useState(null)
  useEffect(() => { encuestasApi.instrumento().then((r) => setInst(r.data)).catch(() => {}) }, [])
  const nombre = (lista, clave) => inst?.[lista]?.find((x) => x.clave === clave)?.etiqueta || clave
  const rama = (tipo, clave) => inst?.ramas_por_tipo?.[tipo]?.find((r) => r.clave === clave)?.nombre || clave.replace(/_/g, ' ')
  if (!items.length) return <GlassCard className="p-6 text-sm text-[#a1a1aa]">No hay respuestas todavía.</GlassCard>
  return (
    <div className="space-y-3">
      <p className="flex items-center gap-2 text-xs text-[#fdba74]"><ShieldCheck className="h-4 w-4" /> Vista de administrador: contiene datos personales. No los compartas.</p>
      {items.map((e) => {
        const open = abierta === e.id
        return (
          <GlassCard key={e.id} className="overflow-hidden">
            <button type="button" aria-expanded={open} onClick={() => setAbierta(open ? null : e.id)} className="flex w-full flex-wrap items-center justify-between gap-3 p-5 text-left hover:bg-white/5">
              <div className="flex items-center gap-3">
                <UserRound className="h-8 w-8 text-[#f97316]" aria-hidden="true" />
                <div>
                  <p className="font-bold text-white">{e.nombre} <span className="text-xs font-normal text-[#a1a1aa]">· {e.tipo_persona === 'natural' ? 'Persona natural' : 'Persona jurídica'}</span></p>
                  <p className="text-xs text-[#a1a1aa]">{e.email} · {e.cargo_actual || 'Sin cargo'} · {fecha(e.creado_en)}</p>
                </div>
              </div>
              <span className="text-xs text-[#d4d4d8]">{e.evaluaciones.map((x) => x.actor).join(', ')}</span>
            </button>
            {open && (
              <div className="space-y-4 border-t border-[#3f3f46] p-5 text-sm">
                <dl className="grid gap-3 md:grid-cols-3">
                  <div><dt className="text-[#a1a1aa]">Sexo</dt><dd className="text-white">{ETIQUETA_SEXO[e.sexo] || (e.nit ? `NIT ${e.nit}` : '—')}</dd></div>
                  <div><dt className="text-[#a1a1aa]">Situación laboral</dt><dd className="text-white">{nombre('situaciones_laborales', e.situacion_laboral)}</dd></div>
                  <div><dt className="text-[#a1a1aa]">Organización</dt><dd className="text-white">{e.organizacion || '—'}</dd></div>
                  <div><dt className="text-[#a1a1aa]">Edad</dt><dd className="text-white">{e.rango_edad ? nombre('rangos_edad', e.rango_edad) : '—'}</dd></div>
                  <div><dt className="text-[#a1a1aa]">Distancia jerárquica</dt><dd className="text-white">{e.distancia_jerarquica ?? '—'}</dd></div>
                  <div><dt className="text-[#a1a1aa]">Años en organización / cargo</dt><dd className="text-white">{e.anos_organizacion ?? '—'} / {e.anos_cargo ?? '—'}</dd></div>
                  <div className="md:col-span-3"><dt className="text-[#a1a1aa]">Estudios</dt><dd className="text-white">{e.estudios.map((s) => `${s.titulo} (${nombre('niveles_estudio', s.nivel)}, ${s.institucion}${s.en_curso ? ', en curso' : ''})`).join(' · ') || '—'}</dd></div>
                  <div className="md:col-span-3"><dt className="text-[#a1a1aa]">Cargos</dt><dd className="text-white">{e.cargos.map((c) => `${c.cargo}${c.organizacion ? ` en ${c.organizacion}` : ''} · ${c.anos} años${c.actual ? ' (actual)' : ''}`).join(' · ') || '—'}</dd></div>
                  <div className="md:col-span-3"><dt className="text-[#a1a1aa]">Liderazgo situacional</dt><dd className="text-white">{e.perfil_liderazgo.principal ? `${e.perfil_liderazgo.contestadas}/12 contestadas · principal ${e.perfil_liderazgo.principal} ${e.perfil_liderazgo.principal_nombre}${e.perfil_liderazgo.secundario ? ` · secundario ${e.perfil_liderazgo.secundario} ${e.perfil_liderazgo.secundario_nombre}` : ''}` : 'No respondió'}</dd></div>
                </dl>
                {e.evaluaciones.map((ev) => (
                  <div key={ev.actor_id} className="overflow-x-auto rounded-xl border border-[#3f3f46] p-3">
                    <p className="font-bold text-white">{ev.actor}</p>
                    <table className="mt-2 w-full min-w-[30rem] text-xs">
                      <thead><tr className="text-left text-[#a1a1aa]"><th className="py-1">Rama</th>{ATR.map((a) => <th key={a.clave} className="py-1">{a.nombre}</th>)}</tr></thead>
                      <tbody className="divide-y divide-[#3f3f46]/50">
                        {Object.entries(ev.ramas).map(([clave, v]) => (
                          <tr key={clave}><td className="py-1 text-[#d4d4d8]">{rama(ev.tipo, clave)}</td>{ATR.map((a) => <td key={a.clave} className="py-1 font-mono text-white">{v[a.clave]}</td>)}</tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        )
      })}
    </div>
  )
}

export default function ResultadosEvaluacion() {
  const { user } = useAuth()
  const esAdmin = user?.role === 'admin'
  const [pestana, setPestana] = useState('resultados')
  const [datos, setDatos] = useState({})
  const [error, setError] = useState('')

  useEffect(() => { document.title = 'Resultados de la evaluación · GOVStake 360' }, [])
  const [version, setVersion] = useState(0)
  const [actualizado, setActualizado] = useState(null)

  // Carga la pestaña al abrirla y la vuelve a pedir cada 5 minutos (o al pulsar
  // «Actualizar»), para ver las encuestas que otras personas van respondiendo.
  useEffect(() => {
    setError('')
    const carga = { resultados: encuestasApi.resultados, mias: encuestasApi.mias, respuestas: encuestasApi.respuestas }[pestana]
    const pedir = () => carga()
      .then((r) => { setDatos((d) => ({ ...d, [pestana]: r.data })); setActualizado(new Date()) })
      .catch(() => setError('No se pudieron cargar los datos.'))
    pedir()
    const id = setInterval(() => { pedir(); setVersion((v) => v + 1) }, REFRESCO_MS)
    return () => clearInterval(id)
  }, [pestana])

  const actualizarAhora = () => {
    const carga = { resultados: encuestasApi.resultados, mias: encuestasApi.mias, respuestas: encuestasApi.respuestas }[pestana]
    carga().then((r) => { setDatos((d) => ({ ...d, [pestana]: r.data })); setActualizado(new Date()); setVersion((v) => v + 1) })
      .catch(() => setError('No se pudieron cargar los datos.'))
  }

  const pestanas = useMemo(() => [
    { clave: 'resultados', nombre: 'Resultados (anónimos)' },
    { clave: 'mias', nombre: 'Mis encuestas' },
    ...(esAdmin ? [{ clave: 'respuestas', nombre: 'Respuestas de usuarios' }] : []),
  ], [esAdmin])

  const actual = datos[pestana]
  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 lg:p-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] tracking-[0.3em] text-[#fdba74]">GOVSTAKE 360 · LIDERAZGO Y GRUPOS DE INTERÉS</p>
          <h1 className="mt-2 text-3xl font-bold text-white">Resultados de la evaluación</h1>
          <p className="mt-1 text-sm text-[#a1a1aa]">Promedio de todas las personas que evaluaron cada actor.</p>
          <p className="no-imprimir mt-1 text-xs text-[#71717a]" aria-live="polite">
            Se actualiza solo cada 5 minutos{actualizado ? ` · última actualización ${actualizado.toLocaleTimeString(localeActual(), { timeStyle: 'short' })}` : ''} ·{' '}
            <button type="button" onClick={actualizarAhora} className="font-bold text-[#fdba74] underline">Actualizar ahora</button>
          </p>
        </div>
        <div className="no-imprimir flex gap-2">
          <Link to="/evaluacion" className="flex items-center gap-1 rounded-xl bg-gradient-to-r from-[#ef4444] to-[#f97316] px-4 py-2.5 text-sm font-bold text-white"><ClipboardList className="h-4 w-4" /> Evaluar actores</Link>
          <button type="button" onClick={() => window.print()} className="flex items-center gap-1 rounded-xl border border-[#3f3f46] px-4 py-2.5 text-sm font-bold text-white"><Download className="h-4 w-4" /> Descargar PDF</button>
        </div>
      </header>

      <div role="tablist" className="no-imprimir flex flex-wrap gap-2">
        {pestanas.map((p) => (
          <button key={p.clave} role="tab" aria-selected={pestana === p.clave} type="button" onClick={() => setPestana(p.clave)}
            className={`rounded-full border px-4 py-1.5 text-sm font-bold ${pestana === p.clave ? 'border-[#f97316] bg-[#f97316]/20 text-white' : 'border-[#3f3f46] text-[#a1a1aa]'}`}>
            {p.nombre}
          </button>
        ))}
      </div>

      {error && <p className="text-sm text-[#fca5a5]">{error}</p>}
      {!actual && !error && <p className="flex items-center gap-2 text-sm text-[#a1a1aa]"><Loader2 className="h-4 w-4 animate-spin" /> Cargando…</p>}
      {actual && pestana === 'resultados' && <Resultados datos={actual} version={version} />}
      {actual && pestana === 'mias' && <MisEncuestas items={actual.items} verificar={actual.verificar} onCambio={actualizarAhora} />}
      {actual && pestana === 'respuestas' && <Respuestas items={actual.items} />}
    </div>
  )
}
