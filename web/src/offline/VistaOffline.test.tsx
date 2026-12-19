import 'fake-indexeddb/auto'

import { MantineProvider } from '@mantine/core'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { hoy, sumarDias } from '../entrenamientos/fechas'
import type { EntrenamientoCompleto, RegistroResponse } from '../entrenamientos/tipos'
import { ContextoSesion, type Sesion } from '../sesion/contexto'
import {
  borrarCopiaLocal,
  cerrarBaseLocal,
  guardarCopiaLocal,
  guardarRegistroPendiente,
  leerRegistrosPendientes,
} from './copiaLocal'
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

function registroPrueba(parcial: Partial<RegistroResponse> & { entrenamientoId: number }): RegistroResponse {
  return {
    equipoId: 1,
    equipoNombre: 'Sub 18',
    fecha: sumarDias(hoy(), -2),
    hora: '20:00',
    objetivo: 'Bloqueo',
    estado: 'PLANIFICADO',
    notaGeneral: null,
    version: 1,
    creadoEn: '2026-12-01T10:00:00Z',
    actualizadoEn: '2026-12-01T10:00:00Z',
    bloques: [
      {
        bloqueId: 1,
        tipo: 'LIBRE',
        titulo: 'Entrada',
        duracionMinutos: 10,
        hecho: true,
        minutosReales: null,
      },
    ],
    jugadoras: [],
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
      { path: '/entrenamientos/:id/registro', element: <p>Registro</p> },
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
  it('muestra los entrenamientos descargados con enlaces a modo cancha y registro', async () => {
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

    const enlacesCancha = screen.getAllByRole('link', { name: 'Abrir en la cancha' })
    expect(enlacesCancha[0]).toHaveAttribute('href', '/entrenamientos/5/cancha')
    expect(enlacesCancha[1]).toHaveAttribute('href', '/entrenamientos/8/cancha')

    const enlacesRegistro = screen.getAllByRole('link', { name: 'Abrir registro' })
    expect(enlacesRegistro[0]).toHaveAttribute('href', '/entrenamientos/5/registro')
    expect(enlacesRegistro[1]).toHaveAttribute('href', '/entrenamientos/8/registro')
  })

  it('muestra realizados de hoy y entrenamientos de días anteriores con registro pendiente', async () => {
    await guardarCopiaLocal(1, [
      entrenamientoPrueba({ id: 12, equipoNombre: 'Sub 16', estado: 'REALIZADO' }),
    ])
    await guardarRegistroPendiente(
      1,
      20,
      { notaGeneral: 'Pendiente', realizado: true, version: 1, bloques: [], jugadoras: [] },
      { registroBase: registroPrueba({ entrenamientoId: 20, equipoNombre: 'Sub 18' }) },
    )

    montar()

    expect(await screen.findByText('Sub 18')).toBeInTheDocument()
    expect(screen.getByText('Sub 16')).toBeInTheDocument()
    expect(screen.getAllByText('Realizado')).toHaveLength(2)

    const enlacesRegistro = screen.getAllByRole('link', { name: 'Abrir registro' })
    expect(enlacesRegistro.map((a) => a.getAttribute('href'))).toEqual([
      '/entrenamientos/20/registro',
      '/entrenamientos/12/registro',
    ])
    const enlacesCancha = screen.getAllByRole('link', { name: 'Abrir en la cancha' })
    expect(enlacesCancha.map((a) => a.getAttribute('href'))).toEqual(['/entrenamientos/12/cancha'])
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

  it('muestra "Cambios sin enviar" y marca pendientes y conflictos en modo sin conexión', async () => {
    await guardarCopiaLocal(1, [
      entrenamientoPrueba({ id: 12, equipoNombre: 'Sub 16', estado: 'PLANIFICADO' }),
    ])
    await guardarRegistroPendiente(1, 12, {
      notaGeneral: 'Local',
      realizado: false,
      version: 1,
      bloques: [],
      jugadoras: [],
    })
    await guardarRegistroPendiente(
      1,
      20,
      { notaGeneral: 'En conflicto', realizado: true, version: 1, bloques: [], jugadoras: [] },
      { registroBase: registroPrueba({ entrenamientoId: 20, equipoNombre: 'Sub 18' }), conflicto: true },
    )

    montar()

    expect(await screen.findByText('Sub 18')).toBeInTheDocument()
    expect(await screen.findByText('Cambios sin enviar')).toBeInTheDocument()
    expect(screen.getByText('En conflicto')).toBeInTheDocument()
    expect(screen.getByText('Pendiente de envío')).toBeInTheDocument()
  })

  it('en modo sin conexión pide confirmación al cerrar sesión con cambios sin enviar', async () => {
    const salir = vi.fn(async () => {})
    await guardarCopiaLocal(1, [entrenamientoPrueba({ id: 12, equipoNombre: 'Sub 16' })])
    await guardarRegistroPendiente(1, 12, {
      notaGeneral: 'Sin enviar',
      realizado: false,
      version: 1,
      bloques: [],
      jugadoras: [],
    })

    montar({ salir })
    expect(await screen.findByText('Sub 16')).toBeInTheDocument()
    expect(await screen.findByText('Cambios sin enviar')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }))
    const modal = await screen.findByRole('dialog', { name: 'Cerrar sesión con cambios sin enviar' })
    expect(modal).toHaveTextContent('se van a perder')

    fireEvent.click(within(modal).getByRole('button', { name: 'Cancelar' }))
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Cerrar sesión con cambios sin enviar' })).not.toBeInTheDocument(),
    )
    expect(salir).not.toHaveBeenCalled()
    expect(await leerRegistrosPendientes(1)).toHaveLength(1)

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }))
    const modalConfirm = await screen.findByRole('dialog', { name: 'Cerrar sesión con cambios sin enviar' })
    fireEvent.click(within(modalConfirm).getByRole('button', { name: 'Cerrar sesión igual' }))
    await waitFor(() => expect(salir).toHaveBeenCalledTimes(1))
  })
})
