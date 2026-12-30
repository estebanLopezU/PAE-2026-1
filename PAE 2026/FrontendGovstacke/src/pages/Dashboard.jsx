import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Users,
  Bell,
  Handshake,
  Activity,
  AlertTriangle,
  RefreshCw,
  ShieldAlert,
  CheckCircle2,
  ClipboardList,
  MessageSquareHeart,
  ArrowRight,
  Share2,
  History,
  FileText,
} from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ScatterChart,
  Scatter,
  ZAxis,
} from 'recharts'
import GlassCard from '../components/common/GlassCard'
import Contador from '../components/common/Contador'
import Medidor from '../components/dashboard/Medidor'
import RedActores, { GRUPOS, grupoDe, sinValorar } from '../components/dashboard/RedActores'
import Actividad from '../components/dashboard/Actividad'
import CicloGobernanza from '../components/dashboard/CicloGobernanza'
import VistaDatos from '../components/common/VistaDatos'
import BandejaAcciones from '../components/inteligencia/BandejaAcciones'
import ResumenInteligente from '../components/inteligencia/ResumenInteligente'
import Pulso from '../components/inteligencia/Pulso'
import VennMitchell from '../components/inteligencia/VennMitchell'
import SemaforoRiesgo from '../components/inteligencia/SemaforoRiesgo'
import MapaDepartamentos from '../components/inteligencia/MapaDepartamentos'
import VozCiudadana from '../components/inteligencia/VozCiudadana'
import ModeloAprendizaje from '../components/inteligencia/ModeloAprendizaje'
import { useAuth } from '../contexts/AuthContext'
import { construirActividad } from '../services/actividad'
import { ESTADOS_COMPROMISO, etiquetaTipo } from '../constants/actores'
import { dashboardApi, matrizApi, alertasApi, compromisosApi, relacionamientosApi, actorsApi } from '../services/api'
import { localeActual } from '../i18n/traductor'

const KPI_COLORS = {
  red: '#ef4444',
  orange: '#f97316',
  green: '#10b981',
  amber: '#f59e0b',
  blue: '#3b82f6',
  slate: '#94a3b8',
}

const TOOLTIP = { background: '#18181b', border: '1px solid #3f3f46', borderRadius: 8, color: '#fdecec' }

const lista = (respuesta) => respuesta?.data?.items || []

function Tarjeta({ color, retraso = 0, className = '', children }) {
  return (
    <GlassCard
      className={`gs-vivo animate-rise relative overflow-hidden p-5 ${className}`}
      style={{ '--acento': color, animationDelay: `${retraso}ms` }}
    >
      <span className="absolute inset-y-0 left-0 w-1" style={{ background: `linear-gradient(${color}, ${color}33)` }} aria-hidden="true" />
      <span className="gs-brillo" aria-hidden="true" />
      {children}
    </GlassCard>
  )
}

function Encabezado({ titulo, color, icon: Icon }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <p className="text-xs font-medium uppercase tracking-wider text-[#a1a1aa]">{titulo}</p>
      {Icon && (
        <div className="rounded-lg p-2" style={{ background: `${color}1a` }}>
          <Icon className="h-5 w-5" style={{ color }} aria-hidden="true" />
        </div>
      )}
    </div>
  )
}

function KpiCard({ title, value, decimales = 0, helper, color, icon, retraso, vacio }) {
  return (
    <Tarjeta color={color} retraso={retraso}>
      <Encabezado titulo={title} color={color} icon={icon} />
      {vacio && !value ? (
        <div className="mt-2">
          <p className="flex items-center gap-2 text-lg font-bold text-white">
            {vacio.icono && <vacio.icono className="h-5 w-5" style={{ color: vacio.color || color }} aria-hidden="true" />}
            {vacio.texto}
          </p>
          {vacio.ruta ? (
            <Link to={vacio.ruta} className="mt-3 inline-flex items-center gap-1 text-xs font-bold hover:text-white" style={{ color }}>
              {vacio.accion} <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          ) : (
            <p className="mt-3 text-xs font-medium text-[#a1a1aa]">{vacio.detalle}</p>
          )}
        </div>
      ) : (
        <>
          <p className="mt-2 text-3xl font-bold tracking-tight text-white">
            <Contador valor={value} decimales={decimales} />
          </p>
          {helper && (
            <p className="mt-4 flex items-center gap-1 text-xs font-medium text-[#a1a1aa]">
              <Activity className="h-3 w-3" aria-hidden="true" /> {helper}
            </p>
          )}
        </>
      )}
    </Tarjeta>
  )
}

function Titulo({ icon: Icon, children, color = '#a1a1aa' }) {
  return (
    <h2 className="mb-4 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.2em]" style={{ color }}>
      {Icon && <Icon className="h-4 w-4" aria-hidden="true" />}
      {children}
    </h2>
  )
}

export default function Dashboard() {
  const { isAdmin: esAdmin } = useAuth()
  const isAdmin = esAdmin()
  const [loading, setLoading] = useState(true)
  const [refrescando, setRefrescando] = useState(false)
  const [error, setError] = useState('')
  const [data, setData] = useState(null)
  const [mapa, setMapa] = useState([])
  const [eventos, setEventos] = useState([])
  const [actualizado, setActualizado] = useState(null)
  const [listo, setListo] = useState(false)
  const [intel, setIntel] = useState(null)
  const [linea, setLinea] = useState({ fotos: [], total_actores: 0 })

  const load = async (silencioso = false) => {
    if (silencioso) setRefrescando(true)
    else setLoading(true)
    setError('')
    try {
      // La inteligencia es complementaria: si falla, el tablero base se muestra igual.
      const [dashRes, mapaRes, intelRes, lineaRes] = await Promise.all([
        dashboardApi.get(),
        matrizApi.mapa(),
        dashboardApi.inteligencia().catch(() => null),
        dashboardApi.lineaTiempo().catch(() => null),
      ])
      setData(dashRes.data)
      setMapa(mapaRes.data?.items || [])
      setIntel(intelRes?.data || null)
      if (lineaRes?.data) setLinea(lineaRes.data)
      setActualizado(new Date())
    } catch {
      setError('No se pudo cargar el dashboard. Verifica que el microservicio GOVStake esté activo.')
    } finally {
      setLoading(false)
      setRefrescando(false)
    }
    // La actividad es un extra: si una fuente falla, el tablero sigue.
    const [alertas, compromisos, relacionamientos, actores] = await Promise.all([
      alertasApi.getAll().then(lista).catch(() => []),
      compromisosApi.getAll().then(lista).catch(() => []),
      relacionamientosApi.getAll().then(lista).catch(() => []),
      actorsApi.todos().then(lista).catch(() => []),
    ])
    setEventos(construirActividad({ alertas, compromisos, relacionamientos, actores }))
  }

  useEffect(() => {
    load()
  }, [])

  // Las barras de proporción arrancan en cero y se llenan al montar.
  useEffect(() => {
    if (loading) return undefined
    const t = setTimeout(() => setListo(true), 120)
    return () => clearTimeout(t)
  }, [loading])

  const valorados = useMemo(() => mapa.filter((a) => !sinValorar(a)), [mapa])
  const entidadesPublicas = useMemo(() => mapa.filter((a) => a.fuente && a.fuente !== 'manual'), [mapa])

  if (loading) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-3">
        <RefreshCw className="h-6 w-6 animate-spin text-[#ef4444]" />
        <p className="font-mono text-[10px] tracking-[0.3em] text-[#a1a1aa]">CARGANDO TABLERO</p>
      </div>
    )
  }

  if (error) {
    return (
      <GlassCard className="p-6">
        <p className="flex items-center gap-2 text-sm text-[#fca5a5]">
          <AlertTriangle className="h-5 w-5" /> {error}
        </p>
        <button
          onClick={() => load()}
          className="mt-4 rounded-lg border border-[#ef4444]/40 px-4 py-2 font-mono text-xs tracking-widest text-[#ef4444] hover:bg-[#ef4444]/10"
        >
          REINTENTAR
        </button>
      </GlassCard>
    )
  }

  const total = data?.total_actores ?? 0
  const pendientes = data?.pendientes_evaluacion ?? 0
  const totalPiloto = Math.max(entidadesPublicas.length, pendientes)
  const valoradasPiloto = Math.max(totalPiloto - pendientes, 0)
  const avancePiloto = totalPiloto ? (valoradasPiloto / totalPiloto) * 100 : 0

  const mitchell = [
    ['definitivo', 'Definitivos', data?.mitchell_resumen?.definitivo ?? 0],
    ['expectante', 'Expectantes', data?.mitchell_resumen?.expectante ?? 0],
    ['latente', 'Latentes', data?.mitchell_resumen?.latente ?? 0],
    ['no_relevante', pendientes ? 'Sin valorar' : 'No relevantes', data?.mitchell_resumen?.no_relevante ?? 0],
  ]
  const totalMitchell = mitchell.reduce((s, [, , n]) => s + n, 0) || 1

  const topPrioridad = (data?.top_prioridad || []).map((a) => ({
    nombre: a.nombre.length > 18 ? a.nombre.slice(0, 18) + '…' : a.nombre,
    indice: a.indice_priorizacion,
  }))

  const porEstado = Object.entries(data?.compromisos_por_estado || {}).map(([estado, n]) => ({ estado: ESTADOS_COMPROMISO[estado]?.label || String(estado).replace(/_/g, ' '), total: n }))

  return (
    <div className="space-y-6">
      <div className="animate-rise flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] tracking-[0.3em] text-[#ef4444]">DASHBOARD ESTRATÉGICO</p>
          <h1 className="gs-titulo mt-1 text-2xl font-bold">Tablero de gestión de actores</h1>
          <p className="mt-2 flex items-center gap-2 text-xs text-[#a1a1aa]">
            <span className="gs-latido" aria-hidden="true" />
            Datos al día
            {actualizado && <span>· actualizado a las {actualizado.toLocaleTimeString(localeActual(), { hour: '2-digit', minute: '2-digit' })}</span>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/informe"
            className="gs-foco flex items-center gap-2 rounded-lg border border-[#ef4444]/50 bg-[#ef4444]/10 px-4 py-2 text-xs font-bold text-[#fecaca] transition-all hover:bg-[#ef4444]/20 hover:text-white"
          >
            <FileText className="h-4 w-4" aria-hidden="true" /> INFORME PDF
          </Link>
          <button
            onClick={() => load(true)}
            disabled={refrescando}
            className="gs-foco flex items-center gap-2 rounded-lg border border-[#3f3f46] bg-white/5 px-4 py-2 text-xs font-bold text-[#d4d4d8] transition-all hover:border-[#ef4444]/50 hover:text-white disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${refrescando ? 'animate-spin' : ''}`} aria-hidden="true" />
            {refrescando ? 'ACTUALIZANDO' : 'ACTUALIZAR'}
          </button>
        </div>
      </div>

      {intel && (
        <>
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <GlassCard className="animate-rise p-5 xl:col-span-2">
              <BandejaAcciones acciones={intel.acciones} />
            </GlassCard>
            <GlassCard className="animate-rise p-5" style={{ animationDelay: '90ms' }}>
              <ResumenInteligente resumen={intel.resumen} anomalias={intel.anomalias} />
            </GlassCard>
          </div>
          <Pulso tendencias={intel.tendencias} />
          {intel.aprendizaje && (
            <GlassCard className="animate-rise p-5" style={{ animationDelay: '140ms' }}>
              <ModeloAprendizaje modelo={intel.aprendizaje} />
            </GlassCard>
          )}
        </>
      )}

      <CicloGobernanza
        actores={total}
        valorados={Math.max(total - pendientes, 0)}
        interacciones={data?.total_relacionamientos ?? 0}
        compromisos={data?.compromisos_total ?? 0}
        alertas={data?.alertas_no_leidas ?? 0}
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <KpiCard
          title="Actores registrados"
          value={total}
          color={KPI_COLORS.orange}
          icon={Users}
          retraso={0}
          helper={pendientes ? <><Contador valor={valorados.length} /> valorados · <Contador valor={pendientes} /> por valorar</> : 'Grupos de interés activos'}
        />
        <Tarjeta color={KPI_COLORS.green} retraso={70}>
          <Medidor valor={data?.indice_calidad_relacionamiento ?? 0} etiqueta="Índice de relacionamiento" />
        </Tarjeta>
        <KpiCard
          title="Stakeholders definitivos"
          value={data?.mitchell_resumen?.definitivo ?? 0}
          color={KPI_COLORS.red}
          icon={ShieldAlert}
          retraso={140}
          helper="Poder + legitimidad + urgencia"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {totalPiloto > 0 ? (
          <Tarjeta color={KPI_COLORS.blue} retraso={210}>
            <Encabezado titulo="Valoración de entidades" color={KPI_COLORS.blue} icon={ClipboardList} />
            <p className="mt-2 text-3xl font-bold tracking-tight text-white">
              <Contador valor={valoradasPiloto} />
              <span className="text-base font-medium text-[#a1a1aa]"> de {totalPiloto}</span>
            </p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={totalPiloto} aria-valuenow={valoradasPiloto}>
              <div className="gs-barra h-full rounded-full bg-gradient-to-r from-[#3b82f6] to-[#60a5fa]" style={{ width: `${listo ? Math.max(avancePiloto, 1.5) : 0}%` }} />
            </div>
            <p className="mt-3 text-xs font-medium text-[#a1a1aa]">
              {pendientes > 0 ? 'Se valorarán en la prueba piloto con ciudadanos.' : 'Todas las entidades están valoradas.'}
            </p>
          </Tarjeta>
        ) : (
          <KpiCard
            title="Interacciones registradas"
            value={data?.total_relacionamientos ?? 0}
            color={KPI_COLORS.blue}
            icon={MessageSquareHeart}
            retraso={210}
            helper="Historial de relacionamiento"
            vacio={{
              texto: 'Sin interacciones',
              ...(isAdmin ? { ruta: '/relacionamientos', accion: 'Registrar la primera' } : { detalle: 'Aún no se ha registrado ninguna.' }),
            }}
          />
        )}
        <KpiCard
          title="Compromisos pendientes"
          value={data?.compromisos_pendientes ?? 0}
          color={KPI_COLORS.amber}
          icon={Handshake}
          retraso={280}
          helper={<><Contador valor={data?.compromisos_total ?? 0} /> en total</>}
          vacio={
            (data?.compromisos_total ?? 0) > 0
              ? { texto: 'Al día', icono: CheckCircle2, color: KPI_COLORS.green, detalle: `${data.compromisos_total} compromisos, ninguno pendiente.` }
              : { texto: 'Sin compromisos', ...(isAdmin ? { ruta: '/compromisos', accion: 'Registrar el primero' } : { detalle: 'Aún no se ha registrado ninguno.' }) }
          }
        />
        <KpiCard
          title="Alertas sin leer"
          value={data?.alertas_no_leidas ?? 0}
          color={KPI_COLORS.red}
          icon={Bell}
          retraso={350}
          helper={<><Contador valor={data?.alertas_criticas ?? 0} /> críticas</>}
          vacio={{ texto: 'Todo en orden', icono: CheckCircle2, color: KPI_COLORS.green, detalle: 'No hay alertas por revisar.' }}
        />
      </div>

      <GlassCard revela className="p-6">
        <Titulo>Clasificación de grupos de interés · Mitchell</Titulo>
        <div className="mb-4 flex h-3 overflow-hidden rounded-full bg-white/5" role="img" aria-label={mitchell.map(([, e, n]) => `${e}: ${n}`).join(', ')}>
          {mitchell.map(([clave, , n]) =>
            n > 0 ? (
              <div key={clave} className="gs-barra h-full" style={{ width: `${listo ? (n / totalMitchell) * 100 : 0}%`, background: GRUPOS[clave].color, opacity: clave === 'no_relevante' ? 0.45 : 1 }} />
            ) : null
          )}
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {mitchell.map(([clave, etiqueta, n]) => (
            <Link
              key={clave}
              to="/mitchell"
              className="gs-vivo group rounded-xl border border-[#3f3f46] bg-white/5 p-4 text-center"
              style={{ '--acento': GRUPOS[clave].color }}
            >
              <p className="text-3xl font-bold" style={{ color: GRUPOS[clave].color }}>
                <Contador valor={n} />
              </p>
              <p className="mt-1 text-[10px] uppercase tracking-wider text-[#a1a1aa] group-hover:text-white">{etiqueta}</p>
              <p className="mt-1 text-[10px] tabular-nums text-[#71717a]">{Math.round((n / totalMitchell) * 100)} %</p>
            </Link>
          ))}
        </div>
        {pendientes > 0 && (
          <p className="mt-4 text-xs text-[#a1a1aa]">
            «Sin valorar» es el punto de partida de las {pendientes} entidades que esperan la prueba piloto; no es una calificación.
          </p>
        )}
      </GlassCard>

      {intel && (
        <>
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <GlassCard revela className="p-6 xl:col-span-2">
              <VennMitchell fotos={linea.fotos} totalActores={linea.total_actores || total} />
            </GlassCard>
            <GlassCard revela className="p-6">
              <SemaforoRiesgo riesgo={intel.riesgo} listo={listo} />
            </GlassCard>
          </div>
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <GlassCard revela className="p-6 xl:col-span-2">
              <MapaDepartamentos departamentos={intel.departamentos} />
            </GlassCard>
            <GlassCard revela className="p-6">
              <VozCiudadana voz={intel.voz_ciudadana} listo={listo} />
            </GlassCard>
          </div>
        </>
      )}

      <GlassCard revela className="p-6">
        <Titulo icon={Share2}>Red de actores alrededor de la entidad</Titulo>
        <RedActores actores={mapa} />
      </GlassCard>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <GlassCard revela className="p-6">
          <Titulo>Top 5 · Índice de priorización</Titulo>
          {topPrioridad.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#a1a1aa]">Sin datos</p>
          ) : (
            <VistaDatos titulo="Top 5 por índice de priorización" columnas={[{ clave: 'nombre', etiqueta: 'Actor' }, { clave: 'indice', etiqueta: 'Índice' }]} filas={topPrioridad}>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={topPrioridad} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis type="number" domain={[0, 100]} stroke="#a1a1aa" fontSize={11} />
                <YAxis type="category" dataKey="nombre" stroke="#d4d4d8" fontSize={11} width={130} />
                <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} contentStyle={TOOLTIP} />
                <Bar dataKey="indice" name="Índice" radius={[0, 6, 6, 0]} animationDuration={1100}>
                  {topPrioridad.map((entry, i) => (
                    <Cell key={i} fill={i === 0 ? '#ef4444' : i < 3 ? '#f97316' : '#a1a1aa'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            </VistaDatos>
          )}
        </GlassCard>

        <GlassCard revela className="p-6">
          <Titulo>Mapa Poder × Interés (tamaño = influencia)</Titulo>
          {valorados.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#a1a1aa]">Sin actores valorados</p>
          ) : (
            <VistaDatos
              titulo="Poder, interés e influencia de los actores valorados"
              columnas={[{ clave: 'nombre', etiqueta: 'Actor' }, { clave: 'poder', etiqueta: 'Poder' }, { clave: 'interes', etiqueta: 'Interés' }, { clave: 'influencia', etiqueta: 'Influencia' }, { clave: 'riesgo_conflicto', etiqueta: 'Riesgo' }]}
              filas={valorados}
            >
              <ResponsiveContainer width="100%" height={250}>
                <ScatterChart margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis type="number" dataKey="poder" name="Poder" domain={[0, 100]} stroke="#a1a1aa" fontSize={11} />
                  <YAxis type="number" dataKey="interes" name="Interés" domain={[0, 100]} stroke="#a1a1aa" fontSize={11} />
                  <ZAxis type="number" dataKey="influencia" name="Influencia" range={[40, 400]} />
                  <Tooltip cursor={{ strokeDasharray: '3 3', stroke: '#52525b' }} contentStyle={TOOLTIP} />
                  <Scatter data={valorados} name="Actor" animationDuration={1100}>
                    {valorados.map((entry, i) => (
                      <Cell key={i} fill={entry.riesgo_conflicto >= 70 ? '#ef4444' : '#f97316'} fillOpacity={0.75} stroke="#09090b" />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
              <p className="mt-2 flex flex-wrap items-center gap-4 text-[11px] text-[#a1a1aa]">
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#f97316]" /> Riesgo de conflicto bajo o medio</span>
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#ef4444]" /> Riesgo alto (70 o más)</span>
              </p>
            </VistaDatos>
          )}
        </GlassCard>

        <GlassCard revela className="p-6">
          <Titulo icon={Handshake}>Compromisos por estado</Titulo>
          {porEstado.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <Handshake className="h-8 w-8 text-[#f59e0b] opacity-50" aria-hidden="true" />
              <p className="text-sm text-[#a1a1aa]">Aún no hay compromisos registrados.</p>
              {isAdmin && (
                <Link to="/compromisos" className="inline-flex items-center gap-1 rounded-lg border border-[#f59e0b]/40 px-3 py-1.5 text-xs font-bold text-[#f59e0b] hover:bg-[#f59e0b]/10">
                  Registrar el primero <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              )}
            </div>
          ) : (
            <VistaDatos titulo="Compromisos por estado" columnas={[{ clave: 'estado', etiqueta: 'Estado' }, { clave: 'total', etiqueta: 'Compromisos' }]} filas={porEstado}>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={porEstado}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="estado" stroke="#a1a1aa" fontSize={11} />
                <YAxis allowDecimals={false} stroke="#a1a1aa" fontSize={11} />
                <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} contentStyle={TOOLTIP} />
                <Bar dataKey="total" name="Compromisos" fill="#ef4444" radius={[6, 6, 0, 0]} animationDuration={1100} />
              </BarChart>
            </ResponsiveContainer>
            </VistaDatos>
          )}
        </GlassCard>

        <GlassCard revela className="p-6">
          <Titulo icon={History}>Actividad reciente</Titulo>
          <Actividad eventos={eventos} />
        </GlassCard>
      </div>

      {(data?.mayor_riesgo_conflicto || []).length > 0 && (
        <GlassCard revela className="p-6">
          <Titulo icon={AlertTriangle} color="#ef4444">Actores con mayor riesgo de conflicto</Titulo>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.mayor_riesgo_conflicto.map((a) => {
              const riesgo = a.variables?.riesgo_conflicto ?? 0
              return (
                <div key={a.id} className="gs-vivo rounded-xl border border-[#ef4444]/30 bg-[#ef4444]/5 px-4 py-3" style={{ '--acento': '#ef4444' }}>
                  <p className="text-sm font-bold text-white">{a.nombre}</p>
                  <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-[#a1a1aa]">{etiquetaTipo(a.tipo)}</p>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                      <div className="gs-barra h-full rounded-full bg-gradient-to-r from-[#f97316] to-[#ef4444]" style={{ width: `${listo ? riesgo : 0}%` }} />
                    </div>
                    <span className="font-mono text-xs tabular-nums text-[#fca5a5]">{Math.round(riesgo)}/100</span>
                  </div>
                </div>
              )
            })}
          </div>
        </GlassCard>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 px-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#71717a]">
        <span>GOVSTAKE_V1.0.0</span>
        <span>SISTEMA DE GESTIÓN DE GRUPOS DE INTERÉS PÚBLICOS</span>
      </div>
    </div>
  )
}
