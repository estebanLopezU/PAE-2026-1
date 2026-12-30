import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2, ChevronDown, ChevronUp, HelpCircle, Layers, ListChecks, Lock, PlayCircle, Shield, User, X } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { guiaDe } from '../../constants/guias'

const CLAVE = (ruta) => `xroad_guia_vista:${ruta}`

/**
 * «¿Cómo funciona esta sección?» al entrar a cada página, con su video
 * tutorial. La primera vez se muestra abierta; con «Entendido» queda plegada
 * (se recuerda en el navegador) y se puede volver a abrir.
 */
export default function GuiaSeccion({ pathname }) {
  const guia = guiaDe(pathname)
  const { isAdmin } = useAuth()
  const ruta = (pathname || '').replace(/(.)\/+$/, '$1') || '/'
  const [abierta, setAbierta] = useState(() => {
    // En celular arranca plegada: abierta ocuparía toda la pantalla antes del contenido.
    if (typeof window !== 'undefined' && window.matchMedia?.('(max-width: 767px)').matches) return false
    try { return !localStorage.getItem(CLAVE(ruta)) } catch { return true }
  })
  const [verVideo, setVerVideo] = useState(false)
  if (!guia) return null

  const cerrar = () => {
    try { localStorage.setItem(CLAVE(ruta), '1') } catch { /* sin almacenamiento */ }
    setAbierta(false)
    setVerVideo(false)
  }
  const esAdmin = isAdmin()
  const idCuerpo = `guia-${ruta.replace(/\W/g, '') || 'inicio'}`

  return (
    <section aria-label={`Cómo funciona ${guia.titulo}`} className="xr-guia mb-6 rounded-2xl border border-blue-500/30 bg-blue-500/[0.06]">
      <button
        type="button"
        aria-expanded={abierta}
        aria-controls={idCuerpo}
        onClick={() => (abierta ? cerrar() : setAbierta(true))}
        className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left"
      >
        <span className="flex items-center gap-2 text-sm font-bold text-white">
          <HelpCircle className="h-4 w-4 text-blue-400" aria-hidden="true" />
          {`¿Cómo funciona «${guia.titulo}»?`}
          {!abierta && <span className="hidden font-normal text-slate-400 sm:inline">— ver la guía y el video tutorial</span>}
        </span>
        {abierta ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
      </button>

      {abierta && (
        <div id={idCuerpo} className="space-y-4 border-t border-blue-500/20 px-5 pb-5 pt-4 text-sm">
          <p className="text-slate-200">{guia.que}</p>

          {guia.video && (verVideo ? (
            <div className="overflow-hidden rounded-xl border border-blue-500/40 bg-black">
              <div className="flex items-center justify-between px-3 py-2 text-xs text-slate-300">
                <span>Video tutorial: explicación paso a paso de «{guia.titulo}»</span>
                <button type="button" onClick={() => setVerVideo(false)} aria-label="Cerrar video" className="text-slate-400 hover:text-white">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <video src={`/tutoriales/${guia.video}.mp4`} controls autoPlay preload="metadata" className="aspect-video w-full"
                aria-label={`Video tutorial de ${guia.titulo}`}>
                Tu navegador no puede reproducir el video.
              </video>
            </div>
          ) : (
            <button type="button" onClick={() => setVerVideo(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-500">
              <PlayCircle className="h-4 w-4" aria-hidden="true" /> Ver video tutorial
            </button>
          ))}

          <div className="grid gap-4 lg:grid-cols-2">
            <div>
              <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-300">
                <Layers className="h-3.5 w-3.5" aria-hidden="true" /> Con qué se arma
              </h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-300">
                {guia.conforma.map((t) => <li key={t}>{t}</li>)}
              </ul>
            </div>
            <div className="space-y-4">
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/[0.07] p-3">
                <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" /> Qué se necesita antes
                </h3>
                <p className="mt-1 text-slate-300">{guia.antes}</p>
              </div>
              <div>
                <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-300">
                  <ListChecks className="h-3.5 w-3.5" aria-hidden="true" /> Cómo se usa
                </h3>
                <ol className="mt-2 list-decimal space-y-1 pl-5 text-slate-300">
                  {guia.pasos.map((t) => <li key={t}>{t}</li>)}
                </ol>
              </div>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <p className={`flex gap-2 rounded-xl border p-3 text-slate-300 ${!esAdmin ? 'border-blue-500/50' : 'border-slate-700'}`}>
              <User className="mt-0.5 h-4 w-4 shrink-0 text-blue-300" aria-hidden="true" />
              <span><strong className="text-white">Usuario{!esAdmin ? ' (tú)' : ''}:</strong> {guia.usuario}</span>
            </p>
            <p className={`flex gap-2 rounded-xl border p-3 text-slate-300 ${esAdmin ? 'border-blue-500/50' : 'border-slate-700'}`}>
              <Shield className="mt-0.5 h-4 w-4 shrink-0 text-blue-300" aria-hidden="true" />
              <span><strong className="text-white">Administrador{esAdmin ? ' (tú)' : ''}:</strong> {guia.admin}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            {guia.siguiente ? (
              <Link to={guia.siguiente.ruta} className="inline-flex items-center gap-1 text-sm font-bold text-blue-300 underline">
                Siguiente paso: {guia.siguiente.texto} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : <span />}
            <button type="button" onClick={cerrar} className="inline-flex items-center gap-1 rounded-lg border border-blue-500/50 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-500/10">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Entendido, plegar guía
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
