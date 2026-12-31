// Constancia de «correo verificado» de quien responde el cuestionario desde la
// entrada libre. Dura unas horas y solo en esta pestaña (sessionStorage): en un
// computador compartido no queda abierta para la siguiente persona.
const CLAVE = 'govstake_correo_verificado'

function vence(constancia) {
  try {
    const datos = JSON.parse(atob(constancia.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return (datos.exp || 0) * 1000
  } catch {
    return 0
  }
}

export function leerCorreoVerificado() {
  try {
    const v = JSON.parse(sessionStorage.getItem(CLAVE) || 'null')
    if (v?.email && v?.constancia && vence(v.constancia) > Date.now()) return v
  } catch {
    /* constancia dañada: se ignora */
  }
  sessionStorage.removeItem(CLAVE)
  return null
}

export function guardarCorreoVerificado(email, constancia) {
  sessionStorage.setItem(CLAVE, JSON.stringify({ email, constancia }))
}

export function borrarCorreoVerificado() {
  sessionStorage.removeItem(CLAVE)
}
