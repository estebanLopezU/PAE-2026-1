import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, RefreshCw, AlertTriangle, X, Trash2, CalendarClock } from 'lucide-react'
import GlassCard from '../components/common/GlassCard'
import FiltroActor, { useActorDeLaUrl } from '../components/common/FiltroActor'
import { compromisosApi, actorsApi } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import { tr } from '../i18n/traductor'
import { ESTADOS_COMPROMISO, estaVencido, fechaCorta } from '../constants/actores'

const PRIORIDADES = { alta: 'Alta', media: 'Media', baja: 'Baja' }
const CAMPO = 'w-full rounded-lg border border-[#3f3f46] bg-black/40 px-3 py-2.5 text-sm text-white outline-none focus:border-[#ef4444]'
const ROTULO = 'mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#a1a1aa]'
const FORM_VACIO = { actor_id: '', titulo: '', descripcion: '', estado: 'pendiente', prioridad: 'media', fecha_compromiso: '', fecha_vencimiento: '' }

// La fecha del formulario se guarda al mediodía para que no cambie de día con la zona horaria.
const aFecha = (valor) => (valor ? `${valor}T12:00:00` : null)

export default function Compromisos() {
  const { isAdmin } = useAuth()
  const admin = isAdmin()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [items, setItems] = useState([])
  const [actores, setActores] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [saving, setSaving] = useState(false)
  const [errorForm, setErrorForm] = useState('')
  const [filtro, setFiltro] = useState('todos')
  const [form, setForm] = useState(FORM_VACIO)

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const [c, a] = await Promise.all([compromisosApi.getAll(), actorsApi.todos()])
      setItems(c.data?.items || [])
      setActores(a.data?.items || [])
    } catch {
      setError('No se pudieron cargar los compromisos.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  // Llegada desde el tablero: filtra por el actor y, si se pidió, abre el formulario con él elegido.
  const abrirNuevo = useCallback((actorId, borrador = {}) => {
    if (!admin) return
    setErrorForm('')
    setForm({ ...FORM_VACIO, actor_id: String(actorId || ''), titulo: (borrador.titulo || '').slice(0, 255), descripcion: borrador.descripcion || '' })
    setShowModal(true)
  }, [admin])
  const { actor: actorUrl, quitar: quitarActor, filtro: filtroUrl } = useActorDeLaUrl({ listo: !loading && actores.length > 0, alAbrirNuevo: abrirNuevo })
  useEffect(() => { if (filtroUrl) setFiltro(filtroUrl) }, [filtroUrl])
  const nombreActorUrl = actorUrl ? actores.find((a) => String(a.id) === actorUrl)?.nombre || `Actor #${actorUrl}` : ''

  const handleCreate = async (e) => {
    e.preventDefault()
    setErrorForm('')
    if (form.fecha_compromiso && form.fecha_vencimiento && form.fecha_vencimiento < form.fecha_compromiso) {
      setErrorForm('La fecha límite no puede ser anterior a la fecha del compromiso.')
      return
    }
    setSaving(true)
    try {
      await compromisosApi.create({
        actor_id: Number(form.actor_id),
        titulo: form.titulo.trim(),
        descripcion: form.descripcion.trim() || null,
        estado: form.estado,
        prioridad: form.prioridad,
        fecha_compromiso: aFecha(form.fecha_compromiso),
        fecha_vencimiento: aFecha(form.fecha_vencimiento),
      })
      setShowModal(false)
      setForm(FORM_VACIO)
      load()
    } catch {
      setErrorForm('No se pudo crear el compromiso. Revisa los datos e inténtalo de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  const cambiarEstado = async (id, estado) => {
    setError('')
    try {
      await compromisosApi.update(id, { estado })
      load()
    } catch {
      setError('No se pudo cambiar el estado del compromiso.')
    }
  }

  const handleDelete = async (id) => {
    if (!confirm(tr('¿Eliminar este compromiso?'))) return
    try {
      await compromisosApi.delete(id)
      load()
    } catch {
      setError('No se pudo eliminar el compromiso.')
    }
  }

  const vencidos = items.filter((c) => estaVencido(c)).length
  const conteo = useMemo(() => {
    const n = { todos: items.length, vencidos }
    Object.keys(ESTADOS_COMPROMISO).forEach((k) => { n[k] = items.filter((c) => c.estado === k).length })
    return n
  }, [items, vencidos])

  const visibles = items
    .filter((c) => !actorUrl || String(c.actor_id) === actorUrl)
    .filter((c) => (filtro === 'todos' ? true : filtro === 'vencidos' ? estaVencido(c) : c.estado === filtro))
  const filtros = [['todos', 'Todos'], ...Object.entries(ESTADOS_COMPROMISO).map(([k, v]) => [k, v.label]), ['vencidos', 'Vencidos']]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] tracking-[0.3em] text-[#ef4444]">HISTORIAL DE COMPROMISOS</p>
          <h1 className="mt-1 text-2xl font-bold text-white">Compromisos</h1>
          <p className="mt-1 text-xs text-[#a1a1aa]">Lo que la entidad acordó con cada actor, con su fecha límite y su estado.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="flex items-center gap-2 rounded-lg border border-[#3f3f46] px-4 py-2 text-xs font-bold text-[#a1a1aa] hover:border-[#ef4444]/50 hover:text-white">
            <RefreshCw className="h-4 w-4" /> ACTUALIZAR
          </button>
          {admin && (
            <button onClick={() => { setErrorForm(''); setShowModal(true) }} className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#ef4444] to-[#f97316] px-4 py-2 text-xs font-black tracking-wider text-[#1a0505]">
              <Plus className="h-4 w-4" /> NUEVO COMPROMISO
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

      {!loading && items.length > 0 && (
        <div className="flex flex-wrap gap-2 text-xs">
          {filtros.map(([clave, texto]) => (
            <button
              key={clave}
              onClick={() => setFiltro(clave)}
              aria-pressed={filtro === clave}
              className={`rounded-full border px-3 py-1.5 font-semibold ${filtro === clave ? 'border-[#ef4444]/60 bg-[#ef4444]/15 text-white' : 'border-[#3f3f46] text-[#a1a1aa] hover:text-white'}`}
            >
              {texto} ({conteo[clave] ?? 0})
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <GlassCard className="flex h-40 items-center justify-center">
          <RefreshCw className="h-6 w-6 animate-spin text-[#ef4444]" />
        </GlassCard>
      ) : visibles.length === 0 ? (
        <GlassCard className="flex flex-col items-center gap-3 p-14 text-center text-sm text-[#a1a1aa]">
          <p>
            {actorUrl
              ? `${nombreActorUrl} aún no tiene compromisos${filtro !== 'todos' ? ' en este filtro' : ''}.`
              : items.length === 0 ? 'No hay compromisos registrados.' : 'Ningún compromiso coincide con este filtro.'}
          </p>
          {admin && (
            <button onClick={() => abrirNuevo(actorUrl)} className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#ef4444] to-[#f97316] px-4 py-2 text-xs font-black tracking-wider text-[#1a0505]">
              <Plus className="h-4 w-4" /> {actorUrl ? `CREAR COMPROMISO CON ${nombreActorUrl.toUpperCase()}` : 'REGISTRAR EL PRIMERO'}
            </button>
          )}
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibles.map((c) => {
            const estado = ESTADOS_COMPROMISO[c.estado] || { label: c.estado, color: '#a1a1aa' }
            const vencido = estaVencido(c)
            return (
              <GlassCard key={c.id} className="flex flex-col p-5" style={vencido ? { borderColor: 'rgba(239,68,68,0.5)' } : undefined}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    <span className="rounded-full px-3 py-1 text-[10px] font-black uppercase" style={{ color: estado.color, background: `${estado.color}1a` }}>
                      {estado.label}
                    </span>
                    {vencido && <span className="rounded-full bg-[#ef4444]/15 px-3 py-1 text-[10px] font-black uppercase text-[#ef4444]">Vencido</span>}
                    {c.prioridad === 'alta' && <span className="rounded-full border border-[#f97316]/40 px-3 py-1 text-[10px] font-black uppercase text-[#f97316]">Prioridad alta</span>}
                  </div>
                  {admin && (
                    <button onClick={() => handleDelete(c.id)} className="text-[#a1a1aa] hover:text-[#ef4444]" title="Eliminar compromiso" aria-label={`Eliminar compromiso ${c.titulo}`}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <p className="mt-3 font-bold text-white">{c.titulo}</p>
                {c.descripcion && <p className="mt-1 flex-1 text-xs text-[#a1a1aa]">{c.descripcion}</p>}
                <div className="mt-4 space-y-1 border-t border-[#3f3f46]/60 pt-3 text-[11px] text-[#a1a1aa]">
                  <p>Actor: <span className="font-semibold text-[#f97316]">{c.actor_nombre || `Actor #${c.actor_id}`}</span></p>
                  {c.fecha_compromiso && <p>Acordado: <span className="text-[#d4d4d8]">{fechaCorta(c.fecha_compromiso)}</span></p>}
                  <p className="flex items-center gap-1">
                    <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" /> Fecha límite:{' '}
                    <span className={vencido ? 'font-bold text-[#ef4444]' : 'text-[#d4d4d8]'}>{c.fecha_vencimiento ? fechaCorta(c.fecha_vencimiento) : 'sin definir'}</span>
                  </p>
                </div>
                {admin && (
                  <label className="mt-3 block text-[11px] text-[#a1a1aa]">
                    Cambiar estado
                    <select value={c.estado} onChange={(e) => cambiarEstado(c.id, e.target.value)} className="mt-1 w-full rounded-lg border border-[#3f3f46] bg-black/40 px-2 py-1.5 text-xs text-white outline-none focus:border-[#ef4444]">
                      {Object.entries(ESTADOS_COMPROMISO).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                      {!ESTADOS_COMPROMISO[c.estado] && <option value={c.estado}>{c.estado}</option>}
                    </select>
                  </label>
                )}
              </GlassCard>
            )
          })}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setShowModal(false)} />
          <GlassCard className="relative z-10 max-h-[92vh] w-full max-w-lg overflow-y-auto p-6" role="dialog" aria-modal="true" aria-label="Nuevo compromiso">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Nuevo compromiso</h2>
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
              <label className="block">
                <span className={ROTULO}>Título *</span>
                <input required maxLength={255} value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} placeholder="Qué se acordó" className={CAMPO} />
              </label>
              <label className="block">
                <span className={ROTULO}>Descripción</span>
                <textarea value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} rows={3} className={CAMPO} />
              </label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className={ROTULO}>Estado</span>
                  <select value={form.estado} onChange={(e) => setForm({ ...form, estado: e.target.value })} className={CAMPO}>
                    {Object.entries(ESTADOS_COMPROMISO).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className={ROTULO}>Prioridad</span>
                  <select value={form.prioridad} onChange={(e) => setForm({ ...form, prioridad: e.target.value })} className={CAMPO}>
                    {Object.entries(PRIORIDADES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className={ROTULO}>Fecha del compromiso</span>
                  <input type="date" value={form.fecha_compromiso} onChange={(e) => setForm({ ...form, fecha_compromiso: e.target.value })} className={CAMPO} />
                </label>
                <label className="block">
                  <span className={ROTULO}>Fecha límite</span>
                  <input type="date" value={form.fecha_vencimiento} onChange={(e) => setForm({ ...form, fecha_vencimiento: e.target.value })} className={CAMPO} />
                </label>
              </div>
              {errorForm && <p role="alert" className="text-xs text-[#fca5a5]">{errorForm}</p>}
              <button type="submit" disabled={saving} className="w-full rounded-lg bg-gradient-to-r from-[#ef4444] to-[#f97316] py-3 font-mono text-sm font-black tracking-widest text-[#1a0505] disabled:opacity-50">
                {saving ? 'GUARDANDO…' : 'CREAR COMPROMISO'}
              </button>
            </form>
          </GlassCard>
        </div>
      )}
    </div>
  )
}
