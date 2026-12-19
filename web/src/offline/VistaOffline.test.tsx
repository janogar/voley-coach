import 'fake-indexeddb/auto'

import { MantineProvider } from '@mantine/core'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { hoy } from '../entrenamientos/fechas'
import type { EntrenamientoCompleto } from '../entrenamientos/tipos'
import { ContextoSesion, type Sesion } from '../sesion/contexto'
import { borrarCopiaLocal, cerrarBaseLocal, guardarCopiaLocal } from './copiaLocal'
import { VistaOffline } from './VistaOffline'

function entrenamientoPrueba(parcial: Partial<EntrenamientoCompleto> & { id: number }): EntrenamientoCompleto {
  return {
    equipoId: 1,
    equipoNombre: 'Sub 16',
    fecha: hoy(),
    hora: '18:00',
    objetivo: 'Recepción',
    estado: 'PLANIFICADO',
    version: 1,
    creadoEn: '2026-12-01T10:00:00Z',
    actualizadoEn: '2026-12-01T10:00:00Z',
    bloques: [
      {
        id: 1,
        tipo: 'LIBRE',
        titulo: 'Calentamiento',
        duracionMinutos: 10,
        notas: null,
        ejercicioId: null,
        ejercicio: null,
        asignaciones: [],
      },
    ],
    ...parcial,
  }
}

function montar(overrides: Partial<Sesion> = {}) {
  const sesion: Sesion = {
    sesion: { estado: 'modo-offline', usuarioId: 1, actualizadoEn: '2026-12-19T10:00:00Z' },
    entrar: vi.fn(),
    salir: vi.fn(async () => {}),
    reintentarConexion: vi.fn(async () => null),
    ...overrides,
  }

  const router = createMemoryRouter(
    [
      { path: '/', element: <VistaOffline /> },
      { path: '/entrenamientos/:id/cancha', element: <p>Cancha</p> },
    ],
    { initialEntries: ['/'] },
  )

  render(
    <MantineProvider env="test">
      <ContextoSesion value={sesion}>
        <RouterProvider router={router} />
      </ContextoSesion>
    </MantineProvider>,
  )

  return sesion
}

beforeEach(async () => {
  await borrarCopiaLocal()
})

afterEach(async () => {
  await borrarCopiaLocal()
  await cerrarBaseLocal()
})

describe('VistaOffline', () => {
  it('muestra los entrenamientos descargados con sus datos y enlace a modo cancha', async () => {
    await guardarCopiaLocal(1, [
      entrenamientoPrueba({ id: 5, equipoNombre: 'Sub 14', hora: '17:30', objetivo: 'Saque' }),
      entrenamientoPrueba({ id: 8, equipoNombre: 'Primera', hora: null, objetivo: null, bloques: [] }),
    ])

    montar()

    expect(await screen.findByText('Sub 14')).toBeInTheDocument()
    expect(screen.getByText('17:30')).toBeInTheDocument()
    expect(screen.getByText('Saque')).toBeInTheDocument()
    expect(screen.getByText('1 bloque')).toBeInTheDocument()
    expect(screen.getByText('Primera')).toBeInTheDocument()
    expect(screen.getByText('0 bloques')).toBeInTheDocument()

    const enlaces = screen.getAllByRole('link', { name: 'Abrir en la cancha' })
    expect(enlaces[0]).toHaveAttribute('href', '/entrenamientos/5/cancha')
    expect(enlaces[1]).toHaveAttribute('href', '/entrenamientos/8/cancha')
  })

  it('muestra un mensaje claro cuando no hay entrenamientos descargados', async () => {
    await guardarCopiaLocal(1, [])

    montar()

    expect(
      await screen.findByText('No hay entrenamientos descargados para los próximos 14 días.'),
    ).toBeInTheDocument()
  })

  it('permite reintentar conexión mostrando el error si falla y cerrar sesión', async () => {
    const salir = vi.fn(async () => {})
    const reintentarConexion = vi.fn(async () => 'No se pudo conectar con el servidor')
    await guardarCopiaLocal(1, [])

    montar({ salir, reintentarConexion })
    await screen.findByText('No hay entrenamientos descargados para los próximos 14 días.')

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar conexión' }))
    expect(await screen.findByText('No se pudo conectar con el servidor')).toBeInTheDocument()
    expect(reintentarConexion).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }))
    await waitFor(() => expect(salir).toHaveBeenCalledTimes(1))
  })
})
