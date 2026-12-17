import { MantineProvider } from '@mantine/core'
import { fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'

import { obtenerToken } from '../api/sesion'
import { apiFalsa, jwt, problema, sesionCon } from '../test/apiFalsa'
import { ProveedorSesion } from '../sesion/ProveedorSesion'
import { RequiereSesion } from '../sesion/RequiereSesion'
import { CambiarPassword } from './CambiarPassword'

function montar() {
  const router = createMemoryRouter(
    [
      {
        element: <ProveedorSesion />,
        children: [
          { path: '/login', element: <p>Pantalla de login</p> },
          {
            element: <RequiereSesion />,
            children: [
              { path: '/', element: <p>Inicio de prueba</p> },
              { path: '/cambiar-password', element: <CambiarPassword /> },
            ],
          },
        ],
      },
    ],
    { initialEntries: ['/cambiar-password'] },
  )
  render(
    <MantineProvider>
      <RouterProvider router={router} />
    </MantineProvider>,
  )
}

function campo(nombre: string) {
  return screen.getByLabelText(new RegExp(`^${nombre}`), { selector: 'input' })
}

function completar(actual: string, nueva: string, repetida: string) {
  fireEvent.change(campo('Contraseña actual'), { target: { value: actual } })
  fireEvent.change(campo('Contraseña nueva'), { target: { value: nueva } })
  fireEvent.change(campo('Repetí la contraseña nueva'), { target: { value: repetida } })
  fireEvent.click(screen.getByRole('button', { name: 'Cambiar contraseña' }))
}

describe('CambiarPassword', () => {
  it('con datos correctos manda el cambio, guarda el token nuevo y va al inicio', async () => {
    const tokenNuevo = jwt({ sub: '7' })
    const pedidos = apiFalsa({
      'POST /api/auth/refresh': sesionCon(jwt({ debeCambiarPassword: true })),
      'POST /api/yo/password': sesionCon(tokenNuevo),
    })
    montar()
    await screen.findByRole('heading', { name: 'Cambiar contraseña' })

    completar('temporal-1', 'clave-nueva-larga', 'clave-nueva-larga')

    expect(await screen.findByText('Inicio de prueba')).toBeInTheDocument()
    expect(obtenerToken()).toBe(tokenNuevo)
    expect(pedidos.find((p) => p.ruta === '/api/yo/password')?.cuerpo).toEqual({
      passwordActual: 'temporal-1',
      passwordNueva: 'clave-nueva-larga',
    })
  })

  it('con la repetición distinta avisa sin llamar a la API', async () => {
    const pedidos = apiFalsa({ 'POST /api/auth/refresh': sesionCon(jwt()) })
    montar()
    await screen.findByRole('heading', { name: 'Cambiar contraseña' })

    completar('actual-larga-1', 'clave-nueva-larga', 'clave-nueva-otra')

    expect(await screen.findByRole('alert')).toHaveTextContent('Las contraseñas nuevas no coinciden')
    expect(pedidos.some((p) => p.ruta === '/api/yo/password')).toBe(false)
  })

  it('con la nueva de menos de 10 caracteres avisa sin llamar a la API', async () => {
    const pedidos = apiFalsa({ 'POST /api/auth/refresh': sesionCon(jwt()) })
    montar()
    await screen.findByRole('heading', { name: 'Cambiar contraseña' })

    completar('actual-larga-1', 'corta', 'corta')

    expect(await screen.findByRole('alert')).toHaveTextContent('al menos 10 caracteres')
    expect(pedidos.some((p) => p.ruta === '/api/yo/password')).toBe(false)
  })

  it('si la API rechaza el cambio, muestra su detalle', async () => {
    apiFalsa({
      'POST /api/auth/refresh': sesionCon(jwt()),
      'POST /api/yo/password': problema(
        400,
        'Bad Request',
        'La contraseña nueva tiene que ser distinta de la actual.',
      ),
    })
    montar()
    await screen.findByRole('heading', { name: 'Cambiar contraseña' })

    completar('misma-clave-larga', 'misma-clave-larga', 'misma-clave-larga')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'La contraseña nueva tiene que ser distinta de la actual.',
    )
  })

  it('con el cambio pendiente explica y ofrece cerrar sesión', async () => {
    const pedidos = apiFalsa({
      'POST /api/auth/refresh': sesionCon(jwt({ debeCambiarPassword: true })),
      'POST /api/auth/logout': new Response(null, { status: 204 }),
    })
    montar()

    expect(await screen.findByText(/tenés que elegir una contraseña nueva/)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Volver al inicio' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }))

    expect(await screen.findByText('Pantalla de login')).toBeInTheDocument()
    expect(pedidos.some((p) => p.ruta === '/api/auth/logout')).toBe(true)
    expect(obtenerToken()).toBeNull()
  })

  it('sin el cambio pendiente ofrece volver al inicio y no cerrar sesión', async () => {
    apiFalsa({ 'POST /api/auth/refresh': sesionCon(jwt()) })
    montar()

    expect(await screen.findByRole('link', { name: 'Volver al inicio' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cerrar sesión' })).not.toBeInTheDocument()
    expect(screen.queryByText(/tenés que elegir/)).not.toBeInTheDocument()
  })
})
