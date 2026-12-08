import { useEffect, useRef, useState } from 'react'

/**
 * Tarjeta base. Con `revela` aparece al entrar en pantalla en lugar de hacerlo
 * al cargar la página, de modo que lo que está más abajo se anima cuando se ve.
 */
export default function GlassCard({ children, className = '', style, revela = false, ...resto }) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(!revela)

  useEffect(() => {
    if (!revela) return undefined
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true)
      return undefined
    }
    const obs = new IntersectionObserver(
      ([entrada]) => {
        if (entrada.isIntersecting) {
          setVisible(true)
          obs.disconnect()
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [revela])

  const clases = revela ? `gs-revela ${visible ? 'gs-visible' : ''}` : ''
  return (
    <div ref={ref} className={`glass-card rounded-2xl ${clases} ${className}`} style={style} {...resto}>
      {children}
    </div>
  )
}
