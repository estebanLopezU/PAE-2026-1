import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, ChevronUp, HelpCircle, PlayCircle, Search, X } from 'lucide-react'
import { GUIAS, guiaDe } from '../../constants/guias'
import { tr } from '../../i18n/traductor'
import useIdioma from '../../i18n/useIdioma'
import { formatoTiempo, textoPlano, trozos } from '../../services/preguntas'

/**
 * Botón «¿Preguntas?» y su panel: las preguntas a fondo de cada sección (de
 * dónde sale cada dato, quién lo califica, cómo se calcula), cada una con su
 * respuesta escrita y el tramo del video tutorial que la explica.
 *
 * Las preguntas y sus tiempos salen de public/tutoriales/preguntas.json, que
 * genera el grabador de tutoriales al grabar cada video.
 */
export default function PreguntasPanel({ pathname }) {
  const [abierto, setAbierto] = useState(false)
  const [datos, setDatos] = useState(null)
  const idioma = useIdioma()
  const [error, setError] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  const [abierta, setAbierta] = useState(null)
  const [video, setVideo] = useState(null)

  useEffect(() => {
    if (!abierto || datos) return
    fetch('/tutoriales/preguntas.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.statusText))))
      .then(setDatos)
      .catch(() => setError(true))
  }, [abierto, datos])

  useEffect(() => {
    if (!abierto) return undefined
    const alTeclear = (e) => { if (e.key === 'Escape') setAbierto(false) }
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [abierto])

  const actual = guiaDe(pathname)
  const grupos = useMemo(() => {
    if (!datos) return []
    const filtro = busqueda.trim().toLowerCase()
    const lista = Object.values(GUIAS)
      .filter((g, i, todas) => todas.findIndex((o) => o.video === g.video) === i)
      .map((g) => ({
        guia: g,
        preguntas: (datos[g.video] || [])
          .map((p) => ({ ...p, pregunta: tr(p.pregunta), puntos: p.puntos.map((x) => tr(x)) }))
          .filter((p) =>
          !filtro || `${p.pregunta} ${p.puntos.map(textoPlano).join(' ')}`.toLowerCase().includes(filtro)),
      }))
      .filter((g) => g.preguntas.length)
    lista.sort((a, b) => (b.guia.video === actual?.video) - (a.guia.video === actual?.video))
    return lista
  }, [datos, busqueda, actual, idioma])

  const alternar = (clave) => {
    setAbierta(abierta === clave ? null : clave)
    setVideo(null)
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="xr-preguntas-boton no-imprimir fixed bottom-24 right-6 z-40 flex items-center gap-2 rounded-full border border-blue-500/40 bg-blue-600 p-3 sm:px-4 sm:py-2 text-sm font-bold text-white shadow-lg shadow-black/40 transition hover:bg-blue-500"
        aria-haspopup="dialog"
      >
        <HelpCircle className="h-5 w-5 sm:h-4 sm:w-4" aria-hidden="true" />
        {/* En celular solo el ícono, para no tapar el contenido. */}
        <span className="sr-only sm:not-sr-only">¿Preguntas?</span>
      </button>

      {abierto && (
        <div className="fixed inset-0 flex justify-end" style={{ zIndex: 2147483100 }} role="dialog" aria-modal="true" aria-label="Preguntas a fondo">
          <button type="button" className="absolute inset-0 bg-black/60" aria-label="Cerrar preguntas" onClick={() => setAbierto(false)} />
          <div className="xr-preguntas relative flex h-full w-full max-w-xl flex-col border-l border-slate-700 bg-slate-900 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-700 px-5 py-4">
              <div>
                <p className="flex items-center gap-2 text-base font-bold text-white">
                  <HelpCircle className="h-5 w-5 text-blue-400" aria-hidden="true" />
                  Preguntas a fondo
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  De dónde sale cada dato, quién lo califica y cómo se calcula. Cada respuesta trae su explicación en video.
                </p>
              </div>
              <button type="button" onClick={() => setAbierto(false)} className="rounded-lg p-1 text-slate-400 hover:text-white" aria-label="Cerrar">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="border-b border-slate-700 px-5 py-3">
              <label className="flex items-center gap-2 rounded-xl border border-slate-700 bg-white/5 px-3 py-2">
                <Search className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <input
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar: alertas, semáforo, quién califica…"
                  aria-label="Buscar en las preguntas"
                  className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
                />
              </label>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
              {error && <p className="text-sm text-red-300">No se pudieron cargar las preguntas. Intenta de nuevo más tarde.</p>}
              {!datos && !error && <p className="text-sm text-slate-400">Cargando preguntas…</p>}
              {datos && !grupos.length && <p className="text-sm text-slate-400">Ninguna pregunta coincide con «{busqueda}».</p>}
              {grupos.map(({ guia, preguntas }) => (
                <section key={guia.video} aria-label={`Preguntas de ${guia.titulo}`}>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-widest text-blue-400">
                    {guia.titulo}{guia.video === actual?.video ? ' · esta sección' : ''}
                  </h3>
                  <ul className="space-y-2">
                    {preguntas.map((p, i) => {
                      const clave = `${guia.video}-${i}`
                      const ver = abierta === clave
                      return (
                        <li key={clave} className="rounded-xl border border-slate-700 bg-white/5">
                          <button
                            type="button"
                            aria-expanded={ver}
                            onClick={() => alternar(clave)}
                            className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left text-sm font-semibold text-white"
                          >
                            <span>{p.pregunta}</span>
                            {ver ? <ChevronUp className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" /> : <ChevronDown className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />}
                          </button>
                          {ver && (
                            <div className="space-y-3 border-t border-slate-700 px-4 pb-4 pt-3">
                              <ul className="space-y-1.5 text-sm text-slate-200">
                                {p.puntos.map((punto, j) => (
                                  <li key={j} className={punto.startsWith('=') ? 'rounded-lg bg-black/40 px-3 py-2 font-mono text-xs text-amber-300' : 'flex gap-2'}>
                                    {!punto.startsWith('=') && <span className="text-blue-400" aria-hidden="true">•</span>}
                                    <span>
                                      {trozos(punto.replace(/^=\s*/, '')).map((t, k) => (t.fuerte ? <strong key={k} className="text-amber-300">{t.texto}</strong> : <span key={k}>{t.texto}</span>))}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                              {video === clave ? (
                                <TramoVideo src={`/tutoriales/${guia.video}.mp4`} inicio={p.inicio} fin={p.fin} titulo={p.pregunta} onCerrar={() => setVideo(null)} />
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setVideo(clave)}
                                  className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 px-3 py-1.5 text-xs font-bold text-white"
                                >
                                  <PlayCircle className="h-4 w-4" aria-hidden="true" />
                                  Ver la respuesta en video ({formatoTiempo(p.fin - p.inicio)})
                                </button>
                              )}
                            </div>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </section>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

/** Reproduce solo el tramo [inicio, fin] del video tutorial. */
function TramoVideo({ src, inicio, fin, titulo, onCerrar }) {
  const ref = useRef(null)
  const detenido = useRef(false)

  useEffect(() => {
    const v = ref.current
    if (!v) return undefined
    detenido.current = false
    const ir = () => {
      v.currentTime = inicio
      v.play().catch(() => { /* el navegador pide un clic para reproducir con sonido */ })
    }
    if (v.readyState >= 1) ir()
    else v.addEventListener('loadedmetadata', ir, { once: true })
    return () => v.removeEventListener('loadedmetadata', ir)
  }, [src, inicio])

  const alAvanzar = () => {
    const v = ref.current
    if (v && !detenido.current && v.currentTime >= fin) {
      detenido.current = true
      v.pause()
    }
  }

  return (
    <div className="overflow-hidden rounded-xl border border-blue-500/40 bg-black">
      <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs text-slate-300">
        <span>Respuesta en video · {formatoTiempo(inicio)} a {formatoTiempo(fin)}</span>
        <button type="button" onClick={onCerrar} aria-label="Cerrar video" className="text-slate-400 hover:text-white">
          <X className="h-4 w-4" />
        </button>
      </div>
      <video ref={ref} src={`${src}#t=${inicio},${fin}`} controls preload="metadata" onTimeUpdate={alAvanzar} aria-label={`Respuesta en video: ${titulo}`} className="aspect-video w-full" />
    </div>
  )
}
