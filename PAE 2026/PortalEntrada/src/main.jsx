import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import AvisoActualizacion from './components/AvisoActualizacion.jsx'
import './index.css'
import { iniciarTraductor } from './i18n/traductor'

iniciarTraductor()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
    <AvisoActualizacion />
  </React.StrictMode>,
)