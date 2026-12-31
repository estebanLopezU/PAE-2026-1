import axios from 'axios'
import { leerCorreoVerificado } from '../utils/correoVerificado'

// En producción (Vercel) se define VITE_API_BASE_URL con la URL del backend en Render.
// En desarrollo local se usa el proxy de Vite (/api → localhost:8002).
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1'
const ACCESS_TOKEN_KEY = 'govstake_access_token'
const REFRESH_TOKEN_KEY = 'govstake_refresh_token'

function esVisitanteGuardado() {
  try {
    return JSON.parse(localStorage.getItem('govstake_current_user') || 'null')?.role === 'publico'
  } catch {
    return false
  }
}

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(ACCESS_TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  // Quien responde el cuestionario sin cuenta acompaña sus encuestas con la
  // constancia de que verificó su correo con el código.
  const verificado = String(config.url || '').startsWith('/encuestas') ? leerCorreoVerificado() : null
  if (verificado) config.headers['X-Correo-Verificado'] = verificado.constancia
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config
    if (error?.response?.status === 401 && !originalRequest?._retry) {
      originalRequest._retry = true
      const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY)
      if (!refreshToken) {
        // Visitante de la entrada libre: se le da una entrada nueva sin molestarlo.
        if (esVisitanteGuardado()) {
          try {
            const r = await axios.post(`${API_BASE_URL}/auth/visitante`)
            localStorage.setItem(ACCESS_TOKEN_KEY, r.data.access_token)
            originalRequest.headers.Authorization = `Bearer ${r.data.access_token}`
            return api(originalRequest)
          } catch {
            /* si falla, sigue como un 401 normal */
          }
        }
        localStorage.removeItem(ACCESS_TOKEN_KEY)
        return Promise.reject(error)
      }
      try {
        const refreshResponse = await axios.post(`${API_BASE_URL}/auth/refresh`, {
          refresh_token: refreshToken,
        })
        const newAccessToken = refreshResponse.data?.access_token
        if (newAccessToken) {
          localStorage.setItem(ACCESS_TOKEN_KEY, newAccessToken)
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`
          return api(originalRequest)
        }
      } catch {
        localStorage.removeItem(ACCESS_TOKEN_KEY)
        localStorage.removeItem(REFRESH_TOKEN_KEY)
      }
    }
    return Promise.reject(error)
  }
)

// Auth API
export const authApi = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  visitante: () => api.post('/auth/visitante'),
  me: () => api.get('/auth/me'),
}

// Actores API
export const actorsApi = {
  getAll: (params = {}) => api.get('/actors', { params }),
  // Todos los actores, para los selectores de los formularios.
  todos: () => api.get('/actors', { params: { page_size: 1000 } }),
  getById: (id) => api.get(`/actors/${id}`),
  tipos: () => api.get('/actors/tipos'),
  create: (data) => api.post('/actors', data),
  update: (id, data) => api.put(`/actors/${id}`, data),
  updateVariables: (id, variables) => api.put(`/actors/${id}/variables`, variables),
  historial: (id) => api.get(`/actors/${id}/historial`),
  delete: (id) => api.delete(`/actors/${id}`),
}

// Modelo teórico: casos PLU, expresiones, procedimiento y SLX
export const modeloApi = {
  teoria: () => api.get('/modelo/teoria'),
  queEs: () => api.get('/modelo/que-es'),
  plu: (params = {}) => api.get('/modelo/plu', { params }),
  caso: (codigo) => api.get(`/modelo/plu/${codigo}`),
  expresiones: () => api.get('/modelo/expresiones'),
  procedimiento: () => api.get('/modelo/procedimiento'),
  slx: () => api.get('/modelo/slx'),
  escala: () => api.get('/modelo/escala'),
  calcular: (data) => api.post('/modelo/calcular', data),
  ponderacion: (parejas) => api.post('/modelo/ponderacion', { parejas }),
  panorama: () => api.get('/modelo/panorama'),
  actor: (id) => api.get(`/modelo/actor/${id}`),
}

// Matriz API (mapa poder-legitimidad-influencia y priorización)
export const matrizApi = {
  priorizacion: () => api.get('/matriz/priorizacion'),
  mapa: () => api.get('/matriz/mapa'),
  resumen: () => api.get('/matriz/resumen'),
  mitchell: () => api.get('/matriz/mitchell'),
  mitchellResumen: () => api.get('/matriz/mitchell/resumen'),
}

// Sincronización de entidades públicas
export const sincronizacionesApi = {
  entidadesPublicas: () => api.post('/sincronizaciones/entidades-publicas'),
  estado: () => api.get('/sincronizaciones/estado'),
}

// Compromisos API
export const compromisosApi = {
  getAll: (params = {}) => api.get('/compromisos', { params }),
  create: (data) => api.post('/compromisos', data),
  update: (id, data) => api.put(`/compromisos/${id}`, data),
  delete: (id) => api.delete(`/compromisos/${id}`),
}

// Alertas API
export const alertasApi = {
  getAll: (params = {}) => api.get('/alertas', { params }),
  marcarLeida: (id) => api.patch(`/alertas/${id}`, { leida: true }),
  marcarTodas: () => api.post('/alertas/marcar-todas'),
  evaluar: () => api.post('/alertas/evaluar'),
}

// Relacionamientos API
export const relacionamientosApi = {
  getAll: (params = {}) => api.get('/relacionamientos', { params }),
  create: (data) => api.post('/relacionamientos', data),
  update: (id, data) => api.put(`/relacionamientos/${id}`, data),
  delete: (id) => api.delete(`/relacionamientos/${id}`),
}

// Dashboard API
export const dashboardApi = {
  get: () => api.get('/dashboard'),
  inteligencia: () => api.get('/dashboard/inteligencia'),
  lineaTiempo: () => api.get('/dashboard/linea-tiempo'),
  aprendizaje: () => api.get('/dashboard/aprendizaje'),
  sugerencia: (actorId, motivo) => api.post('/dashboard/sugerencia', { actor_id: actorId, motivo }),
}

// Protocolo de participación API
export const protocoloApi = {
  getAll: () => api.get('/protocolo'),
  porActor: (id) => api.get(`/protocolo/actor/${id}`),
}

// Reportes API
export const reportesApi = {
  ejecutivo: () => api.get('/reportes/ejecutivo'),
  porActores: () => api.get('/reportes/actores'),
}

export default api
// Participación ciudadana (sin login): estado del piloto y envío anónimo.
export const participacionApi = {
  estado: () => api.get('/public/participacion'),
  evaluar: (datos) => api.post('/public/evaluaciones', datos),
}

// Cuestionario de liderazgo y grupos de interés (evaluación de stakeholders).
// Validación de la plataforma (objetivo específico 4 del PAE)
export const validacionApi = {
  instrumento: () => api.get('/validacion/instrumento'),
  mia: () => api.get('/validacion/mia'),
  guardar: (datos) => api.put('/validacion/mia', datos),
  borrar: () => api.delete('/validacion/mia'),
  resultados: () => api.get('/validacion/resultados'),
}

export const encuestasApi = {
  instrumento: () => api.get('/encuestas/instrumento'),
  solicitarCodigo: (email, recaptcha) => api.post('/encuestas/verificacion/solicitar', { email, recaptcha }),
  confirmarCodigo: (email, codigo) => api.post('/encuestas/verificacion/confirmar', { email, codigo }),
  crear: (datos) => api.post('/encuestas', datos),
  editar: (id, datos) => api.put(`/encuestas/${id}`, datos),
  borrar: (id) => api.delete(`/encuestas/${id}`),
  ver: (id) => api.get(`/encuestas/${id}`),
  mias: () => api.get('/encuestas/mias'),
  resultados: () => api.get('/encuestas/resultados'),
  resultadosActor: (actorId) => api.get(`/encuestas/resultados/${actorId}`),
  respuestas: () => api.get('/encuestas/admin/respuestas'),
}
