import { MantineProvider } from '@mantine/core'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'

import { apiFalsa, json, problema } from '../test/apiFalsa'
import { Equipo } from './Equipo'

function jugadora(datos: Record<string, unknown>) {
  return {
    id: 10,
    nombre: 'Jugadora',
    numero: null,
    puesto: null,
    activa: true,
    creadoEn: '2026-01-01T00:00:00Z',
    ...datos,
  }
}

const LUCIA = jugadora({ id: 10, nombre: 'Lucía', numero: 7, puesto: 'ARMADORA' })
const CAMILA = jugadora({ id: 11, nombre: 'Camila', numero: 0, puesto: 'LIBERO' })
const SOFI = jugadora({ id: 12, nombre: 'Sofi' })
const ANA = jugadora({ id: 13, nombre: 'Ana', numero: 3, puesto: 'PUNTA', activa: false })

function equipoCon(jugadoras: unknown[], datos: Record<string, unknown> = {}) {
  return {
    id: 5,
    nombre: 'Sub 16',
    categoria: 'Juvenil',
    temporada: '2026',
    archivado: false,
    creadoEn: '2026-01-01T00:00:00Z',
    jugadoras,
    ...datos,
  }
}

const PLANTEL = [LUCIA, CAMILA, SOFI, ANA]

function montar(ruta = '/equipos/5') {
  render(
    <MantineProvider env="test">
      <MemoryRouter initialEntries={[ruta]}>
        <Routes>
          <Route path="/equipos/:id" element={<Equipo />} />
        </Routes>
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

describe('Equipo', () => {
  it('muestra el equipo y el plantel con puestos en español, sin las dadas de baja', async () => {
    apiFalsa({ 'GET /api/equipos/5': json(equipoCon(PLANTEL)) })

    montar()

    expect(await screen.findByRole('heading', { level: 1, name: 'Sub 16' })).toBeInTheDocument()
    expect(screen.getByText('Juvenil')).toBeInTheDocument()
    expect(screen.getByText('2026')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to Teams' })).toHaveAttribute('href', '/equipos')
    expect(titulos()).toEqual(['Lucía', 'Camila', 'Sofi'])
    expect(screen.getByText('#7')).toBeInTheDocument()
    expect(screen.getByText('Setter')).toBeInTheDocument()
    expect(screen.getByText('#0')).toBeInTheDocument()
    expect(screen.getByText('Libero')).toBeInTheDocument()
    expect(screen.getAllByText(/^#/)).toHaveLength(2)
    expect(screen.queryByText('Outside')).not.toBeInTheDocument()
    expect(screen.queryByText('Archived')).not.toBeInTheDocument()
  })

  it('muestra la etiqueta de archivado y no muestra categoría ni temporada si no hay', async () => {
    apiFalsa({
      'GET /api/equipos/5': json(equipoCon([LUCIA], { archivado: true, categoria: null, temporada: null })),
    })

    montar()

    expect(await screen.findByText('Archived')).toBeInTheDocument()
    expect(screen.queryByText('Juvenil')).not.toBeInTheDocument()
    expect(screen.queryByText('2026')).not.toBeInTheDocument()
  })

  it('las dadas de baja se muestran con etiqueta al marcar la casilla y ofrecen Dar de alta', async () => {
    apiFalsa({ 'GET /api/equipos/5': json(equipoCon(PLANTEL)) })
    montar()
    await screen.findByRole('heading', { name: 'Lucía' })

    fireEvent.click(screen.getByLabelText('Show inactive'))

    expect(titulos()).toEqual(['Lucía', 'Camila', 'Sofi', 'Ana'])
    expect(screen.getAllByText('Inactive')).toHaveLength(1)
    expect(screen.getByText('Outside')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reactivate Ana' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Deactivate Lucía' })).toBeInTheDocument()
  })

  it('una jugadora sin número ni puesto no muestra ninguno', async () => {
    apiFalsa({ 'GET /api/equipos/5': json(equipoCon([SOFI])) })

    montar()

    const tarjeta = (await screen.findByRole('heading', { name: 'Sofi' })).closest('.mantine-Card-root') as HTMLElement
    expect(within(tarjeta).queryByText(/^N\.º/)).not.toBeInTheDocument()
    expect(within(tarjeta).queryByText('Setter')).not.toBeInTheDocument()
    expect(within(tarjeta).getAllByRole('button')).toHaveLength(3)
  })

  it('sin jugadoras muestra el estado vacío', async () => {
    apiFalsa({ 'GET /api/equipos/5': json(equipoCon([])) })
    montar()
    expect(await screen.findByText('This team does not have any players yet.')).toBeInTheDocument()
  })

  it('con todas de baja avisa y se ven al marcar la casilla', async () => {
    apiFalsa({ 'GET /api/equipos/5': json(equipoCon([ANA])) })
    montar()

    expect(await screen.findByText('All players are inactive.')).toBeInTheDocument()
    expect(screen.queryByText('This team does not have any players yet.')).not.toBeInTheDocument()
    fireEvent.click(screen.getByLabelText('Show inactive'))
    expect(screen.getByRole('heading', { name: 'Ana' })).toBeInTheDocument()
  })

  it('agrega una jugadora con null en lo vacío y recarga el plantel', async () => {
    let creada = false
    const pedidos = apiFalsa({
      'GET /api/equipos/5': () =>
        json(equipoCon(creada ? [...PLANTEL, jugadora({ id: 20, nombre: 'Paula' })] : PLANTEL)),
      'POST /api/equipos/5/jugadoras': () => {
        creada = true
        return json(jugadora({ id: 20 }), 201)
      },
    })
    montar()
    await screen.findByRole('heading', { name: 'Lucía' })

    const formulario = await abrirFormulario('Add player')
    fireEvent.change(formulario.getByLabelText(/^Name/), { target: { value: ' Paula ' } })
    fireEvent.click(formulario.getByRole('button', { name: 'Save' }))

    expect(await screen.findByRole('heading', { name: 'Paula' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    const post = pedidos.find((p) => p.metodo === 'POST')
    expect(post?.ruta).toBe('/api/equipos/5/jugadoras')
    expect(post?.cuerpo).toEqual({ nombre: 'Paula', numero: null, puesto: null })
  })

  it('agrega una jugadora con número y puesto', async () => {
    const pedidos = apiFalsa({
      'GET /api/equipos/5': json(equipoCon(PLANTEL)),
      'POST /api/equipos/5/jugadoras': json(jugadora({ id: 20 }), 201),
    })
    montar()
    await screen.findByRole('heading', { name: 'Lucía' })

    const formulario = await abrirFormulario('Add player')
    fireEvent.change(formulario.getByLabelText(/^Name/), { target: { value: 'Paula' } })
    fireEvent.change(formulario.getByLabelText('Number'), { target: { value: '12' } })
    fireEvent.change(formulario.getByLabelText('Position'), { target: { value: 'CENTRAL' } })
    fireEvent.click(formulario.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(pedidos.find((p) => p.metodo === 'POST')?.cuerpo).toEqual({ nombre: 'Paula', numero: 12, puesto: 'CENTRAL' })
  })

  it('el número 07 se manda como 7', async () => {
    const pedidos = apiFalsa({
      'GET /api/equipos/5': json(equipoCon(PLANTEL)),
      'POST /api/equipos/5/jugadoras': json(jugadora({ id: 20 }), 201),
    })
    montar()
    await screen.findByRole('heading', { name: 'Lucía' })

    const formulario = await abrirFormulario('Add player')
    fireEvent.change(formulario.getByLabelText(/^Name/), { target: { value: 'Paula' } })
    fireEvent.change(formulario.getByLabelText('Number'), { target: { value: '07' } })
    fireEvent.click(formulario.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(pedidos.find((p) => p.metodo === 'POST')?.cuerpo).toMatchObject({ numero: 7 })
  })

  it('un número repetido en el equipo se acepta sin aviso', async () => {
    const pedidos = apiFalsa({
      'GET /api/equipos/5': json(equipoCon(PLANTEL)),
      'POST /api/equipos/5/jugadoras': json(jugadora({ id: 20 }), 201),
    })
    montar()
    await screen.findByRole('heading', { name: 'Lucía' })

    const formulario = await abrirFormulario('Add player')
    fireEvent.change(formulario.getByLabelText(/^Name/), { target: { value: 'Paula' } })
    fireEvent.change(formulario.getByLabelText('Number'), { target: { value: '7' } })
    fireEvent.click(formulario.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(pedidos.find((p) => p.metodo === 'POST')?.cuerpo).toMatchObject({ numero: 7 })
  })

  it('un número de 100 da error sin llamar a la API', async () => {
    const pedidos = apiFalsa({ 'GET /api/equipos/5': json(equipoCon(PLANTEL)) })
    montar()
    await screen.findByRole('heading', { name: 'Lucía' })

    const formulario = await abrirFormulario('Add player')
    fireEvent.change(formulario.getByLabelText(/^Name/), { target: { value: 'Paula' } })
    fireEvent.change(formulario.getByLabelText('Number'), { target: { value: '100' } })
    fireEvent.click(formulario.getByRole('button', { name: 'Save' }))

    expect(await formulario.findByRole('alert')).toHaveTextContent('Jersey number must be between 0 and 99')
    expect(pedidos.filter((p) => p.metodo !== 'GET')).toHaveLength(0)
  })

  it('con el nombre en blanco avisa sin llamar a la API', async () => {
    const pedidos = apiFalsa({ 'GET /api/equipos/5': json(equipoCon(PLANTEL)) })
    montar()
    await screen.findByRole('heading', { name: 'Lucía' })

    const formulario = await abrirFormulario('Add player')
    fireEvent.change(formulario.getByLabelText(/^Name/), { target: { value: '   ' } })
    fireEvent.click(formulario.getByRole('button', { name: 'Save' }))

    expect(await formulario.findByRole('alert')).toHaveTextContent('Name is required')
    expect(pedidos.filter((p) => p.metodo !== 'GET')).toHaveLength(0)
  })

  it('edita una jugadora con número 0: el formulario lo muestra y el PUT lo manda', async () => {
    const pedidos = apiFalsa({
      'GET /api/equipos/5': json(equipoCon(PLANTEL)),
      'PUT /api/equipos/5/jugadoras/11': json(CAMILA),
    })
    montar()
    await screen.findByRole('heading', { name: 'Camila' })

    const formulario = await abrirFormulario('Edit Camila')
    expect(formulario.getByLabelText(/^Name/)).toHaveValue('Camila')
    expect(formulario.getByLabelText('Number')).toHaveValue('0')
    expect(formulario.getByLabelText('Position')).toHaveValue('LIBERO')
    fireEvent.change(formulario.getByLabelText(/^Name/), { target: { value: 'Cami' } })
    fireEvent.click(formulario.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    const put = pedidos.find((p) => p.metodo === 'PUT')
    expect(put?.ruta).toBe('/api/equipos/5/jugadoras/11')
    expect(put?.cuerpo).toEqual({ nombre: 'Cami', numero: 0, puesto: 'LIBERO' })
  })

  it('editar una jugadora sin número ni puesto los deja en null', async () => {
    const pedidos = apiFalsa({
      'GET /api/equipos/5': json(equipoCon(PLANTEL)),
      'PUT /api/equipos/5/jugadoras/12': json(SOFI),
    })
    montar()
    await screen.findByRole('heading', { name: 'Sofi' })

    const formulario = await abrirFormulario('Edit Sofi')
    expect(formulario.getByLabelText('Number')).toHaveValue('')
    expect(formulario.getByLabelText('Position')).toHaveValue('')
    fireEvent.click(formulario.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(pedidos.find((p) => p.metodo === 'PUT')?.cuerpo).toEqual({ nombre: 'Sofi', numero: null, puesto: null })
  })

  it('si la API falla al guardar, el error se ve en la ventana, queda abierta y se recarga el plantel', async () => {
    const pedidos = apiFalsa({
      'GET /api/equipos/5': json(equipoCon(PLANTEL)),
      'POST /api/equipos/5/jugadoras': problema(500, 'Internal Server Error', 'Falló el guardado'),
    })
    montar()
    await screen.findByRole('heading', { name: 'Lucía' })

    const formulario = await abrirFormulario('Add player')
    fireEvent.change(formulario.getByLabelText(/^Name/), { target: { value: 'Paula' } })
    fireEvent.click(formulario.getByRole('button', { name: 'Save' }))

    expect(await formulario.findByRole('alert')).toHaveTextContent('Falló el guardado')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(formulario.getByLabelText(/^Name/)).toHaveValue('Paula')
    await waitFor(() => expect(lecturas(pedidos)).toBe(2))
  })

  it('da de baja y de alta con POST a su ruta y el efecto se ve en pantalla', async () => {
    let activa = true
    const pedidos = apiFalsa({
      'GET /api/equipos/5': () => json(equipoCon([jugadora({ ...LUCIA, activa }), SOFI])),
      'POST /api/equipos/5/jugadoras/10/baja': () => {
        activa = false
        return json({})
      },
      'POST /api/equipos/5/jugadoras/10/alta': () => {
        activa = true
        return json({})
      },
    })
    montar()
    await screen.findByRole('heading', { name: 'Lucía' })

    fireEvent.click(screen.getByRole('button', { name: 'Deactivate Lucía' }))

    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Lucía' })).not.toBeInTheDocument())
    expect(pedidos.some((p) => p.metodo === 'POST' && p.ruta === '/api/equipos/5/jugadoras/10/baja')).toBe(true)

    fireEvent.click(screen.getByLabelText('Show inactive'))
    expect(screen.getByText('Inactive')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Reactivate Lucía' }))

    await waitFor(() => expect(screen.queryByText('Inactive')).not.toBeInTheDocument())
    expect(pedidos.some((p) => p.metodo === 'POST' && p.ruta === '/api/equipos/5/jugadoras/10/alta')).toBe(true)
  })

  it('borrar pide confirmación: cancelar no llama a la API y confirmar borra', async () => {
    let borrada = false
    const pedidos = apiFalsa({
      'GET /api/equipos/5': () => json(equipoCon(borrada ? [CAMILA, SOFI] : PLANTEL)),
      'DELETE /api/equipos/5/jugadoras/10': () => {
        borrada = true
        return new Response(null, { status: 204 })
      },
    })
    montar()
    await screen.findByRole('heading', { name: 'Lucía' })

    fireEvent.click(screen.getByRole('button', { name: 'Delete Lucía' }))
    const confirmacion = within(await screen.findByRole('dialog'))
    expect(confirmacion.getByText('Delete “Lucía”? This action cannot be undone.')).toBeInTheDocument()
    fireEvent.click(confirmacion.getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(pedidos.some((p) => p.metodo === 'DELETE')).toBe(false)

    fireEvent.click(screen.getByRole('button', { name: 'Delete Lucía' }))
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete' }))

    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Lucía' })).not.toBeInTheDocument())
    expect(pedidos.filter((p) => p.metodo === 'DELETE')).toHaveLength(1)
  })

  it('si una acción falla muestra el error, recarga el plantel y el error sigue visible', async () => {
    let llamadas = 0
    const pedidos = apiFalsa({
      'GET /api/equipos/5': () =>
        json(equipoCon(++llamadas === 1 ? PLANTEL : [...PLANTEL, jugadora({ id: 20, nombre: 'Paula' })])),
      'POST /api/equipos/5/jugadoras/10/baja': problema(500, 'Internal Server Error', 'No se pudo dar de baja'),
    })
    montar()
    await screen.findByRole('heading', { name: 'Lucía' })

    fireEvent.click(screen.getByRole('button', { name: 'Deactivate Lucía' }))

    expect(await screen.findByRole('heading', { name: 'Paula' })).toBeInTheDocument()
    expect(lecturas(pedidos)).toBe(2)
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo dar de baja')
  })

  it('si el equipo desaparece en la recarga después de un error muestra "Equipo no encontrado"', async () => {
    let llamadas = 0
    apiFalsa({
      'GET /api/equipos/5': () =>
        ++llamadas === 1 ? json(equipoCon(PLANTEL)) : problema(404, 'Not Found', 'Team not found'),
      'POST /api/equipos/5/jugadoras/10/baja': problema(500, 'Internal Server Error', 'No se pudo dar de baja'),
    })
    montar()
    await screen.findByRole('heading', { name: 'Lucía' })

    fireEvent.click(screen.getByRole('button', { name: 'Deactivate Lucía' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Team not found' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Lucía' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to Teams' })).toHaveAttribute('href', '/equipos')
  })

  it('con un 404 en la carga muestra el aviso y el enlace a la lista', async () => {
    apiFalsa({ 'GET /api/equipos/5': problema(404, 'Not Found', 'Team not found') })

    montar()

    expect(await screen.findByRole('heading', { level: 1, name: 'Team not found' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to Teams' })).toHaveAttribute('href', '/equipos')
    expect(screen.queryByRole('button', { name: 'Add player' })).not.toBeInTheDocument()
  })

  it('un id que no es un número muestra el aviso sin llamar a la API', () => {
    const pedidos = apiFalsa({})

    montar('/equipos/abc')

    expect(screen.getByRole('heading', { level: 1, name: 'Team not found' })).toBeInTheDocument()
    expect(pedidos).toHaveLength(0)
  })

  it('si falla la carga muestra el error y Reintentar vuelve a pedir', async () => {
    let llamadas = 0
    apiFalsa({
      'GET /api/equipos/5': () =>
        ++llamadas === 1 ? problema(500, 'Internal Server Error', 'Falló la consulta') : json(equipoCon(PLANTEL)),
    })

    montar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Falló la consulta')
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByRole('heading', { name: 'Lucía' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
