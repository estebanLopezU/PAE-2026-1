import { describe, expect, it } from 'vitest'
import { mensajeDeErrorAlRegistrar, validarEntidad } from './RegistrarEntidadModal'

const valida = { name: 'Ministerio', nit: '899999001-7', sector_id: '3' }

describe('validarEntidad', () => {
  it('acepta una entidad con nombre, NIT y sector', () => {
    expect(validarEntidad(valida)).toBeNull()
    expect(validarEntidad({ ...valida, nit: '899999001' })).toBeNull()
  })

  it('exige el nombre', () => {
    expect(validarEntidad({ ...valida, name: '   ' })).toMatch(/nombre/)
  })

  it('rechaza un NIT con letras o demasiado corto', () => {
    expect(validarEntidad({ ...valida, nit: 'ABC123' })).toMatch(/NIT/)
    expect(validarEntidad({ ...valida, nit: '123' })).toMatch(/NIT/)
  })

  it('exige el sector', () => {
    expect(validarEntidad({ ...valida, sector_id: '' })).toMatch(/sector/)
  })
})

describe('mensajeDeErrorAlRegistrar', () => {
  it('explica el NIT repetido', () => {
    const error = { response: { status: 400, data: { detail: 'NIT already exists' } } }
    expect(mensajeDeErrorAlRegistrar(error)).toMatch(/Ya existe/)
  })

  it('explica la falta de permisos', () => {
    expect(mensajeDeErrorAlRegistrar({ response: { status: 403, data: {} } })).toMatch(/administrador/)
  })

  it('da un mensaje general si no hay respuesta', () => {
    expect(mensajeDeErrorAlRegistrar(new Error('red'))).toMatch(/No se pudo/)
  })
})

describe('NIT real', () => {
  it('exige 9 dígitos y acepta puntos o dígito de verificación', () => {
    expect(validarEntidad({ ...valida, nit: '899.999.001-7' })).toBeNull()
    expect(validarEntidad({ ...valida, nit: '12345678' })).toMatch(/9 dígitos/)
  })
})
