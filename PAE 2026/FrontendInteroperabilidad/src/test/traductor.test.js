import { describe, it, expect } from 'vitest'
import { tr } from '../i18n/traductor'

describe('traductor de la plataforma', () => {
  it('traduce un texto exacto a inglés y portugués', () => {
    expect(tr('Cerrar sesión', 'en')).toBe('Sign out')
    expect(tr('Cerrar sesión', 'pt')).toBe('Sair da sessão')
  })

  it('en español deja el texto igual', () => {
    expect(tr('Cerrar sesión', 'es')).toBe('Cerrar sesión')
  })

  it('rellena los números de los textos con cifras', () => {
    expect(tr('Página 2 de 9', 'en')).toBe('Page 2 of 9')
  })

  it('no toca nombres propios con «de»', () => {
    expect(tr('Ministerio de Educación', 'en')).toBe('Ministerio de Educación')
    expect(tr('Universidad de Nariño', 'pt')).toBe('Universidad de Nariño')
  })

  it('conserva los espacios de alrededor y respeta las mayúsculas', () => {
    expect(tr('  Cancelar ', 'en')).toBe('  Cancel ')
    expect(tr('CANCELAR', 'en')).toBe('CANCEL')
  })

  it('traduce un párrafo frase por frase', () => {
    expect(tr('Ya estoy conectada a X-Road. No tengo servicios activos registrados.', 'en')).toBe(
      'I am already connected to X-Road. I have no active services recorded.',
    )
  })

  it('en una plantilla traduce el valor solo si es una entrada del diccionario', () => {
    expect(tr('Soy Alcaldía de Pasto, del sector Educación.', 'en')).toBe('I am Alcaldía de Pasto, from the Education sector.')
  })

  it('deja igual lo que no conoce', () => {
    expect(tr('Texto que no está en el diccionario', 'en')).toBe('Texto que no está en el diccionario')
  })
})

describe('textos con varias líneas', () => {
  it('traduce cada línea de una celda', () => {
    expect(tr('Ley 1273 de 2009\nDelitos informáticos', 'en')).toBe('Law 1273 of 2009\nComputer crimes')
  })
})
