import { describe, expect, it } from 'vitest'
import { writeFileSync } from 'node:fs'
import { construirInforme, limpiar, resumirDatos } from './informePdf'

const entidad = (id, extra = {}) => ({
  id, name: `Entidad ${id}`, acronym: `E${id}`, nit: `90000000${id}`, sector_name: 'Salud',
  department: 'Antioquia', xroad_status: 'connected', services_count: 1, maturity_level: 3, ...extra,
})
const evaluacion = (entity_id, score, extra = {}) => ({
  id: entity_id * 10, entity_id, overall_score: score, overall_level: score >= 75 ? 4 : score >= 50 ? 3 : score >= 25 ? 2 : 1,
  legal_domain_score: score, organizational_domain_score: score, semantic_domain_score: score - 10,
  technical_domain_score: score + 5, assessor_name: 'Estimación automática', assessment_date: '2026-12-01T00:00:00Z', ...extra,
})

const datos = {
  entidades: [entidad(1), entidad(2, { xroad_status: 'pending', sector_name: 'Educación' }), entidad(3, { xroad_status: 'not_connected' })],
  servicios: [
    { id: 1, entity_id: 1, protocol: 'REST', category: 'Consulta', status: 'active', documentation_url: 'https://d' },
    { id: 2, entity_id: 1, protocol: 'SOAP', category: 'Consulta', status: 'inactive' },
  ],
  evaluaciones: [evaluacion(1, 80), evaluacion(2, 40, { assessor_name: 'Auditor' }), evaluacion(1, 10, { id: 5, assessment_date: '2026-01-01T00:00:00Z' })],
  usuario: { name: 'Ana', role: 'admin' },
  generadoEn: '2026-12-07T15:00:00Z',
}

describe('resumirDatos', () => {
  const r = resumirDatos(datos)

  it('cuenta las entidades por estado de conexión', () => {
    expect([r.totalEntidades, r.conectadas, r.pendientes, r.sinConexion]).toEqual([3, 1, 1, 1])
    expect(r.listaPendientes).toHaveLength(2)
  })

  it('usa solo la última evaluación de cada entidad', () => {
    expect(r.evaluadas).toBe(2)
    expect(r.madurezPromedio).toBe(60)
    expect(r.porNivel.find((n) => n.nivel === 4).cantidad).toBe(1)
  })

  it('distingue estimaciones automáticas de las demás', () => {
    expect([r.automaticas, r.deReferencia]).toEqual([1, 1])
  })

  it('solo cuenta como activos los servicios activos', () => {
    expect([r.totalServicios, r.serviciosActivos, r.conDocumentacion]).toEqual([2, 1, 1])
  })
})

describe('limpiar', () => {
  it('reemplaza los caracteres que la fuente del PDF no tiene', () => {
    expect(limpiar('a — b “c” …')).toBe('a - b "c" ...')
    expect(limpiar('Bogotá · Ñ')).toBe('Bogotá · Ñ')
    expect(limpiar(null)).toBe('')
  })
})

describe('construirInforme', () => {
  it('genera un PDF válido con todas las secciones, encabezado y pie', () => {
    const doc = construirInforme(datos)
    const bytes = Buffer.from(doc.output('arraybuffer'))
    expect(bytes.subarray(0, 5).toString()).toBe('%PDF-')
    expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(9)
    if (process.env.PDF_SALIDA) writeFileSync(process.env.PDF_SALIDA, bytes)
  })

  it('no falla sin servicios ni evaluaciones', () => {
    const doc = construirInforme({ entidades: [entidad(1, { maturity_level: null })], servicios: [], evaluaciones: [], generadoEn: '2026-12-07T15:00:00Z' })
    expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(9)
  })
})
