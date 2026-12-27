import { describe, expect, it } from 'vitest'
import { colorPuntaje, completo } from '../pages/ValidarPlataforma'

const instrumento = {
  criterios: [{ clave: 'utilidad', items: [{ clave: 'u1' }, { clave: 'u2' }] }],
  sus: [{ clave: 's1' }, { clave: 's2' }],
}

describe('Validar la plataforma', () => {
  it('solo deja enviar con todas las afirmaciones respondidas de 1 a 5', () => {
    expect(completo({ u1: 4, u2: 5, s1: 3, s2: 1 }, instrumento)).toBe(true)
    expect(completo({ u1: 4, u2: 5, s1: 3 }, instrumento)).toBe(false)
    expect(completo({ u1: 4, u2: 6, s1: 3, s2: 1 }, instrumento)).toBe(false)
    expect(completo({}, null)).toBe(false)
  })

  it('colorea cada puntaje según el nivel', () => {
    expect(colorPuntaje(80)).toBe('#22c55e')
    expect(colorPuntaje(60)).toBe('#f59e0b')
    expect(colorPuntaje(30)).toBe('#ef4444')
  })
})
