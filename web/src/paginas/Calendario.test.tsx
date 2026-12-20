import { MantineProvider } from '@mantine/core'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { apiFalsa, json, problema } from '../test/apiFalsa'
import { Calendario } from './Calendario'

// Miércoles 18 de marzo de 2026: la semana va del 16 al 22.
const SEMANA = '/api/entrenamientos?desde=2026-03-16&hasta=2026-03-22'
const SEMANA_SIGUIENTE = '/api/entrenamientos?desde=2026-03-23&hasta=2026-03-29'
const SEMANA_ANTERIOR = '/api/entrenamientos?desde=2026-03-09&hasta=2026-03-15'
const MES = '/api/entrenamientos?desde=2026-02-23&hasta=2026-04-05'

function equipo(datos: Record<string, unknown>) {
  return {
    id: 1,
    nombre: 'Team',
    categoria: null,
    temporada: null,
    archivado: false,
    creadoEn: '2026-01-01T00:00:00Z',
    jugadorasActivas: 0,
    ...datos,
  }
}

function entrenamiento(datos: Record<string, unknown>) {
  return {
    id: 1,
    equipoId: 1,
    equipoNombre: 'Sub 16',
    fecha: '2026-03-18',
    hora: null,
    objetivo: null,
    estado: 'PLANIFICADO',
    version: 0,
    creadoEn: '2026-03-01T00:00:00Z',
    actualizadoEn: '2026-03-01T00:00:00Z',
    ...datos,
  }
}

const SUB16 = equipo({ id: 1, nombre: 'Sub 16' })
const MAYORES = equipo({ id: 2, nombre: 'Mayores' })
const VIEJO = equipo({ id: 3, nombre: 'Sub 14 viejo', archivado: true })
const EQUIPOS = [MAYORES, VIEJO, SUB16]

function pendiente<T>() {
  let resolver!: (valor: T) => void
  const promesa = new Promise<T>((r) => {
    resolver = r
  })
  return { promesa, resolver }
}

function montar() {
  render(
    <MantineProvider env="test">
      <MemoryRouter>
        <Calendario />
      </MemoryRouter>
    </MantineProvider>,
  )
}

async function esperarCarga() {
  await waitFor(() => expect(screen.queryByLabelText('Loading')).not.toBeInTheDocument())
}

function dia(fechaLarga: string) {
  return within(screen.getByRole('group', { name: fechaLarga }))
}

function lecturas(pedidos: { metodo: string; ruta: string }[]) {
  return pedidos.filter((p) => p.metodo === 'GET' && p.ruta.startsWith('/api/entrenamientos')).length
}

function rangos(pedidos: { metodo: string; ruta: string }[]) {
  return pedidos.filter((p) => p.metodo === 'GET' && p.ruta.startsWith('/api/entrenamientos')).map((p) => p.ruta)
}

async function abrirMenu(fechaLarga: string, nombre: RegExp | string) {
  fireEvent.click(dia(fechaLarga).getByRole('button', { name: nombre }))
  await screen.findByRole('menu')
}

async function dialogo() {
  return within(await screen.findByRole('dialog'))
}

describe('Calendario', () => {
  beforeEach(() => {
    // jsdom no trae ResizeObserver, que usa el SegmentedControl de Mantine.
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    )
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 2, 18, 10))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('carga la semana con el rango pedido y muestra cada entrenamiento en su día, en el orden de la API', async () => {
    const pedidos = apiFalsa({
      [`GET ${SEMANA}`]: json([
        entrenamiento({ id: 1, equipoId: 2, equipoNombre: 'Mayores', fecha: '2026-03-17', hora: '08:00' }),
        entrenamiento({ id: 2, fecha: '2026-03-17', hora: '09:00', objetivo: 'Saque y recepción' }),
        entrenamiento({ id: 3, fecha: '2026-03-17' }),
        entrenamiento({ id: 4, fecha: '2026-03-20', hora: '19:30', estado: 'CANCELADO' }),
      ]),
      'GET /api/equipos': json(EQUIPOS),
    })

    montar()

    await screen.findByRole('button', { name: /09:00/ })
    expect(screen.getByRole('heading', { level: 1, name: 'Calendar' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'March 16–22, 2026' })).toBeInTheDocument()
    expect(rangos(pedidos)).toEqual([SEMANA])
    expect(screen.getAllByRole('group')).toHaveLength(7)

    const martes = dia('Tuesday, March 17, 2026').getAllByRole('button').slice(1)
    expect(martes.map((b) => b.textContent)).toEqual(['08:00Mayores', '09:00Sub 16Saque y recepción', 'Sub 16'])

    const viernes = dia('Friday, March 20, 2026')
    expect(viernes.getByRole('button', { name: /19:30/ })).toHaveTextContent('Canceled')
    expect(screen.getAllByText('Canceled')).toHaveLength(1)
    expect(dia('Wednesday, March 18, 2026').queryByText('Sub 16')).not.toBeInTheDocument()
  })

  it('marca hoy y solo hoy', async () => {
    apiFalsa({ [`GET ${SEMANA}`]: json([]), 'GET /api/equipos': json(EQUIPOS) })

    montar()
    await esperarCarga()

    const marcados = screen.getAllByRole('group').filter((g) => g.getAttribute('aria-current') === 'date')
    expect(marcados).toHaveLength(1)
    expect(marcados[0]).toHaveAttribute('aria-label', 'Wednesday, March 18, 2026')
  })

  it('Anterior, Siguiente y Hoy mueven la semana y piden su rango', async () => {
    const pedidos = apiFalsa({
      [`GET ${SEMANA}`]: json([]),
      [`GET ${SEMANA_SIGUIENTE}`]: json([]),
      [`GET ${SEMANA_ANTERIOR}`]: json([]),
      'GET /api/equipos': json(EQUIPOS),
    })
    montar()
    await esperarCarga()

    fireEvent.click(screen.getByRole('button', { name: 'Next week' }))
    expect(await screen.findByRole('heading', { level: 2, name: 'March 23–29, 2026' })).toBeInTheDocument()
    await waitFor(() => expect(rangos(pedidos)).toEqual([SEMANA, SEMANA_SIGUIENTE]))

    fireEvent.click(screen.getByRole('button', { name: 'Previous week' }))
    fireEvent.click(screen.getByRole('button', { name: 'Previous week' }))
    expect(await screen.findByRole('heading', { level: 2, name: 'March 9–15, 2026' })).toBeInTheDocument()
    await waitFor(() => expect(rangos(pedidos).at(-1)).toBe(SEMANA_ANTERIOR))
    expect(screen.getByRole('group', { name: 'Monday, March 9, 2026' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Today' }))
    expect(await screen.findByRole('heading', { level: 2, name: 'March 16–22, 2026' })).toBeInTheDocument()
    await waitFor(() => expect(rangos(pedidos).at(-1)).toBe(SEMANA))
  })

  it('la vista Mes muestra semanas completas con días de otros meses, atenuados, y sus entrenamientos', async () => {
    const pedidos = apiFalsa({
      [`GET ${SEMANA}`]: json([]),
      [`GET ${MES}`]: json([
        entrenamiento({ id: 1, fecha: '2026-02-24', hora: '10:00' }),
        entrenamiento({ id: 2, fecha: '2026-04-02', equipoId: 2, equipoNombre: 'Mayores' }),
      ]),
      'GET /api/equipos': json(EQUIPOS),
    })
    montar()
    await esperarCarga()

    fireEvent.click(screen.getByRole('radio', { name: 'Month' }))

    expect(await screen.findByRole('heading', { level: 2, name: 'March 2026' })).toBeInTheDocument()
    await dia('Tuesday, February 24, 2026').findByRole('button', { name: /10:00/ })
    expect(rangos(pedidos)).toEqual([SEMANA, MES])
    expect(screen.getAllByRole('group')).toHaveLength(42)
    expect(dia('Thursday, April 2, 2026').getByRole('button', { name: /Mayores/ })).toBeInTheDocument()
    for (const encabezado of ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']) {
      expect(screen.getByText(encabezado)).toBeInTheDocument()
    }
    expect(screen.getByRole('group', { name: 'Tuesday, February 24, 2026' })).toHaveStyle({ opacity: '0.55' })
    expect(screen.getByRole('group', { name: 'Wednesday, March 18, 2026' })).toHaveStyle({ opacity: '1' })
  })

  it('en la vista Mes, Siguiente y Anterior pasan de mes y de año', async () => {
    const pedidos = apiFalsa({
      [`GET ${SEMANA}`]: json([]),
      [`GET ${MES}`]: json([]),
      'GET /api/entrenamientos?desde=2026-03-30&hasta=2026-05-03': json([]),
      'GET /api/entrenamientos?desde=2026-01-26&hasta=2026-03-01': json([]),
      'GET /api/entrenamientos?desde=2025-12-29&hasta=2026-02-01': json([]),
      'GET /api/entrenamientos?desde=2025-12-01&hasta=2026-01-04': json([]),
      'GET /api/equipos': json(EQUIPOS),
    })
    montar()
    await esperarCarga()
    fireEvent.click(screen.getByRole('radio', { name: 'Month' }))
    await screen.findByRole('heading', { level: 2, name: 'March 2026' })

    fireEvent.click(screen.getByRole('button', { name: 'Next month' }))
    expect(await screen.findByRole('heading', { level: 2, name: 'April 2026' })).toBeInTheDocument()
    await waitFor(() => expect(rangos(pedidos).at(-1)).toBe('/api/entrenamientos?desde=2026-03-30&hasta=2026-05-03'))

    fireEvent.click(screen.getByRole('button', { name: 'Previous month' }))
    fireEvent.click(screen.getByRole('button', { name: 'Previous month' }))
    expect(await screen.findByRole('heading', { level: 2, name: 'February 2026' })).toBeInTheDocument()
    await waitFor(() => expect(rangos(pedidos).at(-1)).toBe('/api/entrenamientos?desde=2026-01-26&hasta=2026-03-01'))

    fireEvent.click(screen.getByRole('button', { name: 'Previous month' }))
    expect(await screen.findByRole('heading', { level: 2, name: 'January 2026' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Previous month' }))
    expect(await screen.findByRole('heading', { level: 2, name: 'December 2025' })).toBeInTheDocument()
    await waitFor(() => expect(rangos(pedidos).at(-1)).toBe('/api/entrenamientos?desde=2025-12-01&hasta=2026-01-04'))
  })

  it('al cambiar de semana no se ven los datos de la anterior mientras carga, y se conservan los equipos', async () => {
    const siguiente = pendiente<Response>()
    apiFalsa({
      [`GET ${SEMANA}`]: json([entrenamiento({ id: 1, hora: '09:00' })]),
      [`GET ${SEMANA_SIGUIENTE}`]: () => siguiente.promesa,
      'GET /api/equipos': json(EQUIPOS),
    })
    montar()
    await screen.findByRole('button', { name: /09:00/ })

    fireEvent.click(screen.getByRole('button', { name: 'Next week' }))

    expect(await screen.findByLabelText('Loading')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /09:00/ })).not.toBeInTheDocument()
    expect(screen.getAllByRole('group')).toHaveLength(7)
    expect(screen.getByRole('button', { name: 'New practice' })).toBeEnabled()
    expect(screen.getByRole('option', { name: 'Sub 14 viejo (archived)' })).toBeInTheDocument()

    siguiente.resolver(json([entrenamiento({ id: 2, fecha: '2026-03-24', hora: '18:00' })]))
    expect(await screen.findByRole('button', { name: /18:00/ })).toBeInTheDocument()
    expect(screen.queryByLabelText('Loading')).not.toBeInTheDocument()
  })

  it('una respuesta vieja que llega tarde no pisa la de la semana actual', async () => {
    const siguiente = pendiente<Response>()
    apiFalsa({
      [`GET ${SEMANA}`]: json([entrenamiento({ id: 1, hora: '09:00' })]),
      [`GET ${SEMANA_SIGUIENTE}`]: () => siguiente.promesa,
      'GET /api/equipos': json(EQUIPOS),
    })
    montar()
    await screen.findByRole('button', { name: /09:00/ })

    fireEvent.click(screen.getByRole('button', { name: 'Next week' }))
    await screen.findByLabelText('Loading')
    fireEvent.click(screen.getByRole('button', { name: 'Today' }))
    expect(await screen.findByRole('button', { name: /09:00/ })).toBeInTheDocument()

    siguiente.resolver(json([entrenamiento({ id: 2, fecha: '2026-03-24', hora: '18:00' })]))
    await new Promise((r) => setTimeout(r, 20))

    expect(screen.queryByRole('button', { name: /18:00/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /09:00/ })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'March 16–22, 2026' })).toBeInTheDocument()
  })

  it('el filtro por equipo incluye los archivados y se resuelve sin pedir de nuevo', async () => {
    const pedidos = apiFalsa({
      [`GET ${SEMANA}`]: json([
        entrenamiento({ id: 1, equipoId: 1, equipoNombre: 'Sub 16', hora: '09:00' }),
        entrenamiento({ id: 2, equipoId: 2, equipoNombre: 'Mayores', hora: '10:00' }),
        entrenamiento({ id: 3, equipoId: 3, equipoNombre: 'Sub 14 viejo', hora: '11:00' }),
      ]),
      'GET /api/equipos': json(EQUIPOS),
    })
    montar()
    await screen.findByRole('button', { name: /09:00/ })
    const pedidosAntes = pedidos.length

    const filtro = screen.getByLabelText('Team')
    expect(within(filtro).getAllByRole('option').map((o) => o.textContent)).toEqual([
      'All teams',
      'Mayores',
      'Sub 14 viejo (archived)',
      'Sub 16',
    ])
    fireEvent.change(filtro, { target: { value: '2' } })

    expect(screen.getByRole('button', { name: /10:00/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /09:00/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /11:00/ })).not.toBeInTheDocument()

    fireEvent.change(filtro, { target: { value: '3' } })
    expect(screen.getByRole('button', { name: /11:00/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /10:00/ })).not.toBeInTheDocument()

    fireEvent.change(filtro, { target: { value: '' } })
    expect(screen.getAllByRole('button', { name: /\d\d:00/ })).toHaveLength(3)
    expect(pedidos).toHaveLength(pedidosAntes)
  })

  it('crea desde el botón con hoy como fecha y null en lo vacío, y lo creado aparece', async () => {
    let creado = false
    const pedidos = apiFalsa({
      [`GET ${SEMANA}`]: () =>
        json(creado ? [entrenamiento({ id: 9, hora: '18:30', objetivo: 'Saque' })] : []),
      'GET /api/equipos': json(EQUIPOS),
      'POST /api/entrenamientos': () => {
        creado = true
        return json(entrenamiento({ id: 9 }), 201)
      },
    })
    montar()
    await esperarCarga()

    fireEvent.click(screen.getByRole('button', { name: 'New practice' }))
    const formulario = await dialogo()
    expect(formulario.getByLabelText(/^Date/)).toHaveValue('2026-03-18')
    expect(formulario.getByLabelText(/^Team/)).toHaveValue('')
    fireEvent.change(formulario.getByLabelText(/^Team/), { target: { value: '1' } })
    fireEvent.change(formulario.getByLabelText('Time'), { target: { value: '18:30' } })
    fireEvent.change(formulario.getByLabelText('Goal'), { target: { value: '  Saque ' } })
    fireEvent.click(formulario.getByRole('button', { name: 'Save' }))

    expect(await screen.findByRole('button', { name: /18:30/ })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(pedidos.find((p) => p.metodo === 'POST')?.cuerpo).toEqual({
      equipoId: 1,
      fecha: '2026-03-18',
      hora: '18:30',
      objetivo: 'Saque',
    })
  })

  it('crea desde el + de un día con esa fecha y hora y objetivo en null', async () => {
    const pedidos = apiFalsa({
      [`GET ${SEMANA}`]: json([]),
      'GET /api/equipos': json(EQUIPOS),
      'POST /api/entrenamientos': json(entrenamiento({ id: 9 }), 201),
    })
    montar()
    await esperarCarga()

    fireEvent.click(screen.getByRole('button', { name: 'New practice on Friday, March 20, 2026' }))
    const formulario = await dialogo()
    expect(formulario.getByLabelText(/^Date/)).toHaveValue('2026-03-20')
    fireEvent.change(formulario.getByLabelText(/^Team/), { target: { value: '2' } })
    fireEvent.change(formulario.getByLabelText('Goal'), { target: { value: '   ' } })
    fireEvent.click(formulario.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(pedidos.find((p) => p.metodo === 'POST')?.cuerpo).toEqual({
      equipoId: 2,
      fecha: '2026-03-20',
      hora: null,
      objetivo: null,
    })
  })

  it('el botón propone el primer día de la semana si hoy no se ve, y el día 1 en la vista Mes', async () => {
    apiFalsa({
      [`GET ${SEMANA}`]: json([]),
      [`GET ${SEMANA_SIGUIENTE}`]: json([]),
      'GET /api/entrenamientos?desde=2026-03-30&hasta=2026-05-03': json([]),
      'GET /api/equipos': json(EQUIPOS),
      [`GET ${MES}`]: json([]),
    })
    montar()
    await esperarCarga()

    fireEvent.click(screen.getByRole('button', { name: 'Next week' }))
    await screen.findByRole('heading', { level: 2, name: 'March 23–29, 2026' })
    await esperarCarga()
    fireEvent.click(screen.getByRole('button', { name: 'New practice' }))
    expect((await dialogo()).getByLabelText(/^Date/)).toHaveValue('2026-03-23')
    fireEvent.click((await dialogo()).getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    fireEvent.click(screen.getByRole('radio', { name: 'Month' }))
    await screen.findByRole('heading', { level: 2, name: 'March 2026' })
    await esperarCarga()
    fireEvent.click(screen.getByRole('button', { name: 'Today' }))
    await esperarCarga()
    fireEvent.click(screen.getByRole('button', { name: 'Next month' }))
    await screen.findByRole('heading', { level: 2, name: 'April 2026' })
    await esperarCarga()
    fireEvent.click(screen.getByRole('button', { name: 'New practice' }))
    expect((await dialogo()).getByLabelText(/^Date/)).toHaveValue('2026-04-01')
  })

  it('crear en una fecha que no se ve lleva el calendario a esa fecha', async () => {
    const pedidos = apiFalsa({
      [`GET ${SEMANA}`]: json([]),
      'GET /api/entrenamientos?desde=2026-04-13&hasta=2026-04-19': json([
        entrenamiento({ id: 9, fecha: '2026-04-15', hora: '17:00' }),
      ]),
      'GET /api/equipos': json(EQUIPOS),
      'POST /api/entrenamientos': json(entrenamiento({ id: 9 }), 201),
    })
    montar()
    await esperarCarga()

    fireEvent.click(screen.getByRole('button', { name: 'New practice' }))
    const formulario = await dialogo()
    fireEvent.change(formulario.getByLabelText(/^Team/), { target: { value: '1' } })
    fireEvent.change(formulario.getByLabelText(/^Date/), { target: { value: '2026-04-15' } })
    fireEvent.click(formulario.getByRole('button', { name: 'Save' }))

    expect(await screen.findByRole('heading', { level: 2, name: 'April 13–19, 2026' })).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: /17:00/ })).toBeInTheDocument()
    expect(rangos(pedidos).at(-1)).toBe('/api/entrenamientos?desde=2026-04-13&hasta=2026-04-19')
  })

  it('crear para otro equipo que el filtrado quita el filtro; con filtro, el equipo viene elegido', async () => {
    apiFalsa({
      [`GET ${SEMANA}`]: json([entrenamiento({ id: 1, hora: '09:00' })]),
      'GET /api/equipos': json(EQUIPOS),
      'POST /api/entrenamientos': json(entrenamiento({ id: 9 }), 201),
    })
    montar()
    await screen.findByRole('button', { name: /09:00/ })
    fireEvent.change(screen.getByLabelText('Team'), { target: { value: '1' } })

    fireEvent.click(screen.getByRole('button', { name: 'New practice' }))
    const formulario = await dialogo()
    expect(formulario.getByLabelText(/^Team/)).toHaveValue('1')
    fireEvent.change(formulario.getByLabelText(/^Team/), { target: { value: '2' } })
    fireEvent.click(formulario.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByLabelText('Team')).toHaveValue('')
  })

  it('la ventana solo ofrece los equipos sin archivar', async () => {
    apiFalsa({ [`GET ${SEMANA}`]: json([]), 'GET /api/equipos': json(EQUIPOS) })
    montar()
    await esperarCarga()

    fireEvent.click(screen.getByRole('button', { name: 'New practice' }))

    const formulario = await dialogo()
    expect(formulario.getAllByRole('option').map((o) => o.textContent)).toEqual(['Choose a team', 'Mayores', 'Sub 16'])
  })

  it('con un solo equipo sin archivar viene elegido', async () => {
    apiFalsa({ [`GET ${SEMANA}`]: json([]), 'GET /api/equipos': json([SUB16, VIEJO]) })
    montar()
    await esperarCarga()

    fireEvent.click(screen.getByRole('button', { name: 'New practice' }))

    expect((await dialogo()).getByLabelText(/^Team/)).toHaveValue('1')
  })

  it('sin equipos sin archivar la ventana avisa y enlaza a Equipos', async () => {
    const pedidos = apiFalsa({ [`GET ${SEMANA}`]: json([]), 'GET /api/equipos': json([VIEJO]) })
    montar()
    await esperarCarga()

    fireEvent.click(screen.getByRole('button', { name: 'New practice' }))

    const aviso = await dialogo()
    expect(aviso.getByText('To create a practice, you need an active (unarchived) team.')).toBeInTheDocument()
    expect(aviso.getByRole('link', { name: 'Go to Teams' })).toHaveAttribute('href', '/equipos')
    expect(aviso.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument()
    expect(pedidos.filter((p) => p.metodo === 'POST')).toHaveLength(0)
  })

  it('Abrir es la primera opción del menú y lleva al entrenamiento', async () => {
    apiFalsa({
      [`GET ${SEMANA}`]: json([entrenamiento({ id: 7, hora: '09:00' })]),
      'GET /api/equipos': json(EQUIPOS),
    })
    montar()
    await screen.findByRole('button', { name: /09:00/ })

    await abrirMenu('Wednesday, March 18, 2026', /09:00/)

    const opciones = screen.getAllByRole('menuitem')
    expect(opciones[0]).toHaveTextContent('Open')
    expect(opciones[0]).toHaveAttribute('href', '/entrenamientos/7')
    expect(opciones[1]).toHaveTextContent('Session Log')
    expect(opciones[1]).toHaveAttribute('href', '/entrenamientos/7/registro')
  })

  it('muestra el estado Realizado en semana y mes, y oculta cancelar y reactivar manteniendo registro, duplicar y borrar', async () => {
    apiFalsa({
      [`GET ${SEMANA}`]: json([entrenamiento({ id: 8, hora: '17:00', estado: 'REALIZADO' })]),
      [`GET ${MES}`]: json([entrenamiento({ id: 8, hora: '17:00', estado: 'REALIZADO' })]),
      'GET /api/equipos': json(EQUIPOS),
    })
    montar()
    const boton = await screen.findByRole('button', { name: /17:00/ })
    expect(boton).toHaveTextContent('Completed')

    await abrirMenu('Wednesday, March 18, 2026', /17:00/)
    expect(screen.getByRole('menuitem', { name: 'Open' })).toHaveAttribute('href', '/entrenamientos/8')
    expect(screen.getByRole('menuitem', { name: 'Session Log' })).toHaveAttribute('href', '/entrenamientos/8/registro')
    expect(screen.getByRole('menuitem', { name: 'Duplicate' })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Delete' })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Cancel practice' })).not.toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Reactivate' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('radio', { name: 'Month' }))
    await screen.findByRole('heading', { level: 2, name: 'March 2026' })
    expect(await dia('Wednesday, March 18, 2026').findByRole('button', { name: /17:00/ })).toHaveTextContent('Completed')
  })

  it('sin equipos sin archivar, duplicar avisa lo mismo con su texto', async () => {
    apiFalsa({
      [`GET ${SEMANA}`]: json([entrenamiento({ id: 1, equipoId: 3, equipoNombre: 'Sub 14 viejo', hora: '09:00' })]),
      'GET /api/equipos': json([VIEJO]),
    })
    montar()
    await screen.findByRole('button', { name: /09:00/ })

    await abrirMenu('Wednesday, March 18, 2026', /09:00/)
    fireEvent.click(screen.getByRole('menuitem', { name: 'Duplicate' }))

    const aviso = await dialogo()
    expect(aviso.getByText('To duplicate a practice, you need an active (unarchived) team.')).toBeInTheDocument()
    expect(aviso.getByRole('link', { name: 'Go to Teams' })).toBeInTheDocument()
  })

  it('con la fecha o el equipo sin elegir avisa sin llamar a la API', async () => {
    const pedidos = apiFalsa({ [`GET ${SEMANA}`]: json([]), 'GET /api/equipos': json(EQUIPOS) })
    montar()
    await esperarCarga()

    fireEvent.click(screen.getByRole('button', { name: 'New practice' }))
    const formulario = await dialogo()
    const form = screen.getByRole('dialog').querySelector('form')!
    fireEvent.submit(form)
    expect(await formulario.findByRole('alert')).toHaveTextContent('Choose a team')

    fireEvent.change(formulario.getByLabelText(/^Team/), { target: { value: '1' } })
    fireEvent.change(formulario.getByLabelText(/^Date/), { target: { value: '' } })
    fireEvent.submit(form)
    await waitFor(() => expect(formulario.getByRole('alert')).toHaveTextContent('Date is required'))
    expect(pedidos.filter((p) => p.metodo === 'POST')).toHaveLength(0)
  })

  it('duplica con el equipo del original ya elegido, la fecha vacía y el cuerpo exacto', async () => {
    const pedidos = apiFalsa({
      [`GET ${SEMANA}`]: json([
        entrenamiento({ id: 5, equipoId: 2, equipoNombre: 'Mayores', fecha: '2026-03-17', hora: '09:00' }),
      ]),
      'GET /api/equipos': json(EQUIPOS),
      'POST /api/entrenamientos/5/duplicar': json(entrenamiento({ id: 6 }), 201),
    })
    montar()
    await screen.findByRole('button', { name: /09:00/ })

    await abrirMenu('Tuesday, March 17, 2026', /09:00/)
    fireEvent.click(screen.getByRole('menuitem', { name: 'Duplicate' }))

    const formulario = await dialogo()
    expect(screen.getByRole('dialog', { name: 'Duplicate practice' })).toBeInTheDocument()
    expect(
      formulario.getByText(
        "Duplicating Mayores's practice from Tuesday, March 17, 2026. Time, goal, and blocks will be copied.",
      ),
    ).toBeInTheDocument()
    expect(formulario.queryByLabelText('Time')).not.toBeInTheDocument()
    expect(formulario.queryByLabelText('Goal')).not.toBeInTheDocument()
    expect(formulario.getByLabelText(/^Team/)).toHaveValue('2')
    expect(formulario.getByLabelText(/^Date/)).toHaveValue('')
    fireEvent.change(formulario.getByLabelText(/^Date/), { target: { value: '2026-03-19' } })
    fireEvent.click(formulario.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(pedidos.find((p) => p.metodo === 'POST')?.cuerpo).toEqual({ fecha: '2026-03-19', equipoId: 2 })
  })

  it('duplicar uno de un equipo archivado pide elegir equipo', async () => {
    const pedidos = apiFalsa({
      [`GET ${SEMANA}`]: json([
        entrenamiento({ id: 5, equipoId: 3, equipoNombre: 'Sub 14 viejo', fecha: '2026-03-17', hora: '09:00' }),
      ]),
      'GET /api/equipos': json(EQUIPOS),
      'POST /api/entrenamientos/5/duplicar': json(entrenamiento({ id: 6 }), 201),
    })
    montar()
    await screen.findByRole('button', { name: /09:00/ })

    await abrirMenu('Tuesday, March 17, 2026', /09:00/)
    fireEvent.click(screen.getByRole('menuitem', { name: 'Duplicate' }))

    const formulario = await dialogo()
    expect(formulario.getByLabelText(/^Team/)).toHaveValue('')
    expect(formulario.queryByRole('option', { name: 'Sub 14 viejo' })).not.toBeInTheDocument()
    fireEvent.change(formulario.getByLabelText(/^Date/), { target: { value: '2026-03-19' } })
    fireEvent.submit(screen.getByRole('dialog').querySelector('form')!)
    expect(await formulario.findByRole('alert')).toHaveTextContent('Choose a team')
    expect(pedidos.filter((p) => p.metodo === 'POST')).toHaveLength(0)

    fireEvent.change(formulario.getByLabelText(/^Team/), { target: { value: '1' } })
    fireEvent.click(formulario.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(pedidos.find((p) => p.metodo === 'POST')?.cuerpo).toEqual({ fecha: '2026-03-19', equipoId: 1 })
  })

  it('cancela y reactiva un entrenamiento desde el menú y el efecto se ve', async () => {
    let estado = 'PLANIFICADO'
    const pedidos = apiFalsa({
      [`GET ${SEMANA}`]: () => json([entrenamiento({ id: 5, hora: '09:00', estado })]),
      'GET /api/equipos': json(EQUIPOS),
      'POST /api/entrenamientos/5/cancelar': () => {
        estado = 'CANCELADO'
        return json({})
      },
      'POST /api/entrenamientos/5/reactivar': () => {
        estado = 'PLANIFICADO'
        return json({})
      },
    })
    montar()
    await screen.findByRole('button', { name: /09:00/ })
    expect(screen.queryByText('Canceled')).not.toBeInTheDocument()

    await abrirMenu('Wednesday, March 18, 2026', /09:00/)
    expect(screen.queryByRole('menuitem', { name: 'Reactivate' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('menuitem', { name: 'Cancel practice' }))

    expect(await screen.findByText('Canceled')).toBeInTheDocument()
    expect(pedidos.filter((p) => p.metodo === 'POST').map((p) => p.ruta)).toEqual(['/api/entrenamientos/5/cancelar'])

    await abrirMenu('Wednesday, March 18, 2026', /09:00/)
    expect(screen.queryByRole('menuitem', { name: 'Cancel practice' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('menuitem', { name: 'Reactivate' }))

    await waitFor(() => expect(screen.queryByText('Canceled')).not.toBeInTheDocument())
    expect(pedidos.filter((p) => p.metodo === 'POST').map((p) => p.ruta)).toEqual([
      '/api/entrenamientos/5/cancelar',
      '/api/entrenamientos/5/reactivar',
    ])
  })

  it('al recargar el mismo rango la lista no se vacía', async () => {
    const recarga = pendiente<Response>()
    let llamadas = 0
    apiFalsa({
      [`GET ${SEMANA}`]: () => (++llamadas === 1 ? json([entrenamiento({ id: 5, hora: '09:00' })]) : recarga.promesa),
      'GET /api/equipos': json(EQUIPOS),
      'POST /api/entrenamientos/5/cancelar': json({}),
    })
    montar()
    await screen.findByRole('button', { name: /09:00/ })

    await abrirMenu('Wednesday, March 18, 2026', /09:00/)
    fireEvent.click(screen.getByRole('menuitem', { name: 'Cancel practice' }))
    await waitFor(() => expect(llamadas).toBe(2))

    expect(screen.getByRole('button', { name: /09:00/ })).toBeInTheDocument()
    expect(screen.queryByLabelText('Loading')).not.toBeInTheDocument()
    recarga.resolver(json([entrenamiento({ id: 5, hora: '09:00', estado: 'CANCELADO' })]))
    expect(await screen.findByText('Canceled')).toBeInTheDocument()
  })

  it('borrar pide confirmación: cancelar no llama a la API y confirmar borra', async () => {
    let borrado = false
    const pedidos = apiFalsa({
      [`GET ${SEMANA}`]: () => json(borrado ? [] : [entrenamiento({ id: 5, hora: '09:00' })]),
      'GET /api/equipos': json(EQUIPOS),
      'DELETE /api/entrenamientos/5': () => {
        borrado = true
        return new Response(null, { status: 204 })
      },
    })
    montar()
    await screen.findByRole('button', { name: /09:00/ })

    await abrirMenu('Wednesday, March 18, 2026', /09:00/)
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete' }))
    const confirmacion = await dialogo()
    expect(
      confirmacion.getByText(
        "Delete Sub 16's practice on Wednesday, March 18, 2026? This action cannot be undone and will also delete its blocks.",
      ),
    ).toBeInTheDocument()
    fireEvent.click(confirmacion.getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(pedidos.some((p) => p.metodo === 'DELETE')).toBe(false)

    await abrirMenu('Wednesday, March 18, 2026', /09:00/)
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete' }))
    fireEvent.click((await dialogo()).getByRole('button', { name: 'Delete' }))

    await waitFor(() => expect(screen.queryByRole('button', { name: /09:00/ })).not.toBeInTheDocument())
    expect(pedidos.filter((p) => p.metodo === 'DELETE')).toHaveLength(1)
  })

  it('si la API falla al crear, el error se ve en la ventana, queda abierta con lo escrito y se recarga', async () => {
    const pedidos = apiFalsa({
      [`GET ${SEMANA}`]: json([]),
      'GET /api/equipos': json(EQUIPOS),
      'POST /api/entrenamientos': problema(500, 'Internal Server Error', 'Falló el guardado'),
    })
    montar()
    await esperarCarga()

    fireEvent.click(screen.getByRole('button', { name: 'New practice' }))
    const formulario = await dialogo()
    fireEvent.change(formulario.getByLabelText(/^Team/), { target: { value: '1' } })
    fireEvent.change(formulario.getByLabelText('Goal'), { target: { value: 'Serve' } })
    fireEvent.click(formulario.getByRole('button', { name: 'Save' }))

    expect(await formulario.findByRole('alert')).toHaveTextContent('Falló el guardado')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(formulario.getByLabelText(/^Team/)).toHaveValue('1')
    expect(formulario.getByLabelText('Goal')).toHaveValue('Serve')
    await waitFor(() => expect(lecturas(pedidos)).toBe(2))
  })

  it('si una acción del menú falla muestra el error, recarga y el error sigue visible', async () => {
    const pedidos = apiFalsa({
      [`GET ${SEMANA}`]: json([entrenamiento({ id: 5, hora: '09:00' })]),
      'GET /api/equipos': json(EQUIPOS),
      'POST /api/entrenamientos/5/cancelar': problema(500, 'Internal Server Error', 'No se pudo cancelar'),
    })
    montar()
    await screen.findByRole('button', { name: /09:00/ })

    await abrirMenu('Wednesday, March 18, 2026', /09:00/)
    fireEvent.click(screen.getByRole('menuitem', { name: 'Cancel practice' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo cancelar')
    await waitFor(() => expect(lecturas(pedidos)).toBe(2))
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo cancelar')
  })

  it('si falla el borrado cierra la confirmación, muestra el error y recarga', async () => {
    const pedidos = apiFalsa({
      [`GET ${SEMANA}`]: json([entrenamiento({ id: 5, hora: '09:00' })]),
      'GET /api/equipos': json(EQUIPOS),
      'DELETE /api/entrenamientos/5': problema(404, 'Not Found', 'Practice not found'),
    })
    montar()
    await screen.findByRole('button', { name: /09:00/ })

    await abrirMenu('Wednesday, March 18, 2026', /09:00/)
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete' }))
    fireEvent.click((await dialogo()).getByRole('button', { name: 'Delete' }))

    await waitFor(() => expect(lecturas(pedidos)).toBe(2))
    expect(screen.getByRole('alert')).toHaveTextContent('Practice not found')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('si falla la carga muestra el error con la grilla a la vista y Reintentar vuelve a pedir', async () => {
    let llamadas = 0
    apiFalsa({
      [`GET ${SEMANA}`]: () =>
        ++llamadas === 1
          ? problema(500, 'Internal Server Error', 'Falló la consulta')
          : json([entrenamiento({ id: 5, hora: '09:00' })]),
      'GET /api/equipos': json(EQUIPOS),
    })

    montar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Falló la consulta')
    expect(screen.queryByLabelText('Loading')).not.toBeInTheDocument()
    expect(screen.getAllByRole('group')).toHaveLength(7)
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByRole('button', { name: /09:00/ })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('el error de carga de una semana no se ve al pasar a otra', async () => {
    apiFalsa({
      [`GET ${SEMANA}`]: problema(500, 'Internal Server Error', 'Falló la consulta'),
      [`GET ${SEMANA_SIGUIENTE}`]: json([entrenamiento({ id: 7, fecha: '2026-03-24', hora: '18:00' })]),
      'GET /api/equipos': json(EQUIPOS),
    })
    montar()
    await screen.findByRole('alert')

    fireEvent.click(screen.getByRole('button', { name: 'Next week' }))

    expect(await screen.findByRole('button', { name: /18:00/ })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument()
  })
})
