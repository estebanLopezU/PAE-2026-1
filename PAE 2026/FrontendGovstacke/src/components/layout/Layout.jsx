import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  Grid3X3,
  Handshake,
  Bell,
  MessageSquareHeart,
  ScrollText,
  FileBarChart,
  BookOpen,
  LogOut,
  ExternalLink,
  Menu,
  X,
  Sun,
  Moon,
  ClipboardList,
  ClipboardCheck,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import FondoVideo from './FondoVideo'
import { useTema } from '../../contexts/tema'
import AgentGDChat from '../chatbot/AgentGDChat'
import GuiaSeccion from '../common/GuiaSeccion'
import logoGovstake from '../../assets/logo-govstake.png'
import SelectorIdioma from '../common/SelectorIdioma'
import { conIdioma } from '../../i18n/traductor'
import PreguntasPanel from '../common/PreguntasPanel'

export const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/modelo', label: 'Fundamentos', icon: BookOpen },
  { to: '/actores', label: 'Actores', icon: Users },
  { to: '/matriz', label: 'Matriz y Mapa', icon: Grid3X3 },
  { to: '/mitchell', label: 'Mitchell', icon: Grid3X3 },
  { to: '/compromisos', label: 'Compromisos', icon: Handshake },
  { to: '/relacionamientos', label: 'Relacionamiento', icon: MessageSquareHeart },
  { to: '/alertas', label: 'Alertas', icon: Bell },
  { to: '/protocolo', label: 'Protocolo', icon: ScrollText },
  { to: '/reportes', label: 'Reportes', icon: FileBarChart },
  { to: '/evaluacion', label: 'Evaluar actores', icon: ClipboardList },
  { to: '/validacion', label: 'Validar plataforma', icon: ClipboardCheck },
]

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [tema, cambiarTema] = useTema()
  const BotonTema = ({ className = '' }) => (
    <button
      type="button"
      onClick={cambiarTema}
      className={`gs-foco flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm text-[#a1a1aa] transition-all hover:bg-white/5 hover:text-white ${className}`}
      aria-label={tema === 'claro' ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'}
    >
      {tema === 'claro' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
      {tema === 'claro' ? 'Modo oscuro' : 'Modo claro'}
    </button>
  )

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  // El reflejo de las tarjetas sigue al cursor: se le pasa su posición a la tarjeta que tiene debajo.
  const seguirCursor = (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return
    const tarjeta = e.target.closest?.('.glass-card')
    if (!tarjeta) return
    const r = tarjeta.getBoundingClientRect()
    tarjeta.style.setProperty('--mx', `${e.clientX - r.left}px`)
    tarjeta.style.setProperty('--my', `${e.clientY - r.top}px`)
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      {/* Logo / marca */}
      <div className="flex items-center gap-3 border-b border-[#3f3f46] px-6 py-6">
        <img src={logoGovstake} alt="" aria-hidden="true" width="40" height="40"
          className="h-10 w-10 rounded-xl shadow-lg shadow-red-900/40" />
        <div>
          <p className="font-mono text-sm font-bold tracking-widest text-white">
            GOV<span className="text-[#ef4444]">STAKE</span>
          </p>
          <p className="font-mono text-[10px] tracking-[0.2em] text-[#a1a1aa]">360 · GESTIÓN</p>
        </div>
      </div>

      {/* Navegación */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `gs-nav group flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all ${
                isActive
                  ? 'gs-nav-activa bg-gradient-to-r from-[#ef4444]/20 to-transparent text-white border border-[#ef4444]/40 shadow-[0_0_18px_rgba(255,59,59,0.15)]'
                  : 'text-[#a1a1aa] hover:bg-white/5 hover:text-white border border-transparent'
              }`
            }
          >
            <Icon className="h-4.5 w-4.5 h-5 w-5" />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Pie: usuario + salir + volver al portal */}
      <div className="space-y-2 border-t border-[#3f3f46] px-3 py-4">
        <div className="flex items-center gap-3 px-3 py-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#3f3f46] font-mono text-sm font-bold text-[#f97316]">
            {(user?.name || user?.email || '?').charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{user?.name || 'Usuario'}</p>
            <p className="truncate text-[11px] uppercase tracking-wider text-[#a1a1aa]">{{ admin: 'Administrador', viewer: 'Usuario', publico: 'Visitante' }[user?.role] || 'Usuario'}</p>
          </div>
        </div>
        <SelectorIdioma className="mx-4 mb-1" style={{ display: 'flex', justifyContent: 'space-between' }} />
        <BotonTema className="w-full" />
        <a
          href={conIdioma(import.meta.env.VITE_PORTAL_URL || 'http://localhost:3000')}
          className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm text-[#a1a1aa] transition-all hover:bg-white/5 hover:text-white"
        >
          <ExternalLink className="h-4 w-4" />
          Volver al portal
        </a>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm text-[#a1a1aa] transition-all hover:bg-[#ef4444]/10 hover:text-[#ef4444]"
        >
          <LogOut className="h-4 w-4" />
          Salir
        </button>
      </div>
    </div>
  )

  return (
    <div className="gs-app relative flex min-h-screen bg-[#09090b]" onPointerMove={seguirCursor}>
      <a href="#contenido" className="gs-saltar">Saltar al contenido</a>
      <FondoVideo />
      <div className="gs-fondo" aria-hidden="true" />
      {/* Sidebar desktop */}
      <aside className="sticky top-0 z-20 hidden h-screen w-64 shrink-0 self-start border-r border-[#3f3f46] bg-[#18181b]/80 backdrop-blur-xl lg:block">
        {sidebar}
      </aside>

      {/* Sidebar móvil */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/70" onClick={() => setMobileOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-64 border-r border-[#3f3f46] bg-[#18181b]">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 text-[#a1a1aa] hover:text-white"
              aria-label="Cerrar menú"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      {/* Contenido */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-4 border-b border-[#3f3f46] bg-[#18181b]/60 px-5 py-4 backdrop-blur-xl lg:hidden">
          <button onClick={() => setMobileOpen(true)} className="gs-foco text-[#a1a1aa] hover:text-white" aria-label="Abrir menú">
            <Menu className="h-6 w-6" />
          </button>
          <img src={logoGovstake} alt="" aria-hidden="true" width="28" height="28" className="h-7 w-7 rounded-lg" />
          <p className="flex-1 font-mono text-sm font-bold tracking-widest text-white">
            GOV<span className="text-[#ef4444]">STAKE</span> 360
          </p>
          <SelectorIdioma compacto />
          <button type="button" onClick={cambiarTema} className="gs-foco rounded-lg p-2 text-[#a1a1aa] hover:text-white" aria-label={tema === 'claro' ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'}>
            {tema === 'claro' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
          </button>
        </header>
        <main id="contenido" tabIndex={-1} className="flex-1 overflow-x-hidden p-5 outline-none lg:p-8">
          {/* La clave hace que cada página entre con una transición suave. */}
          <div key={pathname} className="gs-pagina">
            <GuiaSeccion pathname={pathname} />
            <Outlet />
          </div>
        </main>
      </div>
      <AgentGDChat platform="govstake" />
      <PreguntasPanel pathname={pathname} />
    </div>
  )
}