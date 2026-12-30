import { localeActual } from '../i18n/traductor'
// Tipos de actor del modelo. Fuente única para los selectores y para las
// etiquetas legibles que muestran las páginas de análisis.

export const TIPOS_ACTOR = [
  { clave: 'ciudadania', label: 'Ciudadanía' },
  { clave: 'organizaciones', label: 'Organizaciones sociales' },
  { clave: 'veeduria', label: 'Veedurías' },
  { clave: 'concejo_municipal', label: 'Concejo municipal' },
  { clave: 'servidor_publico', label: 'Servidores públicos' },
  { clave: 'empresa', label: 'Empresas / sector privado' },
  { clave: 'medios', label: 'Medios de comunicación' },
  { clave: 'universidad', label: 'Universidades' },
  { clave: 'entidad_control', label: 'Entidades de control' },
  { clave: 'cooperacion', label: 'Cooperación internacional' },
  { clave: 'gobierno_local', label: 'Gobierno local' },
  { clave: 'gobierno_departamental', label: 'Gobierno departamental' },
  { clave: 'entidad_publica', label: 'Entidad pública (sincronizada)' },
]

export const TIPO_LABELS = Object.fromEntries(
  TIPOS_ACTOR.map(({ clave, label }) => [clave, label])
)

export function etiquetaTipo(clave) {
  if (!clave) return 'Sin clasificar'
  return TIPO_LABELS[clave] || clave.replace(/_/g, ' ')
}

// Niveles de prioridad que calcula el servicio a partir del índice de priorización.
export const PRIORIDADES = {
  prioridad_alta: { label: 'Alta', color: '#ef4444' },
  prioridad_media: { label: 'Media', color: '#f97316' },
  prioridad_baja: { label: 'Baja', color: '#eab308' },
  monitoreo: { label: 'Monitoreo', color: '#94a3b8' },
}

export const etiquetaPrioridad = (clave) => PRIORIDADES[clave]?.label || 'Sin dato'
export const colorPrioridad = (clave) => PRIORIDADES[clave]?.color || '#a1a1aa'

export const ESTADOS_COMPROMISO = {
  pendiente: { label: 'Pendiente', color: '#f59e0b' },
  en_progreso: { label: 'En progreso', color: '#38bdf8' },
  cumplido: { label: 'Cumplido', color: '#10b981' },
  cancelado: { label: 'Cancelado', color: '#a1a1aa' },
}

export const TIPOS_RELACIONAMIENTO = {
  reunion: 'Reunión',
  consulta: 'Consulta',
  mesa_tecnica: 'Mesa técnica',
  audiencia: 'Audiencia pública',
  oficio: 'Oficio',
  correo: 'Correo',
  llamada: 'Llamada',
  evento: 'Evento',
  acuerdo: 'Acuerdo',
}

export const NIVELES_ALERTA = {
  critical: { label: 'Crítica', color: '#ef4444' },
  warning: { label: 'Atención', color: '#f97316' },
  info: { label: 'Informativa', color: '#38bdf8' },
}

export function fechaCorta(valor) {
  if (!valor) return ''
  const f = new Date(valor)
  if (Number.isNaN(f.getTime())) return ''
  return f.toLocaleDateString(localeActual(), { day: 'numeric', month: 'short', year: 'numeric' })
}

/** Un compromiso abierto cuya fecha límite ya pasó. */
export function estaVencido(compromiso, ahora = new Date()) {
  if (!compromiso?.fecha_vencimiento) return false
  if (!['pendiente', 'en_progreso'].includes(compromiso.estado)) return false
  return new Date(compromiso.fecha_vencimiento) < ahora
}
