import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Download, RefreshCw } from 'lucide-react'
import { dashboardApi } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import { MARCO_NORMATIVO } from '../constants/marcoNormativo'
import { localeActual } from '../i18n/traductor'

const GRUPO = { definitivo: 'Definitivos', expectante: 'Expectantes', latente: 'Latentes', no_relevante: 'Sin valorar / no relevantes' }
const NIVEL = { critical: 'Urgente', warning: 'Atención', info: 'Seguimiento' }
const SEMAFORO = { rojo: 'Alto', ambar: 'Medio', verde: 'Bajo' }

function Seccion({ n, titulo, children }) {
  return (
    <section className="inf-seccion">
      <h2><span>{n}</span>{titulo}</h2>
      {children}
    </section>
  )
}

export default function InformeEjecutivo() {
  const { user } = useAuth()
  const [datos, setDatos] = useState(null)
  const [intel, setIntel] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    document.title = 'Informe ejecutivo · GOVStake 360'
    Promise.all([dashboardApi.get(), dashboardApi.inteligencia()])
      .then(([d, i]) => { setDatos(d.data); setIntel(i.data) })
      .catch(() => setError('No se pudo generar el informe. Intenta de nuevo.'))
    return () => { document.title = 'GOVStake 360' }
  }, [])

  const hoy = new Date()
  const fecha = hoy.toLocaleDateString(localeActual(), { day: 'numeric', month: 'long', year: 'numeric' })

  if (error) return <div className="informe"><p>{error}</p><Link to="/dashboard">Volver al tablero</Link></div>
  if (!datos || !intel) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-3 bg-white text-zinc-600">
        <RefreshCw className="h-5 w-5 animate-spin" /> Preparando el informe…
      </div>
    )
  }

  const t = intel.tendencias
  const mitchell = datos.mitchell_resumen || {}
  const totalM = Object.values(mitchell).reduce((a, b) => a + b, 0) || 1

  return (
    <div className="informe-fondo">
      <div className="informe-barra no-imprimir">
        <Link to="/dashboard" className="informe-boton"><ArrowLeft className="h-4 w-4" /> Volver al tablero</Link>
        <button type="button" onClick={() => window.print()} className="informe-boton informe-boton-principal">
          <Download className="h-4 w-4" /> Descargar PDF
        </button>
        <p>En el diálogo de impresión elige «Guardar como PDF».</p>
      </div>

      <article className="informe">
        <header className="inf-portada">
          <div>
            <p className="inf-marca">GOVSTAKE 360</p>
            <h1>Informe ejecutivo de gestión de grupos de interés</h1>
            <p className="inf-sub">Situación de los actores, riesgos y acciones prioritarias</p>
          </div>
          <dl>
            <div><dt>Fecha</dt><dd>{fecha}</dd></div>
            <div><dt>Generado por</dt><dd>{user?.name || user?.email || 'Usuario de la plataforma'}</dd></div>
          </dl>
        </header>

        <Seccion n="1" titulo="Resumen">
          <ul className="inf-lista">{intel.resumen.map((f, i) => <li key={i}>{f}</li>)}</ul>
        </Seccion>

        <Seccion n="2" titulo="Indicadores clave">
          <div className="inf-kpis">
            {[
              ['Actores registrados', datos.total_actores],
              ['Pendientes de valorar', datos.pendientes_evaluacion],
              ['Índice de relacionamiento', datos.indice_calidad_relacionamiento],
              ['Compromisos pendientes', `${datos.compromisos_pendientes} de ${datos.compromisos_total}`],
              ['Alertas sin leer', `${datos.alertas_no_leidas} (${datos.alertas_criticas} críticas)`],
              ['Interacciones registradas', datos.total_relacionamientos],
            ].map(([k, v]) => <div key={k}><p>{k}</p><strong>{v}</strong></div>)}
          </div>
          <table className="inf-tabla">
            <caption>Movimiento de los últimos 30 días frente a los 30 anteriores</caption>
            <thead><tr><th>Indicador</th><th>Últimos 30 días</th><th>30 días previos</th><th>Variación</th></tr></thead>
            <tbody>
              {[['Interacciones', t.interacciones], ['Valoraciones', t.valoraciones], ['Compromisos nuevos', t.compromisos], ['Alertas generadas', t.alertas]].map(([k, d]) => (
                <tr key={k}><td>{k}</td><td>{d.actual}</td><td>{d.previo}</td><td>{d.variacion === null ? '—' : `${d.variacion > 0 ? '+' : ''}${d.variacion} %`}</td></tr>
              ))}
            </tbody>
          </table>
        </Seccion>

        <Seccion n="3" titulo="Clasificación de Mitchell">
          <div className="inf-barra" aria-hidden="true">
            {['definitivo', 'expectante', 'latente', 'no_relevante'].map((g) => (
              <span key={g} className={`inf-g-${g}`} style={{ width: `${((mitchell[g] || 0) / totalM) * 100}%` }} />
            ))}
          </div>
          <table className="inf-tabla">
            <thead><tr><th>Grupo</th><th>Actores</th><th>Participación</th></tr></thead>
            <tbody>
              {['definitivo', 'expectante', 'latente', 'no_relevante'].map((g) => (
                <tr key={g}><td>{GRUPO[g]}</td><td>{mitchell[g] || 0}</td><td>{Math.round(((mitchell[g] || 0) / totalM) * 100)} %</td></tr>
              ))}
            </tbody>
          </table>
        </Seccion>

        <Seccion n="4" titulo="Acciones prioritarias">
          {intel.acciones.length === 0 ? <p>No hay acciones pendientes.</p> : (
            <table className="inf-tabla">
              <thead><tr><th>Prioridad</th><th>Acción</th><th>Detalle</th></tr></thead>
              <tbody>
                {intel.acciones.map((a) => (
                  <tr key={a.id}><td><span className={`inf-nivel inf-${a.nivel}`}>{NIVEL[a.nivel]}</span></td><td>{a.titulo}</td><td>{a.detalle}</td></tr>
                ))}
              </tbody>
            </table>
          )}
        </Seccion>

        <Seccion n="5" titulo="Semáforo de riesgo">
          <p className="inf-nota">Riesgo alto: {intel.riesgo.conteo.rojo} · medio: {intel.riesgo.conteo.ambar} · bajo: {intel.riesgo.conteo.verde}. Combina conflicto (35 %), urgencia (25 %), compromisos vencidos (20 %) y tiempo sin contacto (20 %).</p>
          {intel.riesgo.items.length > 0 && (
            <table className="inf-tabla">
              <thead><tr><th>Actor</th><th>Puntaje</th><th>Nivel</th><th>Días sin contacto</th></tr></thead>
              <tbody>
                {intel.riesgo.items.map((r) => (
                  <tr key={r.actor_id}><td>{r.nombre}</td><td>{r.puntaje}</td><td>{SEMAFORO[r.semaforo]}</td><td>{r.factores.dias_sin_contacto ?? 'Sin contacto'}</td></tr>
                ))}
              </tbody>
            </table>
          )}
        </Seccion>

        <Seccion n="6" titulo="Voz ciudadana">
          <p>
            {intel.voz_ciudadana.piloto_activo ? 'La prueba piloto de evaluación ciudadana está abierta. ' : 'La prueba piloto de evaluación ciudadana está en preparación. '}
            Valoraciones recibidas: {intel.voz_ciudadana.total_evaluaciones}. Se compara una entidad cuando reúne al menos {intel.voz_ciudadana.muestra_minima} valoraciones.
          </p>
        </Seccion>

        {intel.anomalias.length > 0 && (
          <Seccion n="7" titulo="Señales inusuales">
            <ul className="inf-lista">{intel.anomalias.map((a, i) => <li key={i}><b>{a.nombre}:</b> {a.detalle}</li>)}</ul>
          </Seccion>
        )}

        <Seccion n={intel.anomalias.length > 0 ? '8' : '7'} titulo="Marco normativo y protección de datos">
          <table className="inf-tabla">
            <thead><tr><th>Norma</th><th>Qué exige</th><th>Cómo lo cumple la plataforma</th></tr></thead>
            <tbody>
              {MARCO_NORMATIVO.map((n) => (
                <tr key={n.norma}><td><b>{n.norma}</b><br />{n.tema}</td><td>{n.exige}</td><td>{n.aplica}</td></tr>
              ))}
            </tbody>
          </table>
          <p className="inf-nota">Este informe es de uso interno: no contiene datos personales de contacto y no debe publicarse sin autorización. Referencia informativa; no reemplaza la asesoría jurídica de cada entidad.</p>
        </Seccion>

        <footer className="inf-pie">
          GOVStake 360 · Sistema de gestión de grupos de interés públicos · Informe generado el {hoy.toLocaleString(localeActual())}. Las cifras provienen de los registros de la plataforma; las entidades sin valorar no reciben puntaje.
        </footer>
      </article>
    </div>
  )
}
