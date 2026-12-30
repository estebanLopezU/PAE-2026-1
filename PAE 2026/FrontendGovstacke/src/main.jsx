import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import AvisoActualizacion from './components/common/AvisoActualizacion.jsx'
import { AuthProvider } from './contexts/AuthContext.jsx'
import './styles/govstake.css'
import './login.css'
import { iniciarTraductor } from './i18n/traductor'
import { iniciarTablasMovil } from './utils/tablaMovil'

iniciarTraductor()
iniciarTablasMovil()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
        <AvisoActualizacion />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
)