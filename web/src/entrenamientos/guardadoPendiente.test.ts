import { describe, expect, it, vi } from 'vitest'

import { registrarGuardado, trasGuardar } from './guardadoPendiente'

function pendiente<T = void>() {
  let resolver!: (valor: T) => void
  let rechazar!: (error: unknown) => void
  const promesa = new Promise<T>((res, rej) => {
    resolver = res
    rechazar = rej
  })
  return { promesa, resolver, rechazar }
}

describe('guardadoPendiente', () => {
  it('sin guardados pendientes llama en el momento', async () => {
    const hacer = vi.fn(() => Promise.resolve('listo'))
    const resultado = trasGuardar(hacer)
    expect(hacer).toHaveBeenCalledTimes(1)
    await expect(resultado).resolves.toBe('listo')
  })

  it('con un guardado pendiente espera a que termine', async () => {
    const guardado = pendiente()
    registrarGuardado(guardado.promesa)
    const hacer = vi.fn(() => Promise.resolve('listo'))
    const resultado = trasGuardar(hacer)
    await Promise.resolve()
    expect(hacer).not.toHaveBeenCalled()

    guardado.resolver()
    await expect(resultado).resolves.toBe('listo')
    expect(hacer).toHaveBeenCalledTimes(1)
  })

  it('un guardado que falla no bloquea', async () => {
    const guardado = pendiente()
    registrarGuardado(guardado.promesa)
    const hacer = vi.fn(() => Promise.resolve('listo'))
    const resultado = trasGuardar(hacer)

    guardado.rechazar(new Error('falló'))
    await expect(resultado).resolves.toBe('listo')
    expect(hacer).toHaveBeenCalledTimes(1)
  })

  it('un guardado que encola otro antes de terminar hace esperar a los dos', async () => {
    const primero = pendiente()
    const segundo = pendiente()
    registrarGuardado(primero.promesa)
    const hacer = vi.fn(() => Promise.resolve('listo'))
    const resultado = trasGuardar(hacer)

    registrarGuardado(segundo.promesa)
    primero.resolver()
    await new Promise((r) => setTimeout(r, 0))
    expect(hacer).not.toHaveBeenCalled()

    segundo.resolver()
    await expect(resultado).resolves.toBe('listo')
    expect(hacer).toHaveBeenCalledTimes(1)
  })
})
