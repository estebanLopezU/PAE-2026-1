import { useState } from 'react'
import { AlertTriangle, CheckCircle2, Clock, Download, RefreshCw, ShieldCheck, Upload } from 'lucide-react'
import GlassCard from './GlassCard'
import { useAuth } from '../../contexts/AuthContext'
import { inventarioApi } from '../../services/api'
import { localeActual, tr } from '../../i18n/traductor'

const fecha = (iso) => (iso ? new Date(iso).toLocaleDateString(localeActual(), { year: 'numeric', month: 'long', day: 'numeric' }) : '')

const FUENTE_POR_TIPO = {
  xroad: 'Agencia Nacional Digital',
  madurez: 'MinTIC · Modelo de Madurez de Interoperabilidad',
}

function Bloque({ titulo, dato, cifra, etiqueta, vacio }) {
  const carga = dato?.ultima_carga
  const fallo = dato?.ultimo_intento?.estado === 'error' ? dato.ultimo_intento : null
  return (
    <div className="rounded-xl border border-slate-800/60 bg-slate-900/50 p-5">
      <h3 className="mb-3 font-semibold text-slate-100">{titulo}</h3>
      {carga ? (
        <>
          <p className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-emerald-300">{cifra}</span>
            <span className="text-sm text-slate-400">{etiqueta}</span>
          </p>
          <p className="mt-2 flex items-center gap-2 text-xs text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            <span>Fuente:</span> <span className="text-slate-200">{carga.fuente}</span>
          </p>
          {carga.fecha_fuente && (
            <p className="mt-1 text-xs text-slate-400">
              <span>Fecha de corte:</span> <span className="text-slate-200">{carga.fecha_fuente}</span>
            </p>
          )}
          <p className="mt-1 text-xs text-slate-400">
            <span>Cargado el</span> <span className="text-slate-200">{fecha(carga.fin)}</span>
          </p>
        </>
      ) : (
        <p className="text-sm leading-relaxed text-slate-400">{vacio}</p>
      )}
      <p className="mt-3 flex items-center gap-2 text-xs text-slate-400">
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        {dato?.conectada
          ? <span>Conexión automática activa: se consulta cada 24 horas.</span>
          : <span>Conexión automática pendiente: se activa cuando la fuente publique sus datos o dé acceso.</span>}
      </p>
      {fallo && (
        <p role="alert" className="mt-3 flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-2 text-xs text-rose-200">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" aria-hidden="true" />
          <span>
            <span>La última consulta falló; se mantienen los datos anteriores.</span>{' '}
            <span translate="no">{fallo.resumen?.error}</span>
          </span>
        </p>
      )}
    </div>
  )
}

function CargaAdmin({ alTerminar }) {
  const [tipo, setTipo] = useState('xroad')
  const [fuente, setFuente] = useState(FUENTE_POR_TIPO.xroad)
  const [fechaFuente, setFechaFuente] = useState('')
  const [url, setUrl] = useState('')
  const [completa, setCompleta] = useState(true)
  const [archivo, setArchivo] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [resultado, setResultado] = useState(null)
  const [error, setError] = useState('')

  const cambiarTipo = (t) => {
    setTipo(t)
    setFuente(FUENTE_POR_TIPO[t])
    setResultado(null)
    setError('')
  }

  const enviar = async (e) => {
    e.preventDefault()
    if (!archivo) return
    const datos = new FormData()
    datos.append('tipo', tipo)
    datos.append('fuente', fuente)
    datos.append('fecha_fuente', fechaFuente)
    datos.append('url', url)
    datos.append('completa', tipo === 'xroad' && completa ? 'true' : 'false')
    datos.append('archivo', archivo)
    setEnviando(true)
    setError('')
    setResultado(null)
    try {
      const r = await inventarioApi.cargar(datos)
      if (r.data.estado === 'error') setError(tr(r.data.error || 'No se pudo cargar el archivo.'))
      else setResultado(r.data)
      alTerminar()
    } catch (err) {
      setError(tr(err.response?.data?.detail || 'No se pudo cargar el archivo.'))
    } finally {
      setEnviando(false)
    }
  }

  const campo = 'w-full rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none'
  return (
    <form onSubmit={enviar} className="mt-6 rounded-xl border border-blue-500/30 bg-blue-500/5 p-5">
      <h3 className="mb-1 flex items-center gap-2 font-semibold text-blue-100">
        <Upload className="h-4 w-4" aria-hidden="true" /> Cargar datos oficiales (administrador)
      </h3>
      <p className="mb-4 text-xs text-slate-400">
        Sube el archivo que entregue la fuente (CSV, Excel, JSON o la respuesta listClients de X-Road). Cada entidad queda marcada con la fuente y la fecha; si algo falla, no se cambia nada.
      </p>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className="text-xs text-slate-300">
          <span className="mb-1 block">Qué se carga</span>
          <select className={campo} value={tipo} onChange={(e) => cambiarTipo(e.target.value)}>
            <option value="xroad">Inventario X-Road (Agencia Nacional Digital)</option>
            <option value="madurez">Madurez oficial (MinTIC)</option>
          </select>
        </label>
        <label className="text-xs text-slate-300">
          <span className="mb-1 block">Fuente</span>
          <input className={campo} value={fuente} onChange={(e) => setFuente(e.target.value)} required minLength={3} maxLength={255} />
        </label>
        <label className="text-xs text-slate-300">
          <span className="mb-1 block">Fecha de corte de los datos</span>
          <input type="date" className={campo} value={fechaFuente} onChange={(e) => setFechaFuente(e.target.value)} />
        </label>
        <label className="text-xs text-slate-300">
          <span className="mb-1 block">Enlace a la fuente (opcional)</span>
          <input type="url" className={campo} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" maxLength={600} />
        </label>
        <label className="text-xs text-slate-300 md:col-span-2">
          <span className="mb-1 block">Archivo</span>
          <input type="file" accept=".csv,.xlsx,.json,.xml" className={campo} onChange={(e) => setArchivo(e.target.files?.[0] || null)} required />
        </label>
        {tipo === 'xroad' && (
          <label className="flex items-start gap-2 text-xs text-slate-300 md:col-span-2">
            <input type="checkbox" className="mt-0.5" checked={completa} onChange={(e) => setCompleta(e.target.checked)} />
            <span>Es la lista completa de entidades vinculadas: las que no figuran quedan como no vinculadas.</span>
          </label>
        )}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={enviando || !archivo}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50">
          {enviando ? <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Upload className="h-4 w-4" aria-hidden="true" />}
          {enviando ? 'Cargando…' : 'Cargar'}
        </button>
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-rose-300">{error}</p>}
      {resultado && (
        <div role="status" className="mt-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-100">
          <p className="flex items-center gap-2 font-semibold"><CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Carga aplicada</p>
          {tipo === 'xroad' ? (
            <ul className="mt-1 list-disc pl-5 text-xs">
              <li>{`${resultado.emparejadas} entidades encontradas en la plataforma`}</li>
              <li>{`${resultado.nuevas?.length || 0} entidades nuevas agregadas`}</li>
              <li>{`${resultado.cambios_estado} cambios de estado`}</li>
              <li>{`${resultado.retiradas?.length || 0} retiradas de la lista oficial`}</li>
            </ul>
          ) : (
            <ul className="mt-1 list-disc pl-5 text-xs">
              <li>{`${resultado.cargadas} calificaciones oficiales cargadas`}</li>
              <li>{`${resultado.sin_entidad?.length || 0} filas sin entidad reconocida`}</li>
            </ul>
          )}
        </div>
      )}
    </form>
  )
}

export default function VerificacionOficial({ estado, recargar }) {
  const { isAdmin } = useAuth()

  const descargar = async (tipo) => {
    const r = await inventarioApi.plantilla(tipo)
    const enlace = document.createElement('a')
    enlace.href = URL.createObjectURL(r.data)
    enlace.download = `plantilla_${tipo}.csv`
    enlace.click()
    URL.revokeObjectURL(enlace.href)
  }

  return (
    <GlassCard className="p-6">
      <h2 className="mb-1 text-lg font-bold text-blue-100">Verificación con fuentes oficiales</h2>
      <p className="mb-4 text-xs text-slate-400">
        La plataforma está lista para recibir los datos oficiales por archivo, por un dataset de datos.gov.co o por una API. Al llegar, el tablero, el mapa, la evaluación, el informe PDF y la API pública se actualizan solos.
      </p>
      {!estado ? (
        <p className="text-sm text-slate-400">Cargando…</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Bloque
            titulo="Estado X-Road · Agencia Nacional Digital"
            dato={estado.xroad}
            cifra={`${estado.xroad.verificadas} / ${estado.xroad.total}`}
            etiqueta="entidades con estado verificado"
            vacio="Aún sin datos oficiales: el estado X-Road de las entidades sigue por verificar."
          />
          <Bloque
            titulo="Madurez · MinTIC"
            dato={estado.madurez}
            cifra={`${estado.madurez.verificadas} / ${estado.madurez.total}`}
            etiqueta="entidades con calificación oficial"
            vacio="Aún sin calificaciones oficiales: la madurez de todas las entidades es la estimación automática."
          />
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-3 text-xs">
        <span className="text-slate-400">Formato sugerido para pedir los datos:</span>
        <button type="button" onClick={() => descargar('xroad')} className="inline-flex items-center gap-1 text-blue-300 hover:text-blue-200">
          <Download className="h-3.5 w-3.5" aria-hidden="true" /> Plantilla inventario X-Road
        </button>
        <button type="button" onClick={() => descargar('madurez')} className="inline-flex items-center gap-1 text-blue-300 hover:text-blue-200">
          <Download className="h-3.5 w-3.5" aria-hidden="true" /> Plantilla madurez
        </button>
      </div>
      {isAdmin() && <CargaAdmin alTerminar={recargar} />}
    </GlassCard>
  )
}
