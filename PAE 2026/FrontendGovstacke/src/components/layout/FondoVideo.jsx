import { useEffect, useState } from 'react'
import videoMp4 from '../../assets/fondo-gobernanza.mp4'
import videoWebm from '../../assets/fondo-gobernanza.webm'

/**
 * Video de fondo: una red de actores con flujos de datos. No se carga si la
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
    <div className="pointer-events-none fixed inset-0 z-0" aria-hidden="true">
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
        <source src={videoWebm} type="video/webm" />
      </video>
      {/* Velo para que el texto y las tarjetas se lean sobre el video. */}
      <div className="absolute inset-0 bg-[#09090b]/60" />
    </div>
  )
}
