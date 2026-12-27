// Fecha estimada de conexión de una entidad en proceso, contada desde hoy.
// A mayor nivel de madurez, más cerca está la conexión: el nivel 4 se espera el
// próximo trimestre, el 3 en dos, el 2 en tres y el 1 no antes de un año.
// Al calcularse con la fecha actual, nunca muestra un trimestre ya vencido.
const TRIMESTRES_POR_NIVEL = { 4: 1, 3: 2, 2: 3, 1: 4 }

export function trimestreEstimado(nivel, hoy = new Date()) {
  const pasos = TRIMESTRES_POR_NIVEL[nivel] ?? 4
  const indice = hoy.getFullYear() * 4 + Math.floor(hoy.getMonth() / 3) + pasos
  const texto = `T${(indice % 4) + 1} ${Math.floor(indice / 4)}`
  return pasos >= 4 ? `Desde ${texto}` : texto
}
