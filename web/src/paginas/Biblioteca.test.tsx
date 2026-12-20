import { MantineProvider } from '@mantine/core'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'

import { apiFalsa, json, problema } from '../test/apiFalsa'
import { Biblioteca } from './Biblioteca'

function ejercicio(datos: Record<string, unknown>) {
  return {
    id: 1,
    nombre: 'Ejercicio',
    objetivo: 'SAQUE',
    descripcion: null,
    nivel: 'INICIAL',
    duracionMinutos: null,
    etiquetas: [],
    cantidadJugadoras: 2,
    materiales: [],
    version: 0,
    creadoEn: '2026-01-01T00:00:00Z',
    actualizadoEn: '2026-01-01T00:00:00Z',
    ...datos,
  }
}

const SAQUE = ejercicio({
  id: 1,
  nombre: 'Saque flotado',
  descripcion: 'Práctica de saque',
  etiquetas: ['técnica'],
  cantidadJugadoras: 2,
  materiales: ['pelota', 'cono'],
  version: 4,
  miniatura: {
    version: 1,
    elementos: [
      { id: 'p1', tipo: 'pelota' },
      { id: 'c1', tipo: 'cono', color: 'naranja' },
    ],
    pasos: [
      { posiciones: { p1: { x: 2, y: 0 }, c1: { x: 6, y: 15 } } },
      { posiciones: { p1: { x: 6, y: 15, recorrido: 'saque' } } },
    ],
  },
})
const RECEPCION = ejercicio({
  id: 2,
  nombre: 'Recepción en W',
  objetivo: 'RECEPCION',
  nivel: 'INTERMEDIO',
  descripcion: 'Trabajo en equipo',
  etiquetas: ['equipo'],
  duracionMinutos: 20,
  cantidadJugadoras: 6,
  materiales: ['pelota', 'aroBasquet'],
})
const BLOQUEO = ejercicio({
  id: 3,
  nombre: 'Bloqueo de red',
  objetivo: 'BLOQUEO',
  nivel: 'AVANZADO',
  cantidadJugadoras: 1,
  materiales: [],
})
const LISTA = [SAQUE, RECEPCION, BLOQUEO]

function montar() {
  render(
    <MantineProvider env="test">
      <MemoryRouter>
        <Biblioteca />
      </MemoryRouter>
    </MantineProvider>,
  )
}

function titulos() {
  return screen.queryAllByRole('heading', { level: 3 }).map((h) => h.textContent)
}

function escribirBusqueda(texto: string) {
  fireEvent.change(screen.getByLabelText('Buscar'), { target: { value: texto } })
}

async function abrirFormulario(nombre: string) {
  fireEvent.click(screen.getByRole('button', { name: nombre }))
  return within(await screen.findByRole('dialog'))
}

describe('Biblioteca', () => {
  it('muestra la lista con los textos en español', async () => {
    apiFalsa({ 'GET /api/ejercicios': json(LISTA) })

    montar()

    expect(await screen.findByRole('heading', { name: 'Saque flotado' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Biblioteca' })).toBeInTheDocument()
    expect(screen.getAllByText('Recepción').length).toBeGreaterThan(0)
    expect(screen.getByText('Pelota, Aro de básquet')).toBeInTheDocument()
    expect(screen.getByText('Pelota, Cono')).toBeInTheDocument()
    expect(screen.getByText('Sin materiales')).toBeInTheDocument()
    expect(screen.getByText('1 jugadora')).toBeInTheDocument()
    expect(screen.getByText('6 jugadoras')).toBeInTheDocument()
    expect(screen.getByText('20 min')).toBeInTheDocument()
    expect(screen.getAllByText(/ min$/)).toHaveLength(1)
    expect(screen.getByRole('link', { name: 'Abrir Saque flotado' })).toHaveAttribute('href', '/ejercicios/1')
    expect(screen.getByRole('link', { name: 'Abrir Recepción en W' })).toHaveAttribute('href', '/ejercicios/2')

    const miniaturaSaque = screen.getByRole('img', { name: 'Cancha de Saque flotado' })
    expect(miniaturaSaque.querySelector('[data-elemento="p1"]')).not.toBeNull()
    expect(miniaturaSaque.querySelector('[data-elemento="c1"]')).not.toBeNull()
    expect(miniaturaSaque.querySelector('[data-trayectoria="p1"]')).toHaveAttribute('data-recorrido', 'saque')

    const miniaturaRecepcion = screen.getByRole('img', { name: 'Cancha de Recepción en W' })
    expect(miniaturaRecepcion.querySelectorAll('[data-elemento]')).toHaveLength(0)
  })

  it.each([
    ['nombre', 'RED', ['Bloqueo de red']],
    ['descripción', 'practica', ['Saque flotado']],
    ['etiqueta', 'TECNICA', ['Saque flotado']],
    ['nombre con tilde', 'recepcion', ['Recepción en W']],
  ])('la búsqueda encuentra por %s sin importar tildes ni mayúsculas', async (_, texto, esperados) => {
    apiFalsa({ 'GET /api/ejercicios': json(LISTA) })
    montar()
    await screen.findByRole('heading', { name: 'Saque flotado' })

    escribirBusqueda(texto)

    expect(titulos()).toEqual(esperados)
  })

  it('filtra por objetivo y por nivel', async () => {
    apiFalsa({ 'GET /api/ejercicios': json(LISTA) })
    montar()
    await screen.findByRole('heading', { name: 'Saque flotado' })

    fireEvent.change(screen.getByLabelText('Objetivo'), { target: { value: 'BLOQUEO' } })
    expect(titulos()).toEqual(['Bloqueo de red'])

    fireEvent.change(screen.getByLabelText('Objetivo'), { target: { value: '' } })
    fireEvent.change(screen.getByLabelText('Nivel'), { target: { value: 'INTERMEDIO' } })
    expect(titulos()).toEqual(['Recepción en W'])
  })

  it('filtra por hasta N jugadoras, incluyendo el límite', async () => {
    apiFalsa({ 'GET /api/ejercicios': json(LISTA) })
    montar()
    await screen.findByRole('heading', { name: 'Saque flotado' })

    fireEvent.change(screen.getByLabelText('Hasta jugadoras'), { target: { value: '2' } })
    expect(titulos()).toEqual(['Saque flotado', 'Bloqueo de red'])

    fireEvent.change(screen.getByLabelText('Hasta jugadoras'), { target: { value: '1' } })
    expect(titulos()).toEqual(['Bloqueo de red'])
  })

  it('filtra por materiales: con dos elegidos deben estar los dos', async () => {
    apiFalsa({ 'GET /api/ejercicios': json(LISTA) })
    montar()
    await screen.findByRole('heading', { name: 'Saque flotado' })

    fireEvent.click(screen.getByLabelText('Pelota'))
    expect(titulos()).toEqual(['Saque flotado', 'Recepción en W'])

    fireEvent.click(screen.getByLabelText('Cono'))
    expect(titulos()).toEqual(['Saque flotado'])

    fireEvent.click(screen.getByLabelText('Aro de básquet'))
    expect(titulos()).toEqual([])
    expect(screen.getByText('Ningún ejercicio coincide con la búsqueda.')).toBeInTheDocument()
  })

  it('sin ejercicios muestra el estado vacío', async () => {
    apiFalsa({ 'GET /api/ejercicios': json([]) })

    montar()

    expect(await screen.findByText('Todavía no tenés ejercicios.')).toBeInTheDocument()
  })

  it('crea un ejercicio, recarga la lista y aparece', async () => {
    let creado = false
    const pedidos = apiFalsa({
      'GET /api/ejercicios': () => json(creado ? [...LISTA, ejercicio({ id: 9, nombre: 'Saque nuevo' })] : LISTA),
      'POST /api/ejercicios': () => {
        creado = true
        return json(ejercicio({ id: 9 }), 201)
      },
    })
    montar()
    await screen.findByRole('heading', { name: 'Saque flotado' })

    const formulario = await abrirFormulario('Nuevo ejercicio')
    fireEvent.change(formulario.getByLabelText(/^Nombre/), { target: { value: 'Saque nuevo' } })
    fireEvent.change(formulario.getByLabelText(/^Objetivo/), { target: { value: 'SAQUE' } })
    fireEvent.change(formulario.getByLabelText(/^Nivel/), { target: { value: 'AVANZADO' } })
    fireEvent.change(formulario.getByLabelText(/^Duración/), { target: { value: '15' } })
    fireEvent.change(formulario.getByLabelText(/^Etiquetas/), { target: { value: 'potencia, , saque alto ' } })
    fireEvent.click(formulario.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByRole('heading', { name: 'Saque nuevo' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    const post = pedidos.find((p) => p.metodo === 'POST')
    expect(post?.ruta).toBe('/api/ejercicios')
    expect(post?.cuerpo).toEqual({
      nombre: 'Saque nuevo',
      objetivo: 'SAQUE',
      nivel: 'AVANZADO',
      descripcion: null,
      duracionMinutos: 15,
      etiquetas: ['potencia', 'saque alto'],
    })
  })

  it('crear sin objetivo avisa sin llamar a la API', async () => {
    const pedidos = apiFalsa({ 'GET /api/ejercicios': json(LISTA) })
    montar()
    await screen.findByRole('heading', { name: 'Saque flotado' })

    const formulario = await abrirFormulario('Nuevo ejercicio')
    fireEvent.change(formulario.getByLabelText(/^Nombre/), { target: { value: 'Algo' } })
    fireEvent.change(formulario.getByLabelText(/^Nivel/), { target: { value: 'INICIAL' } })
    fireEvent.click(formulario.getByRole('button', { name: 'Guardar' }))

    expect(await formulario.findByRole('alert')).toHaveTextContent('Elegí el objetivo y el nivel')
    expect(pedidos.filter((p) => p.metodo !== 'GET')).toHaveLength(0)
  })

  it('edita un ejercicio con PUT a su ruta, con la versión y sin dibujo', async () => {
    const pedidos = apiFalsa({
      'GET /api/ejercicios': json(LISTA),
      'PUT /api/ejercicios/1': json({ ...SAQUE, version: 5 }),
    })
    montar()
    await screen.findByRole('heading', { name: 'Saque flotado' })

    const formulario = await abrirFormulario('Editar Saque flotado')
    expect(formulario.getByLabelText(/^Nombre/)).toHaveValue('Saque flotado')
    fireEvent.change(formulario.getByLabelText(/^Nombre/), { target: { value: 'Saque flotado 2' } })
    fireEvent.click(formulario.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    const put = pedidos.find((p) => p.metodo === 'PUT')
    expect(put?.ruta).toBe('/api/ejercicios/1')
    expect(put?.cuerpo).toEqual({
      nombre: 'Saque flotado 2',
      objetivo: 'SAQUE',
      nivel: 'INICIAL',
      descripcion: 'Práctica de saque',
      duracionMinutos: null,
      etiquetas: ['técnica'],
      version: 4,
    })
    expect(put?.cuerpo).not.toHaveProperty('dibujo')
  })

  it('ante un 409 avisa, carga la versión guardada y el siguiente PUT lleva la versión nueva', async () => {
    let puts = 0
    const pedidos = apiFalsa({
      'GET /api/ejercicios': json(LISTA),
      'PUT /api/ejercicios/1': () =>
        ++puts === 1 ? problema(409, 'Conflict', 'Versión vieja') : json({ ...SAQUE, version: 8 }),
      'GET /api/ejercicios/1': json({
        ...SAQUE,
        nombre: 'Saque desde otro dispositivo',
        version: 7,
        dibujo: {},
      }),
    })
    montar()
    await screen.findByRole('heading', { name: 'Saque flotado' })

    const formulario = await abrirFormulario('Editar Saque flotado')
    fireEvent.change(formulario.getByLabelText(/^Nombre/), { target: { value: 'Mi cambio' } })
    fireEvent.click(formulario.getByRole('button', { name: 'Guardar' }))

    expect(await formulario.findByRole('alert')).toHaveTextContent('Otro dispositivo cambió este ejercicio')
    await waitFor(() => expect(formulario.getByLabelText(/^Nombre/)).toHaveValue('Saque desde otro dispositivo'))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(pedidos.filter((p) => p.metodo === 'PUT')).toHaveLength(1)
    expect(pedidos.some((p) => p.metodo === 'GET' && p.ruta === '/api/ejercicios/1')).toBe(true)

    fireEvent.click(formulario.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => expect(pedidos.filter((p) => p.metodo === 'PUT')).toHaveLength(2))
    const segundo = pedidos.filter((p) => p.metodo === 'PUT')[1]
    expect(segundo.cuerpo).toMatchObject({ nombre: 'Saque desde otro dispositivo', version: 7 })
  })

  it('duplica un ejercicio y recarga la lista', async () => {
    let duplicado = false
    const pedidos = apiFalsa({
      'GET /api/ejercicios': () =>
        json(duplicado ? [...LISTA, ejercicio({ id: 10, nombre: 'Saque flotado (copia)' })] : LISTA),
      'POST /api/ejercicios/1/duplicar': () => {
        duplicado = true
        return json(ejercicio({ id: 10 }), 201)
      },
    })
    montar()
    await screen.findByRole('heading', { name: 'Saque flotado' })

    fireEvent.click(screen.getByRole('button', { name: 'Duplicar Saque flotado' }))

    expect(await screen.findByRole('heading', { name: 'Saque flotado (copia)' })).toBeInTheDocument()
    expect(pedidos.some((p) => p.metodo === 'POST' && p.ruta === '/api/ejercicios/1/duplicar')).toBe(true)
  })

  it('borrar pide confirmación: cancelar no llama a la API y confirmar borra', async () => {
    let borrado = false
    const pedidos = apiFalsa({
      'GET /api/ejercicios': () => json(borrado ? [RECEPCION, BLOQUEO] : LISTA),
      'DELETE /api/ejercicios/1': () => {
        borrado = true
        return new Response(null, { status: 204 })
      },
    })
    montar()
    await screen.findByRole('heading', { name: 'Saque flotado' })

    fireEvent.click(screen.getByRole('button', { name: 'Borrar Saque flotado' }))
    const confirmacion = within(await screen.findByRole('dialog'))
    expect(confirmacion.getByText('¿Borrar «Saque flotado»? El borrado es definitivo.')).toBeInTheDocument()
    fireEvent.click(confirmacion.getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(pedidos.some((p) => p.metodo === 'DELETE')).toBe(false)

    fireEvent.click(screen.getByRole('button', { name: 'Borrar Saque flotado' }))
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Borrar' }))

    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Saque flotado' })).not.toBeInTheDocument())
    expect(pedidos.filter((p) => p.metodo === 'DELETE')).toHaveLength(1)
  })

  it('si falla la carga muestra el error y Reintentar vuelve a pedir', async () => {
    let llamadas = 0
    apiFalsa({
      'GET /api/ejercicios': () =>
        ++llamadas === 1 ? problema(500, 'Internal Server Error', 'Falló la consulta') : json(LISTA),
    })

    montar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Falló la consulta')
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByRole('heading', { name: 'Saque flotado' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
