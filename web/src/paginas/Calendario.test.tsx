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
    nombre: 'Equipo',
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
  await waitFor(() => expect(screen.queryByLabelText('Cargando')).not.toBeInTheDocument())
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
    expect(screen.getByRole('heading', { level: 1, name: 'Calendario' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: '16 al 22 de marzo de 2026' })).toBeInTheDocument()
    expect(rangos(pedidos)).toEqual([SEMANA])
    expect(screen.getAllByRole('group')).toHaveLength(7)

    const martes = dia('martes 17 de marzo de 2026').getAllByRole('button').slice(1)
    expect(martes.map((b) => b.textContent)).toEqual(['08:00Mayores', '09:00Sub 16Saque y recepción', 'Sub 16'])

    const viernes = dia('viernes 20 de marzo de 2026')
    expect(viernes.getByRole('button', { name: /19:30/ })).toHaveTextContent('Cancelado')
    expect(screen.getAllByText('Cancelado')).toHaveLength(1)
    expect(dia('miércoles 18 de marzo de 2026').queryByText('Sub 16')).not.toBeInTheDocument()
  })

  it('marca hoy y solo hoy', async () => {
    apiFalsa({ [`GET ${SEMANA}`]: json([]), 'GET /api/equipos': json(EQUIPOS) })

    montar()
    await esperarCarga()

    const marcados = screen.getAllByRole('group').filter((g) => g.getAttribute('aria-current') === 'date')
    expect(marcados).toHaveLength(1)
    expect(marcados[0]).toHaveAttribute('aria-label', 'miércoles 18 de marzo de 2026')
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

    fireEvent.click(screen.getByRole('button', { name: 'Semana siguiente' }))
    expect(await screen.findByRole('heading', { level: 2, name: '23 al 29 de marzo de 2026' })).toBeInTheDocument()
    await waitFor(() => expect(rangos(pedidos)).toEqual([SEMANA, SEMANA_SIGUIENTE]))

    fireEvent.click(screen.getByRole('button', { name: 'Semana anterior' }))
    fireEvent.click(screen.getByRole('button', { name: 'Semana anterior' }))
    expect(await screen.findByRole('heading', { level: 2, name: '9 al 15 de marzo de 2026' })).toBeInTheDocument()
    await waitFor(() => expect(rangos(pedidos).at(-1)).toBe(SEMANA_ANTERIOR))
    expect(screen.getByRole('group', { name: 'lunes 9 de marzo de 2026' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Hoy' }))
    expect(await screen.findByRole('heading', { level: 2, name: '16 al 22 de marzo de 2026' })).toBeInTheDocument()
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

    fireEvent.click(screen.getByRole('radio', { name: 'Mes' }))

    expect(await screen.findByRole('heading', { level: 2, name: 'Marzo de 2026' })).toBeInTheDocument()
    await dia('martes 24 de febrero de 2026').findByRole('button', { name: /10:00/ })
    expect(rangos(pedidos)).toEqual([SEMANA, MES])
    expect(screen.getAllByRole('group')).toHaveLength(42)
    expect(dia('jueves 2 de abril de 2026').getByRole('button', { name: /Mayores/ })).toBeInTheDocument()
    for (const encabezado of ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom']) {
      expect(screen.getByText(encabezado)).toBeInTheDocument()
    }
    expect(screen.getByRole('group', { name: 'martes 24 de febrero de 2026' })).toHaveStyle({ opacity: '0.55' })
    expect(screen.getByRole('group', { name: 'miércoles 18 de marzo de 2026' })).toHaveStyle({ opacity: '1' })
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
    fireEvent.click(screen.getByRole('radio', { name: 'Mes' }))
    await screen.findByRole('heading', { level: 2, name: 'Marzo de 2026' })

    fireEvent.click(screen.getByRole('button', { name: 'Mes siguiente' }))
    expect(await screen.findByRole('heading', { level: 2, name: 'Abril de 2026' })).toBeInTheDocument()
    await waitFor(() => expect(rangos(pedidos).at(-1)).toBe('/api/entrenamientos?desde=2026-03-30&hasta=2026-05-03'))

    fireEvent.click(screen.getByRole('button', { name: 'Mes anterior' }))
    fireEvent.click(screen.getByRole('button', { name: 'Mes anterior' }))
    expect(await screen.findByRole('heading', { level: 2, name: 'Febrero de 2026' })).toBeInTheDocument()
    await waitFor(() => expect(rangos(pedidos).at(-1)).toBe('/api/entrenamientos?desde=2026-01-26&hasta=2026-03-01'))

    fireEvent.click(screen.getByRole('button', { name: 'Mes anterior' }))
    expect(await screen.findByRole('heading', { level: 2, name: 'Enero de 2026' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Mes anterior' }))
    expect(await screen.findByRole('heading', { level: 2, name: 'Diciembre de 2025' })).toBeInTheDocument()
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

    fireEvent.click(screen.getByRole('button', { name: 'Semana siguiente' }))

    expect(await screen.findByLabelText('Cargando')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /09:00/ })).not.toBeInTheDocument()
    expect(screen.getAllByRole('group')).toHaveLength(7)
    expect(screen.getByRole('button', { name: 'Nuevo entrenamiento' })).toBeEnabled()
    expect(screen.getByRole('option', { name: 'Sub 14 viejo (archivado)' })).toBeInTheDocument()

    siguiente.resolver(json([entrenamiento({ id: 2, fecha: '2026-03-24', hora: '18:00' })]))
    expect(await screen.findByRole('button', { name: /18:00/ })).toBeInTheDocument()
    expect(screen.queryByLabelText('Cargando')).not.toBeInTheDocument()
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

    fireEvent.click(screen.getByRole('button', { name: 'Semana siguiente' }))
    await screen.findByLabelText('Cargando')
    fireEvent.click(screen.getByRole('button', { name: 'Hoy' }))
    expect(await screen.findByRole('button', { name: /09:00/ })).toBeInTheDocument()

    siguiente.resolver(json([entrenamiento({ id: 2, fecha: '2026-03-24', hora: '18:00' })]))
    await new Promise((r) => setTimeout(r, 20))

    expect(screen.queryByRole('button', { name: /18:00/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /09:00/ })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: '16 al 22 de marzo de 2026' })).toBeInTheDocument()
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

    const filtro = screen.getByLabelText('Equipo')
    expect(within(filtro).getAllByRole('option').map((o) => o.textContent)).toEqual([
      'Todos los equipos',
      'Mayores',
      'Sub 14 viejo (archivado)',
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

    fireEvent.click(screen.getByRole('button', { name: 'Nuevo entrenamiento' }))
    const formulario = await dialogo()
    expect(formulario.getByLabelText(/^Fecha/)).toHaveValue('2026-03-18')
    expect(formulario.getByLabelText(/^Equipo/)).toHaveValue('')
    fireEvent.change(formulario.getByLabelText(/^Equipo/), { target: { value: '1' } })
    fireEvent.change(formulario.getByLabelText('Hora'), { target: { value: '18:30' } })
    fireEvent.change(formulario.getByLabelText('Objetivo'), { target: { value: '  Saque ' } })
    fireEvent.click(formulario.getByRole('button', { name: 'Guardar' }))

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

    fireEvent.click(screen.getByRole('button', { name: 'Nuevo entrenamiento el viernes 20 de marzo de 2026' }))
    const formulario = await dialogo()
    expect(formulario.getByLabelText(/^Fecha/)).toHaveValue('2026-03-20')
    fireEvent.change(formulario.getByLabelText(/^Equipo/), { target: { value: '2' } })
    fireEvent.change(formulario.getByLabelText('Objetivo'), { target: { value: '   ' } })
    fireEvent.click(formulario.getByRole('button', { name: 'Guardar' }))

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

    fireEvent.click(screen.getByRole('button', { name: 'Semana siguiente' }))
    await screen.findByRole('heading', { level: 2, name: '23 al 29 de marzo de 2026' })
    await esperarCarga()
    fireEvent.click(screen.getByRole('button', { name: 'Nuevo entrenamiento' }))
    expect((await dialogo()).getByLabelText(/^Fecha/)).toHaveValue('2026-03-23')
    fireEvent.click((await dialogo()).getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    fireEvent.click(screen.getByRole('radio', { name: 'Mes' }))
    await screen.findByRole('heading', { level: 2, name: 'Marzo de 2026' })
    await esperarCarga()
    fireEvent.click(screen.getByRole('button', { name: 'Hoy' }))
    await esperarCarga()
    fireEvent.click(screen.getByRole('button', { name: 'Mes siguiente' }))
    await screen.findByRole('heading', { level: 2, name: 'Abril de 2026' })
    await esperarCarga()
    fireEvent.click(screen.getByRole('button', { name: 'Nuevo entrenamiento' }))
    expect((await dialogo()).getByLabelText(/^Fecha/)).toHaveValue('2026-04-01')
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

    fireEvent.click(screen.getByRole('button', { name: 'Nuevo entrenamiento' }))
    const formulario = await dialogo()
    fireEvent.change(formulario.getByLabelText(/^Equipo/), { target: { value: '1' } })
    fireEvent.change(formulario.getByLabelText(/^Fecha/), { target: { value: '2026-04-15' } })
    fireEvent.click(formulario.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByRole('heading', { level: 2, name: '13 al 19 de abril de 2026' })).toBeInTheDocument()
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
    fireEvent.change(screen.getByLabelText('Equipo'), { target: { value: '1' } })

    fireEvent.click(screen.getByRole('button', { name: 'Nuevo entrenamiento' }))
    const formulario = await dialogo()
    expect(formulario.getByLabelText(/^Equipo/)).toHaveValue('1')
    fireEvent.change(formulario.getByLabelText(/^Equipo/), { target: { value: '2' } })
    fireEvent.click(formulario.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByLabelText('Equipo')).toHaveValue('')
  })

  it('la ventana solo ofrece los equipos sin archivar', async () => {
    apiFalsa({ [`GET ${SEMANA}`]: json([]), 'GET /api/equipos': json(EQUIPOS) })
    montar()
    await esperarCarga()

    fireEvent.click(screen.getByRole('button', { name: 'Nuevo entrenamiento' }))

    const formulario = await dialogo()
    expect(formulario.getAllByRole('option').map((o) => o.textContent)).toEqual(['Elegí un equipo', 'Mayores', 'Sub 16'])
  })

  it('con un solo equipo sin archivar viene elegido', async () => {
    apiFalsa({ [`GET ${SEMANA}`]: json([]), 'GET /api/equipos': json([SUB16, VIEJO]) })
    montar()
    await esperarCarga()

    fireEvent.click(screen.getByRole('button', { name: 'Nuevo entrenamiento' }))

    expect((await dialogo()).getByLabelText(/^Equipo/)).toHaveValue('1')
  })

  it('sin equipos sin archivar la ventana avisa y enlaza a Equipos', async () => {
    const pedidos = apiFalsa({ [`GET ${SEMANA}`]: json([]), 'GET /api/equipos': json([VIEJO]) })
    montar()
    await esperarCarga()

    fireEvent.click(screen.getByRole('button', { name: 'Nuevo entrenamiento' }))

    const aviso = await dialogo()
    expect(aviso.getByText('Para crear un entrenamiento necesitás un equipo sin archivar.')).toBeInTheDocument()
    expect(aviso.getByRole('link', { name: 'Ir a Equipos' })).toHaveAttribute('href', '/equipos')
    expect(aviso.queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument()
    expect(pedidos.filter((p) => p.metodo === 'POST')).toHaveLength(0)
  })

  it('Abrir es la primera opción del menú y lleva al entrenamiento', async () => {
    apiFalsa({
      [`GET ${SEMANA}`]: json([entrenamiento({ id: 7, hora: '09:00' })]),
      'GET /api/equipos': json(EQUIPOS),
    })
    montar()
    await screen.findByRole('button', { name: /09:00/ })

    await abrirMenu('miércoles 18 de marzo de 2026', /09:00/)

    const opciones = screen.getAllByRole('menuitem')
    expect(opciones[0]).toHaveTextContent('Abrir')
    expect(opciones[0]).toHaveAttribute('href', '/entrenamientos/7')
    expect(opciones[1]).toHaveTextContent('Registro')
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
    expect(boton).toHaveTextContent('Realizado')

    await abrirMenu('miércoles 18 de marzo de 2026', /17:00/)
    expect(screen.getByRole('menuitem', { name: 'Abrir' })).toHaveAttribute('href', '/entrenamientos/8')
    expect(screen.getByRole('menuitem', { name: 'Registro' })).toHaveAttribute('href', '/entrenamientos/8/registro')
    expect(screen.getByRole('menuitem', { name: 'Duplicar' })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Borrar' })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Cancelar entrenamiento' })).not.toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Reactivar' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('radio', { name: 'Mes' }))
    await screen.findByRole('heading', { level: 2, name: 'Marzo de 2026' })
    expect(await dia('miércoles 18 de marzo de 2026').findByRole('button', { name: /17:00/ })).toHaveTextContent('Realizado')
  })

  it('sin equipos sin archivar, duplicar avisa lo mismo con su texto', async () => {
    apiFalsa({
      [`GET ${SEMANA}`]: json([entrenamiento({ id: 1, equipoId: 3, equipoNombre: 'Sub 14 viejo', hora: '09:00' })]),
      'GET /api/equipos': json([VIEJO]),
    })
    montar()
    await screen.findByRole('button', { name: /09:00/ })

    await abrirMenu('miércoles 18 de marzo de 2026', /09:00/)
    fireEvent.click(screen.getByRole('menuitem', { name: 'Duplicar' }))

    const aviso = await dialogo()
    expect(aviso.getByText('Para duplicar un entrenamiento necesitás un equipo sin archivar.')).toBeInTheDocument()
    expect(aviso.getByRole('link', { name: 'Ir a Equipos' })).toBeInTheDocument()
  })

  it('con la fecha o el equipo sin elegir avisa sin llamar a la API', async () => {
    const pedidos = apiFalsa({ [`GET ${SEMANA}`]: json([]), 'GET /api/equipos': json(EQUIPOS) })
    montar()
    await esperarCarga()

    fireEvent.click(screen.getByRole('button', { name: 'Nuevo entrenamiento' }))
    const formulario = await dialogo()
    const form = screen.getByRole('dialog').querySelector('form')!
    fireEvent.submit(form)
    expect(await formulario.findByRole('alert')).toHaveTextContent('Elegí un equipo')

    fireEvent.change(formulario.getByLabelText(/^Equipo/), { target: { value: '1' } })
    fireEvent.change(formulario.getByLabelText(/^Fecha/), { target: { value: '' } })
    fireEvent.submit(form)
    await waitFor(() => expect(formulario.getByRole('alert')).toHaveTextContent('La fecha es obligatoria'))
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

    await abrirMenu('martes 17 de marzo de 2026', /09:00/)
    fireEvent.click(screen.getByRole('menuitem', { name: 'Duplicar' }))

    const formulario = await dialogo()
    expect(screen.getByRole('dialog', { name: 'Duplicar entrenamiento' })).toBeInTheDocument()
    expect(
      formulario.getByText(
        'Se duplica el entrenamiento de Mayores del martes 17 de marzo de 2026. Se copian la hora, el objetivo y los bloques.',
      ),
    ).toBeInTheDocument()
    expect(formulario.queryByLabelText('Hora')).not.toBeInTheDocument()
    expect(formulario.queryByLabelText('Objetivo')).not.toBeInTheDocument()
    expect(formulario.getByLabelText(/^Equipo/)).toHaveValue('2')
    expect(formulario.getByLabelText(/^Fecha/)).toHaveValue('')
    fireEvent.change(formulario.getByLabelText(/^Fecha/), { target: { value: '2026-03-19' } })
    fireEvent.click(formulario.getByRole('button', { name: 'Guardar' }))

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

    await abrirMenu('martes 17 de marzo de 2026', /09:00/)
    fireEvent.click(screen.getByRole('menuitem', { name: 'Duplicar' }))

    const formulario = await dialogo()
    expect(formulario.getByLabelText(/^Equipo/)).toHaveValue('')
    expect(formulario.queryByRole('option', { name: 'Sub 14 viejo' })).not.toBeInTheDocument()
    fireEvent.change(formulario.getByLabelText(/^Fecha/), { target: { value: '2026-03-19' } })
    fireEvent.submit(screen.getByRole('dialog').querySelector('form')!)
    expect(await formulario.findByRole('alert')).toHaveTextContent('Elegí un equipo')
    expect(pedidos.filter((p) => p.metodo === 'POST')).toHaveLength(0)

    fireEvent.change(formulario.getByLabelText(/^Equipo/), { target: { value: '1' } })
    fireEvent.click(formulario.getByRole('button', { name: 'Guardar' }))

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
    expect(screen.queryByText('Cancelado')).not.toBeInTheDocument()

    await abrirMenu('miércoles 18 de marzo de 2026', /09:00/)
    expect(screen.queryByRole('menuitem', { name: 'Reactivar' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('menuitem', { name: 'Cancelar entrenamiento' }))

    expect(await screen.findByText('Cancelado')).toBeInTheDocument()
    expect(pedidos.filter((p) => p.metodo === 'POST').map((p) => p.ruta)).toEqual(['/api/entrenamientos/5/cancelar'])

    await abrirMenu('miércoles 18 de marzo de 2026', /09:00/)
    expect(screen.queryByRole('menuitem', { name: 'Cancelar entrenamiento' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('menuitem', { name: 'Reactivar' }))

    await waitFor(() => expect(screen.queryByText('Cancelado')).not.toBeInTheDocument())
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

    await abrirMenu('miércoles 18 de marzo de 2026', /09:00/)
    fireEvent.click(screen.getByRole('menuitem', { name: 'Cancelar entrenamiento' }))
    await waitFor(() => expect(llamadas).toBe(2))

    expect(screen.getByRole('button', { name: /09:00/ })).toBeInTheDocument()
    expect(screen.queryByLabelText('Cargando')).not.toBeInTheDocument()
    recarga.resolver(json([entrenamiento({ id: 5, hora: '09:00', estado: 'CANCELADO' })]))
    expect(await screen.findByText('Cancelado')).toBeInTheDocument()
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

    await abrirMenu('miércoles 18 de marzo de 2026', /09:00/)
    fireEvent.click(screen.getByRole('menuitem', { name: 'Borrar' }))
    const confirmacion = await dialogo()
    expect(
      confirmacion.getByText(
        '¿Borrar el entrenamiento de Sub 16 del miércoles 18 de marzo de 2026? El borrado es definitivo y se borran también sus bloques.',
      ),
    ).toBeInTheDocument()
    fireEvent.click(confirmacion.getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(pedidos.some((p) => p.metodo === 'DELETE')).toBe(false)

    await abrirMenu('miércoles 18 de marzo de 2026', /09:00/)
    fireEvent.click(screen.getByRole('menuitem', { name: 'Borrar' }))
    fireEvent.click((await dialogo()).getByRole('button', { name: 'Borrar' }))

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

    fireEvent.click(screen.getByRole('button', { name: 'Nuevo entrenamiento' }))
    const formulario = await dialogo()
    fireEvent.change(formulario.getByLabelText(/^Equipo/), { target: { value: '1' } })
    fireEvent.change(formulario.getByLabelText('Objetivo'), { target: { value: 'Saque' } })
    fireEvent.click(formulario.getByRole('button', { name: 'Guardar' }))

    expect(await formulario.findByRole('alert')).toHaveTextContent('Falló el guardado')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(formulario.getByLabelText(/^Equipo/)).toHaveValue('1')
    expect(formulario.getByLabelText('Objetivo')).toHaveValue('Saque')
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

    await abrirMenu('miércoles 18 de marzo de 2026', /09:00/)
    fireEvent.click(screen.getByRole('menuitem', { name: 'Cancelar entrenamiento' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo cancelar')
    await waitFor(() => expect(lecturas(pedidos)).toBe(2))
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo cancelar')
  })

  it('si falla el borrado cierra la confirmación, muestra el error y recarga', async () => {
    const pedidos = apiFalsa({
      [`GET ${SEMANA}`]: json([entrenamiento({ id: 5, hora: '09:00' })]),
      'GET /api/equipos': json(EQUIPOS),
      'DELETE /api/entrenamientos/5': problema(404, 'Not Found', 'Entrenamiento no encontrado'),
    })
    montar()
    await screen.findByRole('button', { name: /09:00/ })

    await abrirMenu('miércoles 18 de marzo de 2026', /09:00/)
    fireEvent.click(screen.getByRole('menuitem', { name: 'Borrar' }))
    fireEvent.click((await dialogo()).getByRole('button', { name: 'Borrar' }))

    await waitFor(() => expect(lecturas(pedidos)).toBe(2))
    expect(screen.getByRole('alert')).toHaveTextContent('Entrenamiento no encontrado')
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
    expect(screen.queryByLabelText('Cargando')).not.toBeInTheDocument()
    expect(screen.getAllByRole('group')).toHaveLength(7)
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))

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

    fireEvent.click(screen.getByRole('button', { name: 'Semana siguiente' }))

    expect(await screen.findByRole('button', { name: /18:00/ })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument()
  })
})
