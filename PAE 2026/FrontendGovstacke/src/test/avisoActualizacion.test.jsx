import { describe, it, expect } from 'vitest'
import { hayVersionNueva } from '../components/common/AvisoActualizacion.jsx'

const respuesta = (cuerpo, tipo = 'application/json', ok = true) => async () => ({
  ok, headers: { get: () => tipo }, json: async () => cuerpo,
})

describe('aviso de versión nueva', () => {
  it('avisa cuando la versión publicada es otra', async () => {
    expect(await hayVersionNueva('abc', respuesta({ version: 'def' }))).toBe('def')
  })
  it('no avisa si es la misma versión', async () => {
    expect(await hayVersionNueva('abc', respuesta({ version: 'abc' }))).toBeNull()
  })
  it('no avisa si el servidor devuelve la página en vez del JSON (modo desarrollo)', async () => {
    expect(await hayVersionNueva('abc', respuesta('<html>', 'text/html'))).toBeNull()
  })
  it('no avisa si no hay conexión', async () => {
    expect(await hayVersionNueva('abc', async () => { throw new Error('sin red') })).toBeNull()
  })
})
