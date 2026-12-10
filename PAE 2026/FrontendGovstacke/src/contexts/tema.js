import { useEffect, useState } from 'react'

const CLAVE = 'govstake_tema'

export function temaGuardado() {
  try {
    return localStorage.getItem(CLAVE) === 'claro' ? 'claro' : 'oscuro'
  } catch {
    return 'oscuro'
  }
}

export function aplicarTema(tema) {
  document.documentElement.classList.toggle('tema-claro', tema === 'claro')
  document.documentElement.style.colorScheme = tema === 'claro' ? 'light' : 'dark'
}

/** Tema claro u oscuro, recordado en el navegador. */
export function useTema() {
  const [tema, setTema] = useState(temaGuardado)
  useEffect(() => {
    aplicarTema(tema)
    try { localStorage.setItem(CLAVE, tema) } catch { /* modo privado */ }
  }, [tema])
  return [tema, () => setTema((t) => (t === 'claro' ? 'oscuro' : 'claro'))]
}
