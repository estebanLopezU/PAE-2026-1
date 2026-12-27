import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('../services/api', () => ({
  default: { get: vi.fn() },
  authApi: { me: vi.fn() },
  fuentesApi: { sincronizar: vi.fn(() => Promise.resolve({ data: { mensaje: 'Actualización iniciada.' } })) },
}))

const { default: EvidenciasOficiales, SelloCriterio } = await import('../components/evaluacion/EvidenciasOficiales')
const { construirInforme } = await import('../services/informePdf')
const { fuentesDelSector } = await import('../services/pdfExportService')

const evidencias = {
  ultima_actualizacion: '2026-12-27T10:00:00Z',
  con_alguna_evidencia: true,
  fuentes: {
    furag: { encontrada: true, puntaje: 73.94, vigencia: '2025', url_verificacion: 'https://www.datos.gov.co/resource/daed-z4fw.json?x',
             detalle: { historial: { 2024: 70.5, 2025: 73.94 }, indices: { POL07: { promedio_grupo: 70 }, I15: { puntaje: 50 } } } },
    ita: { encontrada: true, puntaje: 100, vigencia: '2026', url_verificacion: 'https://www.datos.gov.co/resource/im79-n45d.json?x', detalle: { auditoria: null } },
    datos_abiertos: { encontrada: false },
  },
  criterios: {},
}

let contenedor
afterEach(() => contenedor?.remove())

async function pintar(elemento) {
  contenedor = document.createElement('div')
  document.body.appendChild(contenedor)
  await act(async () => createRoot(contenedor).render(elemento))
  return contenedor
}

describe('Evidencias oficiales en la evaluación', () => {
  it('muestra el dato de cada fuente con su enlace y avisa la que no tiene', async () => {
    const c = await pintar(<EvidenciasOficiales datos={evidencias} />)
    expect(c.textContent).toContain('73,94')
    expect(c.textContent).toContain('2024: 70,5')
    expect(c.textContent).toContain('autodiagnóstico reportado a la Procuraduría')
    expect(c.textContent).toContain('No se encontraron conjuntos de datos')
    const enlaces = [...c.querySelectorAll('a')].map((a) => a.href)
    expect(enlaces.some((h) => h.includes('daed-z4fw'))).toBe(true)
    // El usuario solo ve: el botón de actualizar es del administrador.
    expect(c.textContent).not.toContain('Actualizar ahora')
  })

  it('el administrador puede pedir una actualización inmediata', async () => {
    const c = await pintar(<EvidenciasOficiales datos={evidencias} admin />)
    const boton = [...c.querySelectorAll('button')].find((b) => b.textContent.includes('Actualizar ahora'))
    await act(async () => boton.click())
    expect(c.querySelector('[role="status"]').textContent).toContain('Actualización iniciada')
  })

  it('el sello dice de dónde sale el respaldo o por qué no hay', async () => {
    const c = await pintar(<div>
      <SelloCriterio criterio={{ con_evidencia: true, dominio: 'Técnico', respaldos: [{ fuente: 'FURAG', indicador: 'Arquitectura', valor: 57.14, unidad: '/100', url: 'https://x' }] }} />
      <SelloCriterio criterio={{ con_evidencia: false, nota: 'Ninguna fuente pública mide esto.' }} />
    </div>)
    expect(c.textContent).toContain('Con evidencia oficial')
    expect(c.textContent).toContain('FURAG · Arquitectura: 57,14/100')
    expect(c.textContent).toContain('Sin evidencia oficial')
  })
})

describe('Evidencias oficiales en el informe PDF', () => {
  const fuentes = {
    total_entidades: 2, con_furag: 1, con_ita: 1, con_datos_abiertos: 0, sin_evidencia: 1, ultima_actualizacion: '2026-12-27T10:00:00Z',
    entidades: [
      { entity_id: 1, nombre: 'Entidad 1', furag_gobierno_digital: 73.9, furag_vigencia: '2025', ita: 100, ita_periodo: '2026' },
      { entity_id: 2, nombre: 'Entidad 2' },
    ],
  }
  const datos = {
    entidades: [{ id: 1, name: 'Entidad 1', sector_name: 'Salud', xroad_status: 'connected' }, { id: 2, name: 'Entidad 2', sector_name: 'Educación', xroad_status: 'pending' }],
    servicios: [], evaluaciones: [], generadoEn: '2026-12-27T15:00:00Z',
  }

  it('agrega la sección cuando hay datos de las fuentes', () => {
    const sin = construirInforme(datos).getNumberOfPages()
    expect(construirInforme({ ...datos, fuentes }).getNumberOfPages()).toBeGreaterThan(sin)
  })

  it('al filtrar por sector recalcula la cobertura', () => {
    const f = fuentesDelSector(fuentes, new Set([2]))
    expect([f.total_entidades, f.con_furag, f.sin_evidencia]).toEqual([1, 0, 1])
    expect(fuentesDelSector(null, new Set())).toBeNull()
  })
})
