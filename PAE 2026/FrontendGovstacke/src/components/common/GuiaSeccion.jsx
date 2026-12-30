import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2, ChevronDown, ChevronUp, HelpCircle, ListChecks, Lock, Layers, PlayCircle, Shield, User, X } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { guiaDe } from '../../constants/guias'

const CLAVE = (ruta) => `govstake_guia_vista:${ruta}`

/**
 * «¿Cómo funciona esta sección?» al entrar a cada página. La primera vez se
 * muestra abierta; con «Entendido» queda plegada (se recuerda en el navegador)
 * y se puede volver a abrir cuando se quiera.
 */
export default function GuiaSeccion({ pathname }) {
  const guia = guiaDe(pathname)
  const { user } = useAuth()
  const ruta = (pathname || '').replace(/\/+$/, '')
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
  }
  const esAdmin = user?.role === 'admin'
  const idCuerpo = `guia-${ruta.replace(/\W/g, '')}`

  return (
    <section aria-label={`Cómo funciona ${guia.titulo}`} className="gs-guia no-imprimir mb-6 rounded-2xl border border-[#38bdf8]/30 bg-[#38bdf8]/[0.06]">
      <button
        type="button"
        aria-expanded={abierta}
        aria-controls={idCuerpo}
        onClick={() => (abierta ? cerrar() : setAbierta(true))}
        className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left"
      >
        <span className="flex items-center gap-2 text-sm font-bold text-white">
          <HelpCircle className="h-4 w-4 text-[#38bdf8]" aria-hidden="true" />
          {`¿Cómo funciona «${guia.titulo}»?`}
          {!abierta && <span className="hidden font-normal text-[#a1a1aa] sm:inline">— ver la guía{guia.video ? ' y el video tutorial' : ''}</span>}
        </span>
        {abierta ? <ChevronUp className="h-4 w-4 text-[#a1a1aa]" /> : <ChevronDown className="h-4 w-4 text-[#a1a1aa]" />}
      </button>

      {abierta && (
        <div id={idCuerpo} className="space-y-4 border-t border-[#38bdf8]/20 px-5 pb-5 pt-4 text-sm">
          <p className="text-[#e4e4e7]">{guia.que}</p>

          {guia.video && (
            verVideo ? (
              <div className="overflow-hidden rounded-xl border border-[#38bdf8]/40 bg-black">
                <div className="flex items-center justify-between px-3 py-2 text-xs text-[#d4d4d8]">
                  <span>Video tutorial: explicación paso a paso de «{guia.titulo}»</span>
                  <button type="button" onClick={() => setVerVideo(false)} aria-label="Cerrar video" className="text-[#a1a1aa] hover:text-white">
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <video
                  src={`/tutoriales/${guia.video}.mp4`}
                  controls
                  autoPlay
                  preload="metadata"
                  className="aspect-video w-full"
                  aria-label={`Video tutorial de ${guia.titulo}`}
                >
                  Tu navegador no puede reproducir el video.
                </video>
              </div>
            ) : (
              <button type="button" onClick={() => setVerVideo(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#ef4444] to-[#f97316] px-4 py-2 text-sm font-bold text-white">
                <PlayCircle className="h-4 w-4" aria-hidden="true" /> Ver video tutorial
              </button>
            )
          )}

          <div className="grid gap-4 lg:grid-cols-2">
            <div>
              <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#93c5fd]">
                <Layers className="h-3.5 w-3.5" aria-hidden="true" /> Con qué se arma
              </h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-[#d4d4d8]">
                {guia.conforma.map((t) => <li key={t}>{t}</li>)}
              </ul>
            </div>
            <div className="space-y-4">
              <div className="rounded-xl border border-[#f97316]/30 bg-[#f97316]/[0.07] p-3">
                <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#fdba74]">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" /> Qué se necesita antes
                </h3>
                <p className="mt-1 text-[#d4d4d8]">{guia.antes}</p>
              </div>
              <div>
                <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#93c5fd]">
                  <ListChecks className="h-3.5 w-3.5" aria-hidden="true" /> Cómo se usa
                </h3>
                <ol className="mt-2 list-decimal space-y-1 pl-5 text-[#d4d4d8]">
                  {guia.pasos.map((t) => <li key={t}>{t}</li>)}
                </ol>
              </div>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <p className={`flex gap-2 rounded-xl border p-3 ${!esAdmin ? 'border-[#38bdf8]/50' : 'border-[#3f3f46]'} text-[#d4d4d8]`}>
              <User className="mt-0.5 h-4 w-4 shrink-0 text-[#93c5fd]" aria-hidden="true" />
              <span><strong className="text-white">Usuario{!esAdmin ? ' (tú)' : ''}:</strong> {guia.usuario}</span>
            </p>
            <p className={`flex gap-2 rounded-xl border p-3 ${esAdmin ? 'border-[#38bdf8]/50' : 'border-[#3f3f46]'} text-[#d4d4d8]`}>
              <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[#93c5fd]" aria-hidden="true" />
              <span><strong className="text-white">Administrador{esAdmin ? ' (tú)' : ''}:</strong> {guia.admin}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            {guia.siguiente ? (
              <Link to={guia.siguiente.ruta} className="inline-flex items-center gap-1 text-sm font-bold text-[#93c5fd] underline">
                Siguiente paso: {guia.siguiente.texto} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : <span />}
            <button type="button" onClick={cerrar} className="inline-flex items-center gap-1 rounded-lg border border-[#38bdf8]/50 px-3 py-1.5 text-xs font-bold text-white hover:bg-[#38bdf8]/10">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Entendido, plegar guía
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
