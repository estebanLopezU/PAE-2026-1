import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { GUIAS, guiaDe } from '../constants/guias'
import { navigation } from '../components/layout/Layout'

describe('guías de cada sección', () => {
  it('cada opción del menú tiene su guía completa y su video', () => {
    for (const { href } of navigation) {
      const g = guiaDe(href)
      expect(g, href).toBeTruthy()
      for (const campo of ['titulo', 'que', 'antes', 'usuario', 'admin', 'video']) expect(g[campo], `${href}.${campo}`).toBeTruthy()
      expect(g.conforma.length, href).toBeGreaterThan(0)
      expect(g.pasos.length, href).toBeGreaterThan(0)
    }
  })

  it('los enlaces de «siguiente paso» apuntan a secciones con guía', () => {
    for (const g of Object.values(GUIAS)) if (g.siguiente) expect(GUIAS[g.siguiente.ruta], g.siguiente.ruta).toBeTruthy()
  })

  it('ignora la barra final y no inventa guías', () => {
    expect(guiaDe('/matriz/')).toBe(GUIAS['/matriz'])
    expect(guiaDe('/')).toBe(GUIAS['/dashboard'])
    expect(guiaDe('/dashboard')).toBe(GUIAS['/dashboard'])
    expect(guiaDe('/no-existe')).toBeNull()
  })

  it('cada video tutorial existe en public/tutoriales', () => {
    for (const g of Object.values(GUIAS)) {
      const ruta = `${process.cwd()}/public/tutoriales/${g.video}.mp4`
      expect(existsSync(ruta), g.video).toBe(true)
    }
  })
})
