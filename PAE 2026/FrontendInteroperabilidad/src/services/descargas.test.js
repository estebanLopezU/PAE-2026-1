import { describe, it, expect, beforeEach, vi } from 'vitest'

vi.mock('./api', () => ({
  reportsApi: {
    downloadEntitiesXlsx: vi.fn(),
    downloadServicesXlsx: vi.fn(),
    downloadMaturityXlsx: vi.fn(),
  },
}))

import { reportsApi } from './api'
import { obtenerReporte, guardarArchivo, mensajeDeError, REPORTES } from './descargas'

const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

describe('obtenerReporte', () => {
  beforeEach(() => vi.clearAllMocks())

  it.each([
    ['entities', 'downloadEntitiesXlsx', 'reporte_entidades.xlsx'],
    ['services', 'downloadServicesXlsx', 'reporte_servicios.xlsx'],
    ['maturity', 'downloadMaturityXlsx', 'reporte_madurez.xlsx'],
  ])('%s usa %s y devuelve %s', async (tipo, metodo, archivo) => {
    const blob = new Blob(['datos'], { type: XLSX })
    reportsApi[metodo].mockResolvedValue({ data: blob })

    const resultado = await obtenerReporte(tipo)

    expect(reportsApi[metodo]).toHaveBeenCalledTimes(1)
    expect(resultado).toEqual({ archivo, blob })
  })

  // Regresion: Vercel devolvia el index.html de la app y se guardaba como .xlsx.
  it('rechaza una respuesta HTML en vez de guardarla como Excel', async () => {
    reportsApi.downloadEntitiesXlsx.mockResolvedValue({
      data: new Blob(['<!DOCTYPE html>'], { type: 'text/html' }),
    })
    await expect(obtenerReporte('entities')).rejects.toThrow('Respuesta inesperada del servidor (text/html)')
  })

  it('rechaza una respuesta sin contenido', async () => {
    reportsApi.downloadEntitiesXlsx.mockResolvedValue({ data: undefined })
    await expect(obtenerReporte('entities')).rejects.toThrow('sin tipo')
  })

  it('rechaza un tipo de reporte desconocido', async () => {
    await expect(obtenerReporte('inventado')).rejects.toThrow('Tipo de reporte desconocido')
  })

  it('propaga el error del servidor', async () => {
    const error = Object.assign(new Error('falló'), { response: { status: 500 } })
    reportsApi.downloadMaturityXlsx.mockRejectedValue(error)
    await expect(obtenerReporte('maturity')).rejects.toBe(error)
  })

  it('define los tres reportes de la página', () => {
    expect(Object.keys(REPORTES)).toEqual(['entities', 'services', 'maturity'])
  })
})

describe('mensajeDeError', () => {
  it.each([
    [{ response: { status: 401 } }, 'sesión expiró'],
    [{ response: { status: 403 } }, 'sesión expiró'],
    [{ response: { status: 429 } }, 'Demasiadas solicitudes'],
    [{ response: { status: 500 } }, 'servidor no pudo generar'],
    [{ response: { status: 503 } }, 'servidor no pudo generar'],
    [{ code: 'ERR_NETWORK' }, 'No hay conexión'],
    [new Error('Respuesta inesperada del servidor (text/html)'), 'No se pudo descargar'],
    [undefined, 'No se pudo descargar'],
  ])('%o → "%s"', (error, fragmento) => {
    expect(mensajeDeError(error)).toContain(fragmento)
  })
})

describe('guardarArchivo', () => {
  it('descarga el blob con el nombre indicado y libera la URL', () => {
    window.URL.createObjectURL = vi.fn(() => 'blob:prueba')
    window.URL.revokeObjectURL = vi.fn()
    let descargado = null
    const clic = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () {
      descargado = { href: this.getAttribute('href'), nombre: this.getAttribute('download') }
    })

    guardarArchivo(new Blob(['x'], { type: XLSX }), 'reporte.xlsx')

    expect(descargado).toEqual({ href: 'blob:prueba', nombre: 'reporte.xlsx' })
    expect(window.URL.revokeObjectURL).toHaveBeenCalledWith('blob:prueba')
    expect(document.querySelector('a[download]')).toBeNull()
    clic.mockRestore()
  })
})
