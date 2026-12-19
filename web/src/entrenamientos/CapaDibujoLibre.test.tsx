import { MantineProvider } from '@mantine/core'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { BarraDibujoLibre, CapaDibujoLibre } from './CapaDibujoLibre'
import {
  agregarPuntoSiDista,
  caminoSvgDeTrazo,
  clienteAPuntoCancha,
  type ColorTrazoLibre,
  type TrazoLibre,
} from './trazosLibres'

const RECT_CANCHA = { left: 100, top: 50, width: 560, height: 300 }

function fijarRect(elemento: Element, rect: Partial<DOMRect> = RECT_CANCHA) {
  Object.defineProperty(elemento, 'getBoundingClientRect', {
    configurable: true,
    value: () => ({
      x: rect.left ?? 0,
      y: rect.top ?? 0,
      left: rect.left ?? 0,
      top: rect.top ?? 0,
      width: rect.width ?? 0,
      height: rect.height ?? 0,
      right: (rect.left ?? 0) + (rect.width ?? 0),
      bottom: (rect.top ?? 0) + (rect.height ?? 0),
      toJSON: () => ({}),
    }),
  })
}

function renderConMantine(ui: React.ReactElement) {
  return render(<MantineProvider env="test">{ui}</MantineProvider>)
}

describe('trazosLibres', () => {
  it('convierte coordenadas de cliente al espacio 28 × 15, limita bordes y rechaza rects vacíos', () => {
    expect(clienteAPuntoCancha(100, 50, RECT_CANCHA)).toEqual({ x: 0, y: 0 })
    expect(clienteAPuntoCancha(380, 200, RECT_CANCHA)).toEqual({ x: 14, y: 7.5 })
    expect(clienteAPuntoCancha(660, 350, RECT_CANCHA)).toEqual({ x: 28, y: 15 })
    expect(clienteAPuntoCancha(0, 0, RECT_CANCHA)).toEqual({ x: 0, y: 0 })
    expect(clienteAPuntoCancha(999, 999, RECT_CANCHA)).toEqual({ x: 28, y: 15 })
    expect(clienteAPuntoCancha(100, 50, { left: 0, top: 0, width: 0, height: 300 })).toBeNull()
    expect(clienteAPuntoCancha(100, 50, { left: 0, top: 0, width: 560, height: 0 })).toBeNull()
    expect(clienteAPuntoCancha(Number.NaN, 50, RECT_CANCHA)).toBeNull()
  })

  it('filtra puntos muy cercanos devolviendo la misma referencia', () => {
    const inicial = [{ x: 10, y: 5 }]
    expect(agregarPuntoSiDista(inicial, { x: 10.02, y: 5.02 })).toBe(inicial)

    const conSegundo = agregarPuntoSiDista(inicial, { x: 11, y: 5 })
    expect(conSegundo).not.toBe(inicial)
    expect(conSegundo).toEqual([
      { x: 10, y: 5 },
      { x: 11, y: 5 },
    ])
  })

  it('genera path SVG para cero, uno o varios puntos', () => {
    expect(caminoSvgDeTrazo([])).toBe('')
    expect(caminoSvgDeTrazo([{ x: 4, y: 6 }])).toBe('M 4 6 L 4 6')
    expect(
      caminoSvgDeTrazo([
        { x: 1, y: 2 },
        { x: 3.5, y: 4 },
        { x: 10, y: 12 },
      ]),
    ).toBe('M 1 2 L 3.5 4 L 10 12')
  })
})

describe('CapaDibujoLibre', () => {
  it('dibuja con touch, pen y mouse en coordenadas 28 × 15 con touch-action: none', () => {
    const alAgregarTrazo = vi.fn<(trazo: TrazoLibre) => void>()
    renderConMantine(
      <CapaDibujoLibre activo color="azul" trazos={[]} alAgregarTrazo={alAgregarTrazo} />,
    )

    const capa = screen.getByTestId('capa-dibujo-libre')
    fijarRect(capa)
    expect(capa).toHaveAttribute('viewBox', '0 0 28 15')
    expect(capa).toHaveAttribute('data-activo', 'true')
    expect(capa).toHaveStyle({ touchAction: 'none', pointerEvents: 'auto' })

    const casos: Array<{ pointerType: string; pointerId: number; dx: number }> = [
      { pointerType: 'touch', pointerId: 1, dx: 0 },
      { pointerType: 'pen', pointerId: 2, dx: 20 },
      { pointerType: 'mouse', pointerId: 3, dx: 40 },
    ]

    for (const caso of casos) {
      fireEvent.pointerDown(capa, {
        pointerType: caso.pointerType,
        pointerId: caso.pointerId,
        isPrimary: true,
        button: 0,
        clientX: 100 + caso.dx,
        clientY: 50,
      })
      fireEvent.pointerMove(capa, {
        pointerType: caso.pointerType,
        pointerId: caso.pointerId,
        isPrimary: true,
        clientX: 200 + caso.dx,
        clientY: 150,
      })
      fireEvent.pointerUp(capa, {
        pointerType: caso.pointerType,
        pointerId: caso.pointerId,
        isPrimary: true,
        clientX: 380 + caso.dx,
        clientY: 200,
      })
    }

    expect(alAgregarTrazo).toHaveBeenCalledTimes(3)
    expect(alAgregarTrazo.mock.calls[0][0]).toMatchObject({
      color: 'azul',
      puntos: [
        { x: 0, y: 0 },
        { x: 5, y: 5 },
        { x: 14, y: 7.5 },
      ],
    })
  })

  it('un toque simple genera un trazo visible de un punto', () => {
    const alAgregarTrazo = vi.fn<(trazo: TrazoLibre) => void>()
    renderConMantine(
      <CapaDibujoLibre activo color="rojo" trazos={[]} alAgregarTrazo={alAgregarTrazo} />,
    )

    const capa = screen.getByTestId('capa-dibujo-libre')
    fijarRect(capa)
    fireEvent.pointerDown(capa, {
      pointerType: 'touch',
      pointerId: 1,
      isPrimary: true,
      button: 0,
      clientX: 380,
      clientY: 200,
    })
    fireEvent.pointerUp(capa, {
      pointerType: 'touch',
      pointerId: 1,
      isPrimary: true,
      clientX: 380,
      clientY: 200,
    })

    expect(alAgregarTrazo).toHaveBeenCalledTimes(1)
    expect(alAgregarTrazo.mock.calls[0][0].puntos).toEqual([{ x: 14, y: 7.5 }])
  })

  it('ignora punteros secundarios y clic derecho', () => {
    const alAgregarTrazo = vi.fn()
    renderConMantine(
      <CapaDibujoLibre activo color="rojo" trazos={[]} alAgregarTrazo={alAgregarTrazo} />,
    )

    const capa = screen.getByTestId('capa-dibujo-libre')
    fijarRect(capa)

    fireEvent.pointerDown(capa, {
      pointerType: 'touch',
      pointerId: 2,
      isPrimary: false,
      clientX: 200,
      clientY: 100,
    })
    fireEvent.pointerUp(capa, { pointerType: 'touch', pointerId: 2, isPrimary: false })

    fireEvent.pointerDown(capa, {
      pointerType: 'mouse',
      pointerId: 1,
      isPrimary: true,
      button: 2,
      clientX: 200,
      clientY: 100,
    })
    fireEvent.pointerUp(capa, { pointerType: 'mouse', pointerId: 1, isPrimary: true })

    expect(alAgregarTrazo).not.toHaveBeenCalled()
  })

  it('descarta el trazo en curso si llega pointerCancel', () => {
    const alAgregarTrazo = vi.fn()
    renderConMantine(
      <CapaDibujoLibre activo color="amarillo" trazos={[]} alAgregarTrazo={alAgregarTrazo} />,
    )

    const capa = screen.getByTestId('capa-dibujo-libre')
    fijarRect(capa)

    fireEvent.pointerDown(capa, {
      pointerType: 'touch',
      pointerId: 1,
      isPrimary: true,
      button: 0,
      clientX: 120,
      clientY: 60,
    })
    fireEvent.pointerMove(capa, {
      pointerType: 'touch',
      pointerId: 1,
      isPrimary: true,
      clientX: 240,
      clientY: 160,
    })
    expect(screen.getAllByTestId('trazo-libre')).toHaveLength(1)

    fireEvent.pointerCancel(capa, { pointerType: 'touch', pointerId: 1, isPrimary: true })
    expect(screen.queryAllByTestId('trazo-libre')).toHaveLength(0)
    expect(alAgregarTrazo).not.toHaveBeenCalled()
  })

  it('cuando está inactiva desactiva eventos pero mantiene visibles los trazos', () => {
    const alAgregarTrazo = vi.fn()
    const existentes: TrazoLibre[] = [
      { id: 1, color: 'rojo', puntos: [{ x: 2, y: 2 }, { x: 8, y: 6 }] },
      { id: 2, color: 'amarillo', puntos: [{ x: 10, y: 3 }, { x: 20, y: 12 }] },
    ]
    renderConMantine(
      <CapaDibujoLibre
        activo={false}
        color="rojo"
        trazos={existentes}
        alAgregarTrazo={alAgregarTrazo}
      />,
    )

    const capa = screen.getByTestId('capa-dibujo-libre')
    fijarRect(capa)
    expect(capa).toHaveAttribute('data-activo', 'false')
    expect(capa).toHaveStyle({ pointerEvents: 'none' })
    expect(screen.getAllByTestId('trazo-libre')).toHaveLength(2)

    fireEvent.pointerDown(capa, {
      pointerType: 'mouse',
      pointerId: 1,
      isPrimary: true,
      button: 0,
      clientX: 200,
      clientY: 100,
    })
    fireEvent.pointerUp(capa, { pointerType: 'mouse', pointerId: 1, isPrimary: true })
    expect(alAgregarTrazo).not.toHaveBeenCalled()
  })
})

describe('BarraDibujoLibre', () => {
  it('muestra tres colores, permite elegirlos y deshabilita acciones sin trazos', () => {
    const alElegirColor = vi.fn<(c: ColorTrazoLibre) => void>()
    const alDeshacer = vi.fn()
    const alBorrarTodo = vi.fn()

    const { rerender } = renderConMantine(
      <BarraDibujoLibre
        color="rojo"
        cantidadTrazos={0}
        alElegirColor={alElegirColor}
        alDeshacer={alDeshacer}
        alBorrarTodo={alBorrarTodo}
      />,
    )

    const colores = within(screen.getByRole('group', { name: 'Color del trazo' }))
    expect(colores.getByRole('button', { name: 'Rojo' })).toHaveAttribute('aria-pressed', 'true')
    expect(colores.getByRole('button', { name: 'Azul' })).toHaveAttribute('aria-pressed', 'false')
    expect(colores.getByRole('button', { name: 'Amarillo' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('button', { name: 'Deshacer' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Borrar todo' })).toBeDisabled()

    fireEvent.click(colores.getByRole('button', { name: 'Amarillo' }))
    expect(alElegirColor).toHaveBeenCalledWith('amarillo')

    rerender(
      <MantineProvider env="test">
        <BarraDibujoLibre
          color="amarillo"
          cantidadTrazos={2}
          alElegirColor={alElegirColor}
          alDeshacer={alDeshacer}
          alBorrarTodo={alBorrarTodo}
        />
      </MantineProvider>,
    )

    expect(screen.getByRole('button', { name: 'Deshacer' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Borrar todo' })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: 'Deshacer' }))
    fireEvent.click(screen.getByRole('button', { name: 'Borrar todo' }))
    expect(alDeshacer).toHaveBeenCalledTimes(1)
    expect(alBorrarTodo).toHaveBeenCalledTimes(1)
  })
})
