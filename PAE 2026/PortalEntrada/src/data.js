import { Map, Gauge, Users, BellRing } from 'lucide-react'

// URLs de cada módulo: configurables con VITE_INTEROP_URL / VITE_GOVSTAKE_URL
// (en producción apuntan a los frontends desplegados; en local, a los puertos de Vite)
export const MODULES = {
  interop: {
    tone: 'interop',
    tag: 'MÓDULO 01',
    title: 'X-ROAD COLOMBIA',
    name: 'Interoperabilidad',
    description:
      'Visor de la interoperabilidad entre entidades públicas de Colombia: mapa por departamentos, conexión a X-Road, madurez según MinTIC y reportes.',
    url: import.meta.env.VITE_INTEROP_URL || 'http://localhost:5173',
    accent: '#a78bfa',
  },
  govstake: {
    tone: 'govstake',
    tag: 'MÓDULO 02',
    title: 'GOVSTAKE 360',
    name: 'Gestión de actores',
    description:
      'Caracterización y seguimiento de los actores de la gobernanza digital: ministerios, gobernaciones, alcaldías y aliados, con matriz, alertas y compromisos.',
    url: import.meta.env.VITE_GOVSTAKE_URL || 'http://localhost:3002',
    accent: '#f472b6',
  },
}

export const FEATURES = [
  {
    n: '01',
    tone: 'interop',
    tag: 'INTEROP',
    title: 'Colombia, entidad por entidad',
    text: 'Más de 120 entidades públicas ubicadas en el mapa por departamento, con su sector, su estado de conexión a X-Road y los servicios que intercambian.',
    icon: Map,
  },
  {
    n: '02',
    tone: 'interop',
    tag: 'INTEROP',
    title: 'Madurez según MinTIC',
    text: 'Los cuatro dominios del Marco de Interoperabilidad —político-legal, organizacional, semántico y técnico— estimados para cada entidad.',
    icon: Gauge,
  },
  {
    n: '03',
    tone: 'govstake',
    tag: 'GOVSTAKE',
    title: 'Quién mueve la gobernanza',
    text: 'Ministerios, entidades territoriales, academia y ciudadanía: 10 tipos de actores caracterizados por poder, legitimidad e influencia.',
    icon: Users,
  },
  {
    n: '04',
    tone: 'govstake',
    tag: 'GOVSTAKE',
    title: 'Alertas tempranas',
    text: 'Detecta riesgo de conflicto, cambios de posición y baja participación entre entidades antes de que frenen un proyecto.',
    icon: BellRing,
  },
]