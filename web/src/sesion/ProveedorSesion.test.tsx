import { MantineProvider } from '@mantine/core'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { StrictMode } from 'react'
import { RouterProvider } from 'react-router/dom'
import { createMemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'

import { pedir } from '../api/cliente'
import { obtenerToken } from '../api/sesion'
import { Login } from '../paginas/Login'
import { apiFalsa, jwt, NO_AUTORIZADO, problema, sesionCon } from '../test/apiFalsa'
import { ProveedorSesion } from './ProveedorSesion'
import { RequiereSesion } from './RequiereSesion'

function Privada() {
  return (
    <>
      <p>Página privada</p>
      <button onClick={() => pedir('/api/yo').catch(() => {})}>Pedir datos</button>
    </>
  )
}

function montar(inicial = '/') {
  const router = createMemoryRouter(
    [
      {
        element: <ProveedorSesion />,
        children: [
          { path: '/login', element: <Login /> },
          {
            element: <RequiereSesion />,
            children: [
              { path: '/', element: <Privada /> },
              { path: '/cambiar-password', element: <p>Pantalla de cambio</p> },
            ],
          },
        ],
      },
    ],
    { initialEntries: [inicial] },
  )
  render(
    <StrictMode>
      <MantineProvider>
        <RouterProvider router={router} />
      </MantineProvider>
    </StrictMode>,
  )
  return router
}

describe('ProveedorSesion', () => {
  it('recupera la sesión al cargar con una sola renovación', async () => {
    const token = jwt()
    const pedidos = apiFalsa({ 'POST /api/auth/refresh': sesionCon(token) })

    montar()

    expect(await screen.findByText('Página privada')).toBeInTheDocument()
    expect(obtenerToken()).toBe(token)
    expect(pedidos.filter((p) => p.ruta === '/api/auth/refresh')).toHaveLength(1)
  })

  it('con un 401 al cargar, va al login', async () => {
    apiFalsa({ 'POST /api/auth/refresh': NO_AUTORIZADO })

    const router = montar()

    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
    expect(screen.queryByText('Tu sesión terminó, volvé a entrar')).not.toBeInTheDocument()
  })

  it('sin red avisa, no va al login y "Reintentar" recupera la sesión', async () => {
    let llamadas = 0
    apiFalsa({
      'POST /api/auth/refresh': () => (++llamadas === 1 ? new TypeError('sin red') : sesionCon(jwt())),
    })

    const router = montar()

    expect(await screen.findByText('No se pudo conectar con el servidor')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Entrar' })).not.toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByText('Página privada')).toBeInTheDocument()
  })

  it('con un 503 al cargar avisa igual que sin red y no va al login', async () => {
    let llamadas = 0
    apiFalsa({
      'POST /api/auth/refresh': () =>
        ++llamadas === 1 ? problema(503, 'Service Unavailable', 'Servidor en mantenimiento') : sesionCon(jwt()),
    })

    const router = montar()

    expect(await screen.findByText('Servidor en mantenimiento')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
    expect(screen.queryByRole('button', { name: 'Entrar' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByText('Página privada')).toBeInTheDocument()
  })

  it('un 401 de la renovación en medio de la sesión lleva al login con el aviso', async () => {
    let llamadas = 0
    apiFalsa({
      'POST /api/auth/refresh': () => (++llamadas === 1 ? sesionCon(jwt()) : NO_AUTORIZADO),
      'GET /api/yo': NO_AUTORIZADO,
    })
    montar()
    fireEvent.click(await screen.findByRole('button', { name: 'Pedir datos' }))

    expect(await screen.findByText('Tu sesión terminó, volvé a entrar')).toBeInTheDocument()
    await waitFor(() => expect(obtenerToken()).toBeNull())
  })

  it('con el cambio de contraseña pendiente, "/" lleva a /cambiar-password', async () => {
    apiFalsa({ 'POST /api/auth/refresh': sesionCon(jwt({ debeCambiarPassword: true })) })

    const router = montar('/')

    expect(await screen.findByText('Pantalla de cambio')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/cambiar-password')
    expect(screen.queryByText('Página privada')).not.toBeInTheDocument()
  })
})
