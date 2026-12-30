import { useEffect, useState } from 'react'
import { idiomaActual, alCambiarIdioma } from './traductor'

/** Devuelve el idioma activo y vuelve a pintar el componente cuando cambia. */
export default function useIdioma() {
  const [idioma, setIdioma] = useState(idiomaActual())
  useEffect(() => alCambiarIdioma(setIdioma), [])
  return idioma
}
