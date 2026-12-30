import { useEffect, useState } from 'react'
import { BookOpen, CheckCircle2, ExternalLink, HelpCircle, ListChecks, XCircle } from 'lucide-react'
import GlassCard from '../components/common/GlassCard'
import VerificacionOficial from '../components/common/VerificacionOficial'
import { inventarioApi, maturityApi } from '../services/api'
import { CONTEXTO_OFICIAL, ORIGEN_DATOS } from '../constants/fuentes'

const COLOR_ORIGEN = {
  Oficial: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  Público: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
  Calculado: 'border-violet-500/40 bg-violet-500/10 text-violet-300',
  'Por verificar': 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  'De ejemplo': 'border-orange-500/40 bg-orange-500/10 text-orange-300',
}

// Con datos oficiales cargados, la fila del estado X-Road pasa a «Oficial».
function filasConEstado(estado) {
  const x = estado?.xroad
  if (!x?.verificadas) return ORIGEN_DATOS
  return ORIGEN_DATOS.map((d) => (d.dato === 'Estado de vinculación a X-Road'
    ? { ...d, origen: 'Oficial', detalle: `Verificado con la fuente oficial: ${x.verificadas} de ${x.total} entidades. Fuente y fecha en «Verificación con fuentes oficiales».` }
    : d))
}

const MIDE = [
  'La madurez de interoperabilidad estimada de cada entidad, con los criterios y pesos del Modelo de Madurez de MinTIC.',
  'Las evidencias oficiales de cada entidad (FURAG e ITA), con enlace a su registro en datos.gov.co.',
  'Qué le falta a cada entidad para avanzar, según las recomendaciones de MinTIC.',
]

const NO_MIDE = [
  'No prueba si los servicios de cada entidad responden: eso requiere acceso autorizado a X-Road.',
  'El estado de vinculación a X-Road no se ha cruzado aún con la lista oficial de la Agencia Nacional Digital.',
  'La estimación de madurez no reemplaza el autodiagnóstico oficial que cada entidad diligencia ante MinTIC.',
]

const PROXIMOS = [
  'Obtener de la Agencia Nacional Digital la lista oficial de entidades vinculadas a X-Road.',
  'Cruzar esa lista con el catálogo de la plataforma y corregir el estado de cada entidad.',
  'Con autorización, medir qué servicios responden bien, con errores o no responden.',
]

function Lista({ items, icono: Icono, color }) {
  return (
    <ul className="space-y-3">
      {items.map((t) => (
        <li key={t} className="flex items-start gap-3 text-sm leading-relaxed text-slate-300">
          <Icono className={`mt-0.5 h-4 w-4 shrink-0 ${color}`} aria-hidden="true" />
          <span>{t}</span>
        </li>
      ))}
    </ul>
  )
}

export default function Metodologia() {
  const [modelo, setModelo] = useState(null)
  const [error, setError] = useState(false)
  const [estado, setEstado] = useState(null)

  const cargarEstado = () => inventarioApi.estado().then((r) => setEstado(r.data)).catch(() => {})

  useEffect(() => {
    cargarEstado()
  }, [])

  useEffect(() => {
    maturityApi.getMethodology()
      .then((r) => setModelo(r.data))
      .catch(() => setError(true))
  }, [])

  const dominios = modelo ? Object.values(modelo.dominios || {}) : []

  return (
    <div className="space-y-6 pb-10 text-slate-100">
      <GlassCard className="p-8">
        <div className="flex items-center gap-3">
          <BookOpen className="h-7 w-7 text-blue-300" aria-hidden="true" />
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">Metodología y fuentes</h1>
        </div>
        <p className="mt-3 max-w-3xl text-slate-400">
          Qué mide esta plataforma, de dónde sale cada dato y qué falta verificar. Así cualquier persona puede saber cuánto respaldo tiene cada cifra.
        </p>
      </GlassCard>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <GlassCard className="p-6">
          <h2 className="mb-4 text-lg font-bold text-blue-100">Qué mide</h2>
          <Lista items={MIDE} icono={CheckCircle2} color="text-emerald-400" />
        </GlassCard>
        <GlassCard className="p-6">
          <h2 className="mb-4 text-lg font-bold text-blue-100">Qué no mide (todavía)</h2>
          <Lista items={NO_MIDE} icono={XCircle} color="text-amber-400" />
        </GlassCard>
      </div>

      <GlassCard className="p-6">
        <h2 className="mb-1 text-lg font-bold text-blue-100">De dónde sale cada dato</h2>
        <p className="mb-4 text-xs text-slate-400">
          Oficial: publicado por una entidad del Estado. Público: tomado de fuentes abiertas. Calculado: lo estima la plataforma. Por verificar: falta confirmarlo con la fuente oficial. De ejemplo: generado para la demostración, se reemplaza con datos oficiales.
        </p>
        <div className="overflow-x-auto">
          {/* En celular cada fila se apila: dato, respaldo y detalle uno debajo del otro. */}
          <table className="block min-w-full text-sm sm:table">
            <thead className="hidden sm:table-header-group">
              <tr className="border-b border-slate-700/60 text-left text-xs uppercase tracking-wider text-slate-400">
                <th className="py-2 pr-4">Dato</th>
                <th className="py-2 pr-4">Respaldo</th>
                <th className="py-2">Detalle</th>
              </tr>
            </thead>
            <tbody className="block sm:table-row-group">
              {filasConEstado(estado).map((d) => (
                <tr key={d.dato} className="block border-b border-slate-800/60 py-3 align-top sm:table-row sm:py-0">
                  <td className="block pr-4 font-medium text-slate-200 sm:table-cell sm:py-3">{d.dato}</td>
                  <td className="block py-1.5 pr-4 sm:table-cell sm:py-3">
                    <span className={`inline-block whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${COLOR_ORIGEN[d.origen]}`}>{d.origen}</span>
                  </td>
                  <td className="block text-slate-400 sm:table-cell sm:py-3">{d.detalle}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>

      <VerificacionOficial estado={estado} recargar={cargarEstado} />

      <GlassCard className="p-6">
        <h2 className="mb-1 text-lg font-bold text-blue-100">Cómo se estima la madurez</h2>
        <p className="mb-3 text-sm text-slate-300">
          Orden de prioridad: 1) la calificación oficial del MinTIC, cuando existe; 2) una evaluación hecha por una persona (por ejemplo, tras una entrevista); 3) si no hay ninguna, la estimación automática que se describe abajo.
        </p>
        {error && <p role="alert" className="text-sm text-rose-300">No se pudo cargar el modelo de madurez. Intenta de nuevo en un momento.</p>}
        {!modelo && !error && <p className="text-sm text-slate-400">Cargando el modelo…</p>}
        {modelo && (
          <>
            <p className="text-sm text-slate-400">{modelo.referencia}. {modelo.alcance}</p>
            <p className="mt-3 text-sm text-slate-300">
              Puntaje global: promedio simple de los cuatro dominios (0 a 100). Niveles:{' '}
              {Object.entries(modelo.niveles || {}).map(([n, r], i) => (
                <span key={n}>{i ? ' · ' : ''}<strong>Nivel {n}</strong> {r}</span>
              ))}
            </p>
            <div className="mt-5 grid grid-cols-1 gap-4 xl:grid-cols-2">
              {dominios.map((d) => (
                <div key={d.nombre} className="rounded-xl border border-slate-800/60 bg-slate-900/50 p-4">
                  <h3 className="mb-3 font-semibold text-slate-100">{d.nombre}</h3>
                  <ul className="space-y-3">
                    {d.criterios.map((c) => (
                      <li key={c.clave} className="text-sm">
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="font-medium text-slate-200">{c.nombre}</span>
                          <span className="whitespace-nowrap font-mono text-xs text-blue-300">{Math.round(c.peso * 100)} %</span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-400">{c.evidencia}</p>
                        <p className="mt-0.5 font-mono text-[11px] text-slate-500" translate="no">{c.lineamientos.join(' · ')}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </>
        )}
      </GlassCard>

      <GlassCard className="p-6">
        <h2 className="mb-4 text-lg font-bold text-blue-100">Contexto oficial</h2>
        <ul className="space-y-3">
          {CONTEXTO_OFICIAL.map((c) => (
            <li key={c.texto} className="text-sm text-slate-300">
              <strong className="text-white">{c.cifra}</strong> {c.texto}.{' '}
              <a href={c.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-blue-300 hover:text-blue-200">
                {c.fuente} <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </GlassCard>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <GlassCard className="p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-blue-100">
            <ListChecks className="h-5 w-5" aria-hidden="true" /> Próximos pasos para verificar
          </h2>
          <Lista items={PROXIMOS} icono={CheckCircle2} color="text-blue-400" />
        </GlassCard>
        <GlassCard className="p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-blue-100">
            <HelpCircle className="h-5 w-5" aria-hidden="true" /> Cómo citar esta plataforma
          </h2>
          <p className="text-sm leading-relaxed text-slate-300">
            Al usar una cifra, indica si es oficial (con su fuente), una estimación de la plataforma o un dato por verificar, tal como aparece en la tabla de arriba.
          </p>
        </GlassCard>
      </div>
    </div>
  )
}
