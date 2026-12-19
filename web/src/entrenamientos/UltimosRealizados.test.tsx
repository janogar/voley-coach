import { MantineProvider } from '@mantine/core'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { apiFalsa, json, problema } from '../test/apiFalsa'
import { registrarGuardado } from './guardadoPendiente'
import { UltimosRealizados } from './UltimosRealizados'

// Miércoles 18 de marzo de 2026, 10:00.
const RANGO = 'GET /api/entrenamientos?desde=2025-03-18&hasta=2026-03-18'

function entrenamiento(datos: Record<string, unknown>) {
  return {
    id: 1,
    equipoId: 1,
    equipoNombre: 'Sub 16',
    fecha: '2026-03-17',
    hora: null,
    objetivo: null,
    estado: 'REALIZADO',
    version: 0,
    creadoEn: '2026-03-01T00:00:00Z',
    actualizadoEn: '2026-03-01T00:00:00Z',
    ...datos,
  }
}

function montar() {
  render(
    <MantineProvider env="test">
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<UltimosRealizados />} />
          <Route path="/entrenamientos/:id/registro" element={<p>Pantalla de registro</p>} />
        </Routes>
      </MemoryRouter>
    </MantineProvider>,
  )
}

describe('UltimosRealizados', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 2, 18, 10))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('muestra hasta los últimos 5 realizados en orden descendente y excluye otros estados', async () => {
    apiFalsa({
      [RANGO]: json([
        entrenamiento({ id: 1, equipoNombre: 'Más viejo', fecha: '2026-03-01' }),
        entrenamiento({ id: 2, equipoNombre: 'Planificado', fecha: '2026-03-18', estado: 'PLANIFICADO' }),
        entrenamiento({ id: 3, equipoNombre: 'Cancelado', fecha: '2026-03-18', estado: 'CANCELADO' }),
        entrenamiento({ id: 4, equipoNombre: 'Mismo día sin hora id 4', fecha: '2026-03-17', hora: null }),
        entrenamiento({ id: 5, equipoNombre: 'Mismo día 18:00', fecha: '2026-03-17', hora: '18:00' }),
        entrenamiento({ id: 6, equipoNombre: 'Quinto', fecha: '2026-03-10' }),
        entrenamiento({ id: 7, equipoNombre: 'Mismo día 20:00', fecha: '2026-03-17', hora: '20:00' }),
        entrenamiento({ id: 8, equipoNombre: 'Mismo día sin hora id 8', fecha: '2026-03-17', hora: null }),
        entrenamiento({ id: 9, equipoNombre: 'Más reciente', fecha: '2026-03-18', hora: '08:00' }),
      ]),
    })

    montar()

    await screen.findByRole('link', { name: /Más reciente/ })
    const enlaces = screen.getAllByRole('link')
    expect(enlaces.map((e) => e.getAttribute('href'))).toEqual([
      '/entrenamientos/9/registro',
      '/entrenamientos/7/registro',
      '/entrenamientos/5/registro',
      '/entrenamientos/8/registro',
      '/entrenamientos/4/registro',
    ])
    expect(screen.queryByText('Quinto')).not.toBeInTheDocument()
    expect(screen.queryByText('Más viejo')).not.toBeInTheDocument()
    expect(screen.queryByText('Planificado')).not.toBeInTheDocument()
    expect(screen.queryByText('Cancelado')).not.toBeInTheDocument()
  })

  it('muestra equipo, fecha y objetivo opcional con enlace al registro', async () => {
    apiFalsa({
      [RANGO]: json([
        entrenamiento({
          id: 10,
          equipoNombre: 'Mayores',
          fecha: '2026-03-17',
          hora: '19:00',
          objetivo: 'Recepción y defensa',
        }),
        entrenamiento({ id: 11, equipoNombre: 'Sub 14', fecha: '2026-03-15', objetivo: null }),
      ]),
    })

    montar()

    const conObjetivo = await screen.findByRole('link', { name: /Mayores/ })
    expect(conObjetivo).toHaveAttribute('href', '/entrenamientos/10/registro')
    expect(conObjetivo).toHaveTextContent('Mayores')
    expect(conObjetivo).toHaveTextContent('martes 17 de marzo de 2026')
    expect(conObjetivo).toHaveTextContent('Recepción y defensa')

    const sinObjetivo = screen.getByRole('link', { name: /Sub 14/ })
    expect(sinObjetivo).toHaveAttribute('href', '/entrenamientos/11/registro')
    expect(sinObjetivo.textContent).toBe('Sub 14domingo 15 de marzo de 2026')
  })

  it('navega al registro al tocar un entrenamiento', async () => {
    apiFalsa({
      [RANGO]: json([entrenamiento({ id: 12, equipoNombre: 'Primera', fecha: '2026-03-17' })]),
    })

    montar()

    fireEvent.click(await screen.findByRole('link', { name: /Primera/ }))
    expect(await screen.findByText('Pantalla de registro')).toBeInTheDocument()
  })

  it.each([
    ['no hay entrenamientos', []],
    [
      'solo hay planificados o cancelados',
      [
        entrenamiento({ id: 1, estado: 'PLANIFICADO' }),
        entrenamiento({ id: 2, estado: 'CANCELADO' }),
      ],
    ],
  ])('cuando %s, muestra el estado vacío', async (_, lista) => {
    apiFalsa({ [RANGO]: json(lista) })

    montar()

    expect(await screen.findByText('Todavía no hay entrenamientos realizados.')).toBeInTheDocument()
    expect(screen.queryAllByRole('link')).toHaveLength(0)
  })

  it('pide a la API desde un año atrás hasta hoy una vez y espera a guardados pendientes', async () => {
    const pedidos = apiFalsa({ [RANGO]: json([]) })
    let resolverGuardado!: () => void
    const guardado = new Promise<void>((resolve) => {
      resolverGuardado = resolve
    })
    registrarGuardado(guardado)

    montar()

    expect(pedidos).toHaveLength(0)
    resolverGuardado()

    await screen.findByText('Todavía no hay entrenamientos realizados.')
    expect(pedidos.map((p) => `${p.metodo} ${p.ruta}`)).toEqual([RANGO])
  })

  it('si falla muestra el detalle y reintenta', async () => {
    let llamadas = 0
    apiFalsa({
      [RANGO]: () =>
        ++llamadas === 1
          ? problema(500, 'Internal Server Error', 'Falló la consulta')
          : json([entrenamiento({ id: 15, equipoNombre: 'Sub 18' })]),
    })

    montar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Falló la consulta')

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByRole('link', { name: /Sub 18/ })).toHaveAttribute(
      'href',
      '/entrenamientos/15/registro',
    )
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(llamadas).toBe(2)
  })
})
