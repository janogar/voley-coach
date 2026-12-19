import { MantineProvider } from '@mantine/core'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { apiFalsa, json, problema } from '../test/apiFalsa'
import { ProximoEntrenamiento } from './ProximoEntrenamiento'

// Miércoles 18 de marzo de 2026, 10:00.
const RANGO = 'GET /api/entrenamientos?desde=2026-03-18&hasta=2027-03-18'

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

function montar() {
  render(
    <MantineProvider env="test">
      <MemoryRouter>
        <ProximoEntrenamiento />
      </MemoryRouter>
    </MantineProvider>,
  )
}

describe('ProximoEntrenamiento', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 2, 18, 10))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('muestra solo el próximo de varios días, con sus datos y su enlace', async () => {
    apiFalsa({
      [RANGO]: json([
        entrenamiento({ id: 5, equipoNombre: 'Mayores', fecha: '2026-03-20', hora: '18:30', objetivo: 'Saque' }),
        entrenamiento({ id: 6, equipoNombre: 'Sub 14', fecha: '2026-03-25' }),
      ]),
    })

    montar()

    const enlace = await screen.findByRole('link', { name: /Mayores/ })
    expect(enlace).toHaveAttribute('href', '/entrenamientos/5')
    expect(enlace).toHaveTextContent('Mayores')
    expect(enlace).toHaveTextContent('viernes 20 de marzo de 2026')
    expect(enlace).toHaveTextContent('18:30')
    expect(enlace).toHaveTextContent('Saque')
    const cancha = screen.getByRole('link', { name: 'Abrir en la cancha' })
    expect(cancha).toHaveAttribute('href', '/entrenamientos/5/cancha')
    expect(enlace).not.toContainElement(cancha)
    expect(screen.queryByText('Sub 14')).not.toBeInTheDocument()
    expect(screen.getAllByRole('link')).toHaveLength(2)
  })

  it('salta los cancelados, incluso uno del mismo día', async () => {
    apiFalsa({
      [RANGO]: json([
        entrenamiento({ id: 1, equipoNombre: 'Cancelado temprano', fecha: '2026-03-19', estado: 'CANCELADO' }),
        entrenamiento({ id: 2, equipoNombre: 'Sub 16', fecha: '2026-03-20' }),
        entrenamiento({ id: 3, equipoNombre: 'Cancelado del día', fecha: '2026-03-20', estado: 'CANCELADO' }),
      ]),
    })

    montar()

    expect(await screen.findByRole('link', { name: /Sub 16/ })).toHaveAttribute('href', '/entrenamientos/2')
    expect(screen.queryByText('Cancelado temprano')).not.toBeInTheDocument()
    expect(screen.queryByText('Cancelado del día')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Abrir en la cancha' })).toHaveAttribute('href', '/entrenamientos/2/cancha')
    expect(screen.getAllByRole('link')).toHaveLength(2)
  })

  it('muestra todos los del mismo día, en el orden de la API, y no los del día siguiente', async () => {
    apiFalsa({
      [RANGO]: json([
        entrenamiento({ id: 1, equipoNombre: 'Primero', fecha: '2026-03-19', hora: '09:00' }),
        entrenamiento({ id: 2, equipoNombre: 'Segundo', fecha: '2026-03-19', hora: '17:00' }),
        entrenamiento({ id: 3, equipoNombre: 'Tercero', fecha: '2026-03-19' }),
        entrenamiento({ id: 4, equipoNombre: 'Otro día', fecha: '2026-03-20' }),
      ]),
    })

    montar()

    await screen.findByRole('link', { name: /Primero/ })
    const enlaces = screen.getAllByRole('link')
    expect(enlaces.map((e) => e.getAttribute('href'))).toEqual([
      '/entrenamientos/1',
      '/entrenamientos/1/cancha',
      '/entrenamientos/2',
      '/entrenamientos/2/cancha',
      '/entrenamientos/3',
      '/entrenamientos/3/cancha',
    ])
    expect(screen.queryByText('Otro día')).not.toBeInTheDocument()
  })

  it('muestra uno de hoy aunque su hora ya haya pasado', async () => {
    apiFalsa({ [RANGO]: json([entrenamiento({ id: 9, hora: '08:00' })]) })

    montar()

    const enlace = await screen.findByRole('link', { name: /Sub 16/ })
    expect(enlace).toHaveAttribute('href', '/entrenamientos/9')
    expect(enlace).toHaveTextContent('miércoles 18 de marzo de 2026')
    expect(enlace).toHaveTextContent('08:00')
  })

  it('sin hora ni objetivo muestra solo el equipo y la fecha', async () => {
    apiFalsa({ [RANGO]: json([entrenamiento({})]) })

    montar()

    const enlace = await screen.findByRole('link', { name: /Sub 16/ })
    expect(enlace.textContent).toBe('Sub 16miércoles 18 de marzo de 2026')
  })

  it.each([
    ['no hay entrenamientos', []],
    ['solo hay cancelados', [entrenamiento({ estado: 'CANCELADO' })]],
  ])('cuando %s, avisa y ofrece crear uno en el calendario', async (_, lista) => {
    apiFalsa({ [RANGO]: json(lista) })

    montar()

    expect(await screen.findByText('No hay entrenamientos planificados.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Crear uno en el calendario' })).toHaveAttribute('href', '/calendario')
    expect(screen.getAllByRole('link')).toHaveLength(1)
  })

  it('pide a la API desde hoy hasta un año adelante, una sola vez', async () => {
    const pedidos = apiFalsa({ [RANGO]: json([]) })

    montar()

    await screen.findByText('No hay entrenamientos planificados.')
    expect(pedidos.map((p) => `${p.metodo} ${p.ruta}`)).toEqual([RANGO])
  })

  it('si falla muestra el detalle y reintenta', async () => {
    let llamadas = 0
    apiFalsa({
      [RANGO]: () =>
        ++llamadas === 1 ? problema(500, 'Internal Server Error', 'Falló la consulta') : json([entrenamiento({})]),
    })

    montar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Falló la consulta')

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByRole('link', { name: /Sub 16/ })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(llamadas).toBe(2)
  })
})
