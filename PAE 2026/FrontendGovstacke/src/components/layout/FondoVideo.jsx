import { useEffect, useState } from 'react'
import videoMp4 from '../../assets/fondo-colombia.mp4'

/**
 * Video de fondo: tomas aéreas de Colombia (carretera en los Andes, el Quindío y
 * Bogotá con sus cerros), de Pexels, con licencia libre. No se carga si la
 * persona pidió menos movimiento o ahorro de datos; en ese caso queda el fondo
 * estático de la plataforma.
 */
export default function FondoVideo() {
  const [permitido, setPermitido] = useState(false)
  const [listo, setListo] = useState(false)

  useEffect(() => {
    const quieto = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const ahorro = navigator.connection?.saveData
    setPermitido(!quieto && !ahorro)
  }, [])

  if (!permitido) return null

  return (
    <div className="gs-video pointer-events-none fixed inset-0 z-0" aria-hidden="true">
      <video
        className={`h-full w-full object-cover transition-opacity duration-1000 ${listo ? 'opacity-100' : 'opacity-0'}`}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        tabIndex={-1}
        onCanPlay={() => setListo(true)}
      >
        <source src={videoMp4} type="video/mp4" />
      </video>
      {/* Velo para que el texto y las tarjetas se lean sobre el video. */}
      <div className="gs-video-velo absolute inset-0 bg-gradient-to-br from-[#09090b]/80 via-[#09090b]/65 to-[#1a0505]/70" />
    </div>
  )
}
