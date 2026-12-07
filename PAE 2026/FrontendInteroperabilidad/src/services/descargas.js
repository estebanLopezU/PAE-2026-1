import { reportsApi } from './api'

// Cada reporte se descarga con el cliente axios (reportsApi) y no con una ruta
// relativa: en Vercel el backend vive en otro dominio (VITE_API_BASE_URL) y una
// ruta relativa devuelve el index.html de la app en vez del Excel.
export const REPORTES = {
  entities: { archivo: 'reporte_entidades.xlsx', pedir: () => reportsApi.downloadEntitiesXlsx() },
  services: { archivo: 'reporte_servicios.xlsx', pedir: () => reportsApi.downloadServicesXlsx() },
  maturity: { archivo: 'reporte_madurez.xlsx', pedir: () => reportsApi.downloadMaturityXlsx() },
}

const TIPO_XLSX = 'spreadsheetml'

/** Mensaje legible para el usuario a partir de un error de descarga. */
export function mensajeDeError(error) {
  const estado = error?.response?.status
  if (estado === 401 || estado === 403) {
    return 'Tu sesión expiró o no tienes permiso para descargar este reporte. Vuelve a iniciar sesión.'
  }
  if (estado === 429) {
    return 'Demasiadas solicitudes seguidas. Espera un momento y vuelve a intentarlo.'
  }
  if (estado >= 500) {
    return 'El servidor no pudo generar el reporte. Inténtalo de nuevo en unos minutos.'
  }
  if (error?.code === 'ERR_NETWORK' || error?.message === 'Network Error') {
    return 'No hay conexión con el servidor. Revisa tu red e inténtalo de nuevo.'
  }
  return 'No se pudo descargar el reporte. Inténtalo de nuevo.'
}

/**
 * Pide un reporte y devuelve { archivo, blob }.
 * Lanza un error si el tipo no existe o si el servidor no devuelve un Excel:
 * así nunca se guarda una página HTML con extensión .xlsx.
 */
export async function obtenerReporte(tipo) {
  const reporte = REPORTES[tipo]
  if (!reporte) throw new Error(`Tipo de reporte desconocido: ${tipo}`)

  const respuesta = await reporte.pedir()
  const blob = respuesta.data
  if (!blob || !String(blob.type).includes(TIPO_XLSX)) {
    throw new Error(`Respuesta inesperada del servidor (${blob?.type || 'sin tipo'})`)
  }
  return { archivo: reporte.archivo, blob }
}

/** Dispara la descarga de un blob en el navegador. */
export function guardarArchivo(blob, archivo) {
  const url = window.URL.createObjectURL(blob)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.setAttribute('download', archivo)
  document.body.appendChild(enlace)
  enlace.click()
  enlace.remove()
  window.URL.revokeObjectURL(url)
}
