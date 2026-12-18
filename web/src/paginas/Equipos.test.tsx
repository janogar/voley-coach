import { MantineProvider } from '@mantine/core'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'

import { apiFalsa, json, problema } from '../test/apiFalsa'
import { Equipos } from './Equipos'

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

const SUB16 = equipo({ id: 1, nombre: 'Sub 16', categoria: 'Sub 16', temporada: '2026', jugadorasActivas: 12 })
const MAYORES = equipo({ id: 2, nombre: 'Mayores', jugadorasActivas: 1 })
const VIEJO = equipo({ id: 3, nombre: 'Sub 14 viejo', archivado: true, jugadorasActivas: 0 })
const LISTA = [SUB16, MAYORES, VIEJO]

function montar() {
  render(
    <MantineProvider env="test">
      <MemoryRouter>
        <Equipos />
      </MemoryRouter>
    </MantineProvider>,
  )
}

function titulos() {
  return screen.queryAllByRole('heading', { level: 3 }).map((h) => h.textContent)
}

async function abrirFormulario(nombre: string) {
  fireEvent.click(screen.getByRole('button', { name: nombre }))
  return within(await screen.findByRole('dialog'))
}

function lecturas(pedidos: { metodo: string }[]) {
  return pedidos.filter((p) => p.metodo === 'GET').length
}

describe('Equipos', () => {
  it('muestra la lista en el orden de la API con los textos en español', async () => {
    apiFalsa({ 'GET /api/equipos': json([MAYORES, SUB16, VIEJO]) })

    montar()

    expect(await screen.findByRole('heading', { name: 'Sub 16' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Equipos' })).toBeInTheDocument()
    expect(titulos()).toEqual(['Mayores', 'Sub 16'])
    expect(screen.getByText('1 jugadora activa')).toBeInTheDocument()
    expect(screen.getByText('12 jugadoras activas')).toBeInTheDocument()
    expect(screen.getByText('2026')).toBeInTheDocument()
    expect(screen.getAllByText('Sub 16')).toHaveLength(2)
    expect(screen.getByRole('link', { name: 'Abrir Sub 16' })).toHaveAttribute('href', '/equipos/1')
    expect(screen.getByRole('link', { name: 'Abrir Mayores' })).toHaveAttribute('href', '/equipos/2')
  })

  it('oculta los archivados y los muestra con etiqueta al marcar la casilla', async () => {
    apiFalsa({ 'GET /api/equipos': json(LISTA) })
    montar()
    await screen.findByRole('heading', { name: 'Sub 16' })

    expect(titulos()).toEqual(['Sub 16', 'Mayores'])
    expect(screen.queryByText('Archivado')).not.toBeInTheDocument()

    fireEvent.click(screen.getByLabelText('Mostrar archivados'))

    expect(titulos()).toEqual(['Sub 16', 'Mayores', 'Sub 14 viejo'])
    expect(screen.getAllByText('Archivado')).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Desarchivar Sub 14 viejo' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Archivar Sub 16' })).toBeInTheDocument()
  })

  it('sin equipos muestra el estado vacío', async () => {
    apiFalsa({ 'GET /api/equipos': json([]) })

    montar()

    expect(await screen.findByText('Todavía no tenés equipos.')).toBeInTheDocument()
  })

  it('si todos están archivados lo avisa y se ven al marcar la casilla', async () => {
    apiFalsa({ 'GET /api/equipos': json([VIEJO]) })

    montar()

    expect(await screen.findByText('Todos tus equipos están archivados.')).toBeInTheDocument()
    expect(screen.queryByText('Todavía no tenés equipos.')).not.toBeInTheDocument()
    fireEvent.click(screen.getByLabelText('Mostrar archivados'))
    expect(screen.getByRole('heading', { name: 'Sub 14 viejo' })).toBeInTheDocument()
    expect(screen.queryByText('Todos tus equipos están archivados.')).not.toBeInTheDocument()
  })

  it('crea un equipo con null en lo vacío, recarga la lista y aparece', async () => {
    let creado = false
    const pedidos = apiFalsa({
      'GET /api/equipos': () => json(creado ? [...LISTA, equipo({ id: 9, nombre: 'Sub 18' })] : LISTA),
      'POST /api/equipos': () => {
        creado = true
        return json(equipo({ id: 9 }), 201)
      },
    })
    montar()
    await screen.findByRole('heading', { name: 'Sub 16' })

    const formulario = await abrirFormulario('Nuevo equipo')
    fireEvent.change(formulario.getByLabelText(/^Nombre/), { target: { value: '  Sub 18 ' } })
    fireEvent.change(formulario.getByLabelText('Categoría'), { target: { value: '   ' } })
    fireEvent.click(formulario.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByRole('heading', { name: 'Sub 18' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    const post = pedidos.find((p) => p.metodo === 'POST')
    expect(post?.ruta).toBe('/api/equipos')
    expect(post?.cuerpo).toEqual({ nombre: 'Sub 18', categoria: null, temporada: null })
  })

  it('edita un equipo con PUT a su ruta y con el cuerpo completo', async () => {
    const pedidos = apiFalsa({
      'GET /api/equipos': json(LISTA),
      'PUT /api/equipos/1': json(SUB16),
    })
    montar()
    await screen.findByRole('heading', { name: 'Sub 16' })

    const formulario = await abrirFormulario('Editar Sub 16')
    expect(formulario.getByLabelText(/^Nombre/)).toHaveValue('Sub 16')
    expect(formulario.getByLabelText('Categoría')).toHaveValue('Sub 16')
    expect(formulario.getByLabelText('Temporada')).toHaveValue('2026')
    fireEvent.change(formulario.getByLabelText(/^Nombre/), { target: { value: 'Sub 16 A' } })
    fireEvent.change(formulario.getByLabelText('Temporada'), { target: { value: '' } })
    fireEvent.click(formulario.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    const put = pedidos.find((p) => p.metodo === 'PUT')
    expect(put?.ruta).toBe('/api/equipos/1')
    expect(put?.cuerpo).toEqual({ nombre: 'Sub 16 A', categoria: 'Sub 16', temporada: null })
  })

  it('con el nombre en blanco avisa sin llamar a la API', async () => {
    const pedidos = apiFalsa({ 'GET /api/equipos': json(LISTA) })
    montar()
    await screen.findByRole('heading', { name: 'Sub 16' })

    const formulario = await abrirFormulario('Nuevo equipo')
    fireEvent.change(formulario.getByLabelText(/^Nombre/), { target: { value: '   ' } })
    fireEvent.click(formulario.getByRole('button', { name: 'Guardar' }))

    expect(await formulario.findByRole('alert')).toHaveTextContent('El nombre es obligatorio')
    expect(pedidos.filter((p) => p.metodo !== 'GET')).toHaveLength(0)
  })

  it('si la API falla al guardar, el error se ve en la ventana, queda abierta con lo escrito y se recarga la lista', async () => {
    const pedidos = apiFalsa({
      'GET /api/equipos': json(LISTA),
      'POST /api/equipos': problema(500, 'Internal Server Error', 'Falló el guardado'),
    })
    montar()
    await screen.findByRole('heading', { name: 'Sub 16' })

    const formulario = await abrirFormulario('Nuevo equipo')
    fireEvent.change(formulario.getByLabelText(/^Nombre/), { target: { value: 'Sub 18' } })
    fireEvent.click(formulario.getByRole('button', { name: 'Guardar' }))

    expect(await formulario.findByRole('alert')).toHaveTextContent('Falló el guardado')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(formulario.getByLabelText(/^Nombre/)).toHaveValue('Sub 18')
    await waitFor(() => expect(lecturas(pedidos)).toBe(2))
  })

  it('archiva y desarchiva con POST a su ruta y el efecto se ve en pantalla', async () => {
    let archivado = false
    const pedidos = apiFalsa({
      'GET /api/equipos': () => json([equipo({ ...SUB16, archivado }), MAYORES]),
      'POST /api/equipos/1/archivar': () => {
        archivado = true
        return json({})
      },
      'POST /api/equipos/1/desarchivar': () => {
        archivado = false
        return json({})
      },
    })
    montar()
    await screen.findByRole('heading', { name: 'Sub 16' })

    fireEvent.click(screen.getByRole('button', { name: 'Archivar Sub 16' }))

    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Sub 16' })).not.toBeInTheDocument())
    expect(pedidos.some((p) => p.metodo === 'POST' && p.ruta === '/api/equipos/1/archivar')).toBe(true)

    fireEvent.click(screen.getByLabelText('Mostrar archivados'))
    expect(screen.getByText('Archivado')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Desarchivar Sub 16' }))

    await waitFor(() => expect(screen.queryByText('Archivado')).not.toBeInTheDocument())
    expect(pedidos.some((p) => p.metodo === 'POST' && p.ruta === '/api/equipos/1/desarchivar')).toBe(true)
  })

  it('borrar pide confirmación: cancelar no llama a la API y confirmar borra', async () => {
    let borrado = false
    const pedidos = apiFalsa({
      'GET /api/equipos': () => json(borrado ? [MAYORES] : LISTA),
      'DELETE /api/equipos/1': () => {
        borrado = true
        return new Response(null, { status: 204 })
      },
    })
    montar()
    await screen.findByRole('heading', { name: 'Sub 16' })

    fireEvent.click(screen.getByRole('button', { name: 'Borrar Sub 16' }))
    const confirmacion = within(await screen.findByRole('dialog'))
    expect(
      confirmacion.getByText('¿Borrar «Sub 16»? El borrado es definitivo y se borran también sus jugadoras.'),
    ).toBeInTheDocument()
    fireEvent.click(confirmacion.getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(pedidos.some((p) => p.metodo === 'DELETE')).toBe(false)

    fireEvent.click(screen.getByRole('button', { name: 'Borrar Sub 16' }))
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Borrar' }))

    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Sub 16' })).not.toBeInTheDocument())
    expect(pedidos.filter((p) => p.metodo === 'DELETE')).toHaveLength(1)
  })

  it('si una acción falla muestra el error, recarga la lista y el error sigue visible', async () => {
    let llamadas = 0
    const pedidos = apiFalsa({
      'GET /api/equipos': () => json(++llamadas === 1 ? LISTA : [...LISTA, equipo({ id: 9, nombre: 'Sub 18' })]),
      'POST /api/equipos/1/archivar': problema(500, 'Internal Server Error', 'No se pudo archivar'),
    })
    montar()
    await screen.findByRole('heading', { name: 'Sub 16' })

    fireEvent.click(screen.getByRole('button', { name: 'Archivar Sub 16' }))

    expect(await screen.findByRole('heading', { name: 'Sub 18' })).toBeInTheDocument()
    expect(lecturas(pedidos)).toBe(2)
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo archivar')
    expect(screen.getByRole('heading', { name: 'Sub 16' })).toBeInTheDocument()
  })

  it('si falla el borrado cierra la confirmación, muestra el error y recarga la lista', async () => {
    const pedidos = apiFalsa({
      'GET /api/equipos': json(LISTA),
      'DELETE /api/equipos/1': problema(404, 'Not Found', 'Equipo no encontrado'),
    })
    montar()
    await screen.findByRole('heading', { name: 'Sub 16' })

    fireEvent.click(screen.getByRole('button', { name: 'Borrar Sub 16' }))
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Borrar' }))

    await waitFor(() => expect(lecturas(pedidos)).toBe(2))
    expect(screen.getByRole('alert')).toHaveTextContent('Equipo no encontrado')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('un guardado correcto del formulario limpia el error de una acción anterior', async () => {
    apiFalsa({
      'GET /api/equipos': json(LISTA),
      'POST /api/equipos/1/archivar': problema(500, 'Internal Server Error', 'No se pudo archivar'),
      'PUT /api/equipos/1': json(SUB16),
    })
    montar()
    await screen.findByRole('heading', { name: 'Sub 16' })
    fireEvent.click(screen.getByRole('button', { name: 'Archivar Sub 16' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo archivar')

    const formulario = await abrirFormulario('Editar Sub 16')
    fireEvent.click(formulario.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('si falla la carga muestra el error y Reintentar vuelve a pedir', async () => {
    let llamadas = 0
    apiFalsa({
      'GET /api/equipos': () =>
        ++llamadas === 1 ? problema(500, 'Internal Server Error', 'Falló la consulta') : json(LISTA),
    })

    montar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Falló la consulta')
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByRole('heading', { name: 'Sub 16' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
