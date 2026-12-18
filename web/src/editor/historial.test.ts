import { describe, expect, it } from 'vitest'

import {
  crearHistorial,
  deshacer,
  MAX_HISTORIAL,
  puedeDeshacer,
  puedeRehacer,
  registrarCambio,
  rehacer,
} from './historial'

describe('historial', () => {
  it('inicia sin pasado ni futuro y deshacer/rehacer son no-op en los extremos', () => {
    const inicial = crearHistorial('a')

    expect(inicial.presente).toBe('a')
    expect(puedeDeshacer(inicial)).toBe(false)
    expect(puedeRehacer(inicial)).toBe(false)
    expect(deshacer(inicial)).toBe(inicial)
    expect(rehacer(inicial)).toBe(inicial)
  })

  it('ignora cambios idénticos por Object.is', () => {
    const inicial = crearHistorial(10)
    expect(registrarCambio(inicial, 10)).toBe(inicial)
  })

  it('registra cambios, deshace, rehace y limpia el futuro ante un nuevo cambio', () => {
    let h = crearHistorial('v0')
    h = registrarCambio(h, 'v1')
    h = registrarCambio(h, 'v2')

    expect(h.presente).toBe('v2')
    expect(puedeDeshacer(h)).toBe(true)
    expect(puedeRehacer(h)).toBe(false)

    h = deshacer(h)
    expect(h.presente).toBe('v1')
    expect(puedeDeshacer(h)).toBe(true)
    expect(puedeRehacer(h)).toBe(true)

    h = deshacer(h)
    expect(h.presente).toBe('v0')
    expect(puedeDeshacer(h)).toBe(false)
    expect(puedeRehacer(h)).toBe(true)

    h = rehacer(h)
    expect(h.presente).toBe('v1')

    // Un nuevo cambio descarta el futuro ('v2').
    h = registrarCambio(h, 'v1b')
    expect(h.presente).toBe('v1b')
    expect(puedeRehacer(h)).toBe(false)
    expect(deshacer(h).presente).toBe('v1')
  })

  it('mantiene como máximo 50 cambios descartando los más antiguos', () => {
    let h = crearHistorial(0)
    for (let i = 1; i <= MAX_HISTORIAL + 10; i++) {
      h = registrarCambio(h, i)
    }

    expect(h.presente).toBe(60)
    expect(h.pasado).toHaveLength(MAX_HISTORIAL)

    let pasosDeshechos = 0
    while (puedeDeshacer(h)) {
      h = deshacer(h)
      pasosDeshechos += 1
    }
    expect(pasosDeshechos).toBe(MAX_HISTORIAL)
    expect(h.presente).toBe(10)
  })
})
