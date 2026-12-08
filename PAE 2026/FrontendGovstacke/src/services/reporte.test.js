import { describe, it, expect } from 'vitest'
import { csvActores, etiquetaMitchell, textoResumen } from './reporte'
import { estaVencido } from '../constants/actores'

describe('archivos de reportes', () => {
  it('arma el CSV con etiquetas legibles y coma decimal', () => {
    const csv = csvActores([
      { nombre: 'Veeduría; "Norte"', tipo: 'veeduria', tipo_mitchell: 'definitivo', nivel_prioridad: 'prioridad_alta', indice_priorizacion: 82.5, indice_relacionamiento: 50.25, riesgo_conflicto: 75, posicion: 60, expresion_sugerida: 'Delegación', compromisos: 2, alertas: 1 },
    ])
    const [cabecera, fila] = csv.split('\r\n')
    expect(cabecera.split(';')).toHaveLength(12)
    expect(fila).toBe('"Veeduría; ""Norte""";Veedurías;Valorado;Definitivo;Alta;82,5;50,25;75;60;Delegación;2;1')
  })

  it('deja en blanco las cifras de un actor sin valorar', () => {
    const fila = csvActores([{ nombre: 'Entidad', tipo: 'entidad_publica', sin_valorar: true, nivel_prioridad: 'monitoreo', indice_priorizacion: 0, riesgo_conflicto: 0 }]).split('\r\n')[1]
    expect(fila).toBe('Entidad;Entidad pública (sincronizada);Sin valorar;;;;;;;;0;0')
  })

  it('neutraliza textos que una hoja de cálculo leería como fórmula', () => {
    expect(csvActores([{ nombre: '=SUMA(A1)', tipo: 'empresa', sin_valorar: true }]).split('\r\n')[1].startsWith("'=SUMA(A1)")).toBe(true)
  })

  it('escribe el resumen con sus recomendaciones', () => {
    const texto = textoResumen({ resumen: { total_actores: 134, actores_valorados: 10, pendientes_evaluacion: 124 }, recomendaciones: [{ severidad: 'alta', titulo: 'Desescalar', detalle: 'Mediar', actores: ['A', 'B'] }] }, new Date(2026, 11, 8))
    expect(texto).toContain('Actores registrados: 134')
    expect(texto).toContain('Pendientes de valoración: 124')
    expect(texto).toContain('1. [ALTA] Desescalar')
    expect(texto).toContain('Actores: A, B')
  })

  it('traduce la clasificación de Mitchell', () => {
    expect(etiquetaMitchell('expectante_peligroso')).toBe('Expectante · peligroso')
    expect(etiquetaMitchell('otro_valor')).toBe('otro valor')
  })
})

describe('compromisos vencidos', () => {
  const ahora = new Date('2026-12-08T12:00:00')
  it('solo cuenta los abiertos con fecha pasada', () => {
    expect(estaVencido({ estado: 'pendiente', fecha_vencimiento: '2026-12-01T12:00:00' }, ahora)).toBe(true)
    expect(estaVencido({ estado: 'en_progreso', fecha_vencimiento: '2026-12-20T12:00:00' }, ahora)).toBe(false)
    expect(estaVencido({ estado: 'cumplido', fecha_vencimiento: '2026-12-01T12:00:00' }, ahora)).toBe(false)
    expect(estaVencido({ estado: 'pendiente', fecha_vencimiento: null }, ahora)).toBe(false)
  })
})
