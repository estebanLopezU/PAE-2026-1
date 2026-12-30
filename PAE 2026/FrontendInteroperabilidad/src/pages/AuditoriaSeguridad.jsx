import { useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle, KeyRound, RefreshCw, Shield, ShieldCheck, XCircle } from 'lucide-react'
import { seguridadApi } from '../services/api'
import GlassCard from '../components/common/GlassCard'
import StatusPulse from '../components/common/StatusPulse'
import { localeActual } from '../i18n/traductor'
import MarcoNormativo from '../components/seguridad/MarcoNormativo'

// Todo lo que muestra esta página sale de /api/v1/seguridad/auditoria: los
// controles se calculan con la configuración activa del servidor y los accesos
// con la tabla de auditoría. No hay cifras escritas a mano.

const ESTADO = {
  ok: { texto: 'Cumple', pulso: 'success', clase: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20', Icono: CheckCircle },
  aviso: { texto: 'Revisar', pulso: 'warning', clase: 'text-amber-400 bg-amber-500/10 border-amber-500/20', Icono: AlertTriangle },
  falla: { texto: 'No cumple', pulso: 'error', clase: 'text-red-400 bg-red-500/10 border-red-500/20', Icono: XCircle },
}

const ACCION = {
  login_ok: { texto: 'Ingreso correcto', clase: 'text-emerald-400' },
  login_fallido: { texto: 'Contraseña incorrecta', clase: 'text-amber-400' },
  cuenta_bloqueada: { texto: 'Cuenta bloqueada', clase: 'text-red-400' },
}

const fechaHora = (iso) =>
  iso ? new Date(iso).toLocaleString(localeActual(), { dateStyle: 'medium', timeStyle: 'short' }) : '—'

export function colorPuntaje(p) {
  if (p >= 80) return 'bg-emerald-500'
  if (p >= 60) return 'bg-amber-500'
  return 'bg-red-500'
}

function Indicador({ titulo, valor, nota, Icono, color }) {
  return (
    <GlassCard className="p-6 border-slate-700/50">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">{titulo}</p>
        <Icono className={`h-4 w-4 ${color}`} />
      </div>
      <p className="text-3xl font-black text-white">{valor}</p>
      <p className="mt-2 text-[11px] text-slate-400">{nota}</p>
    </GlassCard>
  )
}

export default function AuditoriaSeguridad() {
  const [datos, setDatos] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  const cargar = async () => {
    setCargando(true)
    setError('')
    try {
      const r = await seguridadApi.getAuditoria()
      setDatos(r.data)
    } catch {
      setError('No fue posible consultar la auditoría de seguridad.')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargar()
  }, [])

  if (cargando && !datos) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <StatusPulse size="lg" />
      </div>
    )
  }

  if (error && !datos) {
    return <GlassCard className="p-6 text-sm text-red-300">{error}</GlassCard>
  }

  const semana = datos.ultimos_7_dias
  const maxDia = Math.max(1, ...datos.por_dia.map((d) => d.correctos + d.fallidos))
  const pendientes = datos.controles.filter((c) => c.estado !== 'ok')

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl border border-blue-500/20 bg-blue-500/10 p-3">
              <Shield className="h-6 w-6 text-blue-400" />
            </div>
            <h1 className="text-2xl sm:text-4xl break-words font-bold tracking-tight text-white">Auditoría de seguridad</h1>
          </div>
          <p className="max-w-xl text-sm font-medium text-slate-400">
            Controles de seguridad activos en el servidor y accesos registrados. Se calcula en el
            momento con la configuración real; última consulta: {fechaHora(datos.generado)}.
          </p>
        </div>
        <button
          onClick={cargar}
          disabled={cargando}
          className="flex items-center gap-3 rounded-xl bg-blue-600 px-8 py-4 text-xs font-black uppercase tracking-widest text-white transition-all hover:bg-blue-500 disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} />
          {cargando ? 'Consultando…' : 'Volver a auditar'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <GlassCard className="p-6 border-slate-700/50">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Cumplimiento</p>
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-black text-white">{datos.puntaje}</span>
            <span className="text-sm font-bold text-slate-500">%</span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-900">
            <div className={`h-full ${colorPuntaje(datos.puntaje)}`} style={{ width: `${datos.puntaje}%` }} />
          </div>
          <p className="mt-2 text-[11px] text-slate-400">Cada control que cumple suma 1; «revisar», medio.</p>
        </GlassCard>
        <Indicador
          titulo="Controles"
          valor={`${datos.resumen.ok} / ${datos.controles.length}`}
          nota={`${datos.resumen.avisos} por revisar · ${datos.resumen.fallas} sin cumplir`}
          Icono={CheckCircle}
          color="text-blue-400"
        />
        <Indicador
          titulo="Ingresos (7 días)"
          valor={semana.login_ok}
          nota={`${datos.ultimos_30_dias.login_ok} en los últimos 30 días`}
          Icono={KeyRound}
          color="text-purple-400"
        />
        <Indicador
          titulo="Intentos fallidos (7 días)"
          valor={semana.login_fallido}
          nota={`${semana.cuenta_bloqueada} bloqueos de cuenta en la semana`}
          Icono={AlertTriangle}
          color={semana.login_fallido ? 'text-amber-400' : 'text-slate-500'}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <GlassCard className="p-6 border-slate-700/50 lg:col-span-2">
          <h3 className="text-lg font-black uppercase tracking-widest text-white">Controles de seguridad</h3>
          <p className="mb-6 text-[11px] text-slate-500">Verificados con la configuración activa del servidor.</p>
          <div className="space-y-3">
            {datos.controles.map((c) => {
              const e = ESTADO[c.estado] || ESTADO.aviso
              return (
                <div key={c.nombre} className="flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/40 p-4">
                  <div className="flex min-w-0 items-center gap-4">
                    <StatusPulse status={e.pulso} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-200">{c.nombre}</p>
                      <p className="text-[11px] text-slate-400">{c.detalle}</p>
                    </div>
                  </div>
                  <span className={`shrink-0 rounded-lg border px-3 py-1 text-[10px] font-black uppercase tracking-widest ${e.clase}`}>
                    {e.texto}
                  </span>
                </div>
              )
            })}
          </div>
        </GlassCard>

        <div className="space-y-6">
          <GlassCard className="p-6 border-slate-700/50">
            <h3 className="mb-4 text-sm font-black uppercase tracking-widest text-white">Accesos por día (14 días)</h3>
            <div className="flex h-28 items-end gap-1" role="img" aria-label="Ingresos correctos y fallidos de los últimos 14 días">
              {datos.por_dia.map((d) => (
                <div key={d.fecha} className="flex flex-1 flex-col justify-end" title={`${d.fecha}: ${d.correctos} correctos, ${d.fallidos} fallidos`}>
                  <div className="rounded-t bg-amber-500/80" style={{ height: `${(d.fallidos / maxDia) * 100}%` }} />
                  <div className="bg-emerald-500/80" style={{ height: `${(d.correctos / maxDia) * 100}%` }} />
                </div>
              ))}
            </div>
            <p className="mt-3 text-[11px] text-slate-400">
              <span className="text-emerald-400">■</span> correctos · <span className="text-amber-400">■</span> fallidos o bloqueados
            </p>
          </GlassCard>

          <GlassCard className="p-6 border-slate-700/50">
            <h3 className="mb-4 text-sm font-black uppercase tracking-widest text-white">Qué falta</h3>
            {pendientes.length ? (
              <ul className="space-y-3">
                {pendientes.map((c) => (
                  <li key={c.nombre} className="text-[12px] text-slate-300">
                    <span className={c.estado === 'falla' ? 'text-red-400' : 'text-amber-400'}>●</span> <b>{c.nombre}:</b> {c.detalle}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[12px] text-emerald-400">Todos los controles se cumplen.</p>
            )}
          </GlassCard>
        </div>
      </div>

      <GlassCard className="p-6 border-slate-700/50">
        <h3 className="text-lg font-black uppercase tracking-widest text-white">Últimos accesos</h3>
        <p className="mb-4 text-[11px] text-slate-500">
          {datos.detalle_completo
            ? 'Como administrador ves el correo, la IP y el detalle de cada evento.'
            : 'Por protección de datos, los correos aparecen ocultos y no se muestran IP.'}
        </p>
        {datos.eventos.length ? (
          <div className="overflow-x-auto">
            <table className="tabla-movil min-w-full text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-left text-[10px] uppercase tracking-widest text-slate-500">
                  <th className="pb-3">Fecha</th>
                  <th className="pb-3">Evento</th>
                  <th className="pb-3">Usuario</th>
                  {datos.detalle_completo && <th className="pb-3">IP</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {datos.eventos.map((e, i) => (
                  <tr key={i}>
                    <td className="py-3 text-slate-400">{fechaHora(e.fecha)}</td>
                    <td className={`py-3 font-semibold ${ACCION[e.accion]?.clase || 'text-slate-300'}`}>
                      {ACCION[e.accion]?.texto || e.accion}
                    </td>
                    <td className="py-3 font-mono text-xs text-slate-300">{e.usuario}</td>
                    {datos.detalle_completo && <td className="py-3 font-mono text-xs text-slate-400">{e.ip || '—'}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-slate-400">Aún no hay accesos registrados.</p>
        )}
      </GlassCard>

      <MarcoNormativo />
    </div>
  )
}
