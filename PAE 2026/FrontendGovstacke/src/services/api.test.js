import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import axios from 'axios'

const BASE_REMOTA = 'https://api.ejemplo.gov.co/api/v1'

// Carga el cliente con el VITE_API_BASE_URL indicado y captura cada peticion.
async function cargarCliente(baseUrl) {
  vi.resetModules()
  if (baseUrl) vi.stubEnv('VITE_API_BASE_URL', baseUrl)
  const modulo = await import('./api')
  const peticiones = []
  modulo.default.defaults.adapter = async (config) => {
    peticiones.push(config)
    return { data: {}, status: 200, statusText: 'OK', headers: {}, config }
  }
  return { modulo, peticiones }
}

describe('cliente de API de GOVStake 360', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('usa la URL del backend definida en VITE_API_BASE_URL', async () => {
    const { modulo, peticiones } = await cargarCliente(BASE_REMOTA)
    await modulo.default.get('/actors')
    expect(peticiones[0].baseURL).toBe(BASE_REMOTA)
    expect(axios.getUri(peticiones[0])).toBe(`${BASE_REMOTA}/actors`)
  })

  it('sin VITE_API_BASE_URL usa el proxy local /api/v1', async () => {
    const { modulo, peticiones } = await cargarCliente()
    await modulo.default.get('/actors')
    expect(peticiones[0].baseURL).toBe('/api/v1')
  })

  it('envia el token guardado en la cabecera Authorization', async () => {
    localStorage.setItem('govstake_access_token', 'token-de-prueba')
    const { modulo, peticiones } = await cargarCliente(BASE_REMOTA)
    await modulo.default.get('/actors')
    expect(peticiones[0].headers.Authorization).toBe('Bearer token-de-prueba')
  })

  it('no envia Authorization cuando no hay sesion', async () => {
    const { modulo, peticiones } = await cargarCliente(BASE_REMOTA)
    await modulo.default.get('/actors')
    expect(peticiones[0].headers.Authorization).toBeUndefined()
  })

  it('ante un 401 renueva el token y repite la peticion', async () => {
    localStorage.setItem('govstake_access_token', 'token-vencido')
    localStorage.setItem('govstake_refresh_token', 'refresh-valido')
    const { modulo } = await cargarCliente(BASE_REMOTA)
    const refrescar = vi.spyOn(axios, 'post').mockResolvedValue({ data: { access_token: 'token-nuevo' } })

    const intentos = []
    modulo.default.defaults.adapter = async (config) => {
      intentos.push(config.headers.Authorization)
      if (intentos.length === 1) {
        const error = new Error('401')
        error.config = config
        error.response = { status: 401 }
        throw error
      }
      return { data: { ok: true }, status: 200, statusText: 'OK', headers: {}, config }
    }

    const respuesta = await modulo.default.get('/actors')
    expect(respuesta.data.ok).toBe(true)
    expect(refrescar).toHaveBeenCalledWith(`${BASE_REMOTA}/auth/refresh`, { refresh_token: 'refresh-valido' })
    expect(intentos).toEqual(['Bearer token-vencido', 'Bearer token-nuevo'])
    expect(localStorage.getItem('govstake_access_token')).toBe('token-nuevo')
  })

  it('si no hay refresh token, un 401 cierra la sesion', async () => {
    localStorage.setItem('govstake_access_token', 'token-vencido')
    const { modulo } = await cargarCliente(BASE_REMOTA)
    modulo.default.defaults.adapter = async (config) => {
      const error = new Error('401')
      error.config = config
      error.response = { status: 401 }
      throw error
    }
    await expect(modulo.default.get('/actors')).rejects.toThrow('401')
    expect(localStorage.getItem('govstake_access_token')).toBeNull()
  })
})
