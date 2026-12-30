import { useState } from 'react'
import { ExternalLink, FileCheck2, RefreshCw, ShieldCheck, Database, Landmark, AlertCircle } from 'lucide-react'
import GlassCard from '../common/GlassCard'
import { localeActual } from '../../i18n/traductor'
import { fuentesApi } from '../../services/api'

export const fecha = (iso) => {
  if (!iso) return 'nunca'
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? 'nunca' : d.toLocaleString(localeActual(), { dateStyle: 'medium', timeStyle: 'short' })
}

const numero = (n) => (n === null || n === undefined ? '—' : Number(n).toLocaleString(localeActual(), { maximumFractionDigits: 2 }))

function Enlace({ href, children }) {
  if (!href) return null
  return (
    <a href={href} target="_blank" rel="noopener noreferrer"
       className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-400 hover:text-blue-300 underline-offset-2 hover:underline">
      {children} <ExternalLink className="h-3 w-3" />
    </a>
  )
}

function Tarjeta({ icono: Icono, titulo, responsable, encontrada, children, sinDato }) {
  return (
    <div className={`rounded-xl border p-4 space-y-2 ${encontrada ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-slate-800 bg-slate-900/30'}`}>
      <div className="flex items-start gap-2">
        <Icono className={`h-4 w-4 mt-0.5 ${encontrada ? 'text-emerald-400' : 'text-slate-600'}`} />
        <div>
          <p className="text-xs font-black text-slate-200">{titulo}</p>
          <p className="text-[10px] text-slate-500">{responsable}</p>
        </div>
      </div>
      {encontrada ? children : <p className="text-xs text-slate-500">{sinDato}</p>}
    </div>
  )
}

// Panel con lo que dicen las fuentes oficiales publicas sobre la entidad elegida.
export default function EvidenciasOficiales({ datos, admin = false, onActualizada }) {
  const [mensaje, setMensaje] = useState('')
  const [enviando, setEnviando] = useState(false)
  if (!datos) return null
  const { furag, ita, datos_abiertos: abiertos } = datos.fuentes || {}
  const historial = Object.entries(furag?.detalle?.historial || {}).sort(([a], [b]) => a.localeCompare(b))

  const actualizar = async () => {
    setEnviando(true)
    setMensaje('')
    try {
      const { data } = await fuentesApi.sincronizar()
      setMensaje(data?.mensaje || 'Actualización iniciada.')
      onActualizada && onActualizada()
    } catch (e) {
      setMensaje(e?.response?.data?.detail || 'No se pudo iniciar la actualización.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <GlassCard className="p-6 border-slate-700/50 space-y-5" data-testid="evidencias-oficiales">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-emerald-500/10 rounded-lg"><FileCheck2 className="h-5 w-5 text-emerald-400" /></div>
          <div>
            <h3 className="text-sm font-black text-white uppercase tracking-widest">Evidencias oficiales</h3>
            <p className="text-xs text-slate-400 max-w-2xl">
              Lo que publican fuentes oficiales sobre esta entidad. La plataforma las consulta sola cada día;
              cada dato trae el enlace al registro original para verificarlo.
            </p>
            <p className="text-[10px] text-slate-500 mt-1">Última actualización: {fecha(datos.ultima_actualizacion)}</p>
          </div>
        </div>
        {admin && (
          <button onClick={actualizar} disabled={enviando}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 text-xs font-black uppercase tracking-widest hover:bg-emerald-500/20 disabled:opacity-50">
            <RefreshCw className={`h-3.5 w-3.5 ${enviando ? 'animate-spin' : ''}`} /> Actualizar ahora
          </button>
        )}
      </div>
      {mensaje && <p role="status" className="text-xs text-emerald-300">{mensaje}</p>}

      {!datos.con_alguna_evidencia && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-200">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          Esta entidad no aparece en el FURAG, en el ITA ni en datos.gov.co, así que no tiene evidencia oficial.
          Su evaluación se basa solo en lo registrado en la plataforma.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Tarjeta icono={Landmark} titulo="FURAG · Gobierno Digital" responsable="Función Pública" encontrada={furag?.encontrada}
                 sinDato="La entidad no aparece en la última medición del FURAG.">
          <p className="text-3xl font-black text-white">{numero(furag?.puntaje)}<span className="text-sm text-slate-500"> /100</span></p>
          <p className="text-[11px] text-slate-400">
            Vigencia {furag?.vigencia} · promedio de su grupo: {numero(furag?.detalle?.indices?.POL07?.promedio_grupo)}
          </p>
          {historial.length > 1 && (
            <p className="text-[11px] text-slate-400">Historial: {historial.map(([v, p]) => `${v}: ${numero(p)}`).join(' · ')}</p>
          )}
          <p className="text-[11px] text-slate-400">
            Servicios ciudadanos digitales: <b className="text-slate-200">{numero(furag?.detalle?.indices?.I15?.puntaje)}</b>
          </p>
          <Enlace href={furag?.url_verificacion}>Ver registro oficial</Enlace>
        </Tarjeta>

        <Tarjeta icono={ShieldCheck} titulo="ITA · Portal de transparencia" responsable="Procuraduría General de la Nación"
                 encontrada={ita?.encontrada} sinDato="La entidad no aparece en la última medición del ITA.">
          <p className="text-3xl font-black text-white">{numero(ita?.puntaje)}<span className="text-sm text-slate-500"> /100</span></p>
          <p className="text-[11px] text-slate-400">
            Periodo {ita?.vigencia} · {ita?.detalle?.auditoria != null ? 'auditado por la Procuraduría' : 'autodiagnóstico reportado a la Procuraduría'}
          </p>
          <p className="text-[11px] text-slate-400">Mide la sección «Transparencia y acceso a la información» de su sitio web (Ley 1712 de 2014).</p>
          <Enlace href={ita?.url_verificacion}>Ver registro oficial</Enlace>
        </Tarjeta>

        <Tarjeta icono={Database} titulo="Datos abiertos" responsable="datos.gov.co" encontrada={abiertos?.encontrada}
                 sinDato="No se encontraron conjuntos de datos publicados a nombre de la entidad.">
          <p className="text-3xl font-black text-white">{numero(abiertos?.detalle?.total)}<span className="text-sm text-slate-500"> datasets</span></p>
          <p className="text-[11px] text-slate-400">
            {numero(abiertos?.detalle?.actualizados_12_meses)} actualizados en los últimos 12 meses
          </p>
          <ul className="space-y-1">
            {(abiertos?.detalle?.mas_recientes || []).slice(0, 3).map((c) => (
              <li key={c.url} className="text-[11px] text-slate-300 truncate">
                <Enlace href={c.url}>{c.nombre}</Enlace> <span className="text-slate-500">({c.actualizado})</span>
              </li>
            ))}
          </ul>
          <Enlace href={abiertos?.url_verificacion}>Ver todos en datos.gov.co</Enlace>
        </Tarjeta>
      </div>

      <p className="text-[10px] text-slate-500 leading-relaxed">
        Estas fuentes no reemplazan el autodiagnóstico del Modelo de Madurez de Interoperabilidad de MinTIC ni el registro de
        X-Road de la Agencia Nacional Digital: esos datos no son públicos y se solicitan por derecho de petición.
      </p>
    </GlassCard>
  )
}

// Sello de un criterio: con qué fuente oficial se respalda, o por qué no hay.
export function SelloCriterio({ criterio }) {
  if (!criterio) return <span className="text-[10px] text-slate-600">—</span>
  if (!criterio.con_evidencia) {
    return (
      <div className="space-y-1">
        <span className="inline-flex px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-widest border border-slate-700 text-slate-400">
          Sin evidencia oficial
        </span>
        <p className="text-[10px] text-slate-500">{criterio.nota}</p>
      </div>
    )
  }
  return (
    <div className="space-y-1">
      <span className="inline-flex px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-widest border border-emerald-500/40 text-emerald-300 bg-emerald-500/10">
        Con evidencia oficial
      </span>
      {criterio.respaldos.map((r) => (
        <p key={`${r.fuente}-${r.indicador}`} className="text-[10px] text-slate-400">
          <a href={r.url} target="_blank" rel="noopener noreferrer" className="hover:text-blue-300 hover:underline">
            {r.fuente} · {r.indicador}: <b className="text-slate-200">{numero(r.valor)}{r.unidad}</b>
          </a>
        </p>
      ))}
      <p className="text-[10px] text-slate-600">Dominio MinTIC: {criterio.dominio}</p>
    </div>
  )
}
