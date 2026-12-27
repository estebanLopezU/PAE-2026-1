import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'

const respuesta = {
  generado: '2026-12-27T10:00:00',
  puntaje: 79,
  resumen: { ok: 9, avisos: 1, fallas: 2 },
  controles: [
    { nombre: 'Autenticación JWT', categoria: 'AUTH', estado: 'ok', detalle: 'Todas las rutas privadas exigen token.' },
    { nombre: 'Doble factor (MFA)', categoria: 'AUTH', estado: 'falla', detalle: 'No implementado.' },
  ],
  ultimos_7_dias: { login_ok: 4, login_fallido: 3, cuenta_bloqueada: 1 },
  ultimos_30_dias: { login_ok: 11, login_fallido: 5, cuenta_bloqueada: 1 },
  por_dia: [{ fecha: '2026-12-27', correctos: 4, fallidos: 3 }],
  eventos: [{ fecha: '2026-12-27T09:00:00', accion: 'login_fallido', usuario: 'i***@prueba.co', ip: null, detalle: null }],
  detalle_completo: false,
}

vi.mock('../services/api', () => ({
  seguridadApi: { getAuditoria: vi.fn(() => Promise.resolve({ data: respuesta })) },
}))

const { default: AuditoriaSeguridad, colorPuntaje } = await import('../pages/AuditoriaSeguridad')

let contenedor
afterEach(() => contenedor?.remove())

describe('Auditoría de seguridad', () => {
  it('muestra los datos que entrega el servidor, sin cifras inventadas', async () => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
    contenedor = document.createElement('div')
    document.body.appendChild(contenedor)
    await act(async () => {
      createRoot(contenedor).render(<AuditoriaSeguridad />)
    })
    const texto = contenedor.textContent
    expect(texto).toContain('79')
    expect(texto).toContain('9 / 2')
    expect(texto).toContain('11 en los últimos 30 días')
    expect(texto).toContain('Doble factor (MFA)')
    expect(texto).toContain('i***@prueba.co')
    expect(texto).toContain('los correos aparecen ocultos')
    for (const inventado of ['12547', '8.7 GB', 'mTLS', 'CRITICAL']) expect(texto).not.toContain(inventado)
  })

  it('colorea el puntaje según el nivel', () => {
    expect(colorPuntaje(90)).toBe('bg-emerald-500')
    expect(colorPuntaje(70)).toBe('bg-amber-500')
    expect(colorPuntaje(40)).toBe('bg-red-500')
  })
})
