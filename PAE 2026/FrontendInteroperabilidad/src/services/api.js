import axios from 'axios'

// En producción (Vercel) se define VITE_API_BASE_URL con la URL del backend en Render.
// En desarrollo local se usa el proxy de Vite (/api → localhost:8000).
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1'
const ACCESS_TOKEN_KEY = 'xroad_access_token'
const REFRESH_TOKEN_KEY = 'xroad_refresh_token'

function esVisitanteGuardado() {
  try {
    return JSON.parse(localStorage.getItem('xroad_current_user') || 'null')?.role === 'publico'
  } catch {
    return false
  }
}

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(ACCESS_TOKEN_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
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
        // Visitante del portal de datos abiertos: se le da una entrada nueva sin molestarlo.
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

// Sectors API
export const sectorsApi = {
  getAll: (params = {}) => api.get('/sectors/', { params }),
  getById: (id) => api.get(`/sectors/${id}`),
  create: (data) => api.post('/sectors/', data),
  update: (id, data) => api.put(`/sectors/${id}`, data),
  delete: (id) => api.delete(`/sectors/${id}`),
}

// Entities API
export const entitiesApi = {
  getAll: (params = {}) => api.get('/entities/', { params }),
  getById: (id) => api.get(`/entities/${id}`),
  create: (data) => api.post('/entities/', data),
  update: (id, data) => api.put(`/entities/${id}`, data),
  delete: (id) => api.delete(`/entities/${id}`),
}

// Services API
export const servicesApi = {
  getAll: (params = {}) => api.get('/services/', { params }),
  getById: (id) => api.get(`/services/${id}`),
  create: (data) => api.post('/services/', data),
  update: (id, data) => api.put(`/services/${id}`, data),
  delete: (id) => api.delete(`/services/${id}`),
}

// Maturity API
export const maturityApi = {
  getLevels: () => api.get('/maturity/levels'),
  getAssessments: (params = {}) => api.get('/maturity/assessments', { params }),
  getAssessment: (id) => api.get(`/maturity/assessments/${id}`),
  getLatestAssessment: (entityId) => api.get(`/maturity/entity/${entityId}/latest`),
  createAssessment: (data) => api.post('/maturity/assessments', data),
  updateAssessment: (id, data) => api.put(`/maturity/assessments/${id}`, data),
  deleteAssessment: (id) => api.delete(`/maturity/assessments/${id}`),
  getMethodology: () => api.get('/maturity/methodology'),
}

// Inventario oficial: estado X-Road (AND) y madurez (MinTIC)
export const inventarioApi = {
  estado: () => api.get('/inventario-oficial/estado'),
  plantilla: (tipo) => api.get(`/inventario-oficial/plantilla/${tipo}`, { responseType: 'blob' }),
  cargar: (formData) => api.post('/inventario-oficial/cargar', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  sincronizar: () => api.post('/inventario-oficial/sincronizar'),
}

// Dashboard API
export const dashboardApi = {
  getKpis: (params) => api.get('/dashboard/kpis', { params }),
  getBySector: () => api.get('/dashboard/by-sector'),
  getByDepartment: () => api.get('/dashboard/by-department'),
  getByXroadStatus: (params) => api.get('/dashboard/by-xroad-status', { params }),
  getServicesByProtocol: () => api.get('/dashboard/services-by-protocol'),
  getTopMatureEntities: (limit = 10) => api.get('/dashboard/top-mature-entities', { params: { limit } }),
  getMaturityRadar: (entityId) => api.get(`/dashboard/maturity-radar/${entityId}`),
  getSectors: () => api.get('/sectors'),
}

// Reports API
export const reportsApi = {
  getSummary: () => api.get('/reports/summary'),
  downloadEntitiesXlsx: () => api.get('/reports/entities/xlsx', { responseType: 'blob' }),
  downloadServicesXlsx: () => api.get('/reports/services/xlsx', { responseType: 'blob' }),
  downloadMaturityXlsx: () => api.get('/reports/maturity/xlsx', { responseType: 'blob' }),
}

// Seguridad: controles activos y accesos registrados (datos reales del servidor)
// Evidencias de fuentes oficiales (FURAG, ITA y datos.gov.co)
export const fuentesApi = {
  entidad: (id) => api.get(`/fuentes-oficiales/entidad/${id}`),
  resumen: () => api.get('/fuentes-oficiales/resumen'),
  sincronizar: () => api.post('/fuentes-oficiales/sincronizar'),
}

export const seguridadApi = {
  getAuditoria: () => api.get('/seguridad/auditoria'),
}

// Relationships API
export const relationshipsApi = {
  getGraph: () => api.get('/relationships/graph'),
}

export default api
