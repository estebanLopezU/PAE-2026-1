import { createContext, useContext, useState, useEffect } from 'react'
import { authApi } from '../services/api'

const STORAGE_KEYS = {
  CURRENT_USER: 'govstake_current_user',
  ACCESS_TOKEN: 'govstake_access_token',
  REFRESH_TOKEN: 'govstake_refresh_token',
}

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const savedUser = localStorage.getItem(STORAGE_KEYS.CURRENT_USER)
    const savedToken = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN)
    if (savedUser && savedToken) {
      try {
        setUser(JSON.parse(savedUser))
      } catch {
        localStorage.removeItem(STORAGE_KEYS.CURRENT_USER)
      }
    }
    setLoading(false)
  }, [])

  const login = async (email, password) => {
    try {
      const response = await authApi.login(email, password)
      const { access_token, refresh_token, user: backendUser } = response.data
      if (!backendUser) throw new Error('Respuesta de autenticación inválida')

      const userData = {
        id: backendUser.email,
        email: backendUser.email,
        name: backendUser.name,
        role: backendUser.role,
      }
      setUser(userData)
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(userData))
      sessionStorage.removeItem('govstake_salida_manual')
      if (access_token) localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, access_token)
      if (refresh_token) localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refresh_token)
      return userData
    } catch (err) {
      // Un bloqueo por intentos fallidos (423) o un exceso de peticiones (429) se explican tal cual:
      // si no, parece que la contraseña correcta tampoco funciona.
      const estado = err?.response?.status
      const detalle = err?.response?.data?.detail
      if ((estado === 423 || estado === 429) && typeof detalle === 'string') throw new Error(detalle)
      if (!err?.response) throw new Error('No se pudo conectar con el servidor. Inténtalo de nuevo en un momento.')
      throw new Error('Correo o contraseña incorrectos')
    }
  }

  // Entrada libre: consulta y descarga sin correo ni contraseña (rol «publico»).
  // No puede registrar ni modificar nada; para responder el cuestionario se necesita cuenta.
  const entrarComoVisitante = async () => {
    const response = await authApi.visitante()
    const { access_token, user: visitante } = response.data
    const userData = { id: 'visitante', email: null, name: visitante?.name || 'Visitante', role: 'publico' }
    sessionStorage.removeItem('govstake_salida_manual')
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN)
    localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, access_token)
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(userData))
    setUser(userData)
    return userData
  }

  const logout = () => {
    // Quien sale a propósito va a la pantalla de acceso; no se le vuelve a entrar como visitante.
    sessionStorage.setItem('govstake_salida_manual', '1')
    sessionStorage.removeItem('govstake_correo_verificado')
    setUser(null)
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER)
    localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN)
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN)
  }

  const isAdmin = () => user?.role === 'admin'
  const esVisitante = () => user?.role === 'publico'
  const isAuthenticated = () => user !== null && !!localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN)

  const value = { user, loading, login, entrarComoVisitante, esVisitante, logout, isAdmin, isAuthenticated }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth debe ser usado dentro de un AuthProvider')
  return context
}