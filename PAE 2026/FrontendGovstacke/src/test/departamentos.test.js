import { describe, expect, it } from 'vitest'
import { claveDepartamento } from '../components/inteligencia/MapaDepartamentos'
import { DEPARTAMENTOS_COLOMBIA } from '../constants/departamentosColombia'

describe('claveDepartamento', () => {
  it('une nombres escritos de distintas formas', () => {
    expect(claveDepartamento('ANTIOQUIA')).toBe('antioquia')
    expect(claveDepartamento('Atlántico')).toBe(claveDepartamento('ATLANTICO'))
    expect(claveDepartamento('Bogotá D.C.')).toBe('bogota')
    expect(claveDepartamento('Bogota Capital District')).toBe('bogota')
    expect(claveDepartamento('Guajira')).toBe('la guajira')
    expect(claveDepartamento('Archipiélago de San Andrés, Providencia y Santa Catalina')).toBe('san andres')
  })

  it('cada departamento del mapa tiene una clave distinta', () => {
    const claves = DEPARTAMENTOS_COLOMBIA.map((d) => claveDepartamento(d.nombre))
    expect(new Set(claves).size).toBe(33)
  })
})
