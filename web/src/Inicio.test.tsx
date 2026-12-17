import { MantineProvider } from '@mantine/core'
import { render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { Inicio } from './Inicio'

afterEach(() => {
  vi.unstubAllGlobals()
})

function mostrar(respuesta: Promise<Response>) {
  vi.stubGlobal('fetch', vi.fn(() => respuesta))
  render(
    <MantineProvider>
      <Inicio />
    </MantineProvider>,
  )
}

test('avisa que el servidor está conectado', async () => {
  mostrar(Promise.resolve(new Response('{"status":"UP"}')))
  expect(await screen.findByText('Servidor conectado')).toBeInTheDocument()
})

test('avisa si el servidor falla', async () => {
  mostrar(Promise.resolve(new Response(null, { status: 503 })))
  expect(await screen.findByText('Sin conexión con el servidor')).toBeInTheDocument()
})

test('avisa si no hay red', async () => {
  mostrar(Promise.reject(new TypeError('sin red')))
  expect(await screen.findByText('Sin conexión con el servidor')).toBeInTheDocument()
})
