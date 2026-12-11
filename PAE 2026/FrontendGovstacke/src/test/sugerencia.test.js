import { describe, expect, it } from 'vitest'
import { motivoDeAviso } from '../components/inteligencia/SugerenciaIA'

describe('motivoDeAviso', () => {
  it('saca el motivo del identificador del aviso', () => {
    expect(motivoDeAviso('sin-compromiso-12')).toBe('sin-compromiso')
    expect(motivoDeAviso('sin-contacto-3')).toBe('sin-contacto')
    expect(motivoDeAviso('modelo-40')).toBe('modelo')
    expect(motivoDeAviso('vencido-7')).toBe('vencido')
  })
  it('no ofrece sugerencia para avisos sin actor', () => {
    expect(motivoDeAviso('piloto')).toBeNull()
    expect(motivoDeAviso()).toBeNull()
  })
})
