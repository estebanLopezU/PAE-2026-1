import { describe, it, expect } from 'vitest'
import { cuadranteDe, iniciales, lecturaCuadrantes, repartoCuadrantes, resumenMapa } from './mapaActores'

const actores = [
  { nombre: 'A', poder: 90, interes: 80, urgencia: 10 },
  { nombre: 'B', poder: 85, interes: 20, urgencia: 60 },
  { nombre: 'C', poder: 50, interes: 50, urgencia: 49 },
  { nombre: 'D', poder: 10, interes: 70, urgencia: 0 },
]

describe('mapa dinámico de actores', () => {
  it('ubica a cada actor en su cuadrante y cuenta 50 como alto', () => {
    expect(cuadranteDe(actores[0], 'poder', 'interes')).toBe('alto_alto')
    expect(cuadranteDe(actores[1], 'poder', 'interes')).toBe('alto_bajo')
    expect(cuadranteDe(actores[2], 'poder', 'interes')).toBe('alto_alto')
    expect(cuadranteDe(actores[3], 'poder', 'interes')).toBe('bajo_alto')
    expect(repartoCuadrantes(actores, 'poder', 'interes')).toEqual({ alto_alto: 2, alto_bajo: 1, bajo_alto: 1, bajo_bajo: 0 })
  })

  it('da la lectura clásica para poder e interés', () => {
    const l = lecturaCuadrantes('poder', 'interes')
    expect(l.alto_alto[0]).toBe('Gestionar de cerca')
    expect(l.alto_bajo[0]).toBe('Mantener satisfechos')
    expect(l.bajo_alto[0]).toBe('Mantener informados')
  })

  it('intercambia los cuadrantes mixtos cuando los ejes se cruzan', () => {
    const l = lecturaCuadrantes('interes', 'poder')
    expect(l.alto_alto[0]).toBe('Gestionar de cerca')
    // Interés alto (X) y poder bajo (Y): les importa pero tienen poco poder.
    expect(l.alto_bajo[0]).toBe('Mantener informados')
    expect(l.bajo_alto[0]).toBe('Mantener satisfechos')
  })

  it('arma una lectura genérica para parejas sin nombre propio', () => {
    const l = lecturaCuadrantes('poder', 'urgencia')
    expect(l.alto_alto[0]).toBe('Alto en ambos')
    expect(l.alto_bajo[0]).toBe('Más poder')
    expect(l.bajo_alto[0]).toBe('Más urgencia')
  })

  it('resume dónde está la mayoría', () => {
    expect(resumenMapa(actores, 'poder', 'interes')).toBe('2 de 4 actores valorados están en «Gestionar de cerca».')
    expect(resumenMapa(actores.slice(0, 1), 'poder', 'interes')).toBe('Los 1 actores valorados están en «Gestionar de cerca».')
    expect(resumenMapa([], 'poder', 'interes')).toBe('')
  })

  it('saca iniciales legibles', () => {
    expect(iniciales('Veeduría Ciudadana')).toBe('VC')
    expect(iniciales('Alcaldía de [Municipio]')).toBe('AM')
    expect(iniciales('DIAN')).toBe('D')
    expect(iniciales('')).toBe('?')
  })
})
