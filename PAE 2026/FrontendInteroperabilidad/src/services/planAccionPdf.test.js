import { describe, expect, it } from 'vitest'
import { construirPlan, nombreDelPlan } from './planAccionPdf'
import { construirInforme } from './informePdf'

const perfil = {
  nombre: 'Alcaldía de Quibdó', sector: 'Interior', departamento: 'Chocó', estado: 'pending', probabilidad: 63.9,
  registrada: { nivel: 2, nivel_nombre: 'Básico', puntaje: 34 },
  estimacion: { puntaje: 27.3, nivel: 2, nivel_nombre: 'Básico' },
  calidad: { porcentaje: 35.7, completos: 5, revisados: 14, faltan: [{ campo: 'Responsable de TI', detalle: 'Falta el nombre.' }] },
  voz: 'Soy Alcaldía de Quibdó, del sector Interior.',
  acciones: [
    { clave: 'liderazgo', accion: 'Establecer el responsable.', detalle: 'Falta el responsable de TI.', lineamientos: ['LI.IOP.OG.04'], ganancia: 10, seguimiento: { estado: 'en_curso' } },
    { clave: 'normatividad', accion: 'Documentar la normatividad.', detalle: 'Está en proceso.', lineamientos: ['LI.IOP.LG.01'], ganancia: 6.2 },
  ],
  comparacion: [{ nombre: 'Servicios activos', valor: 2, conectadas: 1 }],
  parecidas: ['ADRES'],
}

const panorama = {
  modelo: { entrenado: true, algoritmo: 'Bosque aleatorio', muestras: 124, conectadas: 77, pliegues: 5, exactitud: 80.6, linea_base: 62.1, lectura: 'Acierta 8 de cada 10.', factores: [{ nombre: 'Servicios activos', peso: 100 }] },
  proyeccion: { disponible: true, supuesto: 'Ritmo supuesto.', puntos: [0, 12].map((mes) => ({ mes, etiqueta: mes ? '+12 meses' : 'Hoy', conservador: 62, probable: 62 + mes, optimista: 62 + mes, entidades: { conservador: 77, probable: 77 + mes, optimista: 77 + mes } })) },
  calidad: { promedio: 40.2, campos_faltantes: [{ campo: 'Responsable de TI', entidades: 124 }] },
  candidatas: [{ nombre: 'DNP', sector: 'Hacienda', probabilidad: 81.6, primera_accion: 'Liderazgo' }],
  prioridad_sectores: [{ nombre: 'Interior', pendientes: 30, esperadas: 6.4, parecido_medio: 21.3 }],
  acciones_frecuentes: [{ accion: 'Establecer el responsable.', lineamientos: ['LI.IOP.OG.04'], entidades: 124, ganancia_media: 10 }],
}

describe('plan de acción por entidad', () => {
  it('genera un PDF con encabezado desde la primera página', () => {
    const doc = construirPlan(perfil, { generadoEn: '2026-12-08T12:00:00Z' })
    expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(1)
    expect(doc.output('arraybuffer').byteLength).toBeGreaterThan(3000)
  })

  it('no falla con una entidad sin acciones, evaluación ni comparación', () => {
    const vacio = { ...perfil, acciones: [], registrada: null, probabilidad: null, comparacion: [], parecidas: [], calidad: { porcentaje: 100, completos: 9, revisados: 9, faltan: [] } }
    expect(() => construirPlan(vacio, { elegidas: [] })).not.toThrow()
  })

  it('nombra el archivo sin tildes ni espacios', () => {
    expect(nombreDelPlan(perfil, new Date('2026-12-08T12:00:00Z'))).toBe('plan_de_accion_alcaldia-de-quibdo_2026-12-08.pdf')
  })
})

describe('capítulo de IA en el informe de la plataforma', () => {
  const datos = {
    entidades: [{ id: 1, name: 'DNP', sector_name: 'Hacienda', xroad_status: 'pending' }],
    servicios: [], evaluaciones: [], usuario: null, sector: '', generadoEn: '2026-12-08T12:00:00Z',
  }
  it('añade páginas cuando hay análisis y no falla con el modelo sin entrenar', () => {
    const sin = construirInforme(datos).getNumberOfPages()
    expect(construirInforme({ ...datos, ia: panorama }).getNumberOfPages()).toBeGreaterThan(sin)
    const sinModelo = { ...panorama, modelo: { entrenado: false, motivo: 'Faltan datos.' }, proyeccion: { disponible: false } }
    expect(() => construirInforme({ ...datos, ia: sinModelo })).not.toThrow()
  })
})
