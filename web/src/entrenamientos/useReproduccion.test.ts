import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { normalizarDibujo } from '../editor/modelo'
import { useReproduccion } from './useReproduccion'

const TRES_PASOS = normalizarDibujo({
  version: 1,
  elementos: [{ id: 'j1', tipo: 'jugadora', puesto: 'punta' }],
  pasos: [
    { posiciones: { j1: { x: 0, y: 0 } } },
    { duracionMs: 1000, posiciones: { j1: { x: 4, y: 0 } } },
    { duracionMs: 1000, posiciones: { j1: { x: 8, y: 0 } } },
  ],
})

const OTRO_DIBUJO = normalizarDibujo({
  version: 1,
  elementos: [{ id: 'j2', tipo: 'jugadora', puesto: 'libero' }],
  pasos: [
    { posiciones: { j2: { x: 1, y: 1 } } },
    { duracionMs: 1000, posiciones: { j2: { x: 5, y: 1 } } },
  ],
})

const UN_PASO = normalizarDibujo({
  version: 1,
  elementos: [{ id: 'j1', tipo: 'jugadora', puesto: 'punta' }],
  pasos: [{ posiciones: { j1: { x: 0, y: 0 } } }],
})

async function avanzar(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })
}

afterEach(() => {
  vi.useRealTimers()
})

describe('useReproduccion', () => {
  it('reproduce, pausa, termina en el último fotograma y vuelve a empezar al alternar', async () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useReproduccion(TRES_PASOS))

    expect(result.current.cantidadPasos).toBe(3)
    expect(result.current.reproduciendo).toBe(false)
    expect(result.current.repetir).toBe(false)
    expect(result.current.velocidad).toBe(1)
    expect(result.current.fotograma.estados.j1?.x).toBe(0)

    act(() => result.current.alternar())
    expect(result.current.reproduciendo).toBe(true)

    await avanzar(500)
    const xMitad = result.current.fotograma.estados.j1?.x ?? 0
    expect(xMitad).toBeGreaterThan(0)
    expect(xMitad).toBeLessThan(4)

    act(() => result.current.alternar())
    expect(result.current.reproduciendo).toBe(false)
    await avanzar(1000)
    expect(result.current.fotograma.estados.j1?.x).toBe(xMitad)

    act(() => result.current.alternar())
    await avanzar(2500)
    expect(result.current.reproduciendo).toBe(false)
    expect(result.current.fotograma.pasoIndice).toBe(2)
    expect(result.current.fotograma.estados.j1?.x).toBe(8)

    act(() => result.current.alternar())
    expect(result.current.reproduciendo).toBe(true)
    expect(result.current.fotograma.pasoIndice).toBe(0)
    expect(result.current.fotograma.estados.j1?.x).toBe(0)
  })

  it('respeta la velocidad y permite cambiarla en medio de la reproducción', async () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useReproduccion(TRES_PASOS))

    // Velocidad 2x: en 500ms reales avanza 1000ms (fin del primer tramo, x=4).
    act(() => {
      result.current.cambiarVelocidad(2)
      result.current.alternar()
    })
    await avanzar(500)
    const xTrasDoble = result.current.fotograma.estados.j1?.x ?? 0
    expect(xTrasDoble).toBeCloseTo(4, 0)

    // Cambia a 0.5x en medio de la reproducción: en 1000ms reales avanza ~500ms (x~6).
    act(() => result.current.cambiarVelocidad(0.5))
    await avanzar(1000)
    const xTrasLento = result.current.fotograma.estados.j1?.x ?? 0
    expect(xTrasLento).toBeGreaterThan(xTrasDoble)
    expect(xTrasLento).toBeLessThan(8)
    expect(result.current.reproduciendo).toBe(true)
    expect(result.current.velocidad).toBe(0.5)
  })

  it('con repetir activo vuelve al principio sin pausarse al llegar al final', async () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useReproduccion(TRES_PASOS))

    act(() => {
      result.current.alternarRepetir()
      result.current.alternar()
    })
    expect(result.current.repetir).toBe(true)

    await avanzar(2500)
    expect(result.current.reproduciendo).toBe(true)
    const x = result.current.fotograma.estados.j1?.x ?? 0
    expect(x).toBeGreaterThan(0)
    expect(x).toBeLessThan(4)
  })

  it('avanza y retrocede paso a paso, pausa y respeta los extremos', async () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useReproduccion(TRES_PASOS))

    act(() => result.current.pasoAnterior())
    expect(result.current.fotograma.pasoIndice).toBe(0)

    act(() => result.current.alternar())
    await avanzar(200)
    expect(result.current.reproduciendo).toBe(true)

    act(() => result.current.pasoSiguiente())
    expect(result.current.reproduciendo).toBe(false)
    expect(result.current.fotograma.pasoIndice).toBe(2)
    expect(result.current.fotograma.estados.j1?.x).toBe(8)

    act(() => result.current.pasoSiguiente())
    expect(result.current.fotograma.pasoIndice).toBe(2)

    act(() => result.current.pasoAnterior())
    expect(result.current.fotograma.pasoIndice).toBe(1)
    expect(result.current.fotograma.estados.j1?.x).toBe(4)

    act(() => result.current.pasoAnterior())
    expect(result.current.fotograma.pasoIndice).toBe(0)
    expect(result.current.fotograma.estados.j1?.x).toBe(0)
  })

  it('con un solo paso no reproduce ni cambia de paso', async () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useReproduccion(UN_PASO))

    expect(result.current.cantidadPasos).toBe(1)
    act(() => {
      result.current.alternar()
      result.current.pasoSiguiente()
      result.current.pasoAnterior()
    })
    await avanzar(1000)
    expect(result.current.reproduciendo).toBe(false)
    expect(result.current.fotograma.pasoIndice).toBe(0)
  })

  it('al cambiar de dibujo o reiniciar queda en pausa al inicio y conserva repetir y velocidad', async () => {
    vi.useFakeTimers()
    const { result, rerender } = renderHook(({ dibujo }) => useReproduccion(dibujo), {
      initialProps: { dibujo: TRES_PASOS },
    })

    act(() => {
      result.current.alternarRepetir()
      result.current.cambiarVelocidad(1.5)
      result.current.alternar()
    })
    await avanzar(500)
    expect(result.current.reproduciendo).toBe(true)

    rerender({ dibujo: OTRO_DIBUJO })
    expect(result.current.reproduciendo).toBe(false)
    expect(result.current.fotograma.pasoIndice).toBe(0)
    expect(result.current.fotograma.estados.j2?.x).toBe(1)
    expect(result.current.repetir).toBe(true)
    expect(result.current.velocidad).toBe(1.5)

    act(() => result.current.alternar())
    await avanzar(400)
    expect(result.current.reproduciendo).toBe(true)

    act(() => result.current.reiniciar())
    expect(result.current.reproduciendo).toBe(false)
    expect(result.current.fotograma.pasoIndice).toBe(0)
    expect(result.current.fotograma.estados.j2?.x).toBe(1)
    expect(result.current.repetir).toBe(true)
    expect(result.current.velocidad).toBe(1.5)
  })
})
