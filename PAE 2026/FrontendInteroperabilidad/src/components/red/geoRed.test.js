import { describe, expect, it } from 'vitest'
import { arco, capitalDe, claveDepartamento, conexionesDe, departamentosDe, posicionesEn3D, posicionesEnMapa, ubicarNodos } from './geoRed'

const nodos = [
  { id: '1', name: 'A', level: 'entity', department: 'Antioquia', latitude: 6.2, longitude: -75.5 },
  { id: '2', name: 'B', level: 'entity', department: 'Antioquia', latitude: 6.2, longitude: -75.5 },
  { id: '3', name: 'C', level: 'entity', department: 'Cauca', latitude: 2.4, longitude: -76.6 },
  { id: '4', name: 'D', level: 'entity', department: 'Cauca', latitude: null, longitude: null },
  { id: 'hub-x', name: 'Sector', level: 'hub' },
]
const enlaces = [
  { source: '1', target: '3', type: 'data', protocol: 'X-Road' },
  { source: '3', target: '1', type: 'data', protocol: 'REST' },
  { source: '1', target: '2', type: 'data', protocol: 'SOAP' },
  { source: 'hub-x', target: '1', type: 'structural' },
  { source: { id: '4' }, target: { id: '2' }, type: 'data', protocol: 'X-Road' },
]

describe('ubicarNodos', () => {
  it('omite las entidades sin coordenadas y separa las que coinciden', () => {
    const u = ubicarNodos(nodos.filter((n) => n.level === 'entity'))
    expect(u.map((x) => x.nodo.id)).toEqual(['1', '2', '3', '4'])
    expect(u[0].posicion).not.toEqual(u[1].posicion)
    expect(u[2].posicion).toEqual([2.4, -76.6])
  })

  it('sin coordenadas usa la capital del departamento, y sin departamento no la ubica', () => {
    expect(ubicarNodos([{ id: '4', department: 'Cauca', latitude: null, longitude: null }])[0].posicion).toEqual([2.44, -76.61])
    expect(ubicarNodos([{ id: '9', department: null, latitude: null, longitude: null }])).toEqual([])
    expect(capitalDe('N. Santander')).toEqual([7.89, -72.5])
    expect(capitalDe('Bogotá D.C.')).toEqual([4.61, -74.08])
  })
})

describe('posicionesEnMapa', () => {
  it('ubica el núcleo, los sectores y las entidades', () => {
    const p = posicionesEnMapa([...nodos, { id: 'root', level: 'root' }])
    expect(p.get('root')).toEqual([4.61, -74.08])
    expect(p.has('hub-x')).toBe(true)
    expect(p.get('3')).toEqual([2.4, -76.6])
  })
})

describe('arco', () => {
  it('empieza y termina en los extremos y se curva', () => {
    const p = arco([0, 0], [0, 10])
    expect(p[0]).toEqual([0, 0])
    expect(p[p.length - 1]).toEqual([0, 10])
    expect(Math.abs(p[9][0])).toBeGreaterThan(0.1)
  })
})

describe('conexionesDe', () => {
  it('lista las entidades conectadas con una entidad, con conteo y protocolos', () => {
    const c = conexionesDe(['1'], nodos, enlaces)
    expect(c.map((f) => [f.node.id, f.linkCount])).toEqual([['3', 2], ['2', 1]])
    expect(c[0].protocolos).toEqual(['REST', 'X-Road'])
  })

  it('para un departamento ignora las conexiones internas', () => {
    const c = conexionesDe(['1', '2'], nodos, enlaces)
    expect(c.map((f) => f.node.id).sort()).toEqual(['3', '4'])
  })
})

describe('departamentosDe', () => {
  it('cuenta entidades por departamento en orden alfabético', () => {
    expect(departamentosDe(nodos)).toEqual([{ nombre: 'Antioquia', total: 2 }, { nombre: 'Cauca', total: 2 }])
  })
})

describe('claveDepartamento', () => {
  it('reconoce el mismo departamento escrito de formas distintas', () => {
    expect(claveDepartamento('Bogota Capital District')).toBe(claveDepartamento('Bogotá D.C.'))
    expect(claveDepartamento('Norte de Santander')).toBe(claveDepartamento('N. Santander'))
    expect(claveDepartamento('Archipiélago de San Andrés, Providencia y Santa Catalina')).toBe(claveDepartamento('San Andrés'))
    expect(claveDepartamento('Santander')).not.toBe(claveDepartamento('Norte de Santander'))
  })
})

describe('abanico de un cúmulo', () => {
  it('abre en espiral las entidades amontonadas en una misma ciudad, sin repetir posición', () => {
    const bogota = Array.from({ length: 30 }, (_, i) => ({ id: `b${i}`, sector: i % 2 ? 'Salud' : 'Interior', latitude: 4.6 + i * 0.001, longitude: -74.08 }))
    const u = ubicarNodos(bogota)
    expect(u).toHaveLength(30)
    expect(new Set(u.map((x) => x.posicion.join(','))).size).toBe(30)
    const lejos = Math.max(...u.map((x) => Math.hypot(x.posicion[0] - 4.615, x.posicion[1] + 74.08)))
    expect(lejos).toBeGreaterThan(0.4)
    expect(lejos).toBeLessThan(1)
  })
})

describe('posicionesEn3D', () => {
  it('pone el núcleo al centro y da posición a sectores y entidades', () => {
    const p = posicionesEn3D([{ id: 'root', level: 'root' }, { id: 'h', level: 'hub' }, { id: 'e', level: 'entity', hubId: 'h' }])
    expect(p.get('root')).toEqual([0, 0, 0])
    expect(p.get('h')).toHaveLength(3)
    expect(p.get('e').every(Number.isFinite)).toBe(true)
  })
})
