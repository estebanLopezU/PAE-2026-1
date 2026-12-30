import { useEffect, useState } from 'react'
import { Plus, Search, RefreshCw, AlertTriangle, Trash2, Save, X, ChevronLeft, ChevronRight, History } from 'lucide-react'
import GlassCard from '../components/common/GlassCard'
import HistorialActor from '../components/inteligencia/HistorialActor'
import { actorsApi } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import { tr } from '../i18n/traductor'
import { TIPOS_ACTOR as TIPOS, colorPrioridad, etiquetaPrioridad, etiquetaTipo } from '../constants/actores'

const POR_PAGINA = 20

// Las cuatro variables del modelo de relevancia se valoran en escala ordinal de
// cuatro niveles. En la base se conserva el equivalente 0-100 para no perder la
// granularidad historica ni romper los indices de priorizacion.
const ORDINALES = [
  { valor: 0, label: 'Nula' },
  { valor: 25, label: 'Baja' },
  { valor: 50, label: 'Media' },
  { valor: 75, label: 'Alta' },
]

const VARIABLES = [
  { key: 'poder', label: 'Poder', ordinal: true },
  { key: 'legitimidad', label: 'Legitimidad', ordinal: true },
  { key: 'influencia', label: 'Influencia' },
  { key: 'interes', label: 'Interés' },
  { key: 'dependencia', label: 'Dependencia' },
  { key: 'capacidad_movilizacion', label: 'Cap. movilización' },
  { key: 'posicion', label: 'Posición' },
  { key: 'historial_participacion', label: 'Historial part.' },
  { key: 'riesgo_conflicto', label: 'Riesgo conflicto' },
  { key: 'canales_relacionamiento', label: 'Canales rel.' },
  { key: 'urgencia', label: 'Urgencia', ordinal: true },
  { key: 'frecuencia_intentos', label: 'Frecuencia intentos', ordinal: true },
]

const PAREJAS = [
  { clave: 'pl', a: 'poder', b: 'legitimidad', label: 'Poder vs Legitimidad' },
  { clave: 'pu', a: 'poder', b: 'urgencia', label: 'Poder vs Urgencia' },
  { clave: 'lu', a: 'legitimidad', b: 'urgencia', label: 'Legitimidad vs Urgencia' },
]

const nivelDeValor = (valor) => {
  const n = Number(valor) || 0
  if (n >= 75) return 75
  if (n >= 50) return 50
  if (n >= 25) return 25
  return 0
}

function VariableInput({ item, value, onChange }) {
  if (item.ordinal) {
    return (
      <select
        value={nivelDeValor(value)}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1 w-full rounded-lg border border-[#3f3f46] bg-black/40 px-2 py-1.5 text-xs text-white outline-none focus:border-[#ef4444]"
      >
        {ORDINALES.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.label}
          </option>
        ))}
      </select>
    )
  }
  return (
    <input
      type="range"
      min="0"
      max="100"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="mt-1 w-full accent-[#ef4444]"
    />
  )
}

export default function Actores() {
  const { isAdmin } = useAuth()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [items, setItems] = useState([])
  const [total, setTotal] = useState(0)
  const [ejemplos, setEjemplos] = useState(0)
  const [pagina, setPagina] = useState(1)
  const [errorAccion, setErrorAccion] = useState('')
  const [buscar, setBuscar] = useState('')
  const [tipoFiltro, setTipoFiltro] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [historial, setHistorial] = useState(null)
  const [editingVars, setEditingVars] = useState(null)
  const [saving, setSaving] = useState(false)

  const emptyForm = {
    nombre: '', tipo: 'ciudadania', email: '', telefono: '', descripcion: '',
    poder: 50, legitimidad: 50, influencia: 50, interes: 50,
    dependencia: 50, capacidad_movilizacion: 50, posicion: 50,
    historial_participacion: 50, riesgo_conflicto: 50, canales_relacionamiento: 50,
    urgencia: 0, frecuencia_intentos: 0,
  }
  const [form, setForm] = useState(emptyForm)

  const load = async (pag = pagina) => {
    setLoading(true)
    setError('')
    try {
      const params = { page: pag, page_size: POR_PAGINA }
      if (buscar) params.buscar = buscar
      if (tipoFiltro) params.tipo = tipoFiltro
      const res = await actorsApi.getAll(params)
      setItems(res.data?.items || [])
      setTotal(res.data?.total ?? 0)
      setEjemplos(res.data?.ejemplos ?? 0)
    } catch {
      setError('No se pudieron cargar los actores.')
    } finally {
      setLoading(false)
    }
  }

  // Al cambiar el filtro se vuelve a la primera página.
  useEffect(() => {
    const t = setTimeout(() => {
      setPagina(1)
      load(1)
    }, 350)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buscar, tipoFiltro])

  const irA = (pag) => {
    setPagina(pag)
    load(pag)
  }
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA))
  const handleCreate = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const variables = {}
      VARIABLES.forEach(({ key }) => { variables[key] = Number(form[key]) })
      await actorsApi.create({
        nombre: form.nombre,
        tipo: form.tipo,
        email: form.email || null,
        telefono: form.telefono || null,
        descripcion: form.descripcion || null,
        variables,
      })
      setShowModal(false)
      setForm(emptyForm)
      load()
    } catch {
      setErrorAccion('No se pudo crear el actor. Revisa los datos e inténtalo de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm(tr('¿Eliminar este actor? Esta acción no se puede deshacer.'))) return
    try {
      await actorsApi.delete(id)
      load()
    } catch {
      setError('No se pudo eliminar el actor.')
    }
  }

  const startEditVars = (actor) => {
    const values = {}
    VARIABLES.forEach(({ key }) => { values[key] = actor.variables?.[key] ?? 0 })
    const guardada = actor.variables?.ponderacion
    const parejas = { pl: 5, pu: 5, lu: 5 }
    if (guardada?.parejas?.length) {
      PAREJAS.forEach(({ clave, a, b }) => {
        const pareja = guardada.parejas.find((p) => p.a === a && p.b === b)
        if (pareja) parejas[clave] = Number(pareja.puntos_a)
      })
    }
    setEditingVars({
      actorId: actor.id,
      values,
      usaPonderacion: Boolean(guardada?.parejas?.length),
      parejas,
    })
  }

  const saveVars = async () => {
    setSaving(true)
    try {
      const payload = {}
      VARIABLES.forEach(({ key }) => { payload[key] = Number(editingVars.values[key]) })
      if (editingVars.usaPonderacion) {
        payload.ponderacion = {
          parejas: PAREJAS.map(({ clave, a, b }) => ({
            a,
            b,
            puntos_a: Number(editingVars.parejas[clave]),
          })),
        }
      } else {
        payload.ponderacion = null
      }
      await actorsApi.updateVariables(editingVars.actorId, payload)
      setEditingVars(null)
      load()
    } catch {
      setErrorAccion('No se pudieron guardar las variables.')
    } finally {
      setSaving(false)
    }
  }
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] tracking-[0.3em] text-[#ef4444]">REGISTRO Y CARACTERIZACIÓN</p>
          <h1 className="mt-1 text-2xl font-bold text-white">Actores</h1>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => load()}
            className="flex items-center gap-2 rounded-lg border border-[#3f3f46] px-4 py-2 text-xs font-bold text-[#a1a1aa] hover:border-[#ef4444]/50 hover:text-white"
          >
            <RefreshCw className="h-4 w-4" /> ACTUALIZAR
          </button>
          {isAdmin() && (
            <button
              onClick={() => { setErrorAccion(''); setShowModal(true) }}
              className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#ef4444] to-[#f97316] px-4 py-2 text-xs font-black tracking-wider text-[#1a0505]"
            >
              <Plus className="h-4 w-4" /> NUEVO ACTOR
            </button>
          )}
        </div>
      </div>

      <GlassCard className="flex flex-wrap gap-3 p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a1a1aa]" />
          <input
            value={buscar}
            onChange={(e) => setBuscar(e.target.value)}
            placeholder="Buscar actor por nombre…"
            className="w-full rounded-lg border border-[#3f3f46] bg-black/40 py-2 pl-10 pr-3 text-sm text-white outline-none placeholder:text-[#5c7285] focus:border-[#ef4444]"
          />
        </div>
        <select
          value={tipoFiltro}
          onChange={(e) => setTipoFiltro(e.target.value)}
          className="rounded-lg border border-[#3f3f46] bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-[#ef4444]"
        >
          <option value="">Todos los tipos</option>
          {TIPOS.map((t) => (
            <option key={t.clave} value={t.clave}>{t.label}</option>
          ))}
        </select>
      </GlassCard>

      {error && (
        <GlassCard className="p-4">
          <p className="flex items-center gap-2 text-sm text-[#fca5a5]">
            <AlertTriangle className="h-4 w-4" /> {error}
          </p>
        </GlassCard>
      )}
      {ejemplos > 0 && (
        <p role="note" className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs leading-relaxed text-amber-100">
          Los actores marcados «Ejemplo» son del caso piloto simulado, que el PAE permite para probar el modelo. Sus valoraciones no son reales y se retiran cuando un líder valore actores reales.
        </p>
      )}
      <GlassCard className="overflow-hidden">
        {loading ? (
          <div className="flex h-40 items-center justify-center">
            <RefreshCw className="h-6 w-6 animate-spin text-[#ef4444]" />
          </div>
        ) : items.length === 0 ? (
          <p className="py-14 text-center text-sm text-[#a1a1aa]">No hay actores que coincidan.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="block min-w-full sm:table">
              <thead className="hidden sm:table-header-group">
                <tr className="border-b border-[#3f3f46]">
                  <th className="px-5 py-4 text-left text-[11px] font-bold uppercase tracking-widest text-[#a1a1aa]">Actor</th>
                  <th className="px-5 py-4 text-left text-[11px] font-bold uppercase tracking-widest text-[#a1a1aa]">Origen</th>
                  <th className="px-5 py-4 text-left text-[11px] font-bold uppercase tracking-widest text-[#a1a1aa]">Tipo</th>
                  <th className="px-5 py-4 text-left text-[11px] font-bold uppercase tracking-widest text-[#a1a1aa]">Prioridad</th>
                  <th className="px-5 py-4 text-left text-[11px] font-bold uppercase tracking-widest text-[#a1a1aa]">Mitchell</th>
                  <th className="px-5 py-4 text-left text-[11px] font-bold uppercase tracking-widest text-[#a1a1aa]">Índice</th>
                  <th className="px-5 py-4 text-right text-[11px] font-bold uppercase tracking-widest text-[#a1a1aa]">Acciones</th>
                </tr>
              </thead>
              <tbody className="block sm:table-row-group divide-y divide-[#3f3f46]/50">
                {items.map((a) => (
                  <tr key={a.id} className="block py-3 sm:table-row sm:py-0 transition-colors hover:bg-white/5">
                    <td className="block px-5 py-1.5 sm:table-cell sm:py-4">
                      <p className="font-bold text-white">{a.nombre}</p>
                      {a.descripcion && <p className="mt-0.5 text-xs sm:max-w-xs sm:truncate text-[#a1a1aa]">{a.descripcion}</p>}
                    </td>
                    <td className="block px-5 py-1.5 sm:table-cell sm:py-4"><span className="mr-2 align-middle text-[10px] font-bold uppercase tracking-widest text-[#71717a] sm:hidden">Origen</span>
                      {a.es_ejemplo ? (
                        <span className="rounded-full border border-amber-500/50 bg-amber-500/10 px-2 py-1 font-mono text-[9px] font-bold uppercase text-amber-300">
                          Ejemplo
                        </span>
                      ) : (
                        <span className="rounded-full border border-[#3f3f46] px-2 py-1 font-mono text-[9px] font-bold uppercase text-white/80">
                          {a.fuente === 'entidad_publica' ? 'Entidad pública' : 'Manual'}
                        </span>
                      )}
                    </td>
                    <td className="block px-5 py-1.5 sm:table-cell sm:py-4 text-xs text-[#d4d4d8]"><span className="mr-2 align-middle text-[10px] font-bold uppercase tracking-widest text-[#71717a] sm:hidden">Tipo</span>
                      {etiquetaTipo(a.tipo)}
                    </td>
                    <td className="block px-5 py-1.5 sm:table-cell sm:py-4"><span className="mr-2 align-middle text-[10px] font-bold uppercase tracking-widest text-[#71717a] sm:hidden">Prioridad</span>
                      {a.mitchell?.sin_percepcion ? (
                        <span className="text-[11px] text-[#71717a]">—</span>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-black uppercase"
                          style={{ color: colorPrioridad(a.nivel_prioridad), background: `${colorPrioridad(a.nivel_prioridad)}1a` }}
                        >
                          {etiquetaPrioridad(a.nivel_prioridad)}
                        </span>
                      )}
                    </td>
                    <td className="block px-5 py-1.5 sm:table-cell sm:py-4"><span className="mr-2 align-middle text-[10px] font-bold uppercase tracking-widest text-[#71717a] sm:hidden">Mitchell</span>
                      {a.mitchell?.sin_percepcion ? (
                        <span className="rounded-full border border-[#3f3f46] bg-black/30 px-3 py-1 font-mono text-[9px] font-bold uppercase text-[#71717a]">
                          Sin valoración del líder
                        </span>
                      ) : (
                        <div>
                          <span className="rounded-full border border-[#f97316]/40 bg-[#f97316]/10 px-3 py-1 font-mono text-[9px] font-bold uppercase text-[#f97316]">
                            {a.mitchell?.etiqueta || 'Sin clasificar'}
                          </span>
                          <p className="mt-1 font-mono text-[10px] text-[#71717a]">
                            PLU {a.mitchell?.plu} · {a.mitchell?.relevancia_calculada?.toFixed(2)} ·{' '}
                            {a.mitchell?.rango_etiqueta}
                          </p>
                        </div>
                      )}
                    </td>
                    <td className="block px-5 py-1.5 sm:table-cell sm:py-4 font-mono text-sm text-[#f97316]"><span className="mr-2 align-middle text-[10px] font-bold uppercase tracking-widest text-[#71717a] sm:hidden">Índice</span>{a.mitchell?.sin_percepcion ? '—' : a.indice_priorizacion}</td>
                    <td className="block px-5 py-1.5 sm:table-cell sm:py-4 text-left sm:text-right">
                      <div className="inline-flex gap-2">
                        <button
                          onClick={() => setHistorial(a)}
                          className="gs-foco rounded-lg border border-[#3f3f46] p-1.5 text-[#a1a1aa] hover:border-[#3b82f6]/50 hover:text-[#93c5fd]"
                          title="Historial del actor"
                          aria-label={`Historial de ${a.nombre}`}
                        >
                          <History className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => { setErrorAccion(''); startEditVars(a) }}
                          className="rounded-lg border border-[#f97316]/40 px-3 py-1.5 text-[11px] font-bold text-[#f97316] hover:bg-[#f97316]/10"
                        >
                          {isAdmin() ? 'Valorar' : 'Ver variables'}
                        </button>
                        {isAdmin() && (
                          <button
                            onClick={() => handleDelete(a.id)}
                            className="rounded-lg border border-[#ef4444]/40 p-1.5 text-[#ef4444] hover:bg-[#ef4444]/10"
                            title="Eliminar actor"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && total > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#3f3f46] px-5 py-3 text-xs text-[#a1a1aa]">
            <p>
              {(pagina - 1) * POR_PAGINA + 1}–{Math.min(pagina * POR_PAGINA, total)} de {total} actores
            </p>
            {paginas > 1 && (
              <div className="flex items-center gap-2">
                <button onClick={() => irA(pagina - 1)} disabled={pagina <= 1} aria-label="Página anterior" className="rounded-lg border border-[#3f3f46] p-1.5 hover:text-white disabled:opacity-30">
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span>Página {pagina} de {paginas}</span>
                <button onClick={() => irA(pagina + 1)} disabled={pagina >= paginas} aria-label="Página siguiente" className="rounded-lg border border-[#3f3f46] p-1.5 hover:text-white disabled:opacity-30">
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </GlassCard>
      {historial && <HistorialActor actor={historial} onCerrar={() => setHistorial(null)} />}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setShowModal(false)} />
          <GlassCard className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Nuevo actor</h2>
              <button onClick={() => setShowModal(false)} className="text-[#a1a1aa] hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <input required value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} placeholder="Nombre del actor *" className="rounded-lg border border-[#3f3f46] bg-black/40 px-3 py-2.5 text-sm text-white outline-none focus:border-[#ef4444]" />
                <select value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })} className="rounded-lg border border-[#3f3f46] bg-black/40 px-3 py-2.5 text-sm text-white outline-none focus:border-[#ef4444]">
                  {TIPOS.map((t) => <option key={t.clave} value={t.clave}>{t.label}</option>)}
                </select>
                <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Correo electrónico" className="rounded-lg border border-[#3f3f46] bg-black/40 px-3 py-2.5 text-sm text-white outline-none focus:border-[#ef4444]" />
                <input value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} placeholder="Teléfono" className="rounded-lg border border-[#3f3f46] bg-black/40 px-3 py-2.5 text-sm text-white outline-none focus:border-[#ef4444]" />
                <input value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} placeholder="Descripción" className="rounded-lg border border-[#3f3f46] bg-black/40 px-3 py-2.5 text-sm text-white outline-none focus:border-[#ef4444]" />
              </div>
              <div>
                <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#a1a1aa]">Variables de análisis</p>
                <p className="mb-3 text-[11px] text-[#71717a]">
                  Poder, legitimidad, urgencia y frecuencia usan la escala ordinal del
                  modelo (nula, baja, media, alta). Las demás variables usan 0–100.
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {VARIABLES.map((item) => (
                    <label key={item.key} className="text-xs text-[#d4d4d8]">
                      {item.label}: <span className="font-mono text-[#f97316]">{form[item.key]}</span>
                      <VariableInput
                        item={item}
                        value={form[item.key]}
                        onChange={(v) => setForm({ ...form, [item.key]: v })}
                      />
                    </label>
                  ))}
                </div>
              </div>
              {errorAccion && <p role="alert" className="text-xs text-[#fca5a5]">{errorAccion}</p>}
              <button type="submit" disabled={saving} className="w-full rounded-lg bg-gradient-to-r from-[#ef4444] to-[#f97316] py-3 font-mono text-sm font-black tracking-widest text-[#1a0505] disabled:opacity-50">
                {saving ? 'GUARDANDO…' : 'CREAR ACTOR'}
              </button>
            </form>
          </GlassCard>
        </div>
      )}

      {editingVars && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setEditingVars(null)} />
          <GlassCard className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Variables de análisis</h2>
              <button onClick={() => setEditingVars(null)} className="text-[#a1a1aa] hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <fieldset disabled={!isAdmin()} className="min-w-0 disabled:opacity-80">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {VARIABLES.map((item) => (
                <label key={item.key} className="text-xs text-[#d4d4d8]">
                  {item.label}: <span className="font-mono text-[#f97316]">{editingVars.values[item.key]}</span>
                  <VariableInput
                    item={item}
                    value={editingVars.values[item.key]}
                    onChange={(v) =>
                      setEditingVars({
                        ...editingVars,
                        values: { ...editingVars.values, [item.key]: v },
                      })
                    }
                  />
                </label>
              ))}
            </div>

            <div className="mt-5 rounded-xl border border-[#3f3f46] bg-black/30 p-4">
              <label className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={editingVars.usaPonderacion}
                  onChange={(e) =>
                    setEditingVars({ ...editingVars, usaPonderacion: e.target.checked })
                  }
                  className="mt-0.5 h-4 w-4 accent-[#ef4444]"
                />
                <span>
                  <span className="block text-xs font-bold text-white">
                    Ponderación por apareamiento
                  </span>
                  <span className="mt-1 block text-[11px] leading-relaxed text-[#a1a1aa]">
                    Diez puntos por pareja, treinta en total. Si se deja desmarcada, la
                    valoración usa los pesos de referencia del modelo. La ponderación
                    queda guardada junto con esta valoración.
                  </span>
                </span>
              </label>
              {editingVars.usaPonderacion && (
                <div className="mt-4 space-y-3">
                  {PAREJAS.map(({ clave, label }) => (
                    <div key={clave}>
                      <div className="flex items-center justify-between text-[11px] text-[#d4d4d8]">
                        <span>{label}</span>
                        <span className="font-mono text-[#f97316]">
                          {editingVars.parejas[clave]} – {10 - editingVars.parejas[clave]}
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="10"
                        value={editingVars.parejas[clave]}
                        onChange={(e) =>
                          setEditingVars({
                            ...editingVars,
                            parejas: {
                              ...editingVars.parejas,
                              [clave]: Number(e.target.value),
                            },
                          })
                        }
                        className="mt-1 w-full accent-[#ef4444]"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
            </fieldset>
            {errorAccion && <p role="alert" className="mt-4 text-xs text-[#fca5a5]">{errorAccion}</p>}
            {isAdmin() ? (
            <button
              onClick={saveVars}
              disabled={saving}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#ef4444] to-[#f97316] py-3 font-mono text-sm font-black tracking-widest text-[#1a0505] disabled:opacity-50"
            >
              <Save className="h-4 w-4" /> {saving ? 'GUARDANDO…' : 'GUARDAR VALORACIÓN'}
            </button>
            ) : (
              <p className="mt-5 text-center text-[11px] text-[#a1a1aa]">Solo lectura: la valoración la registra el administrador.</p>
            )}
          </GlassCard>
        </div>
      )}
    </div>
  )
}



