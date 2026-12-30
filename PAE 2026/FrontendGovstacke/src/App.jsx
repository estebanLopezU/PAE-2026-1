import { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './contexts/AuthContext'
import Layout from './components/layout/Layout'
import LoginPage from './pages/LoginPage'
import Dashboard from './pages/Dashboard'
import Actores from './pages/Actores'
import Matriz from './pages/Matriz'
import Mitchell from './pages/Mitchell'
import Compromisos from './pages/Compromisos'
import Relacionamientos from './pages/Relacionamientos'
import Alertas from './pages/Alertas'
import Protocolo from './pages/Protocolo'
import Reportes from './pages/Reportes'
import Fundamentos from './pages/Fundamentos'
import InformeEjecutivo from './pages/InformeEjecutivo'
import Participa from './pages/Participa'
import EvaluarActores from './pages/EvaluarActores'
import ValidarPlataforma from './pages/ValidarPlataforma'
import ResultadosEvaluacion from './pages/ResultadosEvaluacion'

function ProtectedRoute({ children }) {
  const { user, loading, entrarComoVisitante } = useAuth()
  const [entradaLibre, setEntradaLibre] = useState('pendiente') // pendiente | intentando | fallo

  // Entrada libre: quien abre un enlace sin sesión entra como visitante (consulta y descarga).
  useEffect(() => {
    if (loading || user || entradaLibre !== 'pendiente') return
    if (sessionStorage.getItem('govstake_salida_manual')) {
      setEntradaLibre('fallo')
      return
    }
    setEntradaLibre('intentando')
    entrarComoVisitante().catch(() => setEntradaLibre('fallo'))
  }, [loading, user, entradaLibre, entrarComoVisitante])

  if (loading || (!user && entradaLibre !== 'fallo')) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#09090b]">
        <p className="font-mono text-sm tracking-[0.2em] text-[#a1a1aa]">CARGANDO…</p>
      </div>
    )
  }
  if (!user) return <Navigate to="/login" replace />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/que-es-govstake" element={<Fundamentos publico />} />
      <Route path="/participa" element={<Participa />} />
      <Route
        path="/informe"
        element={
          <ProtectedRoute>
            <InformeEjecutivo />
          </ProtectedRoute>
        }
      />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="modelo" element={<Fundamentos />} />
        <Route path="actores" element={<Actores />} />
        <Route path="matriz" element={<Matriz />} />
        <Route path="mitchell" element={<Mitchell />} />
        <Route path="compromisos" element={<Compromisos />} />
        <Route path="relacionamientos" element={<Relacionamientos />} />
        <Route path="alertas" element={<Alertas />} />
        <Route path="protocolo" element={<Protocolo />} />
        <Route path="reportes" element={<Reportes />} />
        <Route path="evaluacion" element={<EvaluarActores />} />
        <Route path="evaluacion/resultados" element={<ResultadosEvaluacion />} />
        <Route path="validacion" element={<ValidarPlataforma />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}