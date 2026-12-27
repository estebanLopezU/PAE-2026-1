import { useEffect, useState } from 'react'

// Cada cuánto se pregunta al servidor si hay una versión nueva (además de al volver a la pestaña).
const CADA_MS = 5 * 60 * 1000
const VERSION_ACTUAL = typeof __VERSION_APP__ !== 'undefined' ? __VERSION_APP__ : null

/** Devuelve la versión publicada si es distinta de la que está abierta; si no, null. */
export async function hayVersionNueva(actual = VERSION_ACTUAL, pedir = (u, o) => fetch(u, o)) {
  if (!actual) return null
  try {
    const r = await pedir(`/version.json?t=${Date.now()}`, { cache: 'no-store' })
    if (!r.ok || !(r.headers.get('content-type') || '').includes('json')) return null
    const { version } = await r.json()
    return version && version !== actual ? version : null
  } catch {
    return null
  }
}

/** Aviso tipo «actualización disponible»: la persona decide cuándo recargar. */
export default function AvisoActualizacion({ revisarAlMontar = !import.meta.env.DEV }) {
  const [nueva, setNueva] = useState(null)
  const [descartada, setDescartada] = useState(null)

  useEffect(() => {
    if (!revisarAlMontar) return undefined
    let vivo = true
    const revisar = async () => {
      const v = await hayVersionNueva()
      if (vivo && v) setNueva(v)
    }
    revisar()
    const id = setInterval(revisar, CADA_MS)
    const alVolver = () => { if (document.visibilityState === 'visible') revisar() }
    document.addEventListener('visibilitychange', alVolver)
    return () => {
      vivo = false
      clearInterval(id)
      document.removeEventListener('visibilitychange', alVolver)
    }
  }, [revisarAlMontar])

  if (!nueva || nueva === descartada) return null
  return (
    <div role="status" aria-live="polite" style={{
      position: 'fixed', left: '50%', bottom: 24, transform: 'translateX(-50%)', zIndex: 10000,
      display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', maxWidth: 'calc(100vw - 32px)',
      background: '#0f172a', color: '#f8fafc', border: '1px solid #334155', borderRadius: 12,
      padding: '12px 16px', boxShadow: '0 10px 30px rgba(0,0,0,.45)', fontFamily: 'inherit', fontSize: 14,
    }}>
      <span><strong>Hay una versión nueva de la plataforma.</strong> Actualiza para ver los últimos cambios.</span>
      <button type="button" onClick={() => window.location.reload()} style={{
        background: '#2563eb', color: '#fff', border: 0, borderRadius: 8, padding: '6px 12px',
        fontWeight: 600, cursor: 'pointer',
      }}>Actualizar ahora</button>
      <button type="button" onClick={() => setDescartada(nueva)} style={{
        background: 'transparent', color: '#cbd5e1', border: '1px solid #475569', borderRadius: 8,
        padding: '6px 12px', cursor: 'pointer',
      }}>Más tarde</button>
    </div>
  )
}
