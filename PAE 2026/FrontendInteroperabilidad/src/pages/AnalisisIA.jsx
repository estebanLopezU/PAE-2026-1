import { useEffect, useMemo, useState } from 'react'
import {
  Brain, TrendingUp, Network, Target, RefreshCw, Sparkles, CheckCircle2, AlertCircle, AlertTriangle,
  Lightbulb, Users, Info, Quote, ArrowRight, Gauge, Download, ClipboardCheck, Database, Flag, History
} from 'lucide-react'
import {
  ComposedChart, Area, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'
import { aiApi } from '../services/aiApi'
import { construirPlan, nombreDelPlan } from '../services/planAccionPdf'
import { useAuth } from '../contexts/AuthContext'
import GlassCard from '../components/common/GlassCard'
import { localeActual } from '../i18n/traductor'
import StatusPulse from '../components/common/StatusPulse'

const ESTADOS = {
  connected: { texto: 'Conectada a X-Road', clase: 'text-emerald-300 border-emerald-500/40 bg-emerald-500/10' },
  pending: { texto: 'En proceso de vinculación', clase: 'text-amber-300 border-amber-500/40 bg-amber-500/10' },
  not_connected: { texto: 'Sin vincular', clase: 'text-slate-300 border-slate-500/40 bg-slate-500/10' }
}
const CERCANIA = {
  alta: { texto: 'Cerca', clase: 'text-emerald-300 border-emerald-500/40 bg-emerald-500/10' },
  media: { texto: 'A medio camino', clase: 'text-amber-300 border-amber-500/40 bg-amber-500/10' },
  baja: { texto: 'Lejos', clase: 'text-slate-300 border-slate-500/40 bg-slate-500/10' }
}
const SEGUIMIENTO = {
  pendiente: { texto: 'Pendiente', clase: 'text-slate-300 border-slate-500/40 bg-slate-500/10' },
  en_curso: { texto: 'En curso', clase: 'text-amber-300 border-amber-500/40 bg-amber-500/10' },
  cumplida: { texto: 'Cumplida', clase: 'text-emerald-300 border-emerald-500/40 bg-emerald-500/10' }
}
const NIVELES = ['', 'Inicial', 'Básico', 'Intermedio', 'Avanzado']
const nivelDe = (puntaje) => (puntaje >= 75 ? 4 : puntaje >= 50 ? 3 : puntaje >= 25 ? 2 : 1)

const numero = (valor, decimales = 0) =>
  valor === null || valor === undefined
    ? '—'
    : Number(valor).toLocaleString(localeActual(), { minimumFractionDigits: decimales, maximumFractionDigits: decimales })

const fecha = (iso, conHora = true) => {
  if (!iso) return ''
  const f = new Date(iso)
  return Number.isNaN(f.getTime()) ? '' : f.toLocaleString(localeActual(), conHora ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' })
}
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const mesDe = (periodo) => {
  const [a, m] = String(periodo).split('-').map(Number)
  return `${MESES[(m || 1) - 1]} ${a}`
}

function Titulo({ icono: Icono, children, nota }) {
  return (
    <div className="mb-4">
      <h3 className="flex items-center gap-2 text-sm font-bold text-white">
        <Icono className="h-4 w-4 shrink-0 text-indigo-400" /> {children}
      </h3>
      {nota && <p className="mt-1 text-xs leading-relaxed text-slate-400">{nota}</p>}
    </div>
  )
}

function Etiqueta({ clase, children }) {
  return <span className={`inline-block whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-semibold ${clase}`}>{children}</span>
}

function Barra({ valor, maximo = 100, clase = 'bg-indigo-400' }) {
  const ancho = maximo > 0 ? Math.max(0, Math.min(100, (100 * valor) / maximo)) : 0
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
      <div className={`h-full rounded-full transition-all duration-300 ${clase}`} style={{ width: `${ancho}%` }} />
    </div>
  )
}

function Cifra({ titulo, valor, detalle, icono: Icono }) {
  return (
    <GlassCard className="p-5" hoverEffect={false}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold text-slate-400">{titulo}</p>
        <Icono className="h-4 w-4 shrink-0 text-slate-500" />
      </div>
      <p className="mt-2 text-3xl font-black tabular-nums text-white">{valor}</p>
      <p className="mt-1 text-xs leading-relaxed text-slate-400">{detalle}</p>
    </GlassCard>
  )
}

function Dato({ titulo, valor, detalle }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
      <p className="text-xs text-slate-400">{titulo}</p>
      <p className="mt-1 text-2xl font-black tabular-nums text-white">{valor}</p>
      <p className="mt-1 text-xs leading-relaxed text-slate-400">{detalle}</p>
    </div>
  )
}

function AyudaGrafica({ active, payload }) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  return (
    <div className="rounded-xl border border-slate-700 bg-slate-950/95 px-3 py-2 text-xs shadow-xl">
      <p className="mb-1 font-bold text-white">{p.etiqueta}</p>
      {p.pasado ? (
        <p className="text-slate-200">Registrado: <b>{numero(p.real, 1)} %</b> ({p.conectadas} entidades)</p>
      ) : (
        <>
          <p className="text-slate-200">{p.mes === 0 ? 'Hoy' : 'Probable'}: <b>{numero(p.probable, 1)} %</b> ({p.entidades.probable} entidades)</p>
          {p.mes > 0 && (
            <p className="text-slate-400">Entre {numero(p.conservador, 1)} % y {numero(p.optimista, 1)} % ({p.entidades.conservador}–{p.entidades.optimista})</p>
          )}
        </>
      )}
    </div>
  )
}

const claseSelect = 'rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 outline-none focus:ring-2 focus:ring-indigo-500'

export default function AnalisisIA() {
  const { isAdmin } = useAuth()
  const admin = isAdmin()
  const [panorama, setPanorama] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [entrenando, setEntrenando] = useState(false)
  const [aviso, setAviso] = useState('')
  const [elegida, setElegida] = useState('')
  const [perfil, setPerfil] = useState(null)
  const [cargandoPerfil, setCargandoPerfil] = useState(false)
  const [voz, setVoz] = useState(null)
  const [pidiendoVoz, setPidiendoVoz] = useState(false)
  const [verTodas, setVerTodas] = useState(false)
  const [filtroSector, setFiltroSector] = useState('')
  const [filtroDepto, setFiltroDepto] = useState('')
  const [marcadas, setMarcadas] = useState([])
  const [guardando, setGuardando] = useState('')
  const [verRegistro, setVerRegistro] = useState(false)
  const [confirmarUnificar, setConfirmarUnificar] = useState(false)
  const [unificando, setUnificando] = useState(false)

  const avisar = (texto) => {
    setAviso(texto)
    setTimeout(() => setAviso(''), 8000)
  }

  const cargar = async () => {
    try {
      setError('')
      const res = await aiApi.getPanorama()
      setPanorama(res.data)
    } catch (e) {
      setError('No se pudo cargar el análisis. Intenta de nuevo en unos segundos.')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => { cargar() }, [])

  const elegir = async (id, desplazar = true) => {
    setElegida(id ? String(id) : '')
    setPerfil(null)
    setVoz(null)
    if (!id) return
    setCargandoPerfil(true)
    try {
      const res = await aiApi.getPerfil(id)
      setPerfil(res.data)
      setMarcadas(res.data.acciones.slice(0, 3).map((a) => a.clave))
      if (desplazar) setTimeout(() => document.getElementById('perfil-entidad')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
    } catch (e) {
      setError('No se pudo analizar la entidad.')
    } finally {
      setCargandoPerfil(false)
    }
  }

  const reentrenar = async () => {
    setEntrenando(true)
    setError('')
    try {
      const res = await aiApi.trainModels(true)
      const m = res.data?.modelo
      avisar(m?.entrenado
        ? `Modelo reentrenado con ${m.muestras} entidades: acierta ${numero(m.exactitud, 1)} % en validación cruzada. Quedó anotado en el registro.`
        : 'Se intentó reentrenar, pero aún no hay datos suficientes.')
      await cargar()
      if (elegida) await elegir(elegida, false)
    } catch (e) {
      setError('No se pudo reentrenar el modelo.')
    } finally {
      setEntrenando(false)
    }
  }

  const unificar = async () => {
    setUnificando(true)
    setError('')
    try {
      const res = await aiApi.reevaluarTodas()
      avisar(`Madurez unificada: ${res.data?.created ?? 0} entidades tienen ahora la estimación automática como evaluación más reciente.`)
      setConfirmarUnificar(false)
      await cargar()
      if (elegida) await elegir(elegida, false)
    } catch (e) {
      setError('No se pudo unificar la madurez.')
    } finally {
      setUnificando(false)
    }
  }

  const pedirVoz = async (regenerar = false) => {
    setPidiendoVoz(true)
    try {
      const res = await aiApi.getVoz(perfil.id, regenerar)
      setVoz(res.data)
    } catch (e) {
      setVoz({ texto: perfil.voz, fuente: 'datos', aviso: 'No se pudo consultar el modelo de lenguaje.' })
    } finally {
      setPidiendoVoz(false)
    }
  }

  const cambiarSeguimiento = async (clave, estado) => {
    setGuardando(clave)
    try {
      const res = await aiApi.setSeguimiento(perfil.id, clave, estado)
      setPerfil((p) => ({ ...p, acciones: p.acciones.map((a) => (a.clave === clave ? { ...a, seguimiento: res.data } : a)) }))
      setPanorama((p) => p && ({ ...p, seguimiento: null }))
      aiApi.getPanorama().then((r) => setPanorama(r.data)).catch(() => {})
    } catch (e) {
      setError('No se pudo guardar el seguimiento.')
    } finally {
      setGuardando('')
    }
  }

  const descargarPlan = () => {
    const ahora = new Date()
    construirPlan(perfil, { generadoEn: ahora.toISOString(), elegidas: marcadas }).save(nombreDelPlan(perfil, ahora))
  }

  const alternar = (clave) => setMarcadas((m) => (m.includes(clave) ? m.filter((c) => c !== clave) : [...m, clave]))

  const puntos = useMemo(() => {
    if (!panorama?.proyeccion?.disponible) return []
    const pasados = (panorama.historial || []).slice(0, -1).map((h) => ({
      etiqueta: mesDe(h.periodo), pasado: true, conectadas: h.conectadas,
      real: h.entidades ? Math.round((1000 * h.conectadas) / h.entidades) / 10 : 0
    }))
    const futuros = panorama.proyeccion.puntos.map((p) => ({
      ...p, rango: [p.conservador, p.optimista], real: p.mes === 0 ? p.probable : undefined
    }))
    return [...pasados, ...futuros]
  }, [panorama])

  const nombres = useMemo(
    () => [...(panorama?.entidades || [])].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
    [panorama]
  )
  const opciones = useMemo(() => {
    const unicos = (clave) => [...new Set((panorama?.candidatas || []).map((c) => c[clave]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'))
    return { sectores: unicos('sector'), deptos: unicos('departamento') }
  }, [panorama])

  if (cargando) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <StatusPulse size="lg" />
        <p className="text-sm text-slate-400">Entrenando el modelo con los datos actuales…</p>
      </div>
    )
  }
  if (!panorama) {
    return (
      <GlassCard className="p-6" hoverEffect={false}>
        <p className="flex items-center gap-2 text-sm text-rose-300"><AlertCircle className="h-4 w-4" /> {error}</p>
        <button onClick={() => { setCargando(true); cargar() }} className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500">Reintentar</button>
      </GlassCard>
    )
  }

  const {
    resumen, modelo, proyeccion, niveles, candidatas, acciones_frecuentes: frecuentes, hallazgos,
    calidad, prioridad_sectores: prioridad = [], historial = [], entrenamientos = [], seguimiento
  } = panorama
  const ultimo = puntos[puntos.length - 1]
  const hoy = puntos.find((p) => p.mes === 0)
  const maximoNivel = Math.max(1, ...niveles.map((n) => n.entidades))
  const filtradas = candidatas.filter((c) => (!filtroSector || c.sector === filtroSector) && (!filtroDepto || c.departamento === filtroDepto))
  const visibles = verTodas ? filtradas : filtradas.slice(0, 8)
  const maximoEsperadas = Math.max(1, ...prioridad.map((s) => s.esperadas))
  const textoVoz = voz?.texto || perfil?.voz
  const vozDeModelo = voz?.fuente === 'modelo de lenguaje'

  const ganancia = perfil ? perfil.acciones.filter((a) => marcadas.includes(a.clave)).reduce((t, a) => t + a.ganancia, 0) : 0
  const simulado = perfil ? Math.min(100, perfil.estimacion.puntaje + ganancia) : 0
  const maximoEfecto = perfil ? Math.max(1, ...perfil.explicacion.map((e) => Math.abs(e.efecto))) : 1

  return (
    <div className="space-y-6 pb-16">
      {/* Encabezado */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="rounded-2xl border border-indigo-500/20 bg-indigo-500/10 p-3">
              <Brain className="h-6 w-6 text-indigo-400" />
            </div>
            <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">Análisis con IA</h1>
          </div>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
            Un modelo aprende de las entidades ya conectadas a X-Road para estimar cuáles están más cerca de
            conectarse y qué debe hacer cada una para avanzar. Todas las cifras salen de los datos registrados.
          </p>
        </div>
        {admin && (
          <button
            onClick={reentrenar}
            disabled={entrenando}
            className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-900/40 transition hover:bg-indigo-500 disabled:opacity-60"
          >
            {entrenando ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {entrenando ? 'Entrenando…' : 'Reentrenar modelo'}
          </button>
        )}
      </div>

      {aviso && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {aviso}
        </div>
      )}
      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0" /> {error}
        </div>
      )}
      {modelo.alerta && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {modelo.alerta}
        </div>
      )}

      {/* Cifras */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Cifra titulo="Conectadas hoy" valor={`${numero(resumen.conexion, 1)} %`} icono={Network}
          detalle={`${numero(resumen.conectadas)} de ${numero(resumen.entidades)} entidades ya intercambian información por X-Road.`} />
        <Cifra titulo="Proyección a 12 meses" valor={proyeccion.disponible ? `${numero(ultimo.probable, 1)} %` : '—'} icono={TrendingUp}
          detalle={proyeccion.disponible
            ? `Escenario probable: ${proyeccion.nuevas_12_meses.probable} entidades más. Rango: ${numero(ultimo.conservador, 1)} % a ${numero(ultimo.optimista, 1)} %.`
            : 'Aún no hay datos suficientes para proyectar.'} />
        <Cifra titulo="Madurez promedio" valor={resumen.madurez_promedio === null ? '—' : `${numero(resumen.madurez_promedio, 1)} / 100`} icono={Target}
          detalle={`Promedio de la última evaluación de ${numero(resumen.evaluadas)} entidades.`} />
        <Cifra titulo="Datos completos" valor={calidad.promedio === null ? '—' : `${numero(calidad.promedio, 1)} %`} icono={Database}
          detalle="Cuánto de lo que la plataforma necesita saber de cada entidad ya está registrado, en promedio." />
      </div>

      {/* Proyeccion + modelo */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <GlassCard className="p-5 sm:p-6 lg:col-span-2" hoverEffect={false}>
          <Titulo icono={TrendingUp} nota="Porcentaje de entidades conectadas a X-Road: lo registrado cada mes y lo esperado en los próximos 12.">
            Vector de crecimiento
          </Titulo>
          {proyeccion.disponible ? (
            <>
              <div className="mb-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-300">
                {historial.length > 1 && <span className="flex items-center gap-2"><span className="h-0.5 w-5 rounded bg-slate-300" /> Registrado</span>}
                <span className="flex items-center gap-2"><span className="h-0.5 w-5 rounded bg-sky-400" /> Escenario probable</span>
                <span className="flex items-center gap-2"><span className="h-3 w-5 rounded-sm bg-sky-400/25" /> Entre conservador y optimista</span>
              </div>
              <ResponsiveContainer width="100%" height={280}>
                <ComposedChart data={puntos} margin={{ top: 10, right: 12, bottom: 0, left: -12 }}>
                  <CartesianGrid stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="etiqueta" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={{ stroke: '#334155' }} tickLine={false} />
                  <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v} %`} tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<AyudaGrafica />} cursor={{ stroke: '#475569' }} />
                  <Area dataKey="rango" stroke="none" fill="#38bdf8" fillOpacity={0.22} isAnimationActive={false} />
                  <Line dataKey="real" stroke="#cbd5e1" strokeWidth={2} dot={{ r: 3, fill: '#cbd5e1', stroke: '#0b1220', strokeWidth: 2 }} isAnimationActive={false} />
                  <Line dataKey="probable" stroke="#38bdf8" strokeWidth={2} dot={{ r: 4, fill: '#38bdf8', stroke: '#0b1220', strokeWidth: 2 }} activeDot={{ r: 6 }} />
                </ComposedChart>
              </ResponsiveContainer>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                {[['Conservador', 'conservador'], ['Probable', 'probable'], ['Optimista', 'optimista']].map(([nombre, clave]) => (
                  <div key={clave} className="rounded-lg border border-slate-800 bg-slate-950/50 px-2 py-2">
                    <p className="text-[11px] text-slate-400">{nombre}</p>
                    <p className="text-base font-bold tabular-nums text-white">+{proyeccion.nuevas_12_meses[clave]}</p>
                    <p className="text-[11px] text-slate-500">entidades · {numero(ultimo[clave], 1)} %</p>
                  </div>
                ))}
              </div>
              {ultimo.madurez !== undefined && (
                <p className="mt-3 text-xs text-slate-300">
                  Madurez promedio en el escenario probable: <b>{numero(hoy.madurez, 1)}</b> <ArrowRight className="inline h-3 w-3" /> <b>{numero(ultimo.madurez, 1)}</b> puntos, solo por las nuevas conexiones.
                </p>
              )}
              <p className="mt-2 flex gap-2 text-xs leading-relaxed text-slate-400">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {proyeccion.supuesto}
              </p>
              <p className="mt-2 flex gap-2 text-xs leading-relaxed text-slate-400">
                <History className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                Historial guardado: {historial.length} {historial.length === 1 ? 'mes' : 'meses'} (desde {mesDe(historial[0]?.periodo)}). La plataforma guarda una foto de la red cada mes.
              </p>
            </>
          ) : (
            <p className="text-sm text-slate-400">{modelo.motivo || 'Aún no hay datos suficientes para proyectar.'}</p>
          )}
        </GlassCard>

        <GlassCard className="p-5 sm:p-6" hoverEffect={false}>
          <Titulo icono={Gauge} nota="Qué tan bien predice y con qué aprendió.">Cómo se entrenó el modelo</Titulo>
          {modelo.entrenado ? (
            <div className="space-y-4">
              <div>
                <p className="text-3xl font-black tabular-nums text-white">{numero(modelo.exactitud, 1)} %</p>
                <p className="text-xs text-slate-400">de aciertos en entidades que no vio al entrenar</p>
                <div className="mt-3 space-y-2">
                  <div>
                    <div className="mb-1 flex justify-between text-[11px] text-slate-300"><span>Modelo</span><span>{numero(modelo.exactitud, 1)} %</span></div>
                    <Barra valor={modelo.exactitud} clase="bg-sky-400" />
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-[11px] text-slate-400"><span>Sin modelo (decir siempre lo más común)</span><span>{numero(modelo.linea_base, 1)} %</span></div>
                    <Barra valor={modelo.linea_base} clase="bg-slate-500" />
                  </div>
                </div>
              </div>
              <p className="text-xs leading-relaxed text-slate-300">{modelo.lectura}</p>
              <dl className="grid grid-cols-2 gap-x-3 gap-y-2 border-t border-slate-800 pt-3 text-xs">
                <dt className="text-slate-400">Algoritmo</dt><dd className="text-right font-semibold text-slate-200">{modelo.algoritmo}</dd>
                <dt className="text-slate-400">Entidades usadas</dt><dd className="text-right font-semibold text-slate-200">{modelo.muestras} ({modelo.conectadas} conectadas)</dd>
                <dt className="text-slate-400">Prueba</dt><dd className="text-right font-semibold text-slate-200">Validación cruzada × {modelo.pliegues}</dd>
                <dt className="text-slate-400">Entrenado</dt><dd className="text-right font-semibold text-slate-200">{fecha(modelo.entrenado_en)}</dd>
              </dl>
            </div>
          ) : (
            <p className="text-sm leading-relaxed text-slate-300">{modelo.motivo}</p>
          )}
          {entrenamientos.length > 0 && (
            <div className="mt-4 border-t border-slate-800 pt-3">
              <button onClick={() => setVerRegistro((v) => !v)} aria-expanded={verRegistro} className="text-xs font-semibold text-indigo-300 hover:text-indigo-200">
                {verRegistro ? 'Ocultar registro de entrenamientos' : `Ver registro de entrenamientos (${entrenamientos.length})`}
              </button>
              {verRegistro && (
                <ul className="mt-2 space-y-2">
                  {entrenamientos.map((e, i) => (
                    <li key={i} className="rounded-lg border border-slate-800 bg-slate-950/50 px-3 py-2 text-[11px] text-slate-300">
                      <span className="font-semibold text-slate-100">{fecha(e.fecha)}</span> · {e.lanzado_por} · {e.motivo}
                      <br />{e.entrenado ? `${numero(e.exactitud, 1)} % de aciertos con ${e.muestras} entidades` : 'Sin datos suficientes'}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </GlassCard>
      </div>

      {/* Factores + niveles */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <GlassCard className="p-5 sm:p-6" hoverEffect={false}>
          <Titulo icono={Sparkles} nota="Cuánto pesa cada dato cuando el modelo decide si una entidad se parece a las conectadas.">
            En qué se fija el modelo
          </Titulo>
          {modelo.entrenado ? (
            <div className="space-y-3">
              {modelo.factores.map((f) => (
                <div key={f.clave}>
                  <div className="mb-1 flex items-baseline justify-between gap-3 text-xs">
                    <span className="text-slate-200">{f.nombre}</span>
                    <span className="shrink-0 font-semibold tabular-nums text-slate-300">{numero(f.peso, 0)} %</span>
                  </div>
                  <Barra valor={f.peso} clase="bg-indigo-400" />
                </div>
              ))}
              {modelo.sin_variacion?.length > 0 && (
                <p className="flex gap-2 pt-1 text-xs leading-relaxed text-slate-400">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  No se usaron porque hoy son iguales en todas las entidades: {modelo.sin_variacion.join(', ').toLowerCase()}. Al registrarlos, el modelo podrá aprender de ellos.
                </p>
              )}
            </div>
          ) : <p className="text-sm text-slate-400">Sin modelo entrenado.</p>}
        </GlassCard>

        <GlassCard className="p-5 sm:p-6" hoverEffect={false}>
          <Titulo icono={Target} nota="Cuántas entidades hay en cada nivel, según su última evaluación.">Niveles de madurez</Titulo>
          <div className="space-y-3">
            {niveles.map((n) => (
              <div key={n.nivel}>
                <div className="mb-1 flex items-baseline justify-between text-xs">
                  <span className="text-slate-200">Nivel {n.nivel} · {n.nombre}</span>
                  <span className="font-semibold tabular-nums text-slate-300">{n.entidades} {n.entidades === 1 ? 'entidad' : 'entidades'}</span>
                </div>
                <Barra valor={n.entidades} maximo={maximoNivel} clase="bg-emerald-400" />
              </div>
            ))}
          </div>
          {resumen.evaluaciones_manuales > 0 && (
            <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-relaxed text-slate-200">
              <p className="flex gap-2"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                <span>{resumen.evaluaciones_manuales} {resumen.evaluaciones_manuales === 1 ? 'entidad tiene' : 'entidades tienen'} una evaluación que no es la estimación automática, así que conviven dos escalas de madurez.</span>
              </p>
              {admin && !confirmarUnificar && (
                <button onClick={() => setConfirmarUnificar(true)} className="mt-2 rounded-lg border border-amber-400/40 px-3 py-1.5 font-semibold text-amber-100 hover:bg-amber-500/15">
                  Unificar con la estimación automática
                </button>
              )}
              {admin && confirmarUnificar && (
                <div className="mt-2 space-y-2">
                  <p>Se agregará a cada entidad una evaluación nueva calculada con sus datos; las anteriores se conservan en su historial. Los niveles pueden bajar, porque la estimación solo cuenta lo que está registrado.</p>
                  <div className="flex flex-wrap gap-2">
                    <button onClick={unificar} disabled={unificando} className="rounded-lg bg-amber-500 px-3 py-1.5 font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-60">
                      {unificando ? 'Unificando…' : `Sí, reevaluar las ${resumen.entidades} entidades`}
                    </button>
                    <button onClick={() => setConfirmarUnificar(false)} disabled={unificando} className="rounded-lg border border-slate-600 px-3 py-1.5 font-semibold text-slate-200 hover:bg-white/5">Cancelar</button>
                  </div>
                </div>
              )}
            </div>
          )}
        </GlassCard>
      </div>

      {/* Hallazgos */}
      <GlassCard className="p-5 sm:p-6" hoverEffect={false}>
        <Titulo icono={Lightbulb} nota="Lo que muestran los datos, en palabras.">Lo que encontró el análisis</Titulo>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {hallazgos.map((h) => (
            <div key={h.titulo} className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
              <p className="text-sm font-bold text-white">{h.titulo}</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">{h.texto}</p>
            </div>
          ))}
        </div>
      </GlassCard>

      {/* Calidad de datos + prioridad de sectores */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <GlassCard className="p-5 sm:p-6" hoverEffect={false}>
          <Titulo icono={Database} nota="Datos que faltan por registrar y a cuántas entidades les faltan. Cuanto más completos, mejor aprende el modelo.">
            Calidad de los datos
          </Titulo>
          {calidad.campos_faltantes.length === 0 ? (
            <p className="text-sm text-slate-300">Todas las entidades tienen sus datos completos.</p>
          ) : (
            <div className="space-y-3">
              {calidad.campos_faltantes.slice(0, 8).map((c) => (
                <div key={c.campo}>
                  <div className="mb-1 flex items-baseline justify-between gap-3 text-xs">
                    <span className="text-slate-200">{c.campo}</span>
                    <span className="shrink-0 font-semibold tabular-nums text-slate-300">falta en {c.entidades} de {resumen.entidades}</span>
                  </div>
                  <Barra valor={c.entidades} maximo={resumen.entidades} clase="bg-amber-400" />
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        <GlassCard className="p-5 sm:p-6" hoverEffect={false}>
          <Titulo icono={Flag} nota="Sectores ordenados por cuántas de sus entidades sin conectar podrían hacerlo, según el modelo. Toca uno para filtrar la lista de abajo.">
            A qué sector acompañar primero
          </Titulo>
          {prioridad.length === 0 ? (
            <p className="text-sm text-slate-300">No quedan entidades por conectar.</p>
          ) : (
            <ol className="space-y-3">
              {prioridad.slice(0, 8).map((s, i) => (
                <li key={s.nombre}>
                  <button onClick={() => { setFiltroSector(s.nombre); setVerTodas(false); document.getElementById('candidatas')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }} className="w-full text-left">
                    <div className="mb-1 flex items-baseline justify-between gap-3 text-xs">
                      <span className="font-semibold text-slate-100">{i + 1}. {s.nombre}</span>
                      <span className="shrink-0 tabular-nums text-slate-300">{numero(s.esperadas, 1)} de {s.pendientes} sin conectar</span>
                    </div>
                    <Barra valor={s.esperadas} maximo={maximoEsperadas} clase="bg-sky-400" />
                  </button>
                </li>
              ))}
            </ol>
          )}
        </GlassCard>
      </div>

      {/* Candidatas + acciones frecuentes */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <GlassCard className="p-5 sm:p-6 xl:col-span-2" hoverEffect={false}>
          <div id="candidatas" className="scroll-mt-24">
            <Titulo icono={Network} nota="Entidades sin conectar, ordenadas por cuánto se parecen a las que ya lo están. Toca una para ver su análisis.">
              Las más cerca de conectarse
            </Titulo>
            {candidatas.length === 0 ? (
              <p className="text-sm text-slate-400">Todas las entidades están conectadas.</p>
            ) : (
              <>
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <select aria-label="Filtrar por sector" className={claseSelect} value={filtroSector} onChange={(e) => setFiltroSector(e.target.value)}>
                    <option value="">Todos los sectores</option>
                    {opciones.sectores.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <select aria-label="Filtrar por departamento" className={claseSelect} value={filtroDepto} onChange={(e) => setFiltroDepto(e.target.value)}>
                    <option value="">Todos los departamentos</option>
                    {opciones.deptos.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                  <span className="text-xs text-slate-400">{filtradas.length} de {candidatas.length}</span>
                </div>
                {filtradas.length === 0 && <p className="py-4 text-sm text-slate-400">Ninguna entidad sin conectar con ese filtro.</p>}
                <ul className="divide-y divide-slate-800">
                  {visibles.map((c) => (
                    <li key={c.id}>
                      <button onClick={() => elegir(c.id)} className="flex w-full flex-col gap-2 py-3 text-left transition hover:bg-white/5 sm:flex-row sm:items-center sm:gap-4 sm:px-2">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-white">{c.nombre}</p>
                          <p className="truncate text-xs text-slate-400">{[c.sector, c.departamento].filter(Boolean).join(' · ')} · {c.servicios_activos} {c.servicios_activos === 1 ? 'servicio activo' : 'servicios activos'}</p>
                        </div>
                        <div className="flex items-center gap-3 sm:w-64">
                          <div className="flex-1"><Barra valor={c.probabilidad || 0} clase="bg-sky-400" /></div>
                          <span className="w-12 text-right text-sm font-bold tabular-nums text-white">{c.probabilidad === null ? '—' : `${numero(c.probabilidad, 0)} %`}</span>
                          {c.cercania && <Etiqueta clase={CERCANIA[c.cercania].clase}>{CERCANIA[c.cercania].texto}</Etiqueta>}
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
                {filtradas.length > 8 && (
                  <button onClick={() => setVerTodas((v) => !v)} className="mt-3 text-xs font-semibold text-indigo-300 hover:text-indigo-200">
                    {verTodas ? 'Ver solo las primeras 8' : `Ver las ${filtradas.length}`}
                  </button>
                )}
              </>
            )}
          </div>
        </GlassCard>

        <GlassCard className="p-5 sm:p-6" hoverEffect={false}>
          <Titulo icono={Lightbulb} nota="Las mejoras que más entidades tienen entre sus tres primeras.">Recomendaciones más repetidas</Titulo>
          <ol className="space-y-3">
            {frecuentes.map((f, i) => (
              <li key={f.criterio} className="rounded-xl border border-slate-800 bg-slate-950/50 p-3">
                <p className="text-sm font-semibold text-white">{i + 1}. {f.criterio}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">{f.accion}</p>
                <p className="mt-2 text-[11px] text-slate-400">{f.entidades} entidades · +{numero(f.ganancia_media, 1)} puntos en promedio · {f.lineamientos.join(', ')}</p>
              </li>
            ))}
          </ol>
          {seguimiento && (
            <p className="mt-4 flex gap-2 border-t border-slate-800 pt-3 text-xs leading-relaxed text-slate-300">
              <ClipboardCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-400" />
              Seguimiento en toda la red: {seguimiento.en_curso} {seguimiento.en_curso === 1 ? 'acción en curso' : 'acciones en curso'} y {seguimiento.cumplida} {seguimiento.cumplida === 1 ? 'cumplida' : 'cumplidas'}.
            </p>
          )}
        </GlassCard>
      </div>

      {/* Perfil de entidad */}
      <GlassCard className="p-5 sm:p-6" hoverEffect={false}>
        <div id="perfil-entidad" className="scroll-mt-24">
          <Titulo icono={Brain} nota="Elige una entidad para ver su predicción, lo que la frena y qué hacer primero.">Análisis por entidad</Titulo>
          <label className="block text-xs font-semibold text-slate-400" htmlFor="selector-entidad">Entidad</label>
          <select
            id="selector-entidad"
            className="mt-1 w-full max-w-xl rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-100 outline-none focus:ring-2 focus:ring-indigo-500"
            value={elegida}
            onChange={(e) => elegir(e.target.value, false)}
          >
            <option value="">Selecciona una entidad…</option>
            {nombres.map((n) => <option key={n.id} value={n.id}>{n.nombre}</option>)}
          </select>

          {cargandoPerfil && (
            <div className="flex items-center gap-3 py-10 text-sm text-slate-400"><StatusPulse size="sm" /> Analizando la entidad…</div>
          )}

          {perfil && (
            <div className="mt-6 space-y-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <h4 className="text-xl font-black text-white">{perfil.nombre}</h4>
                  <p className="text-xs text-slate-400">{[perfil.sector, perfil.departamento].filter(Boolean).join(' · ')}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Etiqueta clase={(ESTADOS[perfil.estado] || ESTADOS.not_connected).clase}>{(ESTADOS[perfil.estado] || ESTADOS.not_connected).texto}</Etiqueta>
                  <button onClick={descargarPlan} className="flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-500">
                    <Download className="h-3.5 w-3.5" /> Descargar plan en PDF
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <Dato titulo={perfil.estado === 'connected' ? 'Parecido con las demás conectadas' : 'Parecido con las ya conectadas'}
                  valor={perfil.probabilidad === null ? '—' : `${numero(perfil.probabilidad, 0)} %`}
                  detalle={perfil.probabilidad === null ? 'Sin modelo entrenado.' : perfil.cercania ? `${CERCANIA[perfil.cercania].texto} de conectarse, según el modelo.` : 'Calculado sin usar su propio estado.'} />
                <Dato titulo="Última evaluación de madurez"
                  valor={perfil.registrada ? `${numero(perfil.registrada.puntaje, 0)} / 100` : '—'}
                  detalle={perfil.registrada ? `Nivel ${perfil.registrada.nivel} · ${perfil.registrada.nivel_nombre}${perfil.registrada.automatica ? '' : ' · evaluación no automática'}` : 'Sin evaluación registrada.'} />
                <Dato titulo="Madurez estimada por datos"
                  valor={`${numero(perfil.estimacion.puntaje, 0)} / 100`}
                  detalle={`Nivel ${perfil.estimacion.nivel} · ${perfil.estimacion.nivel_nombre}. Es la base del simulador.`} />
                <Dato titulo="Datos completos"
                  valor={`${numero(perfil.calidad.porcentaje, 0)} %`}
                  detalle={`${perfil.calidad.completos} de ${perfil.calidad.revisados} datos revisados están completos.`} />
              </div>

              {perfil.explicacion.length > 0 && (
                <div>
                  <p className="text-sm font-bold text-white">Por qué este porcentaje</p>
                  <p className="mb-3 mt-1 text-xs leading-relaxed text-slate-400">Cuánto sube o baja cada dato el parecido de esta entidad, frente a tener el valor típico de la red. Es una aproximación.</p>
                  <ul className="space-y-3">
                    {perfil.explicacion.map((e) => (
                      <li key={e.nombre}>
                        <div className="mb-1 flex items-baseline justify-between gap-3 text-xs">
                          <span className="text-slate-200">{e.nombre}: <b>{numero(e.valor, Number.isInteger(e.valor) ? 0 : 1)}</b> <span className="text-slate-400">(típico {numero(e.tipico, Number.isInteger(e.tipico) ? 0 : 1)})</span></span>
                          <span className="shrink-0 font-semibold tabular-nums text-slate-100">{e.efecto > 0 ? '▲ sube' : '▼ baja'} {numero(Math.abs(e.efecto), 0)} puntos</span>
                        </div>
                        <Barra valor={Math.abs(e.efecto)} maximo={maximoEfecto} clase={e.efecto > 0 ? 'bg-emerald-400' : 'bg-rose-400'} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="rounded-2xl border border-indigo-500/25 bg-indigo-500/5 p-5">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
                  <p className="flex items-center gap-2 text-sm font-bold text-white"><Quote className="h-4 w-4 text-indigo-400" /> La entidad en sus palabras</p>
                  {panorama.lenguaje_disponible && (
                    <button onClick={() => pedirVoz(vozDeModelo)} disabled={pidiendoVoz} className="flex items-center gap-2 rounded-lg border border-indigo-400/40 px-3 py-1.5 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/15 disabled:opacity-60">
                      {pidiendoVoz ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                      {pidiendoVoz ? 'Redactando…' : vozDeModelo ? 'Volver a redactar' : 'Redactar con IA'}
                    </button>
                  )}
                </div>
                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-200">{textoVoz}</p>
                <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
                  {vozDeModelo
                    ? `Redactado por un modelo de lenguaje${voz.guardado ? ' (texto guardado)' : ''}. Sus cifras se comprobaron contra los datos de esta página.`
                    : voz?.aviso || 'Texto armado automáticamente con los datos registrados de la entidad.'}
                  {' '}
                  {panorama.lenguaje_disponible
                    ? 'Al usar «Redactar con IA», el nombre, el sector, el estado y las cifras de esta entidad se envían a un servicio externo (OpenRouter). No se envían personas ni datos de contacto.'
                    : 'La redacción con modelo de lenguaje no está configurada en el servidor.'}
                </p>
              </div>

              <div>
                <p className="text-sm font-bold text-white">Qué hacer, en orden de impacto</p>
                <p className="mb-3 mt-1 text-xs leading-relaxed text-slate-400">Marca las acciones que la entidad piensa cumplir para simular cómo cambia su madurez.</p>
                {perfil.acciones.length === 0 ? (
                  <p className="text-sm text-slate-300">Cumple todos los criterios que la plataforma puede medir.</p>
                ) : (
                  <>
                    <div aria-live="polite" className="sticky top-2 z-20 mb-3 rounded-xl border border-emerald-500/30 bg-slate-950/95 p-4 shadow-xl">
                      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
                        <div>
                          <p className="text-[11px] font-semibold text-slate-400">Simulador · {marcadas.length} de {perfil.acciones.length} acciones marcadas</p>
                          <p className="text-xl font-black tabular-nums text-white">
                            {numero(perfil.estimacion.puntaje, 1)} <ArrowRight className="inline h-4 w-4 text-slate-400" /> {numero(simulado, 1)} <span className="text-sm font-semibold text-slate-300">puntos</span>
                          </p>
                        </div>
                        <p className="text-xs text-slate-200">
                          Nivel {perfil.estimacion.nivel} · {perfil.estimacion.nivel_nombre} <ArrowRight className="inline h-3 w-3" /> <b>Nivel {nivelDe(simulado)} · {NIVELES[nivelDe(simulado)]}</b>
                        </p>
                        <div className="flex gap-2 text-xs">
                          <button onClick={() => setMarcadas(perfil.acciones.map((a) => a.clave))} className="rounded-md border border-slate-600 px-2 py-1 font-semibold text-slate-200 hover:bg-white/5">Todas</button>
                          <button onClick={() => setMarcadas([])} className="rounded-md border border-slate-600 px-2 py-1 font-semibold text-slate-200 hover:bg-white/5">Ninguna</button>
                        </div>
                      </div>
                      <div className="mt-3"><Barra valor={simulado} clase="bg-emerald-400" /></div>
                    </div>
                    <ol className="space-y-3">
                      {perfil.acciones.map((a, i) => {
                        const estado = a.seguimiento?.estado || 'pendiente'
                        const marcada = marcadas.includes(a.clave)
                        return (
                          <li key={a.clave} className={`rounded-xl border p-4 transition ${marcada ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-slate-800 bg-slate-950/50'}`}>
                            <div className="flex gap-3">
                              <input type="checkbox" id={`accion-${a.clave}`} checked={marcada} onChange={() => alternar(a.clave)} className="mt-1 h-4 w-4 shrink-0 accent-emerald-500" />
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                                  <label htmlFor={`accion-${a.clave}`} className="cursor-pointer text-sm font-semibold text-white">{i + 1}. {a.accion}</label>
                                  <span className="w-fit shrink-0 rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-bold tabular-nums text-emerald-200">+{numero(a.ganancia, 1)} puntos</span>
                                </div>
                                <p className="mt-1 text-xs leading-relaxed text-slate-300">{a.detalle}</p>
                                <p className="mt-2 text-[11px] text-slate-400">{a.dominio} · {a.criterio} · {a.lineamientos.join(', ')} · avance actual {numero(a.avance, 0)} %</p>
                                <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                                  {admin ? (
                                    <select aria-label={`Seguimiento de la acción ${i + 1}`} className={claseSelect} value={estado} disabled={guardando === a.clave} onChange={(e) => cambiarSeguimiento(a.clave, e.target.value)}>
                                      {Object.entries(SEGUIMIENTO).map(([clave, s]) => <option key={clave} value={clave}>{s.texto}</option>)}
                                    </select>
                                  ) : (
                                    <Etiqueta clase={SEGUIMIENTO[estado].clase}>{SEGUIMIENTO[estado].texto}</Etiqueta>
                                  )}
                                  {a.seguimiento?.actualizado_en && <span>Actualizado el {fecha(a.seguimiento.actualizado_en, false)} por {a.seguimiento.actualizado_por}</span>}
                                </div>
                              </div>
                            </div>
                          </li>
                        )
                      })}
                    </ol>
                  </>
                )}
              </div>

              {perfil.calidad.faltan.length > 0 && (
                <div>
                  <p className="mb-3 text-sm font-bold text-white">Datos que faltan por registrar</p>
                  <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
                    {perfil.calidad.faltan.map((f) => (
                      <li key={f.campo} className="rounded-lg border border-slate-800 bg-slate-950/50 px-3 py-2 text-xs">
                        <span className="font-semibold text-slate-100">{f.campo}.</span> <span className="text-slate-300">{f.detalle}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {perfil.comparacion.length > 0 && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <div>
                    <p className="mb-3 text-sm font-bold text-white">Frente a las entidades conectadas</p>
                    <div className="overflow-x-auto">
                      <table className="tabla-movil w-full text-left text-xs">
                        <thead className="text-slate-400">
                          <tr><th className="py-2 pr-3 font-semibold">Dato</th><th className="py-2 pr-3 text-right font-semibold">Esta entidad</th><th className="py-2 text-right font-semibold">Conectadas (mediana)</th></tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800 text-slate-200">
                          {perfil.comparacion.map((c) => (
                            <tr key={c.nombre}><td className="py-2 pr-3">{c.nombre}</td><td className="py-2 pr-3 text-right tabular-nums">{numero(c.valor, Number.isInteger(c.valor) ? 0 : 1)}</td><td className="py-2 text-right tabular-nums">{numero(c.conectadas, Number.isInteger(c.conectadas) ? 0 : 1)}</td></tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                  {perfil.parecidas.length > 0 && (
                    <div>
                      <p className="mb-3 text-sm font-bold text-white">Entidades conectadas que más se le parecen</p>
                      <ul className="space-y-2">
                        {perfil.parecidas.map((nombre) => (
                          <li key={nombre} className="rounded-lg border border-slate-800 bg-slate-950/50 px-3 py-2 text-sm text-slate-200">{nombre}</li>
                        ))}
                      </ul>
                      <p className="mt-2 text-xs text-slate-400">Pueden servir de referencia: tienen datos similares y ya están en la red.</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </GlassCard>
    </div>
  )
}
