import { useCallback, useEffect, useState } from 'react'
import { RefreshCw, AlertTriangle, Plus, X, Save, Trash2 } from 'lucide-react'
import GlassCard from '../components/common/GlassCard'
import FiltroActor, { useActorDeLaUrl } from '../components/common/FiltroActor'
import { relacionamientosApi, actorsApi } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import { tr } from '../i18n/traductor'
import { TIPOS_RELACIONAMIENTO, fechaCorta } from '../constants/actores'

const CAMPO = 'w-full rounded-lg border border-[#3f3f46] bg-black/40 px-3 py-2.5 text-sm text-white outline-none focus:border-[#ef4444]'
const ROTULO = 'mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#a1a1aa]'
const FORM_VACIO = { actor_id: '', tipo: 'reunion', descripcion: '', resultado: '', fecha: '' }
const hoy = () => new Date().toLocaleDateString('en-CA')

export default function Relacionamientos() {
  const { isAdmin } = useAuth()
  const admin = isAdmin()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [items, setItems] = useState([])
  const [actores, setActores] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [saving, setSaving] = useState(false)
  const [errorForm, setErrorForm] = useState('')
  const [filtroActor, setFiltroActor] = useState('')
  const [form, setForm] = useState(FORM_VACIO)

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const [r, a] = await Promise.all([relacionamientosApi.getAll(), actorsApi.todos()])
      setItems(r.data?.items || [])
      setActores(a.data?.items || [])
    } catch {
      setError('No se pudo cargar el registro de relacionamiento.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  // Llegada desde el tablero: filtra por el actor y, si se pidió, abre el registro con él elegido.
  const abrirNuevo = useCallback((actorId, borrador = {}) => {
    if (!admin) return
    setErrorForm('')
    setForm({ ...FORM_VACIO, actor_id: String(actorId || ''), descripcion: borrador.descripcion || '' })
    setShowModal(true)
  }, [admin])
  const { actor: actorUrl, quitar: quitarActor } = useActorDeLaUrl({ listo: !loading && actores.length > 0, alAbrirNuevo: abrirNuevo })
  const nombreActorUrl = actorUrl ? actores.find((a) => String(a.id) === actorUrl)?.nombre || `Actor #${actorUrl}` : ''

  const handleCreate = async (e) => {
    e.preventDefault()
    setErrorForm('')
    if (form.fecha && form.fecha > hoy()) {
      setErrorForm('La fecha no puede estar en el futuro: aquí se registra lo que ya ocurrió.')
      return
    }
    setSaving(true)
    try {
      await relacionamientosApi.create({
        actor_id: Number(form.actor_id),
        tipo: form.tipo,
        descripcion: form.descripcion.trim() || null,
        resultado: form.resultado.trim() || null,
        fecha: form.fecha ? `${form.fecha}T12:00:00` : null,
      })
      setShowModal(false)
      setForm(FORM_VACIO)
      load()
    } catch {
      setErrorForm('No se pudo registrar la interacción. Revisa los datos e inténtalo de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm(tr('¿Eliminar este registro?'))) return
    try {
      await relacionamientosApi.delete(id)
      load()
    } catch {
      setError('No se pudo eliminar el registro.')
    }
  }

  const conRegistros = actores.filter((a) => items.some((r) => r.actor_id === a.id))
  const actorVisible = actorUrl || filtroActor
  const visibles = actorVisible ? items.filter((r) => String(r.actor_id) === actorVisible) : items

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] tracking-[0.3em] text-[#ef4444]">BITÁCORA DE RELACIONAMIENTO</p>
          <h1 className="mt-1 text-2xl font-bold text-white">Relacionamientos</h1>
          <p className="mt-1 text-xs text-[#a1a1aa]">Cada interacción con un actor: qué se hizo, por qué canal y qué resultó.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="flex items-center gap-2 rounded-lg border border-[#3f3f46] px-4 py-2 text-xs font-bold text-[#a1a1aa] hover:border-[#ef4444]/50 hover:text-white">
            <RefreshCw className="h-4 w-4" /> ACTUALIZAR
          </button>
          {admin && (
            <button onClick={() => { setErrorForm(''); setShowModal(true) }} className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#ef4444] to-[#f97316] px-4 py-2 text-xs font-black tracking-wider text-[#1a0505]">
              <Plus className="h-4 w-4" /> NUEVO REGISTRO
            </button>
          )}
        </div>
      </div>

      {error && (
        <GlassCard className="p-4">
          <p role="alert" className="flex items-center gap-2 text-sm text-[#fca5a5]"><AlertTriangle className="h-4 w-4" /> {error}</p>
        </GlassCard>
      )}

      <FiltroActor nombre={nombreActorUrl} onQuitar={quitarActor} />

      {!loading && !actorUrl && conRegistros.length > 1 && (
        <label className="flex flex-wrap items-center gap-2 text-xs text-[#a1a1aa]">
          Ver interacciones de
          <select value={filtroActor} onChange={(e) => setFiltroActor(e.target.value)} className="rounded-lg border border-[#3f3f46] bg-black/40 px-3 py-1.5 text-xs text-white outline-none focus:border-[#ef4444]">
            <option value="">Todos los actores ({items.length})</option>
            {conRegistros.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
          </select>
        </label>
      )}

      {loading ? (
        <GlassCard className="flex h-40 items-center justify-center">
          <RefreshCw className="h-6 w-6 animate-spin text-[#ef4444]" />
        </GlassCard>
      ) : visibles.length === 0 ? (
        <GlassCard className="flex flex-col items-center gap-3 p-14 text-center text-sm text-[#a1a1aa]">
          <p>{actorUrl ? `Aún no hay interacciones registradas con ${nombreActorUrl}.` : 'No hay interacciones registradas.'}</p>
          {admin && (
            <button onClick={() => abrirNuevo(actorUrl)} className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#ef4444] to-[#f97316] px-4 py-2 text-xs font-black tracking-wider text-[#1a0505]">
              <Plus className="h-4 w-4" /> {actorUrl ? `REGISTRAR CONTACTO CON ${nombreActorUrl.toUpperCase()}` : 'REGISTRAR LA PRIMERA'}
            </button>
          )}
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibles.map((r) => (
            <GlassCard key={r.id} className="flex flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <span className="rounded-full bg-[#38bdf8]/15 px-3 py-1 text-[10px] font-black uppercase text-[#38bdf8]">
                  {TIPOS_RELACIONAMIENTO[r.tipo] || String(r.tipo || '').replace(/_/g, ' ')}
                </span>
                <span className="flex items-center gap-2 font-mono text-[10px] text-[#a1a1aa]">
                  {fechaCorta(r.fecha)}
                  {admin && (
                    <button onClick={() => handleDelete(r.id)} className="text-[#a1a1aa] hover:text-[#ef4444]" title="Eliminar registro" aria-label="Eliminar registro">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </span>
              </div>
              <p className="mt-3 font-bold text-white">{r.actor_nombre || `Actor #${r.actor_id}`}</p>
              {r.descripcion && <p className="mt-1 text-xs text-[#d4d4d8]">{r.descripcion}</p>}
              {r.resultado && (
                <p className="mt-3 border-t border-[#3f3f46]/60 pt-3 text-xs text-[#a1a1aa]">
                  <span className="font-bold text-[#10b981]">Resultado:</span> {r.resultado}
                </p>
              )}
            </GlassCard>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setShowModal(false)} />
          <GlassCard className="relative z-10 max-h-[92vh] w-full max-w-lg overflow-y-auto p-6" role="dialog" aria-modal="true" aria-label="Nuevo registro de relacionamiento">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Nueva interacción</h2>
              <button onClick={() => setShowModal(false)} className="text-[#a1a1aa] hover:text-white" aria-label="Cerrar"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <label className="block">
                <span className={ROTULO}>Actor *</span>
                <select required value={form.actor_id} onChange={(e) => setForm({ ...form, actor_id: e.target.value })} className={CAMPO}>
                  <option value="">Selecciona un actor</option>
                  {actores.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
                </select>
              </label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className={ROTULO}>Tipo de interacción</span>
                  <select value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })} className={CAMPO}>
                    {Object.entries(TIPOS_RELACIONAMIENTO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className={ROTULO}>Fecha</span>
                  <input type="date" max={hoy()} value={form.fecha} onChange={(e) => setForm({ ...form, fecha: e.target.value })} className={CAMPO} />
                  <span className="mt-1 block text-[10px] text-[#71717a]">Si se deja vacía se usa la de hoy.</span>
                </label>
              </div>
              <label className="block">
                <span className={ROTULO}>Qué se trató *</span>
                <textarea required value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} rows={3} className={CAMPO} />
              </label>
              <label className="block">
                <span className={ROTULO}>Resultado o acuerdo</span>
                <textarea value={form.resultado} onChange={(e) => setForm({ ...form, resultado: e.target.value })} rows={2} className={CAMPO} />
              </label>
              {errorForm && <p role="alert" className="text-xs text-[#fca5a5]">{errorForm}</p>}
              <button type="submit" disabled={saving} className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#ef4444] to-[#f97316] py-3 font-mono text-sm font-black tracking-widest text-[#1a0505] disabled:opacity-50">
                <Save className="h-4 w-4" /> {saving ? 'GUARDANDO…' : 'REGISTRAR'}
              </button>
            </form>
          </GlassCard>
        </div>
      )}
    </div>
  )
}
