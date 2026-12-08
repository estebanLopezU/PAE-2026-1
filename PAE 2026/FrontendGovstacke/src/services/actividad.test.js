import { describe, it, expect } from 'vitest'
import { construirActividad, haceCuanto } from './actividad'

const AHORA = new Date('2026-12-08T12:00:00Z')

describe('haceCuanto', () => {
  it('describe el tiempo transcurrido en palabras', () => {
    expect(haceCuanto(new Date('2026-12-08T11:59:40Z'), AHORA)).toBe('ahora')
    expect(haceCuanto(new Date('2026-12-08T11:20:00Z'), AHORA)).toBe('hace 40 min')
    expect(haceCuanto(new Date('2026-12-08T07:00:00Z'), AHORA)).toBe('hace 5 h')
    expect(haceCuanto(new Date('2026-12-07T10:00:00Z'), AHORA)).toBe('hace 1 día')
    expect(haceCuanto(new Date('2026-11-16T10:00:00Z'), AHORA)).toBe('hace 22 días')
    expect(haceCuanto(new Date('2026-09-01T10:00:00Z'), AHORA)).toBe('hace 3 meses')
  })
})

describe('construirActividad', () => {
  const actores = [
    { id: 1, nombre: 'Alcaldía', fuente: 'manual', created_at: '2026-11-16T02:14:00Z' },
    { id: 2, nombre: 'Veeduría', fuente: 'manual', created_at: '2026-11-16T02:15:00Z' },
    { id: 3, nombre: 'DIAN', fuente: 'entidad_publica', created_at: '2026-12-01T10:00:00Z', ultima_sync: '2026-12-05T08:00:00Z' },
    { id: 4, nombre: 'DNP', fuente: 'entidad_publica', created_at: '2026-12-01T10:00:00Z', ultima_sync: '2026-12-05T08:01:00Z' },
  ]

  it('agrupa por día los actores creados y las entidades sincronizadas', () => {
    const lista = construirActividad({ actores })
    expect(lista).toHaveLength(2)
    expect(lista[0].tipo).toBe('sincronizacion')
    expect(lista[0].titulo).toBe('2 entidades públicas sincronizadas')
    expect(lista[1].titulo).toBe('2 actores registrados')
  })

  it('ordena de lo más reciente a lo más antiguo y pone el nombre del actor', () => {
    const lista = construirActividad({
      actores,
      alertas: [{ id: 9, actor_id: 2, titulo: 'Riesgo alto', nivel: 'critical', created_at: '2026-12-07T09:00:00Z' }],
      compromisos: [
        { id: 5, actor_id: 1, titulo: 'Mesa técnica', estado: 'cumplido', created_at: '2026-12-02T09:00:00Z', updated_at: '2026-12-06T09:00:00Z' },
      ],
      relacionamientos: [{ id: 7, actor_id: 1, tipo: 'reunion_presencial', fecha: '2026-12-08T09:00:00Z' }],
    })
    expect(lista.map((e) => e.tipo)).toEqual([
      'relacionamiento',
      'alerta',
      'compromiso_cumplido',
      'sincronizacion',
      'compromiso',
      'actor',
    ])
    expect(lista[0].titulo).toBe('Interacción registrada: reunion presencial')
    expect(lista[1].detalle).toBe('Veeduría')
  })

  it('ignora registros sin fecha y respeta el límite', () => {
    const lista = construirActividad(
      {
        actores,
        alertas: [
          { id: 1, actor_id: 1, titulo: 'Sin fecha' },
          { id: 2, actor_id: 1, titulo: 'A', created_at: '2026-12-07T09:00:00Z' },
          { id: 3, actor_id: 1, titulo: 'B', created_at: '2026-12-07T10:00:00Z' },
        ],
      },
      2
    )
    expect(lista.map((e) => e.titulo)).toEqual(['B', 'A'])
  })

  it('devuelve una lista vacía cuando no hay nada registrado', () => {
    expect(construirActividad({})).toEqual([])
  })
})
