import { MantineProvider } from '@mantine/core'
import { act, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { resolverPaso } from '../editor/animacion'
import { Cancha } from '../editor/Cancha'
import { normalizarDibujo } from '../editor/modelo'
import { AnimacionBloque } from './AnimacionBloque'

vi.mock('react-konva', () => ({
  Stage: ({ children }: { children?: ReactNode }) => <div data-testid="konva-stage">{children}</div>,
  Layer: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Group: ({ name, x, y, children }: { name?: string; x?: number; y?: number; children?: ReactNode }) => (
    <div data-testid={name ? `grupo-${name}` : undefined} data-x={x} data-y={y}>
      {children}
    </div>
  ),
  Rect: () => <div />,
  Circle: () => <div />,
  Arrow: () => <div />,
  Line: () => <div />,
  Text: ({ text }: { text?: string }) => <span>{text}</span>,
}))

const DIBUJO = {
  version: 1,
  elementos: [
    { id: 'c', tipo: 'jugadora', puesto: 'coach' },
    { id: 'j1', tipo: 'jugadora', puesto: 'punta' },
    { id: 'j2', tipo: 'jugadora', puesto: 'libero' },
  ],
  pasos: [
    { posiciones: { c: { x: 1, y: 1 }, j1: { x: 0, y: 0 }, j2: { x: 5, y: 5 } } },
    { duracionMs: 1000, posiciones: { j1: { x: 6, y: 0 } } },
  ],
}

const UN_PASO = { ...DIBUJO, pasos: [DIBUJO.pasos[0]] }

function abrir(dibujo: unknown = DIBUJO, nombres: Record<string, string> = { j1: 'Ana' }) {
  return render(
    <MantineProvider env="test">
      <AnimacionBloque titulo="Saque" dibujo={dibujo} nombres={nombres} alCerrar={() => {}} />
    </MantineProvider>,
  )
}

function posicion() {
  const grupo = screen.getByTestId('grupo-j1')
  return `${grupo.getAttribute('data-x')},${grupo.getAttribute('data-y')}`
}

async function avanzar(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })
}

afterEach(() => {
  vi.useRealTimers()
})

describe('AnimacionBloque', () => {
  it('muestra el título, el dibujo quieto y el botón Reproducir', () => {
    abrir()
    expect(screen.getByRole('dialog', { name: 'Saque' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeEnabled()
    expect(screen.getByTestId('grupo-j1')).toBeInTheDocument()
  })

  it('reproduce, pausa, reanuda, termina en el último fotograma y vuelve a empezar', async () => {
    abrir()
    vi.useFakeTimers()
    const inicio = posicion()

    fireEvent.click(screen.getByRole('button', { name: 'Reproducir' }))
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeInTheDocument()
    await avanzar(500)
    const mitad = posicion()
    expect(mitad).not.toBe(inicio)

    fireEvent.click(screen.getByRole('button', { name: 'Pausar' }))
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeInTheDocument()
    await avanzar(2000)
    expect(posicion()).toBe(mitad)

    // Al reanudar sigue donde estaba y termina en el último fotograma sin repetir.
    fireEvent.click(screen.getByRole('button', { name: 'Reproducir' }))
    await avanzar(2000)
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeInTheDocument()
    const final = posicion()
    expect(final).not.toBe(inicio)
    expect(final).not.toBe(mitad)
    await avanzar(2000)
    expect(posicion()).toBe(final)

    // "Reproducir" arranca de nuevo desde el principio.
    fireEvent.click(screen.getByRole('button', { name: 'Reproducir' }))
    expect(posicion()).toBe(inicio)
    await avanzar(500)
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeInTheDocument()
    expect(posicion()).not.toBe(inicio)
    expect(posicion()).not.toBe(final)
  })

  it('con un solo paso el botón está deshabilitado y el dibujo queda quieto', () => {
    abrir(UN_PASO)
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeDisabled()
    expect(screen.getByTestId('grupo-j1')).toBeInTheDocument()
  })

  it('muestra los nombres asignados, nunca el del coach, y ninguno sin asignación', () => {
    abrir(DIBUJO, { j1: 'Ana', c: 'Coach Pérez' })
    expect(screen.getByText('Ana')).toBeInTheDocument()
    expect(screen.queryByText('Coach Pérez')).not.toBeInTheDocument()
  })

  it('numera la letra del círculo si el puesto se repite y no numera el puesto único ni al coach', () => {
    abrir(
      {
        ...DIBUJO,
        elementos: [...DIBUJO.elementos, { id: 'j3', tipo: 'jugadora', puesto: 'punta' }],
        pasos: [{ posiciones: { ...DIBUJO.pasos[0].posiciones, j3: { x: 3, y: 3 } } }],
      },
      {},
    )
    expect(screen.getByText('P1')).toBeInTheDocument()
    expect(screen.getByText('P2')).toBeInTheDocument()
    expect(screen.getByText('L')).toBeInTheDocument()
    expect(screen.queryByText('C1')).not.toBeInTheDocument()
  })

  it('sin asignaciones no hay nombres', () => {
    abrir(DIBUJO, {})
    expect(screen.queryByText('Ana')).not.toBeInTheDocument()
  })
})

describe('Cancha: nombres', () => {
  function cancha(nombres?: Record<string, string>) {
    const dibujo = normalizarDibujo(DIBUJO)
    const vacio = () => {}
    return render(
      <Cancha
        dibujo={dibujo}
        pasoIndice={0}
        estados={resolverPaso(dibujo, 0)}
        modoReproduccion
        seleccionadoId={null}
        alSeleccionar={vacio}
        alMover={vacio}
        alMoverExtremo={vacio}
        alRedimensionarEsquina={vacio}
        alCambiarCurva={vacio}
        alSoltarNuevo={vacio}
        nombres={nombres}
      />,
    )
  }

  it('sin la prop no dibuja ningún nombre', () => {
    cancha()
    expect(screen.getByTestId('grupo-j1')).toBeInTheDocument()
    expect(screen.queryByText('Ana')).not.toBeInTheDocument()
  })

  it('con la prop dibuja el nombre de la jugadora y no el del coach', () => {
    cancha({ j1: 'Ana', c: 'Coach Pérez' })
    expect(screen.getByText('Ana')).toBeInTheDocument()
    expect(screen.queryByText('Coach Pérez')).not.toBeInTheDocument()
  })
})
