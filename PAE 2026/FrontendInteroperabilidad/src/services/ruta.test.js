import { describe, expect, it } from 'vitest'
import { trimestreEstimado } from './ruta'

describe('fecha estimada de la ruta de integración', () => {
  it('cuenta los trimestres desde hoy según el nivel', () => {
    const hoy = new Date(2026, 11, 27) // T4 2026
    expect(trimestreEstimado(4, hoy)).toBe('T1 2027')
    expect(trimestreEstimado(3, hoy)).toBe('T2 2027')
    expect(trimestreEstimado(2, hoy)).toBe('T3 2027')
    expect(trimestreEstimado(1, hoy)).toBe('Desde T4 2027')
  })

  it('nunca muestra un trimestre ya pasado', () => {
    const hoy = new Date()
    const actual = hoy.getFullYear() * 4 + Math.floor(hoy.getMonth() / 3)
    for (const nivel of [1, 2, 3, 4, undefined]) {
      const [, t, anio] = trimestreEstimado(nivel, hoy).match(/T(\d) (\d{4})/)
      expect(Number(anio) * 4 + Number(t) - 1).toBeGreaterThan(actual)
    }
  })
})
