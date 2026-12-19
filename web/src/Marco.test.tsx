import { MantineProvider } from '@mantine/core'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'

import { obtenerToken } from './api/sesion'
import { Marco } from './Marco'
import { ProveedorSesion } from './sesion/ProveedorSesion'
import { RequiereSesion } from './sesion/RequiereSesion'
import { apiFalsa, jwt, sesionCon } from './test/apiFalsa'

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
    expect(screen.getByRole('link', { name: 'Inicio' })).toHaveAttribute('data-active', 'true')
    expect(screen.getByRole('link', { name: 'Biblioteca' })).not.toHaveAttribute('data-active')

    fireEvent.click(screen.getByRole('link', { name: 'Biblioteca' }))
    expect(await screen.findByText('Pantalla de biblioteca')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Biblioteca' })).toHaveAttribute('data-active', 'true')
    expect(screen.getByRole('link', { name: 'Inicio' })).not.toHaveAttribute('data-active')

    fireEvent.click(screen.getByRole('link', { name: 'Inicio' }))
    expect(await screen.findByText('Pantalla de inicio')).toBeInTheDocument()
  })

  it('el menú lateral lleva a Equipos y lo marca activo', async () => {
    apiFalsa({ 'POST /api/auth/refresh': sesionCon(jwt()) })
    montar('/')
    await screen.findByText('Pantalla de inicio')
    expect(screen.getByRole('link', { name: 'Equipos' })).not.toHaveAttribute('data-active')

    fireEvent.click(screen.getByRole('link', { name: 'Equipos' }))
    expect(await screen.findByText('Pantalla de equipos')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Equipos' })).toHaveAttribute('data-active', 'true')
    expect(screen.getByRole('link', { name: 'Biblioteca' })).not.toHaveAttribute('data-active')
  })

  it('el menú lateral lleva a Calendario, lo marca activo y está justo después de Inicio', async () => {
    apiFalsa({ 'POST /api/auth/refresh': sesionCon(jwt()) })
    montar('/')
    await screen.findByText('Pantalla de inicio')
    expect(screen.getByRole('link', { name: 'Calendario' })).not.toHaveAttribute('data-active')
    const nombres = screen.getAllByRole('link').map((l) => l.textContent)
    expect(nombres.indexOf('Calendario')).toBe(nombres.indexOf('Inicio') + 1)

    fireEvent.click(screen.getByRole('link', { name: 'Calendario' }))
    expect(await screen.findByText('Pantalla de calendario')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Calendario' })).toHaveAttribute('data-active', 'true')
    expect(screen.getByRole('link', { name: 'Inicio' })).not.toHaveAttribute('data-active')
  })

  it('en /equipos/:id el menú sigue marcando Equipos', async () => {
    apiFalsa({ 'POST /api/auth/refresh': sesionCon(jwt()) })
    montar('/equipos/5')

    expect(await screen.findByText('Pantalla de un equipo')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Equipos' })).toHaveAttribute('data-active', 'true')
    expect(screen.getByRole('link', { name: 'Inicio' })).not.toHaveAttribute('data-active')
  })

  it('en /entrenamientos/:id el menú marca Calendario', async () => {
    apiFalsa({ 'POST /api/auth/refresh': sesionCon(jwt()) })
    montar('/entrenamientos/5')

    expect(await screen.findByText('Pantalla de un entrenamiento')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Calendario' })).toHaveAttribute('data-active', 'true')
    expect(screen.getByRole('link', { name: 'Inicio' })).not.toHaveAttribute('data-active')
  })

  it('Cambiar contraseña del menú del usuario navega a esa pantalla', async () => {
    apiFalsa({ 'POST /api/auth/refresh': sesionCon(jwt()) })
    montar()
    await screen.findByText('Pantalla de inicio')

    fireEvent.click(screen.getByRole('button', { name: 'Menú del usuario' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Cambiar contraseña' }))

    expect(await screen.findByText('Pantalla de cambio')).toBeInTheDocument()
  })

  it('Cerrar sesión del menú del usuario hace el logout', async () => {
    const pedidos = apiFalsa({
      'POST /api/auth/refresh': sesionCon(jwt()),
      'POST /api/auth/logout': new Response(null, { status: 204 }),
    })
    montar()
    await screen.findByText('Pantalla de inicio')

    fireEvent.click(screen.getByRole('button', { name: 'Menú del usuario' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Cerrar sesión' }))

    expect(await screen.findByText('Pantalla de login')).toBeInTheDocument()
    expect(pedidos.some((p) => p.metodo === 'POST' && p.ruta === '/api/auth/logout')).toBe(true)
    await waitFor(() => expect(obtenerToken()).toBeNull())
  })
})
