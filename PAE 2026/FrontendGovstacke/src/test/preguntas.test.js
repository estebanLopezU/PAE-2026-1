import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { GUIAS } from '../constants/guias'
import { formatoTiempo, textoPlano, trozos } from '../services/preguntas'

const PREGUNTAS = JSON.parse(readFileSync(`${process.cwd()}/public/tutoriales/preguntas.json`, 'utf-8'))

describe('panel «¿Preguntas?»', () => {
  it('cada video tutorial tiene al menos una pregunta a fondo con su tramo de video', () => {
    for (const g of Object.values(GUIAS)) {
      const lista = PREGUNTAS[g.video]
      expect(lista?.length, g.video).toBeGreaterThan(0)
      for (const p of lista) {
        expect(p.pregunta.startsWith('¿'), p.pregunta).toBe(true)
        expect(p.puntos.length, p.pregunta).toBeGreaterThan(0)
        expect(p.fin, p.pregunta).toBeGreaterThan(p.inicio + 10)
      }
    }
  })

  it('los tramos de un mismo video no se cruzan', () => {
    for (const lista of Object.values(PREGUNTAS)) {
      for (let i = 1; i < lista.length; i += 1) expect(lista[i].inicio).toBeGreaterThanOrEqual(lista[i - 1].fin)
    }
  })

  it('formatea tiempos y separa los resaltados', () => {
    expect(formatoTiempo(83.4)).toBe('1:23')
    expect(formatoTiempo(5)).toBe('0:05')
    expect(trozos('Riesgo **70 o más** → crítica')).toEqual([
      { texto: 'Riesgo ', fuerte: false },
      { texto: '70 o más', fuerte: true },
      { texto: ' → crítica', fuerte: false },
    ])
    expect(textoPlano('= Índice = **a** + b')).toBe('Índice = a + b')
  })
})
