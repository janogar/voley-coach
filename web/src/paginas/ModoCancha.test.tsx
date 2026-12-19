import { MantineProvider } from '@mantine/core'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { registrarGuardado } from '../entrenamientos/guardadoPendiente'
import type { Bloque, EjercicioCopia, EntrenamientoCompleto } from '../entrenamientos/tipos'
import { apiFalsa, json, problema } from '../test/apiFalsa'
import { ModoCancha } from './ModoCancha'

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

const DIBUJO_DOS_PASOS = {
  version: 1,
  elementos: [
    { id: 'c', tipo: 'jugadora', puesto: 'coach' },
    { id: 'j1', tipo: 'jugadora', puesto: 'punta' },
    { id: 'j2', tipo: 'jugadora', puesto: 'punta' },
    { id: 'j3', tipo: 'jugadora', puesto: 'libero' },
  ],
  pasos: [
    { posiciones: { c: { x: 1, y: 1 }, j1: { x: 0, y: 0 }, j2: { x: 2, y: 0 }, j3: { x: 5, y: 5 } } },
    { duracionMs: 1000, posiciones: { j1: { x: 6, y: 0 } } },
  ],
}

const DIBUJO_UN_PASO = {
  version: 1,
  elementos: [{ id: 'j1', tipo: 'jugadora', puesto: 'armadora' }],
  pasos: [{ posiciones: { j1: { x: 2, y: 2 } } }],
}

function copia(datos: Partial<EjercicioCopia> = {}): EjercicioCopia {
  return {
    nombre: 'Saque',
    objetivo: 'SAQUE',
    descripcion: null,
    nivel: 'INICIAL',
    duracionMinutos: 15,
    etiquetas: [],
    cantidadJugadoras: 3,
    materiales: ['pelota'],
    dibujo: DIBUJO_DOS_PASOS,
    ...datos,
  }
}

function bloqueEjercicio(datos: Partial<Bloque> = {}): Bloque {
  return {
    id: 1,
    tipo: 'EJERCICIO',
    titulo: 'Saque flotado',
    duracionMinutos: 15,
    notas: 'Apuntar a zona 5',
    ejercicioId: 10,
    ejercicio: copia(),
    asignaciones: [
      { elementoId: 'j1', jugadoraId: 1, jugadoraNombre: 'Ana' },
      { elementoId: 'c', jugadoraId: 9, jugadoraNombre: 'Coach Pérez' },
    ],
    ...datos,
  }
}

function bloqueLibre(datos: Partial<Bloque> = {}): Bloque {
  return {
    id: 2,
    tipo: 'LIBRE',
    titulo: 'Entrada en calor',
    duracionMinutos: null,
    notas: 'Trote suave\nMovilidad articular',
    ejercicioId: null,
    ejercicio: null,
    asignaciones: [],
    ...datos,
  }
}

function entrenamiento(datos: Partial<EntrenamientoCompleto> = {}): EntrenamientoCompleto {
  return {
    id: 1,
    equipoId: 1,
    equipoNombre: 'Sub 16',
    fecha: '2026-03-20',
    hora: '18:00',
    objetivo: 'Recepción',
    estado: 'PLANIFICADO',
    version: 1,
    creadoEn: '2026-03-01T00:00:00Z',
    actualizadoEn: '2026-03-01T00:00:00Z',
    bloques: [
      bloqueEjercicio({ id: 1, titulo: 'Saque flotado', duracionMinutos: 15, notas: 'Apuntar a zona 5' }),
      bloqueLibre({ id: 2, titulo: 'Charla técnica', duracionMinutos: null, notas: 'Repasar rotación 1' }),
      bloqueEjercicio({
        id: 3,
        titulo: 'Defensa estática',
        duracionMinutos: 10,
        notas: null,
        ejercicio: copia({ dibujo: DIBUJO_UN_PASO }),
        asignaciones: [],
      }),
    ],
    ...datos,
  }
}

function montar(ruta = '/entrenamientos/1/cancha') {
  const router = createMemoryRouter(
    [
      { path: '/entrenamientos/:id/cancha', element: <ModoCancha /> },
      { path: '/entrenamientos/:id', element: <p>Armado</p> },
      { path: '/calendario', element: <p>Calendario</p> },
    ],
    { initialEntries: [ruta] },
  )
  return render(
    <MantineProvider env="test">
      <RouterProvider router={router} />
    </MantineProvider>,
  )
}

function posicionJ1() {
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

describe('ModoCancha', () => {
  it('recorre los bloques con Anterior y Siguiente, muestra posición, título, duración y enlace Salir', async () => {
    apiFalsa({ 'GET /api/entrenamientos/1': json(entrenamiento()) })

    montar()

    expect(await screen.findByText('Bloque 1 de 3')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Saque flotado' })).toBeInTheDocument()
    expect(screen.getByText('15 min')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Salir' })).toHaveAttribute('href', '/entrenamientos/1')
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeEnabled()

    // Pasa al bloque libre (sin duración prevista).
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getByText('Bloque 2 de 3')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Charla técnica' })).toBeInTheDocument()
    expect(screen.queryByText(/min$/)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeEnabled()

    // Pasa al último bloque.
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getByText('Bloque 3 de 3')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Defensa estática' })).toBeInTheDocument()
    expect(screen.getByText('10 min')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeDisabled()

    // Vuelve al bloque 2.
    fireEvent.click(screen.getByRole('button', { name: 'Anterior' }))
    expect(screen.getByText('Bloque 2 de 3')).toBeInTheDocument()
  })

  it('en bloque con ejercicio muestra cancha, nombres (sin el coach), puestos repetidos numerados y controles', async () => {
    apiFalsa({ 'GET /api/entrenamientos/1': json(entrenamiento()) })

    montar()

    expect(await screen.findByTestId('konva-stage')).toBeInTheDocument()
    expect(screen.getByText('Ana')).toBeInTheDocument()
    expect(screen.queryByText('Coach Pérez')).not.toBeInTheDocument()
    expect(screen.getByText('P1')).toBeInTheDocument()
    expect(screen.getByText('P2')).toBeInTheDocument()
    expect(screen.getByText('L')).toBeInTheDocument()

    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Paso anterior' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Paso siguiente' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Repetir' })).toBeEnabled()

    const velocidades = within(screen.getByRole('group', { name: 'Velocidad' }))
    expect(velocidades.getByRole('button', { name: '0,5×' })).toBeEnabled()
    expect(velocidades.getByRole('button', { name: '1×' })).toHaveAttribute('aria-pressed', 'true')
    expect(velocidades.getByRole('button', { name: '1,5×' })).toBeEnabled()
    expect(velocidades.getByRole('button', { name: '2×' })).toBeEnabled()
  })

  it('con un solo paso deshabilita todos los controles de reproducción pero deja habilitado Notas', async () => {
    apiFalsa({
      'GET /api/entrenamientos/1': json(
        entrenamiento({
          bloques: [
            bloqueEjercicio({
              notas: 'Posición de base baja',
              ejercicio: copia({ dibujo: DIBUJO_UN_PASO }),
            }),
          ],
        }),
      ),
    })

    montar()

    await screen.findByTestId('konva-stage')
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Paso anterior' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Paso siguiente' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Repetir' })).toBeDisabled()
    const velocidades = within(screen.getByRole('group', { name: 'Velocidad' }))
    for (const etiqueta of ['0,5×', '1×', '1,5×', '2×']) {
      expect(velocidades.getByRole('button', { name: etiqueta })).toBeDisabled()
    }
    expect(screen.getByRole('button', { name: 'Notas' })).toBeEnabled()
  })

  it('al cambiar de bloque la animación queda en pausa al inicio y conserva repetir y velocidad', async () => {
    apiFalsa({
      'GET /api/entrenamientos/1': json(
        entrenamiento({
          bloques: [
            bloqueEjercicio({ id: 1, titulo: 'Bloque A' }),
            bloqueEjercicio({ id: 2, titulo: 'Bloque B', notas: null }),
          ],
        }),
      ),
    })

    montar()
    await screen.findByRole('heading', { name: 'Bloque A' })
    vi.useFakeTimers()

    const inicio = posicionJ1()
    fireEvent.click(screen.getByRole('button', { name: 'Repetir' }))
    fireEvent.click(within(screen.getByRole('group', { name: 'Velocidad' })).getByRole('button', { name: '2×' }))
    fireEvent.click(screen.getByRole('button', { name: 'Reproducir' }))
    await avanzar(250)
    expect(posicionJ1()).not.toBe(inicio)

    // Pasa al bloque B: debe volver al inicio y quedar en pausa, conservando repetir y velocidad.
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getByRole('heading', { name: 'Bloque B' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeInTheDocument()
    expect(posicionJ1()).toBe(inicio)
    expect(screen.getByRole('button', { name: 'Repetir' })).toHaveAttribute('aria-pressed', 'true')
    expect(
      within(screen.getByRole('group', { name: 'Velocidad' })).getByRole('button', { name: '2×' }),
    ).toHaveAttribute('aria-pressed', 'true')
  })

  it('oculta las notas del bloque con ejercicio hasta tocar Notas, las cierra al cambiar y omite el botón sin notas', async () => {
    apiFalsa({ 'GET /api/entrenamientos/1': json(entrenamiento()) })

    montar()
    await screen.findByRole('heading', { name: 'Saque flotado' })

    expect(screen.queryByText('Apuntar a zona 5')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Notas' }))
    const dialogo = screen.getByRole('dialog', { name: 'Notas — Saque flotado' })
    expect(within(dialogo).getByText('Apuntar a zona 5')).toBeInTheDocument()

    // Al cambiar de bloque se cierran las notas.
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    // El bloque 3 es de ejercicio sin notas: no aparece el botón Notas.
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getByRole('heading', { name: 'Defensa estática' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Notas' })).not.toBeInTheDocument()
  })

  it('muestra el bloque libre con título y notas, sin cancha, controles ni botón Notas', async () => {
    apiFalsa({ 'GET /api/entrenamientos/1': json(entrenamiento({ bloques: [bloqueLibre()] })) })

    montar()

    expect(await screen.findByRole('heading', { name: 'Entrada en calor' })).toBeInTheDocument()
    expect(screen.getByText(/Trote suave/)).toBeInTheDocument()
    expect(screen.getByText(/Movilidad articular/)).toBeInTheDocument()
    expect(screen.queryByTestId('konva-stage')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Reproducir' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Notas' })).not.toBeInTheDocument()
  })

  it('muestra el indicador de carga mientras espera la respuesta', () => {
    apiFalsa({ 'GET /api/entrenamientos/1': () => new Promise<Response>(() => {}) })

    montar()

    expect(screen.getByLabelText('Cargando')).toBeInTheDocument()
  })

  it('avisa cuando no hay bloques y ofrece volver al armado', async () => {
    apiFalsa({ 'GET /api/entrenamientos/1': json(entrenamiento({ bloques: [] })) })

    montar()

    expect(await screen.findByText('Este entrenamiento no tiene bloques.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver al armado' })).toHaveAttribute('href', '/entrenamientos/1')
  })

  it('avisa si el entrenamiento está cancelado y no muestra bloques ni cancha', async () => {
    apiFalsa({ 'GET /api/entrenamientos/1': json(entrenamiento({ estado: 'CANCELADO' })) })

    montar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Este entrenamiento está cancelado.')
    expect(screen.queryByText('Saque flotado')).not.toBeInTheDocument()
    expect(screen.queryByTestId('konva-stage')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver al armado' })).toHaveAttribute('href', '/entrenamientos/1')
  })

  it('muestra no encontrado ante 404 y ante id no numérico sin pedir nada', async () => {
    apiFalsa({ 'GET /api/entrenamientos/1': problema(404, 'Not Found', 'No existe') })
    const { unmount } = montar()
    expect(await screen.findByRole('heading', { name: 'Entrenamiento no encontrado' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver al calendario' })).toHaveAttribute('href', '/calendario')
    unmount()

    const pedidos = apiFalsa({})
    montar('/entrenamientos/abc/cancha')
    expect(screen.getByRole('heading', { name: 'Entrenamiento no encontrado' })).toBeInTheDocument()
    expect(pedidos).toHaveLength(0)
  })

  it('si falla la carga muestra el error y permite reintentar', async () => {
    let llamadas = 0
    apiFalsa({
      'GET /api/entrenamientos/1': () =>
        ++llamadas === 1 ? problema(500, 'Internal Server Error', 'Error temporal') : json(entrenamiento()),
    })

    montar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Error temporal')
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText('Bloque 1 de 3')).toBeInTheDocument()
    expect(llamadas).toBe(2)
  })

  it('espera a que termine un guardado pendiente antes de pedir los datos', async () => {
    let resolverGuardado!: () => void
    const guardado = new Promise<void>((resolve) => {
      resolverGuardado = resolve
    })
    registrarGuardado(guardado)
    const pedidos = apiFalsa({ 'GET /api/entrenamientos/1': json(entrenamiento()) })

    montar()

    expect(screen.getByLabelText('Cargando')).toBeInTheDocument()
    expect(pedidos).toHaveLength(0)

    await act(async () => {
      resolverGuardado()
    })

    await waitFor(() => expect(pedidos).toHaveLength(1))
    expect(await screen.findByText('Bloque 1 de 3')).toBeInTheDocument()
  })
})
