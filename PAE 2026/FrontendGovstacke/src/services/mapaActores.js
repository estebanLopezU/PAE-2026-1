// Lógica del mapa dinámico de actores: qué significa cada cuadrante según los
// ejes elegidos y cómo se reparten los actores entre ellos.

export const EJES = [
  { key: 'poder', label: 'Poder', ayuda: 'capacidad de imponer su voluntad' },
  { key: 'legitimidad', label: 'Legitimidad', ayuda: 'qué tan válido se considera su reclamo' },
  { key: 'urgencia', label: 'Urgencia', ayuda: 'qué tan pronto exige atención' },
  { key: 'influencia', label: 'Influencia', ayuda: 'capacidad de mover a otros actores' },
  { key: 'interes', label: 'Interés', ayuda: 'cuánto le importa la gestión de la entidad' },
]

export const etiquetaEje = (clave) => EJES.find((e) => e.key === clave)?.label || clave

// Vistas con una pregunta concreta, para no tener que adivinar qué ejes elegir.
export const VISTAS = [
  { clave: 'poder-interes', x: 'poder', y: 'interes', nombre: 'Poder × Interés', pregunta: '¿A quién debo gestionar de cerca?' },
  { clave: 'poder-legitimidad', x: 'poder', y: 'legitimidad', nombre: 'Poder × Legitimidad', pregunta: '¿Quién tiene autoridad reconocida?' },
  { clave: 'urgencia-legitimidad', x: 'urgencia', y: 'legitimidad', nombre: 'Urgencia × Legitimidad', pregunta: '¿Qué reclamos debo atender primero?' },
  { clave: 'influencia-interes', x: 'influencia', y: 'interes', nombre: 'Influencia × Interés', pregunta: '¿Quién puede ser aliado o vocero?' },
]

// Orden de las claves: primero el eje X, luego el eje Y (alto o bajo).
const LECTURAS = {
  'poder|interes': {
    alto_alto: ['Gestionar de cerca', 'Tienen poder y les importa: involúcralos en las decisiones.'],
    alto_bajo: ['Mantener satisfechos', 'Tienen poder pero poco interés: atiende lo que piden sin saturarlos.'],
    bajo_alto: ['Mantener informados', 'Les importa pero tienen poco poder: comunícales con frecuencia.'],
    bajo_bajo: ['Monitorear', 'Poco poder y poco interés: basta con observar si cambian.'],
  },
  'poder|legitimidad': {
    alto_alto: ['Autoridad reconocida', 'Pueden decidir y su papel se acepta: son interlocutores obligados.'],
    alto_bajo: ['Poder sin respaldo', 'Pueden presionar aunque su reclamo se cuestione: gestiona el riesgo.'],
    bajo_alto: ['Voz legítima sin poder', 'Su reclamo es válido pero no pueden imponerlo: dales canales.'],
    bajo_bajo: ['Monitorear', 'Sin poder ni reclamo reconocido por ahora.'],
  },
  'urgencia|legitimidad': {
    alto_alto: ['Atender ya', 'Reclamo urgente y legítimo: es la primera fila de la agenda.'],
    alto_bajo: ['Escuchar y verificar', 'Exigen con urgencia, pero su reclamo aún no está validado.'],
    bajo_alto: ['Relación estable', 'Reclamo legítimo sin apuro: mantén el relacionamiento.'],
    bajo_bajo: ['Observar', 'Sin urgencia ni reclamo reconocido por ahora.'],
  },
  'influencia|interes': {
    alto_alto: ['Aliados o voceros', 'Mueven a otros y les importa: pueden impulsar o frenar la gestión.'],
    alto_bajo: ['Por involucrar', 'Mueven a otros pero no están atentos: despierta su interés.'],
    bajo_alto: ['Por fortalecer', 'Les importa pero no arrastran a otros: apóyalos para que incidan.'],
    bajo_bajo: ['Observar', 'Poca influencia y poco interés por ahora.'],
  },
}

export const CUADRANTES = ['bajo_alto', 'alto_alto', 'bajo_bajo', 'alto_bajo']

/** Título y explicación de cada cuadrante para la pareja de ejes elegida. */
export function lecturaCuadrantes(ejeX, ejeY) {
  const directa = LECTURAS[`${ejeX}|${ejeY}`]
  if (directa) return directa
  // La misma pareja con los ejes cruzados: se intercambian los cuadrantes mixtos.
  const cruzada = LECTURAS[`${ejeY}|${ejeX}`]
  if (cruzada) {
    return { alto_alto: cruzada.alto_alto, bajo_bajo: cruzada.bajo_bajo, alto_bajo: cruzada.bajo_alto, bajo_alto: cruzada.alto_bajo }
  }
  const x = etiquetaEje(ejeX).toLowerCase()
  const y = etiquetaEje(ejeY).toLowerCase()
  if (ejeX === ejeY) {
    return {
      alto_alto: [`${etiquetaEje(ejeX)} alta`, 'Elige dos ejes distintos para comparar.'],
      bajo_bajo: [`${etiquetaEje(ejeX)} baja`, 'Elige dos ejes distintos para comparar.'],
      alto_bajo: ['—', ''],
      bajo_alto: ['—', ''],
    }
  }
  return {
    alto_alto: ['Alto en ambos', `Destacan en ${x} y en ${y}: son los primeros a tener en cuenta.`],
    alto_bajo: [`Más ${x}`, `Destacan en ${x} pero no en ${y}.`],
    bajo_alto: [`Más ${y}`, `Destacan en ${y} pero no en ${x}.`],
    bajo_bajo: ['Bajo en ambos', `Ni ${x} ni ${y} destacan por ahora.`],
  }
}

/** Cuadrante de un actor: 50 o más cuenta como alto. */
export function cuadranteDe(actor, ejeX, ejeY) {
  const x = Number(actor[ejeX]) >= 50 ? 'alto' : 'bajo'
  const y = Number(actor[ejeY]) >= 50 ? 'alto' : 'bajo'
  return `${x}_${y}`
}

export function repartoCuadrantes(actores, ejeX, ejeY) {
  const conteo = { alto_alto: 0, alto_bajo: 0, bajo_alto: 0, bajo_bajo: 0 }
  for (const a of actores) conteo[cuadranteDe(a, ejeX, ejeY)] += 1
  return conteo
}

/** Frase que resume dónde está la mayoría de los actores. */
export function resumenMapa(actores, ejeX, ejeY) {
  if (!actores.length) return ''
  const conteo = repartoCuadrantes(actores, ejeX, ejeY)
  const [mayor, n] = Object.entries(conteo).sort((a, b) => b[1] - a[1])[0]
  const [titulo] = lecturaCuadrantes(ejeX, ejeY)[mayor]
  const cuantos = n === actores.length ? `Los ${n} actores valorados están` : `${n} de ${actores.length} actores valorados están`
  return `${cuantos} en «${titulo}».`
}

export function iniciales(nombre = '') {
  const partes = nombre.replace(/[^\p{L}\p{N}\s]/gu, ' ').trim().split(/\s+/).filter((p) => p.length > 2 || /^\p{Lu}/u.test(p))
  if (!partes.length) return '?'
  return (partes[0][0] + (partes[1]?.[0] || '')).toUpperCase()
}
