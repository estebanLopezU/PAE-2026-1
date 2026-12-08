import { describe, expect, it } from 'vitest'
import { arco, capitalDe, conexionesDe, departamentosDe, posicionesEnMapa, ubicarNodos } from './geoRed'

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
