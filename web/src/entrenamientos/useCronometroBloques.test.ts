import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  calcularVistaCronometro,
  formatearMinutosSegundos,
  useCronometroBloques,
} from './useCronometroBloques'

async function avanzar(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })
}

afterEach(() => {
  vi.useRealTimers()
})

describe('calcularVistaCronometro', () => {
  it('formatea minutos y segundos incluso por encima de 60 minutos', () => {
    expect(formatearMinutosSegundos(0)).toBe('00:00')
    expect(formatearMinutosSegundos(83)).toBe('01:23')
    expect(formatearMinutosSegundos(3905)).toBe('65:05')
  })

  it('calcula cuenta regresiva, punto exacto en 00:00 y tiempo de más', () => {
    expect(calcularVistaCronometro(0, 15)).toEqual({
      texto: '15:00',
      excedido: false,
      cuentaRegresiva: true,
    })
    expect(calcularVistaCronometro(125_000, 15)).toEqual({
      texto: '12:55',
      excedido: false,
      cuentaRegresiva: true,
    })
    expect(calcularVistaCronometro(15 * 60_000, 15)).toEqual({
      texto: '00:00',
      excedido: false,
      cuentaRegresiva: true,
    })
    expect(calcularVistaCronometro(15 * 60_000 + 1_000, 15)).toEqual({
      texto: '+00:01',
      excedido: true,
      cuentaRegresiva: true,
    })
    expect(calcularVistaCronometro(15 * 60_000 + 83_000, 15)).toEqual({
      texto: '+01:23',
      excedido: true,
      cuentaRegresiva: true,
    })
  })

  it('calcula cuenta hacia arriba cuando no hay duración y para duraciones grandes', () => {
    expect(calcularVistaCronometro(0, null)).toEqual({
      texto: '00:00',
      excedido: false,
      cuentaRegresiva: false,
    })
    expect(calcularVistaCronometro(65_000, null)).toEqual({
      texto: '01:05',
      excedido: false,
      cuentaRegresiva: false,
    })
    expect(calcularVistaCronometro(0, 90)).toEqual({
      texto: '90:00',
      excedido: false,
      cuentaRegresiva: true,
    })
  })
})

describe('useCronometroBloques', () => {
  it('en bloque con duración arranca en pausa, descuenta hasta 00:00 y sigue en tiempo de más', async () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useCronometroBloques(1, 2))

    expect(result.current.corriendo).toBe(false)
    expect(result.current.cuentaRegresiva).toBe(true)
    expect(result.current.texto).toBe('02:00')
    expect(result.current.excedido).toBe(false)

    await avanzar(5_000)
    expect(result.current.texto).toBe('02:00')

    act(() => result.current.iniciar())
    expect(result.current.corriendo).toBe(true)

    await avanzar(30_000)
    expect(result.current.texto).toBe('01:30')
    expect(result.current.excedido).toBe(false)

    await avanzar(90_000)
    expect(result.current.texto).toBe('00:00')
    expect(result.current.excedido).toBe(false)

    await avanzar(83_000)
    expect(result.current.corriendo).toBe(true)
    expect(result.current.texto).toBe('+01:23')
    expect(result.current.excedido).toBe(true)
  })

  it('en bloque sin duración arranca en pausa en 00:00 y cuenta hacia arriba', async () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useCronometroBloques(10, null))

    expect(result.current.corriendo).toBe(false)
    expect(result.current.cuentaRegresiva).toBe(false)
    expect(result.current.texto).toBe('00:00')
    expect(result.current.excedido).toBe(false)

    act(() => result.current.alternar())
    await avanzar(5_000)
    expect(result.current.texto).toBe('00:05')
    expect(result.current.excedido).toBe(false)

    await avanzar(60_000)
    expect(result.current.texto).toBe('01:05')
    expect(result.current.excedido).toBe(false)
  })

  it('pausa conservando subsegundos al reanudar y reinicia solo el bloque actual', async () => {
    vi.useFakeTimers()
    const { result, rerender } = renderHook(
      ({ id, duracion }: { id: number; duracion: number | null }) => useCronometroBloques(id, duracion),
      { initialProps: { id: 1, duracion: 1 as number | null } },
    )

    // Avanza 600ms, pausa; al reanudar otros 600ms completa el primer segundo (1200ms).
    act(() => result.current.iniciar())
    await avanzar(600)
    act(() => result.current.pausar())
    expect(result.current.corriendo).toBe(false)
    expect(result.current.texto).toBe('01:00')

    await avanzar(10_000)
    expect(result.current.texto).toBe('01:00')

    act(() => result.current.iniciar())
    await avanzar(600)
    expect(result.current.texto).toBe('00:59')

    // Cambia a bloque 2, avanza 5s y reinicia solo bloque 2.
    rerender({ id: 2, duracion: null })
    act(() => result.current.iniciar())
    await avanzar(5_000)
    expect(result.current.texto).toBe('00:05')

    act(() => result.current.reiniciar())
    expect(result.current.corriendo).toBe(false)
    expect(result.current.transcurridoMs).toBe(0)
    expect(result.current.texto).toBe('00:00')

    // Bloque 1 conserva su tiempo.
    rerender({ id: 1, duracion: 1 })
    expect(result.current.corriendo).toBe(false)
    expect(result.current.texto).toBe('00:59')
  })

  it('al cambiar de bloque pausa el anterior, conserva su tiempo y retoma al volver', async () => {
    vi.useFakeTimers()
    const { result, rerender } = renderHook(
      ({ id, duracion }: { id: number; duracion: number | null }) => useCronometroBloques(id, duracion),
      { initialProps: { id: 1, duracion: 15 as number | null } },
    )

    act(() => result.current.iniciar())
    await avanzar(5_000)
    expect(result.current.texto).toBe('14:55')

    rerender({ id: 2, duracion: null })
    expect(result.current.corriendo).toBe(false)
    expect(result.current.texto).toBe('00:00')

    act(() => result.current.iniciar())
    await avanzar(3_000)
    expect(result.current.texto).toBe('00:03')

    // Al volver a bloque 1 sigue en pausa donde quedó (no corrió mientras estaba en bloque 2).
    rerender({ id: 1, duracion: 15 })
    expect(result.current.corriendo).toBe(false)
    expect(result.current.texto).toBe('14:55')

    await avanzar(4_000)
    expect(result.current.texto).toBe('14:55')

    act(() => result.current.alternar())
    await avanzar(2_000)
    expect(result.current.texto).toBe('14:53')

    rerender({ id: 2, duracion: null })
    expect(result.current.corriendo).toBe(false)
    expect(result.current.texto).toBe('00:03')
  })
})
