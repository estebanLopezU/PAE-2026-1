import { localeActual } from '../../i18n/traductor'
import { useEffect, useRef, useState } from 'react'

const sinMovimiento = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Cifra que cuenta desde su valor anterior hasta el nuevo. */
export default function Contador({ valor = 0, decimales = 0, duracion = 900, sufijo = '' }) {
  const meta = Number(valor) || 0
  const [visible, setVisible] = useState(sinMovimiento() ? meta : 0)
  const desde = useRef(0)

  useEffect(() => {
    if (sinMovimiento() || typeof requestAnimationFrame !== 'function') {
      setVisible(meta)
      desde.current = meta
      return undefined
    }
    const inicio = desde.current
    let cuadro
    let t0
    const paso = (t) => {
      if (t0 === undefined) t0 = t
      const p = Math.min((t - t0) / duracion, 1)
      const suave = 1 - Math.pow(1 - p, 3)
      const actual = inicio + (meta - inicio) * suave
      setVisible(actual)
      desde.current = actual
      if (p < 1) cuadro = requestAnimationFrame(paso)
    }
    cuadro = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(cuadro)
  }, [meta, duracion])

  const texto = visible.toLocaleString(localeActual(), {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  })
  return (
    <span className="tabular-nums" aria-label={`${meta.toLocaleString(localeActual(), { maximumFractionDigits: decimales })}${sufijo}`}>
      {texto}
      {sufijo}
    </span>
  )
}
