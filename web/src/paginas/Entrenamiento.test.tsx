import { MantineProvider } from '@mantine/core'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { CuerpoGuardado, EjercicioCopia } from '../entrenamientos/tipos'
import { apiFalsa, json, type Pedido, problema } from '../test/apiFalsa'
import { Calendario } from './Calendario'
import { Entrenamiento } from './Entrenamiento'
import { ModoCancha } from './ModoCancha'

vi.mock('react-konva', () => ({
  Stage: ({ children }: { children?: ReactNode }) => <div data-testid="konva-stage">{children}</div>,
  Layer: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Group: ({ name, x, children }: { name?: string; x?: number; children?: ReactNode }) => (
    <div data-testid={name ? `grupo-${name}` : undefined} data-x={x}>
      {children}
    </div>
  ),
  Rect: () => <div />,
  Circle: () => <div />,
  Arrow: () => <div />,
  Line: () => <div />,
  Text: ({ text }: { text?: string }) => <span>{text}</span>,
}))

const RUTA = '/api/entrenamientos/1'

function copia(datos: Partial<EjercicioCopia> = {}): EjercicioCopia {
  return {
    nombre: 'Saque',
    objetivo: 'SAQUE',
    descripcion: null,
    nivel: 'INICIAL',
    duracionMinutos: 15,
    etiquetas: [],
    cantidadJugadoras: 6,
    materiales: ['cono'],
    dibujo: {
      version: 1,
      elementos: [
        { id: 'c1', tipo: 'cono' },
        { id: 'c2', tipo: 'cono' },
      ],
      pasos: [],
    },
    ...datos,
  }
}

function bloqueEjercicio(datos: Record<string, unknown> = {}) {
  return {
    id: 11,
    tipo: 'EJERCICIO',
    titulo: 'Saque',
    duracionMinutos: 15,
    notas: null,
    ejercicioId: 5,
    ejercicio: copia(),
    asignaciones: [],
    ...datos,
  }
}

function bloqueLibre(datos: Record<string, unknown> = {}) {
  return {
    id: 12,
    tipo: 'LIBRE',
    titulo: 'Charla',
    duracionMinutos: null,
    notas: null,
    ejercicioId: null,
    ejercicio: null,
    asignaciones: [],
    ...datos,
  }
}

function entrenamiento(datos: Record<string, unknown> = {}) {
  return {
    id: 1,
    equipoId: 1,
    equipoNombre: 'Sub 16',
    fecha: '2026-03-18',
    hora: '18:30',
    objetivo: 'Mejorar el saque',
    estado: 'PLANIFICADO',
    version: 3,
    creadoEn: '2026-03-01T00:00:00Z',
    actualizadoEn: '2026-03-01T00:00:00Z',
    bloques: [],
    ...datos,
  }
}

function ejercicioResumen(datos: Record<string, unknown> = {}) {
  return {
    id: 5,
    nombre: 'Saque',
    objetivo: 'SAQUE',
    descripcion: null,
    nivel: 'INICIAL',
    duracionMinutos: 15,
    etiquetas: [],
    cantidadJugadoras: 6,
    materiales: ['cono'],
    version: 1,
    creadoEn: '',
    actualizadoEn: '',
    ...datos,
  }
}

const BIBLIOTECA = [
  ejercicioResumen({
    miniatura: {
      version: 1,
      elementos: [{ id: 'p1', tipo: 'pelota' }],
      pasos: [
        { posiciones: { p1: { x: 2, y: 0 } } },
        { posiciones: { p1: { x: 6, y: 15, recorrido: 'saque' } } },
      ],
    },
  }),
  ejercicioResumen({ id: 6, nombre: 'Recepción en W', objetivo: 'RECEPCION', duracionMinutos: null, materiales: [] }),
]

let siguienteId = 100

const NOMBRES: Record<number, string> = { 1: 'Ana', 2: 'Bea', 3: 'Caro', 4: 'Dani' }

/** El servidor falso: devuelve lo enviado con ids para los bloques nuevos y la versión siguiente. */
function eco(pedido: Pedido, copiaDe: () => EjercicioCopia = copia) {
  const cuerpo = pedido.cuerpo as CuerpoGuardado
  return json(
    entrenamiento({
      fecha: cuerpo.fecha,
      hora: cuerpo.hora,
      objetivo: cuerpo.objetivo,
      version: cuerpo.version + 1,
      bloques: cuerpo.bloques.map((b) => ({
        id: b.id ?? ++siguienteId,
        tipo: b.ejercicioId === null ? 'LIBRE' : 'EJERCICIO',
        titulo: b.titulo,
        duracionMinutos: b.duracionMinutos ?? (b.ejercicioId === null ? null : 15),
        notas: b.notas,
        ejercicioId: b.ejercicioId,
        ejercicio: b.ejercicioId === null ? null : copiaDe(),
        asignaciones: b.asignaciones.map((a) => ({ ...a, jugadoraNombre: NOMBRES[a.jugadoraId] })),
      })),
    }),
  )
}

function pendiente<T>() {
  let resolver!: (valor: T) => void
  const promesa = new Promise<T>((r) => {
    resolver = r
  })
  return { promesa, resolver }
}

function montar(ruta = '/entrenamientos/1') {
  const router = createMemoryRouter(
    [
      { path: '/entrenamientos/:id', element: <Entrenamiento /> },
      { path: '/calendario', element: <p>Pantalla del calendario</p> },
    ],
    { initialEntries: [ruta] },
  )
  return render(
    <MantineProvider env="test">
      <RouterProvider router={router} />
    </MantineProvider>,
  )
}

/** Monta y espera a que cargue; después activa los timers falsos. */
async function abrir(nombre = 'Sub 16') {
  montar()
  await screen.findByRole('heading', { name: nombre })
  vi.useFakeTimers()
}

async function avanzar(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })
}

async function salir() {
  await act(async () => {
    fireEvent.click(screen.getByRole('link', { name: 'Volver al calendario' }))
  })
}

function bloque(nombre: string) {
  return within(screen.getByRole('group', { name: nombre }))
}

function bloqueN(n: number) {
  return within(screen.getAllByRole('group')[n - 1])
}

function cambiar(etiqueta: string | RegExp, valor: string, dentro: { getByLabelText: typeof screen.getByLabelText } = screen) {
  fireEvent.change(dentro.getByLabelText(etiqueta), { target: { value: valor } })
}

function de(pedidos: Pedido[], metodo: string) {
  return pedidos.filter((p) => p.metodo === metodo)
}

function agregarLibre(titulo: string) {
  cambiar('Título del bloque libre', titulo)
  fireEvent.click(screen.getByRole('button', { name: 'Agregar bloque libre' }))
}

/** Abre la ventana y espera a que cargue la lista (con los timers falsos no sirve findBy). */
async function abrirBiblioteca() {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Agregar de la biblioteca' }))
  })
  return within(screen.getByRole('dialog', { name: 'Agregar de la biblioteca' }))
}

function estado() {
  return screen.getByRole('status')
}

afterEach(() => {
  vi.useRealTimers()
})

describe('Entrenamiento', () => {
  it('carga el entrenamiento con equipo, datos, bloques y estado Guardado', async () => {
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(entrenamiento({ bloques: [bloqueEjercicio(), bloqueLibre({ notas: 'Rápida' })] })),
    })
    montar()

    expect(screen.getByLabelText('Cargando')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Sub 16', level: 1 })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver al calendario' })).toHaveAttribute('href', '/calendario')
    expect(screen.getByLabelText(/^Fecha/)).toHaveValue('2026-03-18')
    expect(screen.getByLabelText('Hora')).toHaveValue('18:30')
    expect(screen.getByLabelText('Objetivo')).toHaveValue('Mejorar el saque')
    expect(screen.getByRole('status')).toHaveTextContent('Guardado')
    expect(screen.queryByText('Cancelado')).not.toBeInTheDocument()

    const primero = bloque('Bloque 1: Saque')
    expect(primero.getByRole('heading', { name: 'Saque' })).toBeInTheDocument()
    expect(primero.getByLabelText('Duración (minutos)')).toHaveValue('15')
    const segundo = bloque('Bloque 2: Charla')
    expect(segundo.getByLabelText('Título')).toHaveValue('Charla')
    expect(segundo.getByText('Libre')).toBeInTheDocument()
    expect(segundo.getByLabelText('Notas')).toHaveValue('Rápida')
    expect(pedidos).toHaveLength(1)
  })

  it('con un entrenamiento sin bloques lo avisa', async () => {
    apiFalsa({ [`GET ${RUTA}`]: json(entrenamiento()) })
    montar()
    expect(await screen.findByText('Este entrenamiento todavía no tiene bloques.')).toBeInTheDocument()
  })

  it('si la carga falla muestra el detalle y Reintentar vuelve a pedir', async () => {
    let gets = 0
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: () => (++gets === 1 ? problema(500, 'Internal Server Error', 'Falló la base') : json(entrenamiento())),
    })
    montar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Falló la base')
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByRole('heading', { name: 'Sub 16' })).toBeInTheDocument()
    expect(pedidos).toHaveLength(2)
  })

  it('un 404 muestra "Entrenamiento no encontrado" con el enlace al calendario', async () => {
    apiFalsa({ [`GET ${RUTA}`]: problema(404, 'Not Found', 'No existe') })
    montar()

    expect(await screen.findByRole('heading', { name: 'Entrenamiento no encontrado' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver al calendario' })).toHaveAttribute('href', '/calendario')
  })

  it('con un id que no es un número muestra no encontrado sin pedir nada', () => {
    const pedidos = apiFalsa({})
    montar('/entrenamientos/abc')

    expect(screen.getByRole('heading', { name: 'Entrenamiento no encontrado' })).toBeInTheDocument()
    expect(pedidos).toHaveLength(0)
  })

  it('un entrenamiento cancelado muestra la marca y se puede editar', async () => {
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(entrenamiento({ estado: 'CANCELADO' })),
      [`PUT ${RUTA}`]: eco,
    })
    await abrir()

    expect(screen.getByText('Cancelado')).toBeInTheDocument()
    cambiar('Objetivo', 'Otro')
    await avanzar(2000)
    expect(de(pedidos, 'PUT')).toHaveLength(1)
  })

  it('guarda fecha, hora y objetivo a los 2 s del último cambio con el cuerpo exacto', async () => {
    const pedidos = apiFalsa({ [`GET ${RUTA}`]: json(entrenamiento()), [`PUT ${RUTA}`]: eco })
    await abrir()

    cambiar(/^Fecha/, '2026-04-01')
    expect(estado()).toHaveTextContent('Cambios sin guardar')
    await avanzar(1900)
    cambiar('Hora', '19:30')
    cambiar('Objetivo', '  Recepción  ')
    await avanzar(1900)
    expect(de(pedidos, 'PUT')).toHaveLength(0)

    await avanzar(100)
    const puts = de(pedidos, 'PUT')
    expect(puts).toHaveLength(1)
    expect(puts[0].cuerpo).toEqual({
      fecha: '2026-04-01',
      hora: '19:30',
      objetivo: 'Recepción',
      version: 3,
      bloques: [],
    })
    expect(estado()).toHaveTextContent('Guardado')
  })

  it('una hora y un objetivo vacíos se mandan como null', async () => {
    const pedidos = apiFalsa({ [`GET ${RUTA}`]: json(entrenamiento()), [`PUT ${RUTA}`]: eco })
    await abrir()

    cambiar('Hora', '')
    cambiar('Objetivo', '   ')
    await avanzar(2000)

    expect(de(pedidos, 'PUT')[0].cuerpo).toMatchObject({ hora: null, objetivo: null })
  })

  it('agrega un ejercicio de la biblioteca, filtrando, y lo guarda sin id', async () => {
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(entrenamiento()),
      'GET /api/ejercicios': json(BIBLIOTECA),
      [`PUT ${RUTA}`]: eco,
    })
    await abrir()

    const ventana = await abrirBiblioteca()
    expect(ventana.getByRole('button', { name: 'Agregar Saque' })).toBeInTheDocument()
    expect(ventana.getByRole('button', { name: 'Agregar Recepción en W' })).toBeInTheDocument()

    const miniaturaSaque = ventana.getByRole('img', { name: 'Cancha de Saque' })
    expect(miniaturaSaque.querySelector('[data-elemento="p1"]')).not.toBeNull()
    expect(miniaturaSaque.querySelector('[data-trayectoria="p1"]')).toHaveAttribute('data-recorrido', 'saque')
    const miniaturaRecepcion = ventana.getByRole('img', { name: 'Cancha de Recepción en W' })
    expect(miniaturaRecepcion.querySelectorAll('[data-elemento]')).toHaveLength(0)

    cambiar('Buscar', 'recepcion', ventana)
    expect(ventana.queryByRole('button', { name: 'Agregar Saque' })).not.toBeInTheDocument()
    cambiar('Buscar', '', ventana)
    cambiar('Objetivo', 'SAQUE', ventana)
    expect(ventana.queryByRole('button', { name: 'Agregar Recepción en W' })).not.toBeInTheDocument()

    fireEvent.click(ventana.getByRole('button', { name: 'Agregar Saque' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(bloque('Bloque 1: Saque').getByLabelText('Duración (minutos)')).toHaveValue('15')
    expect(screen.getByText('Los de los ejercicios recién agregados se suman al guardar.')).toBeInTheDocument()
    expect(screen.getByText('Sin materiales')).toBeInTheDocument()

    await avanzar(2000)
    expect(de(pedidos, 'PUT')[0].cuerpo).toEqual({
      fecha: '2026-03-18',
      hora: '18:30',
      objetivo: 'Mejorar el saque',
      version: 3,
      bloques: [{ id: null, ejercicioId: 5, titulo: 'Saque', duracionMinutos: 15, notas: null, asignaciones: [] }],
    })
    // Con la respuesta el bloque tiene copia: aparecen sus materiales y desaparece el aviso.
    expect(screen.getByText('Cono: 2')).toBeInTheDocument()
    expect(screen.queryByText('Los de los ejercicios recién agregados se suman al guardar.')).not.toBeInTheDocument()
  })

  it('un ejercicio sin duración se agrega sin duración y toma la del ejercicio al guardar', async () => {
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(entrenamiento()),
      'GET /api/ejercicios': json(BIBLIOTECA),
      [`PUT ${RUTA}`]: eco,
    })
    await abrir()

    const ventana = await abrirBiblioteca()
    fireEvent.click(ventana.getByRole('button', { name: 'Agregar Recepción en W' }))

    expect(bloque('Bloque 1: Recepción en W').getByLabelText('Duración (minutos)')).toHaveValue('')
    expect(screen.getByText('1 bloque sin duración')).toBeInTheDocument()
    await avanzar(2000)
    expect(de(pedidos, 'PUT')[0].cuerpo).toMatchObject({
      bloques: [{ id: null, ejercicioId: 6, titulo: 'Recepción en W', duracionMinutos: null, notas: null, asignaciones: [] }],
    })
    expect(bloque('Bloque 1: Recepción en W').getByLabelText('Duración (minutos)')).toHaveValue('15')
  })

  it('la ventana de la biblioteca avisa si falla, permite reintentar y avisa si está vacía', async () => {
    let gets = 0
    apiFalsa({
      [`GET ${RUTA}`]: json(entrenamiento()),
      'GET /api/ejercicios': () => (++gets === 1 ? problema(500, 'Internal Server Error', 'Sin biblioteca') : json([])),
    })
    await abrir()

    const ventana = await abrirBiblioteca()
    expect(ventana.getByRole('alert')).toHaveTextContent('Sin biblioteca')

    fireEvent.click(ventana.getByRole('button', { name: 'Reintentar' }))
    await act(async () => {})
    expect(ventana.getByText('Todavía no tenés ejercicios.')).toBeInTheDocument()
  })

  it('agrega un bloque libre y limpia el campo; con el título en blanco avisa y no agrega', async () => {
    const pedidos = apiFalsa({ [`GET ${RUTA}`]: json(entrenamiento()), [`PUT ${RUTA}`]: eco })
    await abrir()

    cambiar('Título del bloque libre', '   ')
    fireEvent.click(screen.getByRole('button', { name: 'Agregar bloque libre' }))
    expect(screen.getByText('El título es obligatorio')).toBeInTheDocument()
    expect(screen.queryByRole('group')).not.toBeInTheDocument()
    await avanzar(5000)
    expect(de(pedidos, 'PUT')).toHaveLength(0)

    agregarLibre('Charla técnica')
    expect(screen.queryByText('El título es obligatorio')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Título del bloque libre')).toHaveValue('')
    expect(bloque('Bloque 1: Charla técnica').getByLabelText('Título')).toHaveValue('Charla técnica')

    await avanzar(2000)
    expect(de(pedidos, 'PUT')[0].cuerpo).toMatchObject({
      bloques: [{ id: null, ejercicioId: null, titulo: 'Charla técnica', duracionMinutos: null, notas: null, asignaciones: [] }],
    })
  })

  it('edita duración, notas y título libre y los guarda con el cuerpo exacto', async () => {
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(entrenamiento({ bloques: [bloqueEjercicio(), bloqueLibre()] })),
      [`PUT ${RUTA}`]: eco,
    })
    await abrir()

    cambiar('Duración (minutos)', '25', bloque('Bloque 1: Saque'))
    cambiar('Notas', '  Con red alta  ', bloque('Bloque 1: Saque'))
    cambiar('Duración (minutos)', '05', bloque('Bloque 2: Charla'))
    cambiar('Título', '  Charla larga  ', bloque('Bloque 2: Charla'))
    await avanzar(2000)

    expect(de(pedidos, 'PUT')[0].cuerpo).toEqual({
      fecha: '2026-03-18',
      hora: '18:30',
      objetivo: 'Mejorar el saque',
      version: 3,
      bloques: [
        { id: 11, ejercicioId: 5, titulo: 'Saque', duracionMinutos: 25, notas: 'Con red alta', asignaciones: [] },
        { id: 12, ejercicioId: null, titulo: 'Charla larga', duracionMinutos: 5, notas: null, asignaciones: [] },
      ],
    })
  })

  it('sube, baja y quita bloques, con los botones de los extremos deshabilitados', async () => {
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(
        entrenamiento({
          bloques: [bloqueEjercicio(), bloqueLibre(), bloqueLibre({ id: 13, titulo: 'Juego' })],
        }),
      ),
      [`PUT ${RUTA}`]: eco,
    })
    await abrir()

    expect(screen.getByRole('button', { name: 'Subir Saque' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Bajar Juego' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Bajar Saque' })).toBeEnabled()

    fireEvent.click(screen.getByRole('button', { name: 'Bajar Saque' }))
    expect(screen.getAllByRole('group').map((g) => g.getAttribute('aria-label'))).toEqual([
      'Bloque 1: Charla',
      'Bloque 2: Saque',
      'Bloque 3: Juego',
    ])
    expect(screen.getByRole('button', { name: 'Subir Charla' })).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: 'Subir Juego' }))
    expect(screen.getAllByRole('group').map((g) => g.getAttribute('aria-label'))).toEqual([
      'Bloque 1: Charla',
      'Bloque 2: Juego',
      'Bloque 3: Saque',
    ])

    fireEvent.click(screen.getByRole('button', { name: 'Quitar Charla' }))
    expect(screen.getAllByRole('group')).toHaveLength(2)

    await avanzar(2000)
    const puts = de(pedidos, 'PUT')
    expect(puts).toHaveLength(1)
    expect((puts[0].cuerpo as CuerpoGuardado).bloques.map((b) => [b.id, b.titulo])).toEqual([
      [13, 'Juego'],
      [11, 'Saque'],
    ])
  })

  it('el segundo guardado manda el id que devolvió el servidor y no duplica el bloque', async () => {
    const pedidos = apiFalsa({ [`GET ${RUTA}`]: json(entrenamiento()), [`PUT ${RUTA}`]: eco })
    await abrir()

    agregarLibre('Charla')
    await avanzar(2000)
    const idNuevo = siguienteId

    cambiar('Notas', 'Ojo', bloque('Bloque 1: Charla'))
    await avanzar(2000)

    const puts = de(pedidos, 'PUT')
    expect(puts).toHaveLength(2)
    expect(puts[1].cuerpo).toEqual({
      fecha: '2026-03-18',
      hora: '18:30',
      objetivo: 'Mejorar el saque',
      version: 4,
      bloques: [{ id: idNuevo, ejercicioId: null, titulo: 'Charla', duracionMinutos: null, notas: 'Ojo', asignaciones: [] }],
    })
    expect(screen.getAllByRole('group')).toHaveLength(1)
  })

  it('un cambio hecho durante un guardado no se pierde y va con la versión nueva', async () => {
    const primero = pendiente<Response>()
    let puts = 0
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(entrenamiento({ bloques: [bloqueLibre()] })),
      [`PUT ${RUTA}`]: (p) => (++puts === 1 ? primero.promesa : eco(p)),
    })
    await abrir()

    cambiar('Objetivo', 'Nuevo objetivo')
    await avanzar(2000)
    expect(estado()).toHaveTextContent('Guardando…')

    cambiar('Notas', 'Escrito mientras guardaba', bloque('Bloque 1: Charla'))
    // Mientras hay un guardado en curso no sale otro pedido.
    await avanzar(5000)
    expect(de(pedidos, 'PUT')).toHaveLength(1)

    await act(async () => {
      primero.resolver(eco(pedidos[1]))
    })
    expect(estado()).toHaveTextContent('Cambios sin guardar')
    expect(bloque('Bloque 1: Charla').getByLabelText('Notas')).toHaveValue('Escrito mientras guardaba')

    await avanzar(2000)
    const lista = de(pedidos, 'PUT')
    expect(lista).toHaveLength(2)
    expect(lista[1].cuerpo).toEqual({
      fecha: '2026-03-18',
      hora: '18:30',
      objetivo: 'Nuevo objetivo',
      version: 4,
      bloques: [{ id: 12, ejercicioId: null, titulo: 'Charla', duracionMinutos: null, notas: 'Escrito mientras guardaba', asignaciones: [] }],
    })
    expect(estado()).toHaveTextContent('Guardado')
  })

  it('un bloque quitado durante el guardado que lo crea no vuelve y se borra en el guardado siguiente', async () => {
    const primero = pendiente<Response>()
    let puts = 0
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(entrenamiento()),
      [`PUT ${RUTA}`]: (p) => (++puts === 1 ? primero.promesa : eco(p)),
    })
    await abrir()

    agregarLibre('Charla')
    await avanzar(2000)
    fireEvent.click(screen.getByRole('button', { name: 'Quitar Charla' }))

    await act(async () => {
      primero.resolver(eco(pedidos[1]))
    })
    expect(screen.queryByRole('group')).not.toBeInTheDocument()

    await avanzar(2000)
    const lista = de(pedidos, 'PUT')
    expect(lista).toHaveLength(2)
    expect(lista[1].cuerpo).toMatchObject({ version: 4, bloques: [] })
  })

  it('marca los datos inválidos, no manda nada y al corregirlos guarda', async () => {
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(entrenamiento({ bloques: [bloqueEjercicio(), bloqueLibre()] })),
      [`PUT ${RUTA}`]: eco,
    })
    await abrir()

    cambiar(/^Fecha/, '')
    expect(screen.getByText('La fecha es obligatoria')).toBeInTheDocument()
    expect(estado()).toHaveTextContent('Hay datos para corregir')
    cambiar('Título', '  ', bloque('Bloque 2: Charla'))
    expect(screen.getByText('El título es obligatorio')).toBeInTheDocument()
    cambiar('Duración (minutos)', '0', bloque('Bloque 1: Saque'))
    expect(bloque('Bloque 1: Saque').getByText('Tiene que ser un número entero de 1 a 180')).toBeInTheDocument()
    await avanzar(10000)
    expect(de(pedidos, 'PUT')).toHaveLength(0)

    cambiar('Duración (minutos)', '181', bloque('Bloque 1: Saque'))
    expect(bloque('Bloque 1: Saque').getByText('Tiene que ser un número entero de 1 a 180')).toBeInTheDocument()
    await avanzar(10000)
    expect(de(pedidos, 'PUT')).toHaveLength(0)

    cambiar(/^Fecha/, '2026-03-20')
    cambiar('Título', 'Charla', bloqueN(2))
    expect(estado()).toHaveTextContent('Hay datos para corregir')
    cambiar('Duración (minutos)', '180', bloque('Bloque 1: Saque'))
    expect(estado()).toHaveTextContent('Cambios sin guardar')
    await avanzar(2000)

    const puts = de(pedidos, 'PUT')
    expect(puts).toHaveLength(1)
    expect(puts[0].cuerpo).toMatchObject({
      fecha: '2026-03-20',
      bloques: [{ id: 11, duracionMinutos: 180 }, { id: 12, titulo: 'Charla' }],
    })
  })

  it('si falla el guardado muestra el detalle y Reintentar vuelve a mandar', async () => {
    let puts = 0
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(entrenamiento()),
      [`PUT ${RUTA}`]: (p) => (++puts === 1 ? problema(500, 'Internal Server Error', 'Error temporal') : eco(p)),
    })
    await abrir()

    cambiar('Objetivo', 'Otro')
    await avanzar(2000)
    expect(estado()).toHaveTextContent('No se pudo guardar')
    expect(screen.getByRole('alert')).toHaveTextContent('Error temporal')

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    })
    const lista = de(pedidos, 'PUT')
    expect(lista).toHaveLength(2)
    expect(lista[1].cuerpo).toMatchObject({ objetivo: 'Otro', version: 3 })
    expect(estado()).toHaveTextContent('Guardado')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('ante un 409 avisa, no manda más y permite cargar la versión guardada', async () => {
    let gets = 0
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: () =>
        ++gets === 1
          ? json(entrenamiento())
          : json(entrenamiento({ version: 9, objetivo: 'Del otro dispositivo', bloques: [bloqueLibre()] })),
      [`PUT ${RUTA}`]: problema(409, 'Conflict', 'Versión vieja'),
    })
    await abrir()

    cambiar('Objetivo', 'Mío')
    await avanzar(2000)

    expect(estado()).toHaveTextContent('No se pudo guardar')
    const aviso = within(screen.getByRole('alert'))
    expect(aviso.getByText('Otro dispositivo guardó este entrenamiento')).toBeInTheDocument()
    expect(de(pedidos, 'PUT')).toHaveLength(1)

    cambiar('Objetivo', 'Mío otra vez')
    await avanzar(10000)
    expect(de(pedidos, 'PUT')).toHaveLength(1)

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Cargar la versión guardada' }))
    })
    expect(screen.getByLabelText('Objetivo')).toHaveValue('Del otro dispositivo')
    expect(screen.getByRole('group', { name: 'Bloque 1: Charla' })).toBeInTheDocument()
    expect(estado()).toHaveTextContent('Guardado')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    cambiar('Objetivo', 'Ya sin conflicto')
    await avanzar(2000)
    const lista = de(pedidos, 'PUT')
    expect(lista).toHaveLength(2)
    expect(lista[1].cuerpo).toMatchObject({ version: 9, objetivo: 'Ya sin conflicto' })
  })

  it('muestra el tiempo total y los bloques sin duración, con una duración inválida como sin duración', async () => {
    apiFalsa({
      [`GET ${RUTA}`]: json(
        entrenamiento({
          bloques: [bloqueEjercicio(), bloqueLibre(), bloqueLibre({ id: 13, titulo: 'Juego', duracionMinutos: 10 })],
        }),
      ),
    })
    await abrir()

    expect(screen.getByText('Tiempo total: 25 min')).toBeInTheDocument()
    expect(screen.getByText('1 bloque sin duración')).toBeInTheDocument()

    cambiar('Duración (minutos)', '500', bloque('Bloque 3: Juego'))
    expect(screen.getByText('Tiempo total: 15 min')).toBeInTheDocument()
    expect(screen.getByText('2 bloques sin duración')).toBeInTheDocument()
  })

  it('muestra los materiales con la cantidad máxima de un solo bloque y no la suma', async () => {
    const muchos = copia({
      dibujo: {
        elementos: [
          { id: 'a', tipo: 'cono' },
          { id: 'b', tipo: 'cono' },
          { id: 'c', tipo: 'cono' },
          { id: 'd', tipo: 'pelota' },
        ],
      },
    })
    apiFalsa({
      [`GET ${RUTA}`]: json(
        entrenamiento({ bloques: [bloqueEjercicio(), bloqueEjercicio({ id: 14, titulo: 'Más conos', ejercicio: muchos })] }),
      ),
    })
    montar()

    expect(await screen.findByText('Cono: 3')).toBeInTheDocument()
    expect(screen.getByText('Pelota: 1')).toBeInTheDocument()
    expect(screen.queryByText('Cono: 5')).not.toBeInTheDocument()
  })

  it('sin materiales lo dice', async () => {
    apiFalsa({ [`GET ${RUTA}`]: json(entrenamiento({ bloques: [bloqueLibre()] })) })
    montar()
    expect(await screen.findByText('Sin materiales')).toBeInTheDocument()
  })
})

describe('Entrenamiento: actualizar desde la biblioteca', () => {
  const COPIA_NUEVA = copia({ nombre: 'Saque nuevo', dibujo: { elementos: [{ id: 'p', tipo: 'pelota' }] } })

  function bloqueActualizado(datos: Record<string, unknown> = {}) {
    return bloqueEjercicio({
      titulo: 'Saque nuevo',
      duracionMinutos: 99,
      notas: 'de la biblioteca',
      ejercicio: COPIA_NUEVA,
      ...datos,
    })
  }

  it('sin cambios pendientes manda solo el POST con la versión y reemplaza título y copia, no duración ni notas', async () => {
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(entrenamiento({ bloques: [bloqueEjercicio({ notas: 'Mis notas' })] })),
      [`POST ${RUTA}/bloques/11/actualizar`]: json(entrenamiento({ version: 4, bloques: [bloqueActualizado()] })),
      [`PUT ${RUTA}`]: eco,
    })
    await abrir()

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Actualizar Saque desde la biblioteca' }))
    })

    expect(pedidos.map((p) => p.metodo)).toEqual(['GET', 'POST'])
    expect(pedidos[1].cuerpo).toEqual({ version: 3 })
    const b = bloque('Bloque 1: Saque nuevo')
    expect(b.getByRole('heading', { name: 'Saque nuevo' })).toBeInTheDocument()
    expect(b.getByLabelText('Duración (minutos)')).toHaveValue('15')
    expect(b.getByLabelText('Notas')).toHaveValue('Mis notas')
    expect(screen.getByText('Pelota: 1')).toBeInTheDocument()
    expect(estado()).toHaveTextContent('Guardado')

    // La versión nueva se usa en el guardado siguiente.
    cambiar('Objetivo', 'Otro')
    await avanzar(2000)
    expect(de(pedidos, 'PUT')[0].cuerpo).toMatchObject({ version: 4 })
  })

  it('con cambios pendientes guarda primero y después pide la actualización con la versión nueva', async () => {
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(entrenamiento({ bloques: [bloqueEjercicio()] })),
      [`PUT ${RUTA}`]: eco,
      [`POST ${RUTA}/bloques/11/actualizar`]: json(entrenamiento({ version: 5, bloques: [bloqueActualizado()] })),
    })
    await abrir()

    cambiar('Notas', 'Pendiente', bloque('Bloque 1: Saque'))
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Actualizar Saque desde la biblioteca' }))
    })

    expect(pedidos.map((p) => `${p.metodo} ${p.ruta}`)).toEqual([
      `GET ${RUTA}`,
      `PUT ${RUTA}`,
      `POST ${RUTA}/bloques/11/actualizar`,
    ])
    expect(pedidos[1].cuerpo).toMatchObject({ version: 3, bloques: [{ id: 11, notas: 'Pendiente' }] })
    expect(pedidos[2].cuerpo).toEqual({ version: 4 })
    expect(bloque('Bloque 1: Saque nuevo').getByLabelText('Notas')).toHaveValue('Pendiente')
  })

  it('un bloque agregado y todavía sin guardar se guarda primero y se actualiza con el id recibido', async () => {
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(entrenamiento()),
      'GET /api/ejercicios': json(BIBLIOTECA),
      [`PUT ${RUTA}`]: eco,
      [`POST ${RUTA}/bloques/101/actualizar`]: json(
        entrenamiento({ version: 5, bloques: [bloqueActualizado({ id: 101 })] }),
      ),
    })
    siguienteId = 100
    await abrir()

    const ventana = await abrirBiblioteca()
    fireEvent.click(ventana.getByRole('button', { name: 'Agregar Saque' }))

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Actualizar Saque desde la biblioteca' }))
    })

    expect(de(pedidos, 'PUT')).toHaveLength(1)
    expect(de(pedidos, 'POST')).toHaveLength(1)
    expect(de(pedidos, 'POST')[0].ruta).toBe(`${RUTA}/bloques/101/actualizar`)
    expect(de(pedidos, 'POST')[0].cuerpo).toEqual({ version: 4 })
    expect(screen.getByRole('heading', { name: 'Saque nuevo' })).toBeInTheDocument()
  })

  it('si el ejercicio ya no existe (400) muestra el detalle y el guardado sigue funcionando', async () => {
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(entrenamiento({ bloques: [bloqueEjercicio()] })),
      [`POST ${RUTA}/bloques/11/actualizar`]: problema(400, 'Bad Request', 'El ejercicio ya no existe'),
      [`PUT ${RUTA}`]: eco,
    })
    await abrir()

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Actualizar Saque desde la biblioteca' }))
    })

    expect(screen.getByRole('alert')).toHaveTextContent('El ejercicio ya no existe')
    expect(estado()).toHaveTextContent('Guardado')
    expect(screen.getByRole('button', { name: 'Actualizar Saque desde la biblioteca' })).toBeEnabled()

    cambiar('Notas', 'Sigue guardando', bloque('Bloque 1: Saque'))
    await avanzar(2000)
    expect(de(pedidos, 'PUT')).toHaveLength(1)
    expect(de(pedidos, 'PUT')[0].cuerpo).toMatchObject({ version: 3 })
  })

  it('ante un 409 avisa y no se guarda nada más', async () => {
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(entrenamiento({ bloques: [bloqueEjercicio()] })),
      [`POST ${RUTA}/bloques/11/actualizar`]: problema(409, 'Conflict', 'Versión vieja'),
      [`PUT ${RUTA}`]: eco,
    })
    await abrir()

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Actualizar Saque desde la biblioteca' }))
    })

    expect(estado()).toHaveTextContent('No se pudo guardar')
    expect(screen.getByText('Otro dispositivo guardó este entrenamiento')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Actualizar Saque desde la biblioteca' })).toBeDisabled()
    cambiar('Notas', 'x', bloque('Bloque 1: Saque'))
    await avanzar(10000)
    expect(de(pedidos, 'PUT')).toHaveLength(0)
  })

  it('una edición durante el POST no se pisa y se guarda después con la versión nueva', async () => {
    const respuesta = pendiente<Response>()
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(entrenamiento({ bloques: [bloqueEjercicio()] })),
      [`POST ${RUTA}/bloques/11/actualizar`]: () => respuesta.promesa,
      [`PUT ${RUTA}`]: eco,
    })
    await abrir()

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Actualizar Saque desde la biblioteca' }))
    })
    expect(estado()).toHaveTextContent('Guardando…')
    expect(screen.getByRole('button', { name: 'Actualizar Saque desde la biblioteca' })).toBeDisabled()

    cambiar('Notas', 'Escrito durante el POST', bloque('Bloque 1: Saque'))
    cambiar('Duración (minutos)', '40', bloque('Bloque 1: Saque'))
    await avanzar(5000)
    expect(de(pedidos, 'PUT')).toHaveLength(0)

    await act(async () => {
      respuesta.resolver(json(entrenamiento({ version: 4, bloques: [bloqueActualizado()] })))
    })
    const b = bloque('Bloque 1: Saque nuevo')
    expect(b.getByLabelText('Notas')).toHaveValue('Escrito durante el POST')
    expect(b.getByLabelText('Duración (minutos)')).toHaveValue('40')
    expect(estado()).toHaveTextContent('Cambios sin guardar')

    await avanzar(2000)
    const puts = de(pedidos, 'PUT')
    expect(puts).toHaveLength(1)
    expect(puts[0].cuerpo).toMatchObject({
      version: 4,
      bloques: [{ id: 11, titulo: 'Saque nuevo', duracionMinutos: 40, notas: 'Escrito durante el POST' }],
    })
  })

  it('con datos inválidos no pide la actualización', async () => {
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(entrenamiento({ bloques: [bloqueEjercicio()] })),
      [`POST ${RUTA}/bloques/11/actualizar`]: json(entrenamiento()),
    })
    await abrir()

    cambiar(/^Fecha/, '')

    expect(screen.getByRole('button', { name: 'Actualizar Saque desde la biblioteca' })).toBeDisabled()
    await avanzar(5000)
    expect(pedidos).toHaveLength(1)
  })

  it('si falla el guardado previo no pide la actualización', async () => {
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(entrenamiento({ bloques: [bloqueEjercicio()] })),
      [`PUT ${RUTA}`]: problema(500, 'Internal Server Error', 'Error temporal'),
      [`POST ${RUTA}/bloques/11/actualizar`]: json(entrenamiento()),
    })
    await abrir()

    cambiar('Notas', 'x', bloque('Bloque 1: Saque'))
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Actualizar Saque desde la biblioteca' }))
    })

    expect(estado()).toHaveTextContent('No se pudo guardar')
    expect(de(pedidos, 'POST')).toHaveLength(0)
    expect(screen.getByRole('button', { name: 'Actualizar Saque desde la biblioteca' })).toBeEnabled()
  })

  it('un bloque libre no tiene el botón de actualizar', async () => {
    apiFalsa({ [`GET ${RUTA}`]: json(entrenamiento({ bloques: [bloqueLibre()] })) })
    montar()
    await screen.findByRole('group', { name: 'Bloque 1: Charla' })

    expect(screen.queryByRole('button', { name: /Actualizar/ })).not.toBeInTheDocument()
  })

  it('un bloque cuyo ejercicio se borró (ejercicioId null) tampoco lo tiene', async () => {
    apiFalsa({ [`GET ${RUTA}`]: json(entrenamiento({ bloques: [bloqueEjercicio({ ejercicioId: null })] })) })
    montar()
    await screen.findByRole('group', { name: 'Bloque 1: Saque' })

    expect(screen.queryByRole('button', { name: /Actualizar/ })).not.toBeInTheDocument()
  })
})

describe('Entrenamiento: salir de la pantalla', () => {
  it('con cambios válidos sin guardar los manda en el momento', async () => {
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(entrenamiento()),
      [`PUT ${RUTA}`]: eco,
    })
    await abrir()

    cambiar('Objetivo', 'Salí rápido')
    await salir()

    expect(screen.getByText('Pantalla del calendario')).toBeInTheDocument()
    expect(de(pedidos, 'PUT')).toHaveLength(1)
    expect(de(pedidos, 'PUT')[0].cuerpo).toMatchObject({ objetivo: 'Salí rápido', version: 3 })
    await avanzar(10000)
    expect(de(pedidos, 'PUT')).toHaveLength(1)
  })

  it('sin cambios no manda nada', async () => {
    const pedidos = apiFalsa({ [`GET ${RUTA}`]: json(entrenamiento()), [`PUT ${RUTA}`]: eco })
    await abrir()

    await salir()

    expect(screen.getByText('Pantalla del calendario')).toBeInTheDocument()
    expect(de(pedidos, 'PUT')).toHaveLength(0)
  })

  it('el calendario no pide la lista hasta que termina el guardado de salida', async () => {
    // jsdom no trae ResizeObserver, que usa el SegmentedControl de Mantine.
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    )
    const guardado = pendiente<Response>()
    const respuestas = new Proxy<Record<string, Parameters<typeof apiFalsa>[0][string]>>(
      {
        [`GET ${RUTA}`]: json(entrenamiento()),
        [`PUT ${RUTA}`]: () => guardado.promesa,
        'GET /api/equipos': json([]),
      },
      { get: (objetivo, clave: string) => (clave.startsWith('GET /api/entrenamientos?desde=') ? json([]) : objetivo[clave]) },
    )
    const pedidos = apiFalsa(respuestas)
    const router = createMemoryRouter(
      [
        { path: '/entrenamientos/:id', element: <Entrenamiento /> },
        { path: '/calendario', element: <Calendario /> },
      ],
      { initialEntries: ['/entrenamientos/1'] },
    )
    render(
      <MantineProvider env="test">
        <RouterProvider router={router} />
      </MantineProvider>,
    )
    await screen.findByRole('heading', { name: 'Sub 16' })

    cambiar('Objetivo', 'Salí rápido')
    await salir()
    await screen.findByRole('heading', { name: 'Calendario' })

    const lista = () => pedidos.filter((p) => p.metodo === 'GET' && p.ruta.startsWith('/api/entrenamientos?desde='))
    expect(de(pedidos, 'PUT')).toHaveLength(1)
    expect(lista()).toHaveLength(0)

    await act(async () => {
      guardado.resolver(eco(pedidos.find((p) => p.metodo === 'PUT')!))
    })
    await waitFor(() => expect(lista()).toHaveLength(1))
    expect(pedidos.indexOf(lista()[0])).toBeGreaterThan(pedidos.findIndex((p) => p.metodo === 'PUT'))
  })

  it('con cambios inválidos no manda nada', async () => {
    const pedidos = apiFalsa({ [`GET ${RUTA}`]: json(entrenamiento()), [`PUT ${RUTA}`]: eco })
    await abrir()

    cambiar(/^Fecha/, '')
    await salir()
    await avanzar(10000)

    expect(de(pedidos, 'PUT')).toHaveLength(0)
  })

  it('en conflicto no manda nada', async () => {
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(entrenamiento()),
      [`PUT ${RUTA}`]: problema(409, 'Conflict', 'Versión vieja'),
    })
    await abrir()

    cambiar('Objetivo', 'A')
    await avanzar(2000)
    cambiar('Objetivo', 'B')
    await salir()
    await avanzar(10000)

    expect(de(pedidos, 'PUT')).toHaveLength(1)
  })

  it('durante un guardado espera a que termine y manda lo pendiente con la versión nueva, sin pedidos en paralelo', async () => {
    const primero = pendiente<Response>()
    let puts = 0
    let enCurso = 0
    let maximo = 0
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(entrenamiento({ bloques: [bloqueLibre()] })),
      [`PUT ${RUTA}`]: async (p) => {
        puts += 1
        enCurso += 1
        maximo = Math.max(maximo, enCurso)
        const respuesta = puts === 1 ? await primero.promesa : eco(p)
        enCurso -= 1
        return respuesta
      },
    })
    await abrir()

    cambiar('Objetivo', 'Primero')
    await avanzar(2000)
    cambiar('Notas', 'Segundo', bloque('Bloque 1: Charla'))
    await salir()
    expect(de(pedidos, 'PUT')).toHaveLength(1)

    await act(async () => {
      primero.resolver(eco(pedidos[1]))
    })
    await avanzar(0)

    const lista = de(pedidos, 'PUT')
    expect(lista).toHaveLength(2)
    expect(lista[1].cuerpo).toMatchObject({
      version: 4,
      objetivo: 'Primero',
      bloques: [{ id: 12, notas: 'Segundo' }],
    })
    expect(maximo).toBe(1)
    await avanzar(10000)
    expect(de(pedidos, 'PUT')).toHaveLength(2)
  })

  it('durante un guardado que crea un bloque, lo pendiente va con el id recibido', async () => {
    const primero = pendiente<Response>()
    let puts = 0
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(entrenamiento()),
      [`PUT ${RUTA}`]: (p) => (++puts === 1 ? primero.promesa : eco(p)),
    })
    siguienteId = 200
    await abrir()

    agregarLibre('Charla')
    await avanzar(2000)
    cambiar('Notas', 'Antes de salir', bloque('Bloque 1: Charla'))
    await salir()

    await act(async () => {
      primero.resolver(eco(pedidos[1]))
    })
    await avanzar(0)

    const lista = de(pedidos, 'PUT')
    expect(lista).toHaveLength(2)
    expect(lista[1].cuerpo).toMatchObject({ version: 4, bloques: [{ id: 201, titulo: 'Charla', notas: 'Antes de salir' }] })
  })
})

const RUTA_EQUIPO = '/api/equipos/1'

function jugadoraPlantel(datos: Record<string, unknown>) {
  return { numero: null, puesto: null, activa: true, creadoEn: '', ...datos }
}

const PLANTEL = {
  id: 1,
  nombre: 'Sub 16',
  categoria: null,
  temporada: null,
  archivado: false,
  creadoEn: '',
  jugadoras: [
    jugadoraPlantel({ id: 1, nombre: 'Ana', numero: 7, puesto: 'PUNTA' }),
    jugadoraPlantel({ id: 2, nombre: 'Bea', puesto: 'LIBERO' }),
    jugadoraPlantel({ id: 3, nombre: 'Caro' }),
    jugadoraPlantel({ id: 4, nombre: 'Dani', activa: false }),
  ],
}

function copiaConJugadoras() {
  return copia({
    dibujo: {
      version: 1,
      elementos: [
        { id: 'c', tipo: 'jugadora', puesto: 'coach' },
        { id: 'j1', tipo: 'jugadora', puesto: 'punta' },
        { id: 'j2', tipo: 'jugadora', puesto: 'libero' },
      ],
      pasos: [{ posiciones: { c: { x: 1, y: 1 }, j1: { x: 3, y: 3 }, j2: { x: 5, y: 5 } } }],
    },
  })
}

/** El servidor falso para los bloques que tienen jugadoras en el dibujo. */
function ecoConJugadoras(pedido: Pedido) {
  return eco(pedido, copiaConJugadoras)
}

function bloqueConJugadoras(datos: Record<string, unknown> = {}) {
  return bloqueEjercicio({ ejercicio: copiaConJugadoras(), ...datos })
}

/** Monta y espera a que carguen la pantalla y el plantel; después activa los timers falsos. */
async function abrirConPlantel() {
  montar()
  await screen.findByRole('heading', { name: 'Sub 16' })
  await waitFor(() => expect(screen.getByLabelText('Punta')).toBeEnabled())
  vi.useFakeTimers()
}

function elegir(etiqueta: string, valor: string) {
  fireEvent.change(bloque('Bloque 1: Saque').getByLabelText(etiqueta), { target: { value: valor } })
}

describe('Entrenamiento: nombres de las jugadoras', () => {
  it('pide el plantel una vez y muestra un selector por jugadora del dibujo, sin el coach', async () => {
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(entrenamiento({ bloques: [bloqueConJugadoras(), bloqueConJugadoras({ id: 13 })] })),
      [`GET ${RUTA_EQUIPO}`]: json(PLANTEL),
    })
    montar()
    await screen.findByRole('heading', { name: 'Sub 16' })
    const primero = within(await screen.findByRole('group', { name: 'Bloque 1: Saque' }))
    await waitFor(() => expect(primero.getByLabelText('Punta')).toBeEnabled())

    expect(pedidos.filter((p) => p.ruta === RUTA_EQUIPO)).toHaveLength(1)
    expect(primero.getByLabelText('Líbero')).toBeInTheDocument()
    expect(primero.queryByLabelText('Coach')).not.toBeInTheDocument()
    const opciones = within(primero.getByLabelText('Punta')).getAllByRole('option').map((o) => o.textContent)
    expect(opciones).toEqual(['Sin nombre', 'Ana (n.º 7, Punta)', 'Bea (Líbero)', 'Caro'])
  })

  it('no pide el plantel si ningún bloque tiene jugadoras en el dibujo', async () => {
    const pedidos = apiFalsa({ [`GET ${RUTA}`]: json(entrenamiento({ bloques: [bloqueEjercicio(), bloqueLibre()] })) })
    montar()
    await screen.findByRole('heading', { name: 'Sub 16' })
    expect(pedidos).toHaveLength(1)
    expect(screen.queryByText('Nombres en el dibujo')).not.toBeInTheDocument()
  })

  it('asigna, cambia y quita un nombre y se guarda solo con el cuerpo correcto', async () => {
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(entrenamiento({ bloques: [bloqueConJugadoras()] })),
      [`GET ${RUTA_EQUIPO}`]: json(PLANTEL),
      [`PUT ${RUTA}`]: ecoConJugadoras,
    })
    await abrirConPlantel()

    elegir('Punta', '1')
    expect(estado()).toHaveTextContent('Cambios sin guardar')
    await avanzar(2000)
    expect(de(pedidos, 'PUT')[0].cuerpo).toEqual({
      fecha: '2026-03-18',
      hora: '18:30',
      objetivo: 'Mejorar el saque',
      version: 3,
      bloques: [
        {
          id: 11,
          ejercicioId: 5,
          titulo: 'Saque',
          duracionMinutos: 15,
          notas: null,
          asignaciones: [{ elementoId: 'j1', jugadoraId: 1 }],
        },
      ],
    })
    expect(bloque('Bloque 1: Saque').getByLabelText('Punta')).toHaveValue('1')

    // Ana ya no se ofrece en el otro círculo; se cambia por otra y después se quita.
    const deLibero = within(bloque('Bloque 1: Saque').getByLabelText('Líbero')).getAllByRole('option')
    expect(deLibero.map((o) => o.textContent)).toEqual(['Sin nombre', 'Bea (Líbero)', 'Caro'])
    elegir('Punta', '3')
    await avanzar(2000)
    expect(de(pedidos, 'PUT')[1].cuerpo).toMatchObject({
      version: 4,
      bloques: [{ asignaciones: [{ elementoId: 'j1', jugadoraId: 3 }] }],
    })
    elegir('Punta', '')
    await avanzar(2000)
    expect(de(pedidos, 'PUT')[2].cuerpo).toMatchObject({ version: 5, bloques: [{ asignaciones: [] }] })
    expect(bloque('Bloque 1: Saque').getByLabelText('Punta')).toHaveValue('')
  })

  it('lo asignado durante un guardado no se pierde y va en el PUT siguiente con la versión nueva', async () => {
    const primero = pendiente<Response>()
    let puts = 0
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(entrenamiento({ bloques: [bloqueConJugadoras()] })),
      [`GET ${RUTA_EQUIPO}`]: json(PLANTEL),
      [`PUT ${RUTA}`]: (p) => (++puts === 1 ? primero.promesa : ecoConJugadoras(p)),
    })
    await abrirConPlantel()

    cambiar('Objetivo', 'Otro objetivo')
    await avanzar(2000)
    expect(estado()).toHaveTextContent('Guardando…')
    elegir('Líbero', '2')

    await act(async () => {
      primero.resolver(ecoConJugadoras(pedidos.find((p) => p.metodo === 'PUT')!))
    })
    expect(bloque('Bloque 1: Saque').getByLabelText('Líbero')).toHaveValue('2')
    expect(estado()).toHaveTextContent('Cambios sin guardar')

    await avanzar(2000)
    expect(de(pedidos, 'PUT')[1].cuerpo).toMatchObject({
      version: 4,
      bloques: [{ id: 11, asignaciones: [{ elementoId: 'j2', jugadoraId: 2 }] }],
    })
  })

  it('una jugadora dada de baja sigue asignada y se aclara', async () => {
    apiFalsa({
      [`GET ${RUTA}`]: json(
        entrenamiento({
          bloques: [bloqueConJugadoras({ asignaciones: [{ elementoId: 'j1', jugadoraId: 4, jugadoraNombre: 'Dani' }] })],
        }),
      ),
      [`GET ${RUTA_EQUIPO}`]: json(PLANTEL),
    })
    montar()
    await screen.findByRole('heading', { name: 'Sub 16' })
    const punta = await screen.findByLabelText('Punta')
    await waitFor(() => expect(punta).toBeEnabled())
    expect(punta).toHaveValue('4')
    expect(within(punta).getByRole('option', { name: 'Dani (dada de baja)' })).toBeInTheDocument()
  })

  it('"Actualizar desde la biblioteca" quita las asignaciones que ya no están en el dibujo', async () => {
    const nueva = copia({
      dibujo: {
        version: 1,
        elementos: [
          { id: 'j1', tipo: 'jugadora', puesto: 'punta' },
          { id: 'p', tipo: 'pelota' },
        ],
        pasos: [],
      },
    })
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(
        entrenamiento({
          bloques: [
            bloqueConJugadoras({
              asignaciones: [
                { elementoId: 'j1', jugadoraId: 1, jugadoraNombre: 'Ana' },
                { elementoId: 'j2', jugadoraId: 2, jugadoraNombre: 'Bea' },
              ],
            }),
          ],
        }),
      ),
      [`GET ${RUTA_EQUIPO}`]: json(PLANTEL),
      [`POST ${RUTA}/bloques/11/actualizar`]: json(
        entrenamiento({
          version: 4,
          bloques: [
            bloqueEjercicio({
              ejercicio: nueva,
              asignaciones: [{ elementoId: 'j1', jugadoraId: 1, jugadoraNombre: 'Ana' }],
            }),
          ],
        }),
      ),
      [`PUT ${RUTA}`]: ecoConJugadoras,
    })
    await abrirConPlantel()
    expect(bloque('Bloque 1: Saque').getByLabelText('Líbero')).toHaveValue('2')

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Actualizar Saque desde la biblioteca' }))
    })
    expect(bloque('Bloque 1: Saque').queryByLabelText('Líbero')).not.toBeInTheDocument()
    expect(bloque('Bloque 1: Saque').getByLabelText('Punta')).toHaveValue('1')

    cambiar('Objetivo', 'Otro')
    await avanzar(2000)
    expect(de(pedidos, 'PUT')[0].cuerpo).toMatchObject({
      version: 4,
      bloques: [{ asignaciones: [{ elementoId: 'j1', jugadoraId: 1 }] }],
    })
  })

  it('un ejercicio recién agregado no muestra selectores ni animación hasta que se guarda', async () => {
    apiFalsa({
      [`GET ${RUTA}`]: json(entrenamiento({ bloques: [bloqueConJugadoras()] })),
      [`GET ${RUTA_EQUIPO}`]: json(PLANTEL),
      'GET /api/ejercicios': json(BIBLIOTECA),
      [`PUT ${RUTA}`]: (p) => {
        const cuerpo = p.cuerpo as CuerpoGuardado
        return json(
          entrenamiento({
            version: 4,
            bloques: [
              bloqueConJugadoras(),
              bloqueConJugadoras({ id: 31, titulo: 'Saque 2', ejercicioId: cuerpo.bloques[1].ejercicioId }),
            ],
          }),
        )
      },
    })
    await abrirConPlantel()
    const ventana = await abrirBiblioteca()
    fireEvent.click(ventana.getByRole('button', { name: 'Agregar Saque' }))

    const nuevo = within(screen.getByRole('group', { name: 'Bloque 2: Saque' }))
    expect(nuevo.queryByText('Nombres en el dibujo')).not.toBeInTheDocument()
    expect(nuevo.queryByRole('button', { name: /^Ver animación/ })).not.toBeInTheDocument()

    await avanzar(2000)
    const guardado = within(screen.getByRole('group', { name: 'Bloque 2: Saque 2' }))
    expect(guardado.getByText('Nombres en el dibujo')).toBeInTheDocument()
    expect(guardado.getByRole('button', { name: 'Ver animación de Saque 2' })).toBeInTheDocument()
  })

  it('si falla la carga del plantel avisa, deja el resto funcionando y permite reintentar', async () => {
    let intentos = 0
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(entrenamiento({ bloques: [bloqueConJugadoras()] })),
      [`GET ${RUTA_EQUIPO}`]: () => (++intentos === 1 ? problema(500, 'Error', 'No se pudo leer el plantel') : json(PLANTEL)),
      [`PUT ${RUTA}`]: ecoConJugadoras,
    })
    montar()
    expect(await screen.findByText('No se pudo leer el plantel')).toBeInTheDocument()
    expect(screen.getByLabelText('Punta')).toBeDisabled()
    expect(screen.getByLabelText('Objetivo')).toBeEnabled()

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar cargar el plantel' }))
    await waitFor(() => expect(screen.getByLabelText('Punta')).toBeEnabled())
    expect(screen.queryByText('No se pudo leer el plantel')).not.toBeInTheDocument()
    expect(pedidos.filter((p) => p.ruta === RUTA_EQUIPO)).toHaveLength(2)
  })

  it('el botón "Ver animación" abre la ventana con el nombre asignado', async () => {
    apiFalsa({
      [`GET ${RUTA}`]: json(
        entrenamiento({
          bloques: [bloqueConJugadoras({ asignaciones: [{ elementoId: 'j1', jugadoraId: 1, jugadoraNombre: 'Ana' }] })],
        }),
      ),
      [`GET ${RUTA_EQUIPO}`]: json(PLANTEL),
    })
    montar()
    await screen.findByRole('heading', { name: 'Sub 16' })
    await act(async () => {
      fireEvent.click(await screen.findByRole('button', { name: 'Ver animación de Saque' }))
    })
    const ventana = within(screen.getByRole('dialog', { name: 'Saque' }))
    expect(ventana.getByText('Ana')).toBeInTheDocument()
    expect(ventana.getByRole('button', { name: 'Reproducir' })).toBeInTheDocument()
  })
})

describe('Entrenamiento: acceso al modo cancha', () => {
  it('ofrece "Abrir en la cancha" en un entrenamiento planificado y no en uno cancelado', async () => {
    apiFalsa({ [`GET ${RUTA}`]: json(entrenamiento()) })
    const { unmount } = montar()
    await screen.findByRole('heading', { name: 'Sub 16' })
    expect(screen.getByRole('link', { name: 'Abrir en la cancha' })).toHaveAttribute('href', '/entrenamientos/1/cancha')
    unmount()

    apiFalsa({ [`GET ${RUTA}`]: json(entrenamiento({ estado: 'CANCELADO' })) })
    montar()
    await screen.findByRole('heading', { name: 'Sub 16' })
    expect(screen.queryByRole('link', { name: 'Abrir en la cancha' })).not.toBeInTheDocument()
  })

  it('el modo cancha espera a que termine el guardado de salida antes de pedir los datos', async () => {
    const guardado = pendiente<Response>()
    let gets = 0
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: () => {
        gets += 1
        return json(entrenamiento({ objetivo: gets === 1 ? 'Viejo' : 'Nuevo', bloques: [bloqueEjercicio()] }))
      },
      [`PUT ${RUTA}`]: () => guardado.promesa,
    })
    const router = createMemoryRouter(
      [
        { path: '/entrenamientos/:id', element: <Entrenamiento /> },
        { path: '/entrenamientos/:id/cancha', element: <ModoCancha /> },
      ],
      { initialEntries: ['/entrenamientos/1'] },
    )
    render(
      <MantineProvider env="test">
        <RouterProvider router={router} />
      </MantineProvider>,
    )
    await screen.findByRole('heading', { name: 'Sub 16' })

    cambiar('Objetivo', 'Nuevo')
    await act(async () => {
      fireEvent.click(screen.getByRole('link', { name: 'Abrir en la cancha' }))
    })

    expect(screen.getByLabelText('Cargando')).toBeInTheDocument()
    expect(de(pedidos, 'PUT')).toHaveLength(1)
    expect(gets).toBe(1)

    await act(async () => {
      guardado.resolver(eco(pedidos.find((p) => p.metodo === 'PUT')!))
    })
    await waitFor(() => expect(gets).toBe(2))
    expect(await screen.findByText('Bloque 1 de 1')).toBeInTheDocument()
  })
})

describe('Entrenamiento: registro y estado realizado', () => {
  it('ofrece "Abrir registro" apuntando a /entrenamientos/1/registro', async () => {
    apiFalsa({ [`GET ${RUTA}`]: json(entrenamiento()) })
    montar()
    await screen.findByRole('heading', { name: 'Sub 16' })
    expect(screen.getByRole('link', { name: 'Abrir registro' })).toHaveAttribute('href', '/entrenamientos/1/registro')
  })

  it('cuando está realizado deja todo el plan de solo lectura con aviso y sin pedir el plantel', async () => {
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(
        entrenamiento({
          estado: 'REALIZADO',
          bloques: [
            bloqueConJugadoras({
              asignaciones: [{ elementoId: 'j1', jugadoraId: 1, jugadoraNombre: 'Ana' }],
            }),
            bloqueLibre({ duracionMinutos: 10, notas: 'Cierre' }),
          ],
        }),
      ),
    })
    montar()
    await screen.findByRole('heading', { name: 'Sub 16' })

    expect(screen.getByText('Realizado')).toBeInTheDocument()
    expect(screen.getByText('Este entrenamiento está realizado')).toBeInTheDocument()
    expect(screen.getByText(/volvelo a planificado desde el registro/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ir al registro' })).toHaveAttribute('href', '/entrenamientos/1/registro')
    expect(screen.getByRole('link', { name: 'Abrir registro' })).toHaveAttribute('href', '/entrenamientos/1/registro')
    expect(screen.getByRole('link', { name: 'Abrir en la cancha' })).toHaveAttribute('href', '/entrenamientos/1/cancha')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()

    expect(screen.getByLabelText(/^Fecha/)).toBeDisabled()
    expect(screen.getByLabelText('Hora')).toBeDisabled()
    expect(screen.getByLabelText('Objetivo')).toBeDisabled()

    const primero = bloque('Bloque 1: Saque')
    const miniatura = primero.getByRole('img', { name: 'Cancha de Saque' })
    expect(miniatura.querySelector('[data-elemento="j1"]')).not.toBeNull()
    expect(miniatura.querySelector('[data-elemento="j2"]')).not.toBeNull()
    expect(primero.getByLabelText('Duración (minutos)')).toBeDisabled()
    expect(primero.getByLabelText('Notas')).toBeDisabled()
    expect(primero.getByLabelText('Punta')).toBeDisabled()
    expect(primero.getByLabelText('Punta')).toHaveValue('1')
    expect(primero.getByRole('button', { name: 'Ver animación de Saque' })).toBeEnabled()
    expect(primero.queryByRole('button', { name: /Subir/ })).not.toBeInTheDocument()
    expect(primero.queryByRole('button', { name: /Bajar/ })).not.toBeInTheDocument()
    expect(primero.queryByRole('button', { name: /Quitar/ })).not.toBeInTheDocument()
    expect(primero.queryByRole('button', { name: /Actualizar/ })).not.toBeInTheDocument()

    const segundo = bloque('Bloque 2: Charla')
    expect(segundo.queryByRole('img')).not.toBeInTheDocument()
    expect(segundo.getByLabelText('Título')).toBeDisabled()
    expect(segundo.getByLabelText('Duración (minutos)')).toBeDisabled()
    expect(segundo.getByLabelText('Notas')).toBeDisabled()

    expect(screen.queryByRole('button', { name: 'Agregar de la biblioteca' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Agregar bloque libre' })).not.toBeInTheDocument()
    expect(pedidos.filter((p) => p.ruta === RUTA_EQUIPO)).toHaveLength(0)
    expect(de(pedidos, 'PUT')).toHaveLength(0)
  })
})

describe('Entrenamiento: miniaturas de los bloques', () => {
  it('muestra la miniatura con posiciones y primer movimiento en bloques EJERCICIO (incluso con ejercicioId null) y no en LIBRE', async () => {
    const dibujoConMovimiento = {
      version: 1,
      elementos: [
        { id: 'p1', tipo: 'pelota' },
        { id: 'c1', tipo: 'cono' },
      ],
      pasos: [
        { posiciones: { p1: { x: 2, y: 0 }, c1: { x: 6, y: 3 } } },
        { posiciones: { p1: { x: 6, y: 15, recorrido: 'saque' }, c1: { x: 6, y: 3 } } },
      ],
    }
    apiFalsa({
      [`GET ${RUTA}`]: json(
        entrenamiento({
          bloques: [
            bloqueEjercicio({ ejercicioId: null, ejercicio: copia({ dibujo: dibujoConMovimiento }) }),
            bloqueLibre(),
          ],
        }),
      ),
    })
    montar()
    await screen.findByRole('heading', { name: 'Sub 16' })

    const primero = bloque('Bloque 1: Saque')
    const miniatura = primero.getByRole('img', { name: 'Cancha de Saque' })
    expect(miniatura.querySelector('[data-elemento="p1"]')).not.toBeNull()
    expect(miniatura.querySelector('[data-elemento="c1"]')).not.toBeNull()
    expect(miniatura.querySelector('[data-trayectoria="p1"]')).toHaveAttribute('data-recorrido', 'saque')

    expect(bloque('Bloque 2: Charla').queryByRole('img')).not.toBeInTheDocument()
  })

  it('usa ejercicio.miniatura al agregar desde la biblioteca, no la envía en el PUT y pasa a la copia al guardar', async () => {
    const dibujoGuardado = {
      version: 1,
      elementos: [{ id: 'c9', tipo: 'cono' }],
      pasos: [{ posiciones: { c9: { x: 4, y: 8 } } }],
    }
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(entrenamiento()),
      'GET /api/ejercicios': json(BIBLIOTECA),
      [`PUT ${RUTA}`]: (p) => eco(p, () => copia({ dibujo: dibujoGuardado })),
    })
    await abrir()

    const ventana = await abrirBiblioteca()
    fireEvent.click(ventana.getByRole('button', { name: 'Agregar Saque' }))

    const antes = bloque('Bloque 1: Saque').getByRole('img', { name: 'Cancha de Saque' })
    expect(antes.querySelector('[data-elemento="p1"]')).not.toBeNull()
    expect(antes.querySelector('[data-trayectoria="p1"]')).toHaveAttribute('data-recorrido', 'saque')
    expect(antes.querySelector('[data-elemento="c9"]')).toBeNull()

    await avanzar(2000)
    const enviado = (de(pedidos, 'PUT')[0].cuerpo as CuerpoGuardado).bloques[0]
    expect('miniatura' in enviado).toBe(false)

    const despues = bloque('Bloque 1: Saque').getByRole('img', { name: 'Cancha de Saque' })
    expect(despues.querySelector('[data-elemento="c9"]')).not.toBeNull()
    expect(despues.querySelector('[data-elemento="p1"]')).toBeNull()
  })

  it('actualiza la miniatura cuando se actualiza el bloque desde la biblioteca', async () => {
    const dibujoInicial = {
      version: 1,
      elementos: [{ id: 'c1', tipo: 'cono' }],
      pasos: [{ posiciones: { c1: { x: 2, y: 3 } } }],
    }
    const dibujoNuevo = {
      version: 1,
      elementos: [{ id: 'p2', tipo: 'pelota' }],
      pasos: [
        { posiciones: { p2: { x: 3, y: 1 } } },
        { posiciones: { p2: { x: 5, y: 12, recorrido: 'ataque' } } },
      ],
    }
    apiFalsa({
      [`GET ${RUTA}`]: json(entrenamiento({ bloques: [bloqueEjercicio({ ejercicio: copia({ dibujo: dibujoInicial }) })] })),
      [`POST ${RUTA}/bloques/11/actualizar`]: json(
        entrenamiento({
          version: 4,
          bloques: [
            bloqueEjercicio({
              titulo: 'Saque actualizado',
              ejercicio: copia({ nombre: 'Saque actualizado', dibujo: dibujoNuevo }),
            }),
          ],
        }),
      ),
    })
    await abrir()

    const antes = bloque('Bloque 1: Saque').getByRole('img', { name: 'Cancha de Saque' })
    expect(antes.querySelector('[data-elemento="c1"]')).not.toBeNull()

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Actualizar Saque desde la biblioteca' }))
    })

    const despues = bloque('Bloque 1: Saque actualizado').getByRole('img', { name: 'Cancha de Saque actualizado' })
    expect(despues.querySelector('[data-elemento="p2"]')).not.toBeNull()
    expect(despues.querySelector('[data-trayectoria="p2"]')).toHaveAttribute('data-recorrido', 'ataque')
    expect(despues.querySelector('[data-elemento="c1"]')).toBeNull()
  })
})
