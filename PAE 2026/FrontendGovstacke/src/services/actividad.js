import { TIPOS_RELACIONAMIENTO } from '../constants/actores'
// Arma la franja de "actividad reciente" del tablero a partir de lo que ya
// devuelve la API: alertas, compromisos, relacionamientos y actores.
// No inventa eventos: cada entrada sale de un registro con su fecha.

const DIA = 24 * 60 * 60 * 1000

function fechaValida(valor) {
  if (!valor) return null
  const fecha = new Date(valor)
  return Number.isNaN(fecha.getTime()) ? null : fecha
}

function dia(fecha) {
  return fecha.toISOString().slice(0, 10)
}

/** "hace 3 días", "hace 2 h", "ahora". */
export function haceCuanto(fecha, ahora = new Date()) {
  const ms = ahora.getTime() - fecha.getTime()
  if (ms < 0) return 'programado'
  const minutos = Math.floor(ms / 60000)
  if (minutos < 1) return 'ahora'
  if (minutos < 60) return `hace ${minutos} min`
  const horas = Math.floor(minutos / 60)
  if (horas < 24) return `hace ${horas} h`
  const dias = Math.floor(ms / DIA)
  if (dias < 30) return dias === 1 ? 'hace 1 día' : `hace ${dias} días`
  const meses = Math.floor(dias / 30)
  if (meses < 12) return meses === 1 ? 'hace 1 mes' : `hace ${meses} meses`
  const anios = Math.floor(dias / 365)
  return anios <= 1 ? 'hace 1 año' : `hace ${anios} años`
}

/**
 * Une las cuatro fuentes en una sola lista, de lo más reciente a lo más antiguo.
 * Los actores creados o sincronizados el mismo día se agrupan en una entrada,
 * para que una carga masiva no llene la lista.
 */
export function construirActividad({ alertas = [], compromisos = [], relacionamientos = [], actores = [] }, limite = 8) {
  const nombres = new Map(actores.map((a) => [a.id, a.nombre]))
  const de = (id) => nombres.get(id) || 'Actor'
  const eventos = []

  for (const a of alertas) {
    const fecha = fechaValida(a.created_at)
    if (!fecha) continue
    eventos.push({
      clave: `alerta-${a.id}`,
      tipo: 'alerta',
      nivel: a.nivel || 'warning',
      titulo: a.titulo || 'Alerta',
      detalle: de(a.actor_id),
      fecha,
      ruta: '/alertas',
    })
  }

  for (const c of compromisos) {
    const creado = fechaValida(c.created_at)
    const cambiado = fechaValida(c.updated_at)
    const cerrado = ['cumplido'].includes(String(c.estado || '').toLowerCase())
    if (cerrado && cambiado) {
      eventos.push({
        clave: `compromiso-ok-${c.id}`,
        tipo: 'compromiso_cumplido',
        titulo: `Compromiso cumplido: ${c.titulo}`,
        detalle: de(c.actor_id),
        fecha: cambiado,
        ruta: '/compromisos',
      })
    }
    if (creado) {
      eventos.push({
        clave: `compromiso-${c.id}`,
        tipo: 'compromiso',
        titulo: `Compromiso registrado: ${c.titulo}`,
        detalle: de(c.actor_id),
        fecha: creado,
        ruta: '/compromisos',
      })
    }
  }

  for (const r of relacionamientos) {
    const fecha = fechaValida(r.fecha) || fechaValida(r.created_at)
    if (!fecha) continue
    eventos.push({
      clave: `relacionamiento-${r.id}`,
      tipo: 'relacionamiento',
      titulo: `Interacción registrada${r.tipo ? `: ${(TIPOS_RELACIONAMIENTO[r.tipo] || String(r.tipo).replace(/_/g, ' ')).toLowerCase()}` : ''}`,
      detalle: de(r.actor_id),
      fecha,
      ruta: '/relacionamientos',
    })
  }

  const grupos = new Map()
  for (const a of actores) {
    const sincronizado = a.fuente && a.fuente !== 'manual'
    const fecha = fechaValida(sincronizado ? a.ultima_sync || a.created_at : a.created_at)
    if (!fecha) continue
    const clave = `${sincronizado ? 'sync' : 'actor'}-${dia(fecha)}`
    const grupo = grupos.get(clave) || { sincronizado, fecha, nombres: [] }
    if (fecha > grupo.fecha) grupo.fecha = fecha
    grupo.nombres.push(a.nombre)
    grupos.set(clave, grupo)
  }
  for (const [clave, g] of grupos) {
    const n = g.nombres.length
    eventos.push({
      clave,
      tipo: g.sincronizado ? 'sincronizacion' : 'actor',
      titulo: g.sincronizado
        ? `${n} ${n === 1 ? 'entidad pública sincronizada' : 'entidades públicas sincronizadas'}`
        : n === 1
          ? `Actor registrado: ${g.nombres[0]}`
          : `${n} actores registrados`,
      detalle: g.sincronizado ? 'Desde la plataforma de interoperabilidad' : n === 1 ? 'Registro manual' : g.nombres.slice(0, 3).join(', ') + (n > 3 ? '…' : ''),
      fecha: g.fecha,
      ruta: '/actores',
    })
  }

  return eventos.sort((a, b) => b.fecha - a.fecha).slice(0, limite)
}
