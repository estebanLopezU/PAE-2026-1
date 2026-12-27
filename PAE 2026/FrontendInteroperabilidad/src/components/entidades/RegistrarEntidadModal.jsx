import { useEffect, useState } from 'react'
import { X, Building2, CheckCircle2, AlertOctagon } from 'lucide-react'
import { entitiesApi } from '../../services/api'

const NIVELES = { 1: 'Inicial', 2: 'Básico', 3: 'Intermedio', 4: 'Avanzado' }

const VACIO = { name: '', nit: '', acronym: '', sector_id: '', xroad_status: 'not_connected', department: '' }

const campo =
  'w-full px-4 py-3 bg-slate-900/70 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 outline-none'
const etiqueta = 'block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2'

export function validarEntidad(datos) {
  const nit = (datos.nit || '').trim()
  if (!(datos.name || '').trim()) return 'Escribe el nombre de la entidad.'
  if (!/^\d{9}(-\d)?$/.test(nit.replace(/\./g, ''))) return 'El NIT debe tener 9 dígitos, con dígito de verificación opcional (por ejemplo 899999001-7).'
  if (!datos.sector_id) return 'Selecciona el sector de la entidad.'
  return null
}

export function mensajeDeErrorAlRegistrar(error) {
  const estado = error?.response?.status
  const detalle = error?.response?.data?.detail
  if (detalle === 'NIT already exists') return 'Ya existe una entidad registrada con ese NIT.'
  if (estado === 401) return 'Tu sesión venció. Vuelve a iniciar sesión.'
  if (estado === 403) return 'Solo un administrador puede registrar entidades.'
  if (typeof detalle === 'string') return detalle
  return 'No se pudo registrar la entidad. Inténtalo de nuevo.'
}

export default function RegistrarEntidadModal({ abierto, sectores, onCerrar, onRegistrada }) {
  const [datos, setDatos] = useState(VACIO)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState(null)
  const [resultado, setResultado] = useState(null)

  useEffect(() => {
    if (abierto) {
      setDatos(VACIO)
      setError(null)
      setResultado(null)
    }
  }, [abierto])

  useEffect(() => {
    if (!abierto) return undefined
    const alPulsar = (e) => e.key === 'Escape' && !enviando && onCerrar()
    window.addEventListener('keydown', alPulsar)
    return () => window.removeEventListener('keydown', alPulsar)
  }, [abierto, enviando, onCerrar])

  if (!abierto) return null

  const cambiar = (clave) => (e) => setDatos((previo) => ({ ...previo, [clave]: e.target.value }))

  const enviar = async (e) => {
    e.preventDefault()
    const invalido = validarEntidad(datos)
    if (invalido) {
      setError(invalido)
      return
    }
    setEnviando(true)
    setError(null)
    try {
      const respuesta = await entitiesApi.create({
        name: datos.name.trim(),
        nit: datos.nit.trim(),
        acronym: datos.acronym.trim() || null,
        sector_id: Number(datos.sector_id),
        xroad_status: datos.xroad_status,
        department: datos.department.trim() || null,
      })
      setResultado(respuesta.data)
      onRegistrada?.(respuesta.data)
    } catch (err) {
      setError(mensajeDeErrorAlRegistrar(err))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-registrar-entidad"
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl"
      >
        <div className="flex items-center justify-between p-6 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-500/10 rounded-xl border border-blue-500/20">
              <Building2 className="h-5 w-5 text-blue-400" />
            </div>
            <h2 id="titulo-registrar-entidad" className="text-xl font-bold text-white">Registrar entidad</h2>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            disabled={enviando}
            aria-label="Cerrar"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {resultado ? (
          <div className="p-6 space-y-5">
            <div className="flex items-start gap-3 p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10" role="status">
              <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-white">{resultado.name} quedó registrada.</p>
                <p className="text-sm text-slate-300 mt-1">La madurez y los reportes ya la incluyen.</p>
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700">
                <dt className={etiqueta}>Madurez estimada</dt>
                <dd className="text-lg font-bold text-white">
                  {resultado.maturity_level
                    ? `Nivel ${resultado.maturity_level} · ${NIVELES[resultado.maturity_level]}`
                    : 'Sin evaluar'}
                </dd>
              </div>
              <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700">
                <dt className={etiqueta}>Servicios asignados</dt>
                <dd className="text-lg font-bold text-white">{resultado.services_count || 0}</dd>
              </div>
            </dl>
            <p className="text-xs text-slate-400">
              {resultado.services_count
                ? 'Los servicios vienen del catálogo base de la plataforma, no del catálogo oficial de X-Road: revísalos y ajústalos.'
                : 'Solo las entidades conectadas a X-Road reciben servicios automáticamente.'}
              {' '}La madurez es una estimación automática y se recalcula cuando cambian la entidad o sus servicios.
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onCerrar}
                className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-bold text-white"
              >
                Listo
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={enviar} className="p-6 space-y-5" noValidate>
            <div>
              <label htmlFor="entidad-nombre" className={etiqueta}>Nombre de la entidad *</label>
              <input id="entidad-nombre" className={campo} value={datos.name} onChange={cambiar('name')}
                placeholder="Ministerio de Ejemplo" autoFocus maxLength={200} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="entidad-nit" className={etiqueta}>NIT *</label>
                <input id="entidad-nit" className={campo} value={datos.nit} onChange={cambiar('nit')}
                  placeholder="899999001-7" inputMode="numeric" maxLength={14} />
                <p className="mt-1 text-[11px] text-slate-500">Debe ser el NIT real: se verifica en el ITA (Procuraduría) y el SECOP II.</p>
              </div>
              <div>
                <label htmlFor="entidad-sigla" className={etiqueta}>Sigla</label>
                <input id="entidad-sigla" className={campo} value={datos.acronym} onChange={cambiar('acronym')}
                  placeholder="MINEJEMPLO" maxLength={30} />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="entidad-sector" className={etiqueta}>Sector *</label>
                <select id="entidad-sector" className={campo} value={datos.sector_id} onChange={cambiar('sector_id')}>
                  <option value="">Selecciona un sector</option>
                  {sectores.map((sector) => (
                    <option key={sector.id} value={sector.id}>{sector.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="entidad-departamento" className={etiqueta}>Departamento</label>
                <input id="entidad-departamento" className={campo} value={datos.department}
                  onChange={cambiar('department')} placeholder="Bogotá D.C." maxLength={80} />
              </div>
            </div>
            <div>
              <label htmlFor="entidad-xroad" className={etiqueta}>Estado en X-Road</label>
              <select id="entidad-xroad" className={campo} value={datos.xroad_status} onChange={cambiar('xroad_status')}>
                <option value="not_connected">Sin conexión</option>
                <option value="pending">En proceso de vinculación</option>
                <option value="connected">Conectada</option>
              </select>
              <p className="text-xs text-slate-400 mt-2">
                Si está conectada se le asignan los servicios del catálogo base. La madurez se estima sola al guardar.
              </p>
            </div>

            {error && (
              <div role="alert" className="flex items-start gap-3 p-4 rounded-xl border border-rose-500/30 bg-rose-500/10 text-sm text-rose-200">
                <AlertOctagon className="h-5 w-5 text-rose-400 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={onCerrar} disabled={enviando}
                className="px-6 py-3 rounded-xl border border-slate-700 text-sm font-bold text-slate-300 hover:bg-slate-800 disabled:opacity-50">
                Cancelar
              </button>
              <button type="submit" disabled={enviando}
                className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-bold text-white disabled:opacity-60">
                {enviando ? 'Registrando…' : 'Registrar entidad'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
