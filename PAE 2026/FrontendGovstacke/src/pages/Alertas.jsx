import { useEffect, useMemo, useState } from 'react'
import { RefreshCw, AlertTriangle, Check, CheckCheck, BellRing, ScanSearch } from 'lucide-react'
import GlassCard from '../components/common/GlassCard'
import FiltroActor, { useActorDeLaUrl } from '../components/common/FiltroActor'
import { alertasApi } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import { NIVELES_ALERTA, fechaCorta } from '../constants/actores'

const ORDEN = { critical: 0, warning: 1, info: 2 }

export default function Alertas() {
  const { isAdmin } = useAuth()
  const admin = isAdmin()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [items, setItems] = useState([])
  const [soloPendientes, setSoloPendientes] = useState(true)
  const [ocupado, setOcupado] = useState(false)

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await alertasApi.getAll()
      setItems(res.data?.items || [])
    } catch {
      setError('No se pudieron cargar las alertas.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const ejecutar = async (accion, mensajeError) => {
    setOcupado(true)
    setError('')
    try {
      const res = await accion()
      await load()
      return res
    } catch {
      setError(mensajeError)
      return null
    } finally {
      setOcupado(false)
    }
  }

  const revisar = async () => {
    setAviso('')
    const res = await ejecutar(() => alertasApi.evaluar(), 'No se pudo revisar a los actores.')
    if (!res) return
    const { alertas_creadas: n, actores_revisados: total, sin_valorar: sin } = res.data
    const valorados = total - sin
    setAviso(
      n > 0
        ? `Se revisaron ${valorados} actores valorados y se generaron ${n} alertas nuevas.`
        : `Se revisaron ${valorados} actores valorados: no hay alertas nuevas.`
    )
  }

  const pendientes = items.filter((a) => !a.leida).length
  const { actor: actorUrl, quitar: quitarActor } = useActorDeLaUrl({ listo: false })
  const nombreActorUrl = actorUrl ? items.find((a) => String(a.actor_id) === actorUrl)?.actor_nombre || `Actor #${actorUrl}` : ''
  const visibles = useMemo(() => {
    const delActor = actorUrl ? items.filter((a) => String(a.actor_id) === actorUrl) : items
    const lista = soloPendientes ? delActor.filter((a) => !a.leida) : delActor
    return [...lista].sort((a, b) => (ORDEN[a.nivel] ?? 3) - (ORDEN[b.nivel] ?? 3))
  }, [items, soloPendientes, actorUrl])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] tracking-[0.3em] text-[#ef4444]">SISTEMA DE ALERTAS RELACIONALES</p>
          <h1 className="mt-1 text-2xl font-bold text-white">Alertas</h1>
          <p className="mt-1 max-w-2xl text-xs text-[#a1a1aa]">
            Se generan al guardar la valoración de un actor (riesgo de conflicto, posición contraria, urgencia) y cuando un
            compromiso abierto supera su fecha límite.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={load} className="flex items-center gap-2 rounded-lg border border-[#3f3f46] px-4 py-2 text-xs font-bold text-[#a1a1aa] hover:border-[#ef4444]/50 hover:text-white">
            <RefreshCw className="h-4 w-4" /> ACTUALIZAR
          </button>
          {admin && pendientes > 0 && (
            <button disabled={ocupado} onClick={() => ejecutar(() => alertasApi.marcarTodas(), 'No se pudieron marcar las alertas.')} className="flex items-center gap-2 rounded-lg border border-[#10b981]/40 px-4 py-2 text-xs font-bold text-[#10b981] hover:bg-[#10b981]/10 disabled:opacity-50">
              <CheckCheck className="h-4 w-4" /> MARCAR TODAS
            </button>
          )}
          {admin && (
            <button disabled={ocupado} onClick={revisar} className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#ef4444] to-[#f97316] px-4 py-2 text-xs font-black tracking-wider text-[#1a0505] disabled:opacity-50">
              <ScanSearch className="h-4 w-4" /> {ocupado ? 'REVISANDO…' : 'REVISAR AHORA'}
            </button>
          )}
        </div>
      </div>

      {error && (
        <GlassCard className="p-4">
          <p role="alert" className="flex items-center gap-2 text-sm text-[#fca5a5]"><AlertTriangle className="h-4 w-4" /> {error}</p>
        </GlassCard>
      )}
      {aviso && (
        <GlassCard className="p-4">
          <p role="status" className="flex items-center gap-2 text-sm text-[#6ee7b7]"><Check className="h-4 w-4" /> {aviso}</p>
        </GlassCard>
      )}

      <FiltroActor nombre={nombreActorUrl} onQuitar={quitarActor} />

      {!loading && items.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {[[true, `Pendientes (${pendientes})`], [false, `Todas (${items.length})`]].map(([valor, texto]) => (
            <button
              key={texto}
              onClick={() => setSoloPendientes(valor)}
              aria-pressed={soloPendientes === valor}
              className={`rounded-full border px-3 py-1.5 font-semibold ${soloPendientes === valor ? 'border-[#ef4444]/60 bg-[#ef4444]/15 text-white' : 'border-[#3f3f46] text-[#a1a1aa] hover:text-white'}`}
            >
              {texto}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <GlassCard className="flex h-40 items-center justify-center">
          <RefreshCw className="h-6 w-6 animate-spin text-[#ef4444]" />
        </GlassCard>
      ) : visibles.length === 0 ? (
        <GlassCard className="p-14 text-center text-sm text-[#a1a1aa]">
          {items.length === 0 ? 'Todavía no se ha generado ninguna alerta.' : 'No hay alertas pendientes.'}
          {admin && items.length === 0 && <span className="mt-1 block text-xs">Usa «Revisar ahora» para evaluar a los actores ya valorados.</span>}
        </GlassCard>
      ) : (
        <div className="space-y-3">
          {visibles.map((a) => {
            const nivel = NIVELES_ALERTA[a.nivel] || { label: a.nivel || 'Alerta', color: '#a1a1aa' }
            return (
              <GlassCard
                key={a.id}
                className={`flex items-start gap-4 p-5 transition-all ${a.leida ? 'opacity-50' : ''}`}
                style={{ borderLeft: `4px solid ${nivel.color}` }}
              >
                <BellRing className="mt-0.5 h-5 w-5 shrink-0" style={{ color: nivel.color }} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase" style={{ color: nivel.color, background: `${nivel.color}1a` }}>
                      {nivel.label}
                    </span>
                    <p className="font-bold text-white">{a.titulo}</p>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-[#f97316]">{a.actor_nombre || `Actor #${a.actor_id}`}</p>
                  {a.descripcion && <p className="mt-1 text-xs text-[#a1a1aa]">{a.descripcion}</p>}
                  <p className="mt-2 font-mono text-[10px] text-[#71717a]">{fechaCorta(a.created_at)}{a.leida ? ' · leída' : ''}</p>
                </div>
                {admin && !a.leida && (
                  <button
                    disabled={ocupado}
                    onClick={() => ejecutar(() => alertasApi.marcarLeida(a.id), 'No se pudo marcar la alerta como leída.')}
                    className="flex shrink-0 items-center gap-1.5 rounded-lg border border-[#10b981]/40 px-3 py-1.5 text-[11px] font-bold text-[#10b981] hover:bg-[#10b981]/10 disabled:opacity-50"
                  >
                    <Check className="h-3.5 w-3.5" /> LEÍDA
                  </button>
                )}
              </GlassCard>
            )
          })}
        </div>
      )}
    </div>
  )
}
