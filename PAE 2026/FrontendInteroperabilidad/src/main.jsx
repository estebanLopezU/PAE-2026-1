import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import AvisoActualizacion from './components/common/AvisoActualizacion.jsx'
import './styles/index.css'
import './i18n/index.js'
import { iniciarTraductor } from './i18n/traductor'
import { iniciarTablasMovil } from './utils/tablaMovil'

iniciarTraductor()
iniciarTablasMovil()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
    <AvisoActualizacion />
  </React.StrictMode>,
)
