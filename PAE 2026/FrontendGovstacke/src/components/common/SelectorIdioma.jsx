import { useEffect, useState } from 'react'
import { IDIOMAS, idiomaActual, cambiarIdioma, alCambiarIdioma } from '../../i18n/traductor'

/**
 * Selector de idioma (ES · EN · PT). Los nombres de los idiomas se muestran en
 * su propio idioma y el componente no se traduce (translate="no").
 */
export default function SelectorIdioma({ compacto = false, className = '', style }) {
  const [actual, setActual] = useState(idiomaActual())
  useEffect(() => alCambiarIdioma(setActual), [])

  return (
    <div
      translate="no"
      role="group"
      aria-label="Idioma · Language · Idioma"
      className={`selector-idioma ${className}`}
      style={{
        display: 'inline-flex',
        gap: 2,
        padding: 2,
        borderRadius: 10,
        background: 'rgba(24,24,27,0.6)',
        border: '1px solid #3f3f46',
        ...style,
      }}
    >
      {IDIOMAS.map((i) => {
        const activo = i.codigo === actual
        return (
          <button
            key={i.codigo}
            type="button"
            onClick={() => cambiarIdioma(i.codigo)}
            aria-pressed={activo}
            title={i.nombre}
            lang={i.codigo}
            style={{
              minWidth: compacto ? 30 : 36,
              padding: compacto ? '3px 6px' : '5px 8px',
              borderRadius: 8,
              border: 'none',
              cursor: 'pointer',
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.06em',
              fontFamily: 'inherit',
              color: activo ? '#fff' : '#a1a1aa',
              background: activo ? 'linear-gradient(135deg,#ef4444,#f97316)' : 'transparent',
            }}
          >
            {i.corto}
          </button>
        )
      })}
    </div>
  )
}
