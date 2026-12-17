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
      onClick,
      onDragStart,
      onDragEnd,
      children,
    }: {
      name?: string
      x?: number
      y?: number
      onClick?: (e: { cancelBubble: boolean }) => void
      onDragStart?: () => void
      onDragEnd?: (e: { target: { x: () => number; y: () => number } }) => void
      children?: ReactNode
    }) => (
      <div
        data-testid={name ? `grupo-${name}` : undefined}
        data-x={x}
        data-y={y}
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
    Arrow: ({ stroke, dash }: { stroke?: string; dash?: number[] }) => (
      <div data-testid="konva-arrow" data-stroke={stroke} data-dash={dash ? dash.join(',') : ''} />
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
  render(
    <MantineProvider env="test">
      <RouterProvider router={router} />
    </MantineProvider>,
  )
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
})
