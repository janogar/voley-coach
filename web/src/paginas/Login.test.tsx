import { MantineProvider } from '@mantine/core'
import { fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { expect, it } from 'vitest'

import { obtenerToken } from '../api/sesion'
import { apiFalsa, jwt, NO_AUTORIZADO, problema, sesionCon } from '../test/apiFalsa'
import { ProveedorSesion } from '../sesion/ProveedorSesion'
import { RequiereSesion } from '../sesion/RequiereSesion'
import { Login } from './Login'

function montar(inicial: string) {
  const router = createMemoryRouter(
    [
      {
        element: <ProveedorSesion />,
        children: [
          { path: '/login', element: <Login /> },
          {
            element: <RequiereSesion />,
            children: [
              { path: '/', element: <p>Inicio de prueba</p> },
              { path: '/pedida', element: <p>Página pedida</p> },
            ],
          },
        ],
      },
    ],
    { initialEntries: [inicial] },
  )
  render(
    <MantineProvider>
      <RouterProvider router={router} />
    </MantineProvider>,
  )
}

function completar(email: string, password: string) {
  fireEvent.change(screen.getByLabelText(/^Email/), { target: { value: email } })
  fireEvent.change(screen.getByLabelText(/^Password/, { selector: 'input' }), { target: { value: password } })
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
}

it('con datos correctos entra y vuelve a la página que se había pedido', async () => {
  const token = jwt()
  const pedidos = apiFalsa({
    'POST /api/auth/refresh': NO_AUTORIZADO,
    'POST /api/auth/login': sesionCon(token),
  })
  montar('/pedida?x=1')
  await screen.findByRole('button', { name: 'Sign in' })

  completar('ana@ejemplo.com', 'clave-larga-1')

  expect(await screen.findByText('Página pedida')).toBeInTheDocument()
  expect(obtenerToken()).toBe(token)
  expect(pedidos.find((p) => p.ruta === '/api/auth/login')?.cuerpo).toEqual({
    email: 'ana@ejemplo.com',
    password: 'clave-larga-1',
  })
})

it('con datos incorrectos muestra el detalle de la API y permite reintentar', async () => {
  let intentos = 0
  apiFalsa({
    'POST /api/auth/refresh': NO_AUTORIZADO,
    'POST /api/auth/login': () =>
      ++intentos === 1
        ? problema(401, 'Unauthorized', 'Email o contraseña incorrectos')
        : sesionCon(jwt()),
  })
  montar('/')
  await screen.findByRole('button', { name: 'Sign in' })

  completar('ana@ejemplo.com', 'incorrecta-1')

  expect(await screen.findByRole('alert')).toHaveTextContent('Email o contraseña incorrectos')
  expect(obtenerToken()).toBeNull()

  completar('ana@ejemplo.com', 'clave-larga-1')

  expect(await screen.findByText('Inicio de prueba')).toBeInTheDocument()
  expect(intentos).toBe(2)
})
