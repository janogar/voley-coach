import { MantineProvider } from '@mantine/core'
import { act, createEvent, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { TIPO_ARRASTRE } from '../editor/modelo'
import { apiFalsa, json, problema } from '../test/apiFalsa'
import { Editor } from './Editor'

vi.mock('react-konva', () => {
  return {
    Stage: ({
      width,
      height,
      onClick,
      children,
    }: {
      width: number
      height: number
      onClick?: (e: unknown) => void
      children?: ReactNode
    }) => {
      const stageObj = { kind: 'stage' }
      return (
        <div
          data-testid="konva-stage"
          data-width={width}
          data-height={height}
          onClick={(e) => {
            const targetEl = e.target as HTMLElement
            const nombre = targetEl.dataset.name ?? ''
            onClick?.({
              target: {
                getStage: () => stageObj,
                name: () => nombre,
              },
            })
          }}
        >
          {children}
        </div>
      )
    },
    Layer: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
    Group: ({
      name,
      x,
      y,
      rotation,
      opacity,
      onClick,
      onDragStart,
      onDragEnd,
      children,
    }: {
      name?: string
      x?: number
      y?: number
      rotation?: number
      opacity?: number
      onClick?: (e: { cancelBubble: boolean }) => void
      onDragStart?: () => void
      onDragEnd?: (e: { target: { x: () => number; y: () => number } }) => void
      children?: ReactNode
    }) => (
      <div
        data-testid={name ? `grupo-${name}` : undefined}
        data-x={x}
        data-y={y}
        data-rotation={rotation}
        data-opacity={opacity}
        onClick={(e) => {
          e.stopPropagation()
          onClick?.({ cancelBubble: false })
        }}
        onDragStart={() => onDragStart?.()}
        onDragEnd={(e) => {
          const dx = Number(e.currentTarget.dataset.dragX ?? x ?? 0)
          const dy = Number(e.currentTarget.dataset.dragY ?? y ?? 0)
          onDragEnd?.({ target: { x: () => dx, y: () => dy } })
        }}
      >
        {children}
      </div>
    ),
    Rect: ({ name, fill }: { name?: string; fill?: string }) => (
      <div data-testid={name === 'fondo' ? 'fondo-cancha' : undefined} data-name={name} data-fill={fill} />
    ),
    Circle: ({
      name,
      x,
      y,
      fill,
      stroke,
      radius,
      onClick,
      onDragEnd,
    }: {
      name?: string
      x?: number
      y?: number
      fill?: string
      stroke?: string
      radius?: number
      onClick?: (e: { cancelBubble: boolean }) => void
      onDragEnd?: (e: { target: { x: () => number; y: () => number } }) => void
    }) => (
      <div
        data-testid={name || undefined}
        data-x={x}
        data-y={y}
        data-fill={fill}
        data-stroke={stroke}
        data-radius={radius}
        onClick={(e) => {
          e.stopPropagation()
          onClick?.({ cancelBubble: false })
        }}
        onDragEnd={(e) => {
          const dx = Number(e.currentTarget.dataset.dragX ?? x ?? 0)
          const dy = Number(e.currentTarget.dataset.dragY ?? y ?? 0)
          onDragEnd?.({ target: { x: () => dx, y: () => dy } })
        }}
      />
    ),
    Arrow: ({
      name,
      points,
      stroke,
      dash,
      opacity,
    }: {
      name?: string
      points?: number[]
      stroke?: string
      dash?: number[]
      opacity?: number
    }) => (
      <div
        data-testid={name || 'konva-arrow'}
        data-points={points ? points.join(',') : ''}
        data-stroke={stroke}
        data-dash={dash ? dash.join(',') : ''}
        data-opacity={opacity}
      />
    ),
    Line: ({ fill }: { fill?: string }) => <div data-fill={fill} />,
    Text: ({ text }: { text?: string }) => <span>{text}</span>,
  }
})

function ejercicio(extra: Record<string, unknown> = {}) {
  return {
    id: 1,
    nombre: 'Recepción en W',
    objetivo: 'RECEPCION',
    descripcion: 'Trabajo en equipo',
    nivel: 'INTERMEDIO',
    duracionMinutos: 20,
    etiquetas: ['equipo'],
    cantidadJugadoras: 1,
    materiales: ['pelota'],
    version: 3,
    creadoEn: '2026-01-01T00:00:00Z',
    actualizadoEn: '2026-01-01T00:00:00Z',
    dibujo: {
      version: 1,
      elementos: [{ id: 'j1', tipo: 'jugadora', puesto: 'armadora' }],
      pasos: [{ posiciones: { j1: { x: 4.5, y: 9 } } }],
    },
    ...extra,
  }
}

function montar(ruta = '/ejercicios/1') {
  const router = createMemoryRouter(
    [
      { path: '/ejercicios/:id', element: <Editor /> },
      { path: '/ejercicios', element: <p>Biblioteca</p> },
    ],
    { initialEntries: [ruta] },
  )
  return render(
    <MantineProvider env="test">
      <RouterProvider router={router} />
    </MantineProvider>,
  )
}

async function salir() {
  await act(async () => {
    fireEvent.click(screen.getByRole('link', { name: '← Biblioteca' }))
  })
}

afterEach(() => {
  vi.useRealTimers()
})

describe('Editor', () => {
  it('carga el ejercicio con enlace a la biblioteca, nombre y elementos guardados', async () => {
    apiFalsa({ 'GET /api/ejercicios/1': json(ejercicio()) })

    montar()

    expect(await screen.findByRole('heading', { name: 'Recepción en W' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '← Biblioteca' })).toHaveAttribute('href', '/ejercicios')
    expect(screen.getByRole('status')).toHaveTextContent('Guardado')
    expect(screen.getByTestId('grupo-j1')).toBeInTheDocument()
    expect(screen.getByTestId('grupo-j1')).toHaveTextContent('A')
  })

  it('muestra "Ejercicio no encontrado" ante 404 o id inválido', async () => {
    apiFalsa({ 'GET /api/ejercicios/99': problema(404, 'Not Found', 'No existe') })

    montar('/ejercicios/99')
    expect(await screen.findByRole('heading', { name: 'Ejercicio no encontrado' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver a la biblioteca' })).toHaveAttribute('href', '/ejercicios')

    montar('/ejercicios/no-es-numero')
    expect(screen.getAllByRole('heading', { name: 'Ejercicio no encontrado' }).length).toBeGreaterThan(0)
  })

  it('agrega por clic y por arrastre, mueve, selecciona y borra con botón y tecla Supr', async () => {
    apiFalsa({
      'GET /api/ejercicios/1': json(
        ejercicio({ dibujo: { version: 1, elementos: [], pasos: [{ posiciones: {} }] } }),
      ),
    })

    montar()
    await screen.findByRole('heading', { name: 'Recepción en W' })

    // Clic en Coach: agrega en el centro (4.5, 9) -> en escala 30 (840/28): px = 420, py = 225.
    fireEvent.click(screen.getByRole('button', { name: 'Coach' }))
    const coach = screen.getByTestId('grupo-j1')
    expect(coach).toHaveTextContent('E')
    expect(coach).toHaveAttribute('data-x', '420')
    expect(coach).toHaveAttribute('data-y', '225')

    // Soltar Pelota desde la paleta en una posición concreta (px=150 -> y=0, py=90 -> x=0).
    const cancha = screen.getByTestId('cancha-contenedor')
    const eventoDrop = createEvent.drop(cancha)
    Object.defineProperties(eventoDrop, {
      clientX: { value: 150 },
      clientY: { value: 90 },
      dataTransfer: {
        value: {
          getData: (tipo: string) => (tipo === TIPO_ARRASTRE ? JSON.stringify({ tipo: 'pelota' }) : ''),
        },
      },
    })
    fireEvent(cancha, eventoDrop)
    const pelota = screen.getByTestId('grupo-p1')
    expect(pelota).toHaveAttribute('data-x', '150')
    expect(pelota).toHaveAttribute('data-y', '90')

    // Mover la pelota a px=300, py=180.
    pelota.dataset.dragX = '300'
    pelota.dataset.dragY = '180'
    fireEvent.dragEnd(pelota)
    expect(screen.getByTestId('grupo-p1')).toHaveAttribute('data-x', '300')
    expect(screen.getByTestId('grupo-p1')).toHaveAttribute('data-y', '180')

    // Borrar la pelota seleccionada con el botón.
    fireEvent.click(screen.getByRole('button', { name: 'Borrar seleccionado' }))
    expect(screen.queryByTestId('grupo-p1')).not.toBeInTheDocument()

    // Seleccionar al coach y borrarlo con la tecla Supr (Delete).
    fireEvent.click(screen.getByTestId('grupo-j1'))
    fireEvent.keyDown(window, { key: 'Delete' })
    expect(screen.queryByTestId('grupo-j1')).not.toBeInTheDocument()
  })

  it('guarda automáticamente a los 2 segundos, muestra estados y actualiza la versión', async () => {
    let resolverPrimerPut!: (respuesta: Response) => void
    let puts = 0
    const pedidos = apiFalsa({
      'GET /api/ejercicios/1': json(
        ejercicio({ dibujo: { version: 1, elementos: [], pasos: [{ posiciones: {} }] } }),
      ),
      'PUT /api/ejercicios/1': () => {
        puts += 1
        if (puts === 1) {
          return new Promise<Response>((resolve) => {
            resolverPrimerPut = resolve
          })
        }
        return json(ejercicio({ version: 5 }))
      },
    })

    montar()
    await screen.findByRole('heading', { name: 'Recepción en W' })

    vi.useFakeTimers()

    fireEvent.click(screen.getByRole('button', { name: 'Armadora' }))
    expect(screen.getByRole('status')).toHaveTextContent('Cambios sin guardar')

    // A los 1900 ms todavía no guarda; otro cambio reinicia la espera de 2 s.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1900)
    })
    expect(pedidos.filter((p) => p.metodo === 'PUT')).toHaveLength(0)

    fireEvent.click(screen.getByRole('button', { name: 'Pelota' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1900)
    })
    expect(pedidos.filter((p) => p.metodo === 'PUT')).toHaveLength(0)

    // Al cumplirse los 2 s del último cambio dispara el PUT y muestra "Guardando…".
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100)
    })
    expect(pedidos.filter((p) => p.metodo === 'PUT')).toHaveLength(1)
    expect(screen.getByRole('status')).toHaveTextContent('Guardando…')
    expect(pedidos[1].cuerpo).toEqual({
      nombre: 'Recepción en W',
      objetivo: 'RECEPCION',
      nivel: 'INTERMEDIO',
      descripcion: 'Trabajo en equipo',
      duracionMinutos: 20,
      etiquetas: ['equipo'],
      version: 3,
      dibujo: {
        version: 1,
        elementos: [
          { id: 'j1', tipo: 'jugadora', puesto: 'armadora' },
          { id: 'p1', tipo: 'pelota' },
        ],
        pasos: [
          {
            posiciones: {
              j1: { x: 4.5, y: 9 },
              p1: { x: 4.5, y: 9 },
            },
          },
        ],
      },
    })

    // Termina el primer PUT con version: 4.
    await act(async () => {
      resolverPrimerPut(json(ejercicio({ version: 4 })))
    })
    expect(screen.getByRole('status')).toHaveTextContent('Guardado')

    // Un cambio posterior envía la versión 4 nueva.
    fireEvent.click(screen.getByRole('button', { name: 'Líbero' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })
    const putLista = pedidos.filter((p) => p.metodo === 'PUT')
    expect(putLista).toHaveLength(2)
    expect(putLista[1].cuerpo).toMatchObject({ version: 4 })
    expect(screen.getByRole('status')).toHaveTextContent('Guardado')
  })

  it('si falla el guardado muestra "No se pudo guardar" y permite reintentar', async () => {
    let puts = 0
    const pedidos = apiFalsa({
      'GET /api/ejercicios/1': json(ejercicio()),
      'PUT /api/ejercicios/1': () =>
        ++puts === 1 ? problema(500, 'Internal Server Error', 'Error temporal') : json(ejercicio({ version: 4 })),
    })

    montar()
    await screen.findByRole('heading', { name: 'Recepción en W' })
    vi.useFakeTimers()

    fireEvent.click(screen.getByRole('button', { name: 'Pelota' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })

    expect(screen.getByRole('status')).toHaveTextContent('No se pudo guardar')
    expect(screen.getByRole('alert')).toHaveTextContent('Error temporal')

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    })
    expect(pedidos.filter((p) => p.metodo === 'PUT')).toHaveLength(2)
    expect(screen.getByRole('status')).toHaveTextContent('Guardado')
  })

  it('ante un 409 detiene el guardado automático, avisa y permite cargar la versión guardada', async () => {
    let gets = 0
    let puts = 0
    const pedidos = apiFalsa({
      'GET /api/ejercicios/1': () => {
        gets += 1
        if (gets === 1) {
          return json(ejercicio())
        }
        return json(
          ejercicio({
            nombre: 'Recepción actualizada',
            version: 7,
            dibujo: {
              version: 1,
              elementos: [{ id: 'j1', tipo: 'jugadora', puesto: 'central' }],
              pasos: [{ posiciones: { j1: { x: 2, y: 4 } } }],
            },
          }),
        )
      },
      'PUT /api/ejercicios/1': () =>
        ++puts === 1 ? problema(409, 'Conflict', 'Versión vieja') : json(ejercicio({ version: 8 })),
    })

    montar()
    await screen.findByRole('heading', { name: 'Recepción en W' })
    vi.useFakeTimers()

    fireEvent.click(screen.getByRole('button', { name: 'Pelota' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })

    expect(screen.getByRole('status')).toHaveTextContent('No se pudo guardar')
    expect(screen.getByRole('alert')).toHaveTextContent('Otro dispositivo guardó este ejercicio')
    expect(screen.getByRole('button', { name: 'Cargar la versión guardada' })).toBeInTheDocument()

    // Después del 409 no vuelve a guardar solo aunque se hagan más cambios.
    fireEvent.click(screen.getByRole('button', { name: 'Opuesta' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000)
    })
    expect(pedidos.filter((p) => p.metodo === 'PUT')).toHaveLength(1)

    // Al cargar la versión guardada descarta los cambios locales y recupera la versión 7.
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Cargar la versión guardada' }))
    })
    expect(screen.getByRole('heading', { name: 'Recepción actualizada' })).toBeInTheDocument()
    expect(screen.queryByTestId('grupo-p1')).not.toBeInTheDocument()
    expect(screen.getByTestId('grupo-j1')).toHaveTextContent('C')
    expect(screen.getByRole('status')).toHaveTextContent('Guardado')

    // Un nuevo cambio vuelve a autoguardarse con la versión 7.
    fireEvent.click(screen.getByRole('button', { name: 'Punta' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })
    const putLista = pedidos.filter((p) => p.metodo === 'PUT')
    expect(putLista).toHaveLength(2)
    expect(putLista[1].cuerpo).toMatchObject({ version: 7 })
  })

  it('al salir antes de los 2 segundos guarda el último cambio en el momento y una sola vez', async () => {
    const pedidos = apiFalsa({
      'GET /api/ejercicios/1': json(ejercicio()),
      'PUT /api/ejercicios/1': json(ejercicio({ version: 4 })),
    })
    montar()
    await screen.findByRole('heading', { name: 'Recepción en W' })
    vi.useFakeTimers()

    fireEvent.click(screen.getByRole('button', { name: 'Pelota' }))
    expect(pedidos.filter((p) => p.metodo === 'PUT')).toHaveLength(0)
    await salir()

    expect(screen.getByText('Biblioteca')).toBeInTheDocument()
    const puts = pedidos.filter((p) => p.metodo === 'PUT')
    expect(puts).toHaveLength(1)
    expect(puts[0].cuerpo).toMatchObject({
      version: 3,
      dibujo: { elementos: [{ id: 'j1' }, { id: 'p1', tipo: 'pelota' }] },
    })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000)
    })
    expect(pedidos.filter((p) => p.metodo === 'PUT')).toHaveLength(1)
  })

  it('al salir sin cambios, o con todo guardado, no guarda de nuevo', async () => {
    const pedidos = apiFalsa({
      'GET /api/ejercicios/1': json(ejercicio()),
      'PUT /api/ejercicios/1': json(ejercicio({ version: 4 })),
    })
    const { unmount } = montar()
    await screen.findByRole('heading', { name: 'Recepción en W' })
    await salir()
    expect(pedidos.filter((p) => p.metodo === 'PUT')).toHaveLength(0)
    unmount()

    montar()
    await screen.findByRole('heading', { name: 'Recepción en W' })
    vi.useFakeTimers()
    fireEvent.click(screen.getByRole('button', { name: 'Pelota' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })
    expect(screen.getByRole('status')).toHaveTextContent('Guardado')
    await salir()
    expect(pedidos.filter((p) => p.metodo === 'PUT')).toHaveLength(1)
  })

  it('al salir durante un guardado, lo que cambió después se guarda con la versión nueva', async () => {
    let resolverPrimerPut!: (respuesta: Response) => void
    let puts = 0
    const pedidos = apiFalsa({
      'GET /api/ejercicios/1': json(ejercicio()),
      'PUT /api/ejercicios/1': () =>
        ++puts === 1
          ? new Promise<Response>((resolve) => {
              resolverPrimerPut = resolve
            })
          : json(ejercicio({ version: 5 })),
    })
    montar()
    await screen.findByRole('heading', { name: 'Recepción en W' })
    vi.useFakeTimers()

    fireEvent.click(screen.getByRole('button', { name: 'Pelota' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })
    expect(screen.getByRole('status')).toHaveTextContent('Guardando…')
    fireEvent.click(screen.getByRole('button', { name: 'Coach' }))
    await salir()
    // Dos guardados a la vez chocarían por la versión: el segundo espera al primero.
    expect(pedidos.filter((p) => p.metodo === 'PUT')).toHaveLength(1)

    await act(async () => {
      resolverPrimerPut(json(ejercicio({ version: 4 })))
      await vi.advanceTimersByTimeAsync(0)
    })

    const enviados = pedidos.filter((p) => p.metodo === 'PUT')
    expect(enviados).toHaveLength(2)
    expect(enviados[1].cuerpo).toMatchObject({
      version: 4,
      dibujo: { elementos: [{ id: 'j1' }, { id: 'p1' }, { puesto: 'coach' }] },
    })
  })

  it('al salir después de un guardado fallido lo intenta una vez más', async () => {
    let puts = 0
    const pedidos = apiFalsa({
      'GET /api/ejercicios/1': json(ejercicio()),
      'PUT /api/ejercicios/1': () =>
        ++puts === 1 ? problema(500, 'Internal Server Error', 'Error temporal') : json(ejercicio({ version: 4 })),
    })
    montar()
    await screen.findByRole('heading', { name: 'Recepción en W' })
    vi.useFakeTimers()

    fireEvent.click(screen.getByRole('button', { name: 'Pelota' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })
    expect(screen.getByRole('status')).toHaveTextContent('No se pudo guardar')
    await salir()

    expect(pedidos.filter((p) => p.metodo === 'PUT')).toHaveLength(2)
  })

  it('al salir después de un 409 no pisa la versión del otro dispositivo', async () => {
    const pedidos = apiFalsa({
      'GET /api/ejercicios/1': json(ejercicio()),
      'PUT /api/ejercicios/1': problema(409, 'Conflict', 'Versión vieja'),
    })
    montar()
    await screen.findByRole('heading', { name: 'Recepción en W' })
    vi.useFakeTimers()

    fireEvent.click(screen.getByRole('button', { name: 'Pelota' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })
    fireEvent.click(screen.getByRole('button', { name: 'Opuesta' }))
    await salir()

    expect(pedidos.filter((p) => p.metodo === 'PUT')).toHaveLength(1)
  })

  it('agrega y suelta materiales, cambia colores, engancha aros y reparte varillas en el PUT', async () => {
    const pedidos = apiFalsa({
      'GET /api/ejercicios/1': json(
        ejercicio({ dibujo: { version: 1, elementos: [], pasos: [{ posiciones: {} }] } }),
      ),
      'PUT /api/ejercicios/1': json(ejercicio({ version: 4 })),
    })

    montar()
    await screen.findByRole('heading', { name: 'Recepción en W' })
    vi.useFakeTimers()

    // Agregar carrito y soltar cono en (x=1, y=2 -> px=210, py=120).
    fireEvent.click(screen.getByRole('button', { name: 'Carrito' }))
    expect(screen.getByTestId('grupo-ca1')).toHaveAttribute('data-x', '420')
    expect(screen.getByTestId('grupo-ca1')).toHaveAttribute('data-y', '225')

    const cancha = screen.getByTestId('cancha-contenedor')
    const soltar = (item: unknown, clientX: number, clientY: number) => {
      const eventoDrop = createEvent.drop(cancha)
      Object.defineProperties(eventoDrop, {
        clientX: { value: clientX },
        clientY: { value: clientY },
        dataTransfer: {
          value: {
            getData: (tipo: string) => (tipo === TIPO_ARRASTRE ? JSON.stringify(item) : ''),
          },
        },
      })
      fireEvent(cancha, eventoDrop)
    }

    soltar({ tipo: 'cono' }, 210, 120)
    expect(screen.getByTestId('grupo-c1')).toHaveAttribute('data-x', '210')
    expect(screen.getByTestId('grupo-c1')).toHaveAttribute('data-y', '120')

    // Selector de color visible al seleccionar el cono y cambio a verde.
    expect(screen.getByRole('group', { name: 'Color' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Verde' }))

    // Agregar aro, cambiar color a rojo, y al seleccionar carrito el selector desaparece.
    fireEvent.click(screen.getByRole('button', { name: 'Aro' }))
    expect(screen.getByRole('group', { name: 'Color' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Rojo' }))

    fireEvent.click(screen.getByTestId('grupo-ca1'))
    expect(screen.queryByRole('group', { name: 'Color' })).not.toBeInTheDocument()

    // Soltar aro de básquet cerca del fondo derecho (y=20 -> px=750) -> se engancha a (4.5, 23 -> px=840, py=225).
    soltar({ tipo: 'aroBasquet' }, 750, 150)
    expect(screen.getByTestId('grupo-ab1')).toHaveAttribute('data-x', '840')
    expect(screen.getByTestId('grupo-ab1')).toHaveAttribute('data-y', '225')

    // Segundo aro por clic -> ocupa el otro fondo (4.5, -5 -> px=0, py=225) y deshabilita el botón.
    const botonBasquet = screen.getByRole('button', { name: 'Aro de básquet' })
    fireEvent.click(botonBasquet)
    expect(screen.getByTestId('grupo-ab2')).toHaveAttribute('data-x', '0')
    expect(screen.getByTestId('grupo-ab2')).toHaveAttribute('data-y', '225')
    expect(botonBasquet).toBeDisabled()

    // Soltar varilla en (x=3, y=4 -> px=270, py=180) -> engancha a la red (x=3, y=9 -> px=420, py=180).
    const botonRepartir = screen.getByRole('button', { name: 'Repartir varillas' })
    expect(botonRepartir).toBeDisabled()

    soltar({ tipo: 'varilla' }, 270, 180)
    expect(screen.getByTestId('grupo-v1')).toHaveAttribute('data-x', '420')
    expect(screen.getByTestId('grupo-v1')).toHaveAttribute('data-y', '180')
    expect(botonRepartir).toBeEnabled()

    // Mover v1 a (x=8, y=15) y agregar v2 por clic en (4.5, 9), luego repartir -> x=3 (py=180) y x=6 (py=270).
    const v1 = screen.getByTestId('grupo-v1')
    v1.dataset.dragX = '600'
    v1.dataset.dragY = '330'
    fireEvent.dragEnd(v1)
    expect(screen.getByTestId('grupo-v1')).toHaveAttribute('data-x', '420')
    expect(screen.getByTestId('grupo-v1')).toHaveAttribute('data-y', '330')

    fireEvent.click(screen.getByRole('button', { name: 'Varilla' }))
    fireEvent.click(botonRepartir)
    expect(screen.getByTestId('grupo-v2')).toHaveAttribute('data-x', '420')
    expect(screen.getByTestId('grupo-v2')).toHaveAttribute('data-y', '180')
    expect(screen.getByTestId('grupo-v1')).toHaveAttribute('data-x', '420')
    expect(screen.getByTestId('grupo-v1')).toHaveAttribute('data-y', '270')

    // Verificar el JSON que se guarda en el PUT tras 2 s.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })

    const puts = pedidos.filter((p) => p.metodo === 'PUT')
    expect(puts).toHaveLength(1)
    expect(puts[0].cuerpo).toMatchObject({
      version: 3,
      dibujo: {
        version: 1,
        elementos: [
          { id: 'ca1', tipo: 'carrito' },
          { id: 'c1', tipo: 'cono', color: 'verde' },
          { id: 'a1', tipo: 'aro', color: 'rojo' },
          { id: 'ab1', tipo: 'aroBasquet' },
          { id: 'ab2', tipo: 'aroBasquet' },
          { id: 'v1', tipo: 'varilla' },
          { id: 'v2', tipo: 'varilla' },
        ],
      pasos: [
          {
            posiciones: {
              ca1: { x: 4.5, y: 9 },
              c1: { x: 1, y: 2 },
              a1: { x: 4.5, y: 9 },
              ab1: { x: 4.5, y: 23 },
              ab2: { x: 4.5, y: -5 },
              v1: { x: 6, y: 9 },
              v2: { x: 3, y: 9 },
            },
          },
        ],
      },
    })
  })

  it('agrega, edita propiedades, tamaños, manejadores y orden de capas de todas las marcas en el PUT', async () => {
    const pedidos = apiFalsa({
      'GET /api/ejercicios/1': json(ejercicio()),
      'PUT /api/ejercicios/1': json(ejercicio({ version: 4 })),
    })

    montar()
    await screen.findByRole('heading', { name: 'Recepción en W' })
    vi.useFakeTimers()

    const cancha = screen.getByTestId('cancha-contenedor')
    const soltar = (item: unknown, clientX: number, clientY: number) => {
      const eventoDrop = createEvent.drop(cancha)
      Object.defineProperties(eventoDrop, {
        clientX: { value: clientX },
        clientY: { value: clientY },
        dataTransfer: {
          value: {
            getData: (tipo: string) => (tipo === TIPO_ARRASTRE ? JSON.stringify(item) : ''),
          },
        },
      })
      fireEvent(cancha, eventoDrop)
    }

    // Zona por clic en el centro: color a Verde, Ancho (m) a 5 y luego arrastrar esquina SE a (7, 12.5).
    fireEvent.click(screen.getByRole('button', { name: 'Zona' }))
    expect(screen.queryByRole('button', { name: 'Blanco' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Verde' }))
    fireEvent.change(screen.getByLabelText('Ancho (m)'), { target: { value: '5' } })

    const manejadorSe = screen.getByTestId('manejador-z1-se')
    manejadorSe.dataset.dragX = '525'
    manejadorSe.dataset.dragY = '300'
    fireEvent.dragEnd(manejadorSe)
    expect(screen.getByLabelText('Ancho (m)')).toHaveValue('6')
    expect(screen.getByLabelText('Alto (m)')).toHaveValue('4')

    // Soltar Tape línea en (x=3, y=4 -> px=270, py=180) y arrastrar extremo fin a (x=4, y=7 -> px=360, py=210).
    soltar({ tipo: 'tape', forma: 'linea' }, 270, 180)
    expect(screen.getByRole('button', { name: 'Blanco' })).toBeInTheDocument()
    const manejadorTapeFin = screen.getByTestId('manejador-t1-fin')
    manejadorTapeFin.dataset.dragX = '360'
    manejadorTapeFin.dataset.dragY = '210'
    fireEvent.dragEnd(manejadorTapeFin)

    // Agregar Tape zona, cambiar Alto (m) a 2 y color a Rojo.
    fireEvent.click(screen.getByRole('button', { name: 'Tape zona' }))
    fireEvent.change(screen.getByLabelText('Alto (m)'), { target: { value: '2' } })
    fireEvent.click(screen.getByRole('button', { name: 'Rojo' }))

    // Agregar Flecha, cambiar color a Azul, trazo a Punteada y arrastrar extremo inicio a (x=2, y=5 -> px=300, py=150).
    fireEvent.click(screen.getByRole('button', { name: 'Flecha' }))
    fireEvent.click(screen.getByRole('button', { name: 'Azul' }))
    fireEvent.click(screen.getByRole('button', { name: 'Punteada' }))
    const manejadorFlechaInicio = screen.getByTestId('manejador-f1-inicio')
    manejadorFlechaInicio.dataset.dragX = '300'
    manejadorFlechaInicio.dataset.dragY = '150'
    fireEvent.dragEnd(manejadorFlechaInicio)
    const flechaKonva = screen.getByTestId('konva-arrow')
    expect(flechaKonva).toHaveAttribute('data-stroke', '#2563eb')
    expect(flechaKonva.getAttribute('data-dash')).not.toBe('')

    // Agregar Texto, editar contenido, tamaño Grande y color Amarillo.
    fireEvent.click(screen.getByRole('button', { name: 'Texto' }))
    fireEvent.change(screen.getByLabelText('Texto'), { target: { value: 'Bloqueo doble' } })
    fireEvent.click(screen.getByRole('button', { name: 'Grande' }))
    fireEvent.click(screen.getByRole('button', { name: 'Amarillo' }))
    expect(screen.getByTestId('grupo-tx1')).toHaveTextContent('Bloqueo doble')

    // Verificar orden de capas: zona y tapes antes de la jugadora; flecha y texto después.
    const jugadoraEl = screen.getByTestId('grupo-j1')
    const zonaEl = screen.getByTestId('grupo-z1')
    const tapeLineaEl = screen.getByTestId('grupo-t1')
    const tapeZonaEl = screen.getByTestId('grupo-t2')
    const flechaEl = screen.getByTestId('grupo-f1')
    const textoEl = screen.getByTestId('grupo-tx1')
    expect(zonaEl.compareDocumentPosition(jugadoraEl) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(tapeLineaEl.compareDocumentPosition(jugadoraEl) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(tapeZonaEl.compareDocumentPosition(jugadoraEl) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(jugadoraEl.compareDocumentPosition(flechaEl) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(jugadoraEl.compareDocumentPosition(textoEl) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()

    // Borrar Tape zona seleccionada.
    fireEvent.click(tapeZonaEl)
    fireEvent.click(screen.getByRole('button', { name: 'Borrar seleccionado' }))
    expect(screen.queryByTestId('grupo-t2')).not.toBeInTheDocument()

    // Verificar el JSON final en el PUT tras 2 s.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })

    const puts = pedidos.filter((p) => p.metodo === 'PUT')
    expect(puts).toHaveLength(1)
    expect(puts[0].cuerpo).toMatchObject({
      version: 3,
      dibujo: {
        version: 1,
        elementos: [
          { id: 'j1', tipo: 'jugadora', puesto: 'armadora' },
          { id: 'z1', tipo: 'zona', color: 'verde', ancho: 6, alto: 4 },
          { id: 't1', tipo: 'tape', forma: 'linea', color: 'blanco' },
          { id: 'f1', tipo: 'flecha', color: 'azul', trazo: 'punteada' },
          { id: 'tx1', tipo: 'texto', texto: 'Bloqueo doble', tamano: 'grande', color: 'amarillo' },
        ],
        pasos: [
          {
            posiciones: {
              j1: { x: 4.5, y: 9 },
              z1: { x: 5, y: 9.5 },
              t1: { x: 3, y: 2.5, x2: 4, y2: 7 },
              f1: { x: 2, y: 5, x2: 4.5, y2: 10.5 },
              tx1: { x: 4.5, y: 9 },
            },
          },
        ],
      },
    })
  })

  it('agrega, ordena y borra pasos, edita recorridos curvos y visibilidad y los envía en el PUT', async () => {
    const pedidos = apiFalsa({
      'GET /api/ejercicios/1': json(ejercicio()),
      'PUT /api/ejercicios/1': json(ejercicio({ version: 4 })),
    })

    montar()
    await screen.findByRole('heading', { name: 'Recepción en W' })
    vi.useFakeTimers()

    // Al haber un solo paso, borrar y mover están deshabilitados.
    expect(screen.getByRole('button', { name: 'Borrar paso' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: 'Pelota' }))

    // Agregar Paso 2 y editar duración a 2.5 s.
    fireEvent.click(screen.getByRole('button', { name: 'Agregar paso' }))
    expect(screen.getByRole('button', { name: 'Paso 2' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.change(screen.getByLabelText('Duración (s)'), { target: { value: '2.5' } })

    // Mover j1 en Paso 2 a (x=2, y=10 -> px=450, py=150).
    const j1 = screen.getByTestId('grupo-j1')
    j1.dataset.dragX = '450'
    j1.dataset.dragY = '150'
    fireEvent.dragEnd(j1)

    const trayectoria = screen.getByTestId('trayectoria-j1')
    expect(trayectoria).toHaveAttribute('data-stroke', '#334155')
    expect(trayectoria).toHaveAttribute('data-dash', '')

    // Seleccionar j1, cambiar tipo de recorrido a Saque y curvar con el manejador + botón Recto.
    fireEvent.click(screen.getByTestId('grupo-j1'))
    const botonRecto = screen.getByRole('button', { name: 'Recto' })
    expect(botonRecto).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: 'Ataque' }))
    expect(screen.getByTestId('trayectoria-j1')).toHaveAttribute('data-stroke', '#dc2626')
    fireEvent.click(screen.getByRole('button', { name: 'Saque' }))
    expect(screen.getByTestId('trayectoria-j1')).toHaveAttribute('data-stroke', '#ea580c')
    expect(screen.getByTestId('trayectoria-j1').getAttribute('data-dash')).not.toBe('')

    const manejadorCurva = screen.getByTestId('manejador-curva-j1')
    manejadorCurva.dataset.dragX = '510'
    manejadorCurva.dataset.dragY = '210'
    fireEvent.dragEnd(manejadorCurva)
    expect(botonRecto).toBeEnabled()
    expect(screen.getByTestId('trayectoria-j1').getAttribute('data-points')?.split(',').length).toBeGreaterThan(4)

    fireEvent.click(botonRecto)
    expect(botonRecto).toBeDisabled()
    expect(screen.getByTestId('trayectoria-j1').getAttribute('data-points')?.split(',')).toHaveLength(4)

    manejadorCurva.dataset.dragX = '480'
    manejadorCurva.dataset.dragY = '180'
    fireEvent.dragEnd(manejadorCurva)

    // Ocultar p1 en Paso 2 -> atenuado en edición.
    fireEvent.click(screen.getByTestId('grupo-p1'))
    fireEvent.click(screen.getByRole('button', { name: 'Ocultar en este paso' }))
    expect(screen.getByTestId('grupo-p1')).toHaveAttribute('data-opacity', '0.3')
    expect(screen.getByRole('button', { name: 'Mostrar en este paso' })).toBeInTheDocument()

    // Agregar Paso 3, mover j1 a (x=4, y=12 -> px=510, py=210), mover Paso 3 a la izquierda (índice 1) y borrarlo -> quedan Paso 1 y Paso 2.
    fireEvent.click(screen.getByRole('button', { name: 'Agregar paso' }))
    expect(screen.getByRole('button', { name: 'Paso 3' })).toHaveAttribute('aria-pressed', 'true')
    const j1Paso3 = screen.getByTestId('grupo-j1')
    j1Paso3.dataset.dragX = '510'
    j1Paso3.dataset.dragY = '210'
    fireEvent.dragEnd(j1Paso3)
    fireEvent.click(screen.getByRole('button', { name: 'Mover paso a la izquierda' }))
    expect(screen.getByRole('button', { name: 'Paso 2' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: 'Borrar paso' }))
    expect(screen.queryByRole('button', { name: 'Paso 3' })).not.toBeInTheDocument()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })

    const puts = pedidos.filter((p) => p.metodo === 'PUT')
    expect(puts).toHaveLength(1)
    expect(puts[0].cuerpo).toMatchObject({
      version: 3,
      dibujo: {
        version: 1,
        pasos: [
          {
            posiciones: {
              j1: { x: 4.5, y: 9 },
              p1: { x: 4.5, y: 9 },
            },
          },
          {
            duracionMs: 2500,
            posiciones: {
              j1: { x: 2, y: 10, recorrido: 'saque', curva: { x: 3, y: 11 } },
              p1: { visible: false },
            },
          },
        ],
      },
    })
  })

  it('reproduce, pausa, navega paso a paso, repite y cambia velocidad ocultando elementos en reproducción', async () => {
    apiFalsa({
      'GET /api/ejercicios/1': json(
        ejercicio({
          dibujo: {
            version: 1,
            elementos: [
              { id: 'j1', tipo: 'jugadora', puesto: 'armadora' },
              { id: 'p1', tipo: 'pelota' },
            ],
            pasos: [
              { posiciones: { j1: { x: 0, y: 0 }, p1: { x: 4, y: 4 } } },
              { duracionMs: 1000, posiciones: { j1: { x: 6, y: 0 }, p1: { visible: false } } },
            ],
          },
        }),
      ),
    })

    montar()
    await screen.findByRole('heading', { name: 'Recepción en W' })
    vi.useFakeTimers()

    // Navegación paso a paso.
    fireEvent.click(screen.getByRole('button', { name: 'Paso siguiente' }))
    expect(screen.getByRole('button', { name: 'Paso 2' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByTestId('grupo-p1')).toHaveAttribute('data-opacity', '0.3')
    fireEvent.click(screen.getByRole('button', { name: 'Paso anterior' }))
    expect(screen.getByRole('button', { name: 'Paso 1' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByTestId('grupo-p1')).toHaveAttribute('data-opacity', '1')

    // Cambiar velocidad a 2x y reproducir.
    fireEvent.click(screen.getByRole('button', { name: '2×' }))
    expect(screen.getByRole('button', { name: '2×' })).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(screen.getByRole('button', { name: 'Reproducir' }))
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Armadora' })).toBeDisabled()

    // Avanzar ~250 ms reales a 2x (= 500 ms -> mitad del recorrido de x=0 a x=6 -> x=3, py=(3+3)*30=180).
    await act(async () => {
      await vi.advanceTimersByTimeAsync(256)
    })
    expect(screen.queryByTestId('grupo-p1')).not.toBeInTheDocument()
    expect(screen.queryByTestId('manejador-curva-j1')).not.toBeInTheDocument()
    const yMitad = Number(screen.getByTestId('grupo-j1').getAttribute('data-y'))
    expect(yMitad).toBeGreaterThan(150)
    expect(yMitad).toBeLessThan(210)

    // Pausar y activar Repetir; al reanudar y superar la duración total sigue reproduciendo en bucle.
    fireEvent.click(screen.getByRole('button', { name: 'Pausar' }))
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Armadora' })).toBeEnabled()

    const botonRepetir = screen.getByRole('button', { name: 'Repetir' })
    fireEvent.click(botonRepetir)
    expect(botonRepetir).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(screen.getByRole('button', { name: 'Reproducir' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(600)
    })
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeInTheDocument()

    // Volver al Paso 1 sale de reproducción y muestra p1 otra vez.
    fireEvent.click(screen.getByRole('button', { name: 'Paso anterior' }))
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeInTheDocument()
    expect(screen.getByTestId('grupo-p1')).toBeInTheDocument()
  })

  it('deshace y rehace con botones y atajos, guarda los cambios y reinicia al recargar', async () => {
    let gets = 0
    let puts = 0
    const pedidos = apiFalsa({
      'GET /api/ejercicios/1': () => {
        gets += 1
        if (gets === 1) {
          return json(
            ejercicio({ dibujo: { version: 1, elementos: [], pasos: [{ posiciones: {} }] } }),
          )
        }
        return json(ejercicio({ version: 7 }))
      },
      'PUT /api/ejercicios/1': () =>
        ++puts === 1 ? json(ejercicio({ version: 4 })) : problema(409, 'Conflict', 'Versión vieja'),
    })

    montar()
    await screen.findByRole('heading', { name: 'Recepción en W' })
    vi.useFakeTimers()

    const botonDeshacer = screen.getByRole('button', { name: 'Deshacer' })
    const botonRehacer = screen.getByRole('button', { name: 'Rehacer' })
    expect(botonDeshacer).toBeDisabled()
    expect(botonRehacer).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: 'Armadora' }))
    fireEvent.click(screen.getByRole('button', { name: 'Pelota' }))
    expect(botonDeshacer).toBeEnabled()
    expect(botonRehacer).toBeDisabled()

    // Deshacer con botón quita la pelota.
    fireEvent.click(botonDeshacer)
    expect(screen.queryByTestId('grupo-p1')).not.toBeInTheDocument()
    expect(screen.getByTestId('grupo-j1')).toBeInTheDocument()
    expect(botonRehacer).toBeEnabled()

    // Deshacer con Ctrl+Z quita la armadora.
    fireEvent.keyDown(window, { key: 'z', ctrlKey: true })
    expect(screen.queryByTestId('grupo-j1')).not.toBeInTheDocument()
    expect(botonDeshacer).toBeDisabled()

    // Rehacer con Ctrl+Shift+Z y con botón / Ctrl+Y.
    fireEvent.keyDown(window, { key: 'z', ctrlKey: true, shiftKey: true })
    expect(screen.getByTestId('grupo-j1')).toBeInTheDocument()
    fireEvent.keyDown(window, { key: 'y', ctrlKey: true })
    expect(screen.getByTestId('grupo-p1')).toBeInTheDocument()
    expect(botonRehacer).toBeDisabled()

    // Deshacer nuevamente antes de guardar envía solo j1 en el PUT.
    fireEvent.click(botonDeshacer)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })
    expect(pedidos.filter((p) => p.metodo === 'PUT')[0].cuerpo).toMatchObject({
      dibujo: {
        elementos: [{ id: 'j1', tipo: 'jugadora', puesto: 'armadora' }],
      },
    })

    // Conflicto 409 + recargar versión guardada reinicia el historial.
    fireEvent.click(screen.getByRole('button', { name: 'Cono' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Cargar la versión guardada' }))
    })
    expect(screen.getByRole('button', { name: 'Deshacer' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Rehacer' })).toBeDisabled()
  })

  it('duplica elementos con sus pasos y rota los elementos rotables enviando el resultado en el PUT', async () => {
    const pedidos = apiFalsa({
      'GET /api/ejercicios/1': json(
        ejercicio({ dibujo: { version: 1, elementos: [], pasos: [{ posiciones: {} }] } }),
      ),
      'PUT /api/ejercicios/1': json(ejercicio({ version: 4 })),
    })

    montar()
    await screen.findByRole('heading', { name: 'Recepción en W' })
    vi.useFakeTimers()

    // Agregar zona en el centro (4.5, 9), rotar +15° con botón y +15° con tecla R -> 30°.
    fireEvent.click(screen.getByRole('button', { name: 'Zona' }))
    expect(screen.getByTestId('indicador-rotacion')).toHaveTextContent('0°')
    fireEvent.click(screen.getByRole('button', { name: '+15°' }))
    expect(screen.getByTestId('indicador-rotacion')).toHaveTextContent('15°')
    fireEvent.keyDown(window, { key: 'r' })
    expect(screen.getByTestId('indicador-rotacion')).toHaveTextContent('30°')
    expect(screen.getByTestId('grupo-z1')).toHaveAttribute('data-rotation', '30')

    // Agregar Paso 2 y mover z1 a (6, 10 -> px=450, py=270).
    fireEvent.click(screen.getByRole('button', { name: 'Agregar paso' }))
    const z1 = screen.getByTestId('grupo-z1')
    z1.dataset.dragX = '450'
    z1.dataset.dragY = '270'
    fireEvent.dragEnd(z1)

    // Seleccionar z1 y duplicar con botón; z2 queda seleccionada con la misma rotación y desplazada +0.5 m.
    fireEvent.click(screen.getByTestId('grupo-z1'))
    fireEvent.click(screen.getByRole('button', { name: 'Duplicar' }))
    expect(screen.getByTestId('grupo-z2')).toHaveAttribute('data-rotation', '30')
    expect(screen.getByTestId('indicador-rotacion')).toHaveTextContent('30°')

    // Rotar z2 con Shift+R (-15°) -> 15°.
    fireEvent.keyDown(window, { key: 'R', shiftKey: true })
    expect(screen.getByTestId('indicador-rotacion')).toHaveTextContent('15°')
    expect(screen.getByTestId('grupo-z2')).toHaveAttribute('data-rotation', '15')

    // Duplicar con Ctrl+D un cono y verificar que una jugadora no muestra controles de rotación.
    fireEvent.click(screen.getByRole('button', { name: 'Cono' }))
    fireEvent.keyDown(window, { key: 'r' })
    expect(screen.getByTestId('grupo-c1')).toHaveAttribute('data-rotation', '15')
    fireEvent.keyDown(window, { key: 'd', ctrlKey: true })
    expect(screen.getByTestId('grupo-c2')).toHaveAttribute('data-rotation', '15')

    fireEvent.click(screen.getByRole('button', { name: 'Armadora' }))
    expect(screen.queryByRole('group', { name: 'Rotación' })).not.toBeInTheDocument()

    // Aro de básquet duplicado ocupa ambos fondos y deshabilita Duplicar.
    fireEvent.click(screen.getByRole('button', { name: 'Aro de básquet' }))
    fireEvent.click(screen.getByRole('button', { name: 'Duplicar' }))
    expect(screen.getByTestId('grupo-ab2')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Duplicar' })).toBeDisabled()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })

    const puts = pedidos.filter((p) => p.metodo === 'PUT')
    expect(puts).toHaveLength(1)
    expect(puts[0].cuerpo).toMatchObject({
      dibujo: {
        elementos: [
          { id: 'z1', tipo: 'zona', rotacion: 30 },
          { id: 'z2', tipo: 'zona', rotacion: 15 },
          { id: 'c1', tipo: 'cono', rotacion: 15 },
          { id: 'c2', tipo: 'cono', rotacion: 15 },
          { id: 'j1', tipo: 'jugadora', puesto: 'armadora' },
          { id: 'ab1', tipo: 'aroBasquet' },
          { id: 'ab2', tipo: 'aroBasquet' },
        ],
        pasos: [
          {
            posiciones: {
              z1: { x: 4.5, y: 9 },
              z2: { x: 5, y: 9.5 },
            },
          },
          {
            posiciones: {
              z1: { x: 6, y: 10 },
              z2: { x: 6.5, y: 10.5 },
            },
          },
        ],
      },
    })
  })

  it('activa la grilla con el interruptor o G y alinea a 0,5 m al soltar y arrastrar', async () => {
    const pedidos = apiFalsa({
      'GET /api/ejercicios/1': json(
        ejercicio({ dibujo: { version: 1, elementos: [], pasos: [{ posiciones: {} }] } }),
      ),
      'PUT /api/ejercicios/1': json(ejercicio({ version: 4 })),
    })

    montar()
    await screen.findByRole('heading', { name: 'Recepción en W' })
    vi.useFakeTimers()

    const interruptor = screen.getByRole('switch', { name: 'Alinear a la grilla' })
    expect(interruptor).not.toBeChecked()
    expect(screen.queryByTestId('grupo-grilla')).not.toBeInTheDocument()

    // Activar con tecla G.
    fireEvent.keyDown(window, { key: 'g' })
    expect(interruptor).toBeChecked()
    expect(screen.getByTestId('grupo-grilla')).toBeInTheDocument()

    // Soltar pelota en (px=249 -> y=3.3 -> 3.5 -> px=255; py=132 -> x=1.4 -> 1.5 -> py=135).
    const cancha = screen.getByTestId('cancha-contenedor')
    const eventoDrop = createEvent.drop(cancha)
    Object.defineProperties(eventoDrop, {
      clientX: { value: 249 },
      clientY: { value: 132 },
      dataTransfer: {
        value: {
          getData: (tipo: string) => (tipo === TIPO_ARRASTRE ? JSON.stringify({ tipo: 'pelota' }) : ''),
        },
      },
    })
    fireEvent(cancha, eventoDrop)
    expect(screen.getByTestId('grupo-p1')).toHaveAttribute('data-x', '255')
    expect(screen.getByTestId('grupo-p1')).toHaveAttribute('data-y', '135')

    // Varilla arrastrada a x=2.3 (py=159) se alinea a x=2.5 (py=165) sobre la red (px=420).
    fireEvent.click(screen.getByRole('button', { name: 'Varilla' }))
    const v1 = screen.getByTestId('grupo-v1')
    v1.dataset.dragX = '300'
    v1.dataset.dragY = '159'
    fireEvent.dragEnd(v1)
    expect(screen.getByTestId('grupo-v1')).toHaveAttribute('data-x', '420')
    expect(screen.getByTestId('grupo-v1')).toHaveAttribute('data-y', '165')

    // Extremo de flecha redondeado a 0,5 m: (px=318 -> y=5.6 -> 5.5; py=138 -> x=1.6 -> 1.5).
    fireEvent.click(screen.getByRole('button', { name: 'Flecha' }))
    const f1Inicio = screen.getByTestId('manejador-f1-inicio')
    f1Inicio.dataset.dragX = '318'
    f1Inicio.dataset.dragY = '138'
    fireEvent.dragEnd(f1Inicio)

    // Esquina SE de zona redondeada a 0,5 m: (px=522 -> y=12.4 -> 12.5; py=294 -> x=6.8 -> 7).
    fireEvent.click(screen.getByRole('button', { name: 'Zona' }))
    const z1Se = screen.getByTestId('manejador-z1-se')
    z1Se.dataset.dragX = '522'
    z1Se.dataset.dragY = '294'
    fireEvent.dragEnd(z1Se)

    // Curva de p1 en Paso 2 redondeada a 0,5 m: (px=492 -> y=11.4 -> 11.5; py=216 -> x=4.2 -> 4).
    fireEvent.click(screen.getByRole('button', { name: 'Agregar paso' }))
    const p1Paso2 = screen.getByTestId('grupo-p1')
    p1Paso2.dataset.dragX = '453'
    p1Paso2.dataset.dragY = '183'
    fireEvent.dragEnd(p1Paso2)
    const curvaP1 = screen.getByTestId('manejador-curva-p1')
    curvaP1.dataset.dragX = '492'
    curvaP1.dataset.dragY = '216'
    fireEvent.dragEnd(curvaP1)

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })
    expect(pedidos.filter((p) => p.metodo === 'PUT')[0].cuerpo).toMatchObject({
      dibujo: {
        elementos: [
          { id: 'p1', tipo: 'pelota' },
          { id: 'v1', tipo: 'varilla' },
          { id: 'f1', tipo: 'flecha' },
          { id: 'z1', tipo: 'zona', ancho: 5, alto: 4 },
        ],
        pasos: [
          {
            posiciones: {
              p1: { x: 1.5, y: 3.5 },
              v1: { x: 2.5, y: 9 },
              f1: { x: 1.5, y: 5.5, x2: 4.5, y2: 10.5 },
              z1: { x: 5, y: 10 },
            },
          },
          {
            posiciones: {
              p1: { x: 3, y: 10, curva: { x: 4, y: 11.5 } },
            },
          },
        ],
      },
    })
  })

  it('responde a atajos de teclado, los bloquea en campos de texto y bloquea edición durante reproducción', async () => {
    apiFalsa({
      'GET /api/ejercicios/1': json(
        ejercicio({
          dibujo: {
            version: 1,
            elementos: [
              { id: 'j1', tipo: 'jugadora', puesto: 'armadora' },
              { id: 'tx1', tipo: 'texto', texto: 'Hola', tamano: 'mediano', color: 'negro' },
            ],
            pasos: [
              { posiciones: { j1: { x: 1, y: 1 }, tx1: { x: 3, y: 3 } } },
              { duracionMs: 1000, posiciones: { j1: { x: 5, y: 5 } } },
            ],
          },
        }),
      ),
    })

    montar()
    await screen.findByRole('heading', { name: 'Recepción en W' })

    // Escape quita la selección.
    fireEvent.click(screen.getByTestId('grupo-tx1'))
    const inputTexto = screen.getByLabelText('Texto')
    expect(inputTexto).toBeInTheDocument()

    // Dentro del campo de texto los atajos no se disparan.
    fireEvent.keyDown(inputTexto, { key: 'g' })
    fireEvent.keyDown(inputTexto, { key: 'ArrowRight' })
    fireEvent.keyDown(inputTexto, { key: ' ' })
    fireEvent.keyDown(inputTexto, { key: 'Delete' })
    expect(screen.getByRole('switch', { name: 'Alinear a la grilla' })).not.toBeChecked()
    expect(screen.getByRole('button', { name: 'Paso 1' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeInTheDocument()
    expect(screen.getByTestId('grupo-tx1')).toBeInTheDocument()

    // Escape sí quita la selección fuera del input.
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByLabelText('Texto')).not.toBeInTheDocument()

    // Flechas navegan entre pasos.
    fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(screen.getByRole('button', { name: 'Paso 2' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.keyDown(window, { key: 'ArrowLeft' })
    expect(screen.getByRole('button', { name: 'Paso 1' })).toHaveAttribute('aria-pressed', 'true')

    // Espacio inicia reproducción; atajos de edición no actúan mientras reproduce.
    fireEvent.click(screen.getByTestId('grupo-tx1'))
    fireEvent.keyDown(window, { key: ' ' })
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeInTheDocument()

    fireEvent.keyDown(window, { key: 'Delete' })
    fireEvent.keyDown(window, { key: 'd', ctrlKey: true })
    fireEvent.keyDown(window, { key: 'r' })
    expect(screen.getByTestId('grupo-tx1')).toBeInTheDocument()
    expect(screen.queryByTestId('grupo-tx2')).not.toBeInTheDocument()

    // Espacio pausa nuevamente.
    fireEvent.keyDown(window, { key: ' ' })
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeInTheDocument()
  })
})
