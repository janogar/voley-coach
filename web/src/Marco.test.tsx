import 'fake-indexeddb/auto'

import { MantineProvider } from '@mantine/core'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { obtenerToken } from './api/sesion'
import type { RegistroResponse } from './entrenamientos/tipos'
import { Marco } from './Marco'
import {
  borrarCopiaLocal,
  cerrarBaseLocal,
  eliminarRegistroPendiente,
  guardarRegistroPendiente,
  leerRegistrosPendientes,
} from './offline/copiaLocal'
import { invalidarSincronizacion } from './offline/sincronizar'
import { ProveedorSesion } from './sesion/ProveedorSesion'
import { RequiereSesion } from './sesion/RequiereSesion'
import { apiFalsa, jwt, sesionCon } from './test/apiFalsa'

function registroBasePrueba(parcial: Partial<RegistroResponse> = {}): RegistroResponse {
  return {
    entrenamientoId: 7,
    equipoId: 1,
    equipoNombre: 'Sub 18',
    fecha: '2026-12-18',
    hora: '19:00',
    objetivo: 'Defense',
    estado: 'PLANIFICADO',
    notaGeneral: null,
    version: 1,
    creadoEn: '2026-12-01T10:00:00Z',
    actualizadoEn: '2026-12-01T10:00:00Z',
    bloques: [],
    jugadoras: [],
    ...parcial,
  }
}

const matchMediaOriginal = window.matchMedia

function simularAncho(escritorioInicial: boolean) {
  let escritorio = escritorioInicial
  const oyentes = new Set<(evento: MediaQueryListEvent) => void>()

  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: query === '(min-width: 1200px)' ? escritorio : false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: (tipo: string, callback: EventListenerOrEventListenerObject) => {
        if (query === '(min-width: 1200px)' && tipo === 'change' && typeof callback === 'function') {
          oyentes.add(callback as (evento: MediaQueryListEvent) => void)
        }
      },
      removeEventListener: (tipo: string, callback: EventListenerOrEventListenerObject) => {
        if (query === '(min-width: 1200px)' && tipo === 'change' && typeof callback === 'function') {
          oyentes.delete(callback as (evento: MediaQueryListEvent) => void)
        }
      },
      dispatchEvent: () => false,
    }),
  })

  return (nuevoEscritorio: boolean) => {
    escritorio = nuevoEscritorio
    const evento = { matches: escritorio, media: '(min-width: 1200px)' } as MediaQueryListEvent
    act(() => {
      for (const oyente of oyentes) oyente(evento)
    })
  }
}

beforeEach(async () => {
  invalidarSincronizacion()
  await borrarCopiaLocal()
})

afterEach(async () => {
  Object.defineProperty(window, 'matchMedia', { writable: true, value: matchMediaOriginal })
  invalidarSincronizacion()
  await borrarCopiaLocal()
  await cerrarBaseLocal()
})

function montar(inicial = '/') {
  const router = createMemoryRouter(
    [
      {
        element: <ProveedorSesion />,
        children: [
          { path: '/login', element: <p>Pantalla de login</p> },
          {
            element: <RequiereSesion />,
            children: [
              {
                element: <Marco />,
                children: [
                  { path: '/', element: <p>Pantalla de inicio</p> },
                  { path: '/calendario', element: <p>Pantalla de calendario</p> },
                  { path: '/ejercicios', element: <p>Pantalla de biblioteca</p> },
                  { path: '/equipos', element: <p>Pantalla de equipos</p> },
                  { path: '/equipos/:id', element: <p>Pantalla de un equipo</p> },
                  { path: '/entrenamientos/:id', element: <p>Pantalla de un entrenamiento</p> },
                  { path: '/entrenamientos/:id/registro', element: <p>Pantalla de registro</p> },
                ],
              },
              { path: '/cambiar-password', element: <p>Pantalla de cambio</p> },
            ],
          },
        ],
      },
    ],
    { initialEntries: [inicial] },
  )
  render(
    <MantineProvider env="test">
      <RouterProvider router={router} />
    </MantineProvider>,
  )
}

describe('Marco', () => {
  it('el menú lateral lleva a Biblioteca y a Inicio, y marca el activo', async () => {
    apiFalsa({ 'POST /api/auth/refresh': sesionCon(jwt()) })
    montar()

    expect(await screen.findByText('Pantalla de inicio')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('data-active', 'true')
    expect(screen.getByRole('link', { name: 'Library' })).not.toHaveAttribute('data-active')

    fireEvent.click(screen.getByRole('link', { name: 'Library' }))
    expect(await screen.findByText('Pantalla de biblioteca')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Library' })).toHaveAttribute('data-active', 'true')
    expect(screen.getByRole('link', { name: 'Home' })).not.toHaveAttribute('data-active')

    fireEvent.click(screen.getByRole('link', { name: 'Home' }))
    expect(await screen.findByText('Pantalla de inicio')).toBeInTheDocument()
  })

  it('el menú lateral lleva a Equipos y lo marca activo', async () => {
    apiFalsa({ 'POST /api/auth/refresh': sesionCon(jwt()) })
    montar('/')
    await screen.findByText('Pantalla de inicio')
    expect(screen.getByRole('link', { name: 'Teams' })).not.toHaveAttribute('data-active')

    fireEvent.click(screen.getByRole('link', { name: 'Teams' }))
    expect(await screen.findByText('Pantalla de equipos')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Teams' })).toHaveAttribute('data-active', 'true')
    expect(screen.getByRole('link', { name: 'Library' })).not.toHaveAttribute('data-active')
  })

  it('el menú lateral lleva a Calendario, lo marca activo y está justo después de Inicio', async () => {
    apiFalsa({ 'POST /api/auth/refresh': sesionCon(jwt()) })
    montar('/')
    await screen.findByText('Pantalla de inicio')
    expect(screen.getByRole('link', { name: 'Calendar' })).not.toHaveAttribute('data-active')
    const nombres = screen.getAllByRole('link').map((l) => l.textContent)
    expect(nombres.indexOf('Calendar')).toBe(nombres.indexOf('Home') + 1)

    fireEvent.click(screen.getByRole('link', { name: 'Calendar' }))
    expect(await screen.findByText('Pantalla de calendario')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Calendar' })).toHaveAttribute('data-active', 'true')
    expect(screen.getByRole('link', { name: 'Home' })).not.toHaveAttribute('data-active')
  })

  it('en /equipos/:id el menú sigue marcando Equipos', async () => {
    apiFalsa({ 'POST /api/auth/refresh': sesionCon(jwt()) })
    montar('/equipos/5')

    expect(await screen.findByText('Pantalla de un equipo')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Teams' })).toHaveAttribute('data-active', 'true')
    expect(screen.getByRole('link', { name: 'Home' })).not.toHaveAttribute('data-active')
  })

  it('en /entrenamientos/:id el menú marca Calendario', async () => {
    apiFalsa({ 'POST /api/auth/refresh': sesionCon(jwt()) })
    montar('/entrenamientos/5')

    expect(await screen.findByText('Pantalla de un entrenamiento')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Calendar' })).toHaveAttribute('data-active', 'true')
    expect(screen.getByRole('link', { name: 'Home' })).not.toHaveAttribute('data-active')
  })

  it('Cambiar contraseña del menú del usuario navega a esa pantalla', async () => {
    apiFalsa({ 'POST /api/auth/refresh': sesionCon(jwt()) })
    montar()
    await screen.findByText('Pantalla de inicio')

    fireEvent.click(screen.getByRole('button', { name: 'User menu' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Change password' }))

    expect(await screen.findByText('Pantalla de cambio')).toBeInTheDocument()
  })

  it('Cerrar sesión del menú del usuario hace el logout', async () => {
    const pedidos = apiFalsa({
      'POST /api/auth/refresh': sesionCon(jwt()),
      'POST /api/auth/logout': new Response(null, { status: 204 }),
    })
    montar()
    await screen.findByText('Pantalla de inicio')

    fireEvent.click(screen.getByRole('button', { name: 'User menu' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Sign out' }))

    expect(await screen.findByText('Pantalla de login')).toBeInTheDocument()
    expect(pedidos.some((p) => p.metodo === 'POST' && p.ruta === '/api/auth/logout')).toBe(true)
    await waitFor(() => expect(obtenerToken()).toBeNull())
  })

  it('muestra "Cambios sin enviar" cuando hay registros pendientes y lo oculta al limpiarlos', async () => {
    apiFalsa({ 'POST /api/auth/refresh': sesionCon(jwt({ sub: '1' })) })
    await guardarRegistroPendiente(1, 7, {
      notaGeneral: 'Pendiente local',
      realizado: false,
      version: 1,
      bloques: [],
      jugadoras: [],
    })
    montar()

    expect(await screen.findByText('Pantalla de inicio')).toBeInTheDocument()
    expect(await screen.findByText('Unsynced changes')).toBeInTheDocument()

    await eliminarRegistroPendiente(7, 1)
    await waitFor(() => expect(screen.queryByText('Unsynced changes')).not.toBeInTheDocument())
  })

  it('al cerrar sesión con cambios sin enviar pide confirmación; cancelar conserva todo y confirmar cierra y borra', async () => {
    const pedidos = apiFalsa({
      'POST /api/auth/refresh': sesionCon(jwt({ sub: '1' })),
      'POST /api/auth/logout': new Response(null, { status: 204 }),
    })
    await guardarRegistroPendiente(1, 7, {
      notaGeneral: 'Sin enviar',
      realizado: true,
      version: 1,
      bloques: [],
      jugadoras: [],
    })
    montar()
    await screen.findByText('Pantalla de inicio')
    expect(await screen.findByText('Unsynced changes')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'User menu' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Sign out' }))

    const modal = await screen.findByRole('dialog', { name: 'Sign out with unsynced changes' })
    expect(modal).toHaveTextContent('will be lost')

    fireEvent.click(within(modal).getByRole('button', { name: 'Cancel' }))
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Sign out with unsynced changes' })).not.toBeInTheDocument(),
    )
    expect(screen.getByText('Pantalla de inicio')).toBeInTheDocument()
    expect(pedidos.some((p) => p.ruta === '/api/auth/logout')).toBe(false)
    expect(await leerRegistrosPendientes(1)).toHaveLength(1)

    fireEvent.click(screen.getByRole('button', { name: 'User menu' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Sign out' }))
    const modalConfirm = await screen.findByRole('dialog', { name: 'Sign out with unsynced changes' })
    fireEvent.click(within(modalConfirm).getByRole('button', { name: 'Sign out anyway' }))

    expect(await screen.findByText('Pantalla de login')).toBeInTheDocument()
    expect(pedidos.some((p) => p.metodo === 'POST' && p.ruta === '/api/auth/logout')).toBe(true)
    expect(await leerRegistrosPendientes(1)).toEqual([])
    await waitFor(() => expect(obtenerToken()).toBeNull())
  })

  it('cuando hay un registro en conflicto muestra un aviso con enlace directo y lo oculta al abrir esa ruta', async () => {
    apiFalsa({ 'POST /api/auth/refresh': sesionCon(jwt({ sub: '1' })) })
    await guardarRegistroPendiente(
      1,
      7,
      {
        notaGeneral: 'Choque',
        realizado: true,
        version: 1,
        bloques: [],
        jugadoras: [],
      },
      { registroBase: registroBasePrueba(), conflicto: true },
    )
    montar()

    expect(await screen.findByText('Pantalla de inicio')).toBeInTheDocument()
    expect(await screen.findByText('Unsynced changes')).toBeInTheDocument()
    const alerta = await screen.findByRole('alert')
    expect(alerta).toHaveTextContent('Another device saved a session log')

    const enlace = within(alerta).getByRole('link', { name: /Sub 18/ })
    expect(enlace).toHaveAttribute('href', '/entrenamientos/7/registro')
    fireEvent.click(enlace)

    expect(await screen.findByText('Pantalla de registro')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
  })

  it('en pantallas menores a 1200 px muestra el menú abajo con íconos, sin hamburguesa y reserva espacio inferior', async () => {
    simularAncho(false)
    apiFalsa({ 'POST /api/auth/refresh': sesionCon(jwt()) })
    montar('/entrenamientos/5')

    expect(await screen.findByText('Pantalla de un entrenamiento')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Open o cerrar el menú' })).not.toBeInTheDocument()

    const pie = screen.getByRole('contentinfo')
    const nav = within(pie).getByRole('navigation', { name: 'Main navigation' })
    const enlaces = within(nav).getAllByRole('link')
    expect(enlaces.map((e) => e.textContent)).toEqual(['Home', 'Calendar', 'Library', 'Teams'])
    for (const enlace of enlaces) {
      expect(enlace.querySelector('svg')).not.toBeNull()
    }

    expect(within(nav).getByRole('link', { name: 'Calendar' })).toHaveAttribute('data-active', 'true')
    expect(within(nav).getByRole('link', { name: 'Calendar' })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('link', { name: 'Home' })).not.toHaveAttribute('data-active')
    expect(within(nav).getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current')

    const shell = pie.closest('[data-offset-footer]')
    expect(shell).toHaveAttribute('data-offset-footer', 'true')

    fireEvent.click(within(nav).getByRole('link', { name: 'Teams' }))
    expect(await screen.findByText('Pantalla de equipos')).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'Teams' })).toHaveAttribute('data-active', 'true')
    expect(within(nav).getByRole('link', { name: 'Calendar' })).not.toHaveAttribute('data-active')
  })

  it('desde 1200 px muestra la barra lateral sin footer ni hamburguesa', async () => {
    simularAncho(true)
    apiFalsa({ 'POST /api/auth/refresh': sesionCon(jwt()) })
    montar('/entrenamientos/5')

    expect(await screen.findByText('Pantalla de un entrenamiento')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Open o cerrar el menú' })).not.toBeInTheDocument()
    expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument()

    const nav = screen.getByRole('navigation', { name: 'Main navigation' })
    expect(nav.closest('footer')).toBeNull()
    expect(nav.closest('[data-offset-footer]')).toBeNull()
    expect(within(nav).getByRole('link', { name: 'Calendar' })).toHaveAttribute('data-active', 'true')
    expect(within(nav).getByRole('link', { name: 'Calendar' })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('link', { name: 'Home' })).not.toHaveAttribute('data-active')

    fireEvent.click(within(nav).getByRole('link', { name: 'Library' }))
    expect(await screen.findByText('Pantalla de biblioteca')).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'Library' })).toHaveAttribute('data-active', 'true')
  })

  it('al cruzar 1200 px cambia entre barra inferior y barra lateral conservando la sección activa', async () => {
    const cambiarAncho = simularAncho(false)
    apiFalsa({ 'POST /api/auth/refresh': sesionCon(jwt()) })
    montar('/equipos/5')

    expect(await screen.findByText('Pantalla de un equipo')).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Teams' })).toHaveAttribute('data-active', 'true')

    cambiarAncho(true)
    expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Main navigation' }).closest('footer')).toBeNull()
    expect(screen.getByRole('link', { name: 'Teams' })).toHaveAttribute('data-active', 'true')

    cambiarAncho(false)
    const pie = screen.getByRole('contentinfo')
    expect(within(pie).getByRole('link', { name: 'Teams' })).toHaveAttribute('data-active', 'true')
  })

  it('permite alternar entre modo claro y modo oscuro desde el encabezado', async () => {
    apiFalsa({ 'POST /api/auth/refresh': sesionCon(jwt()) })
    montar('/')

    expect(await screen.findByText('Pantalla de inicio')).toBeInTheDocument()
    const boton = screen.getByRole('button', { name: 'Switch to dark mode' })
    fireEvent.click(boton)
    expect(document.documentElement.dataset.mantineColorScheme).toBe('dark')
    expect(screen.getByRole('button', { name: 'Switch to light mode' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Switch to light mode' }))
    expect(document.documentElement.dataset.mantineColorScheme).toBe('light')
  })
})
