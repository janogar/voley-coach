import 'fake-indexeddb/auto'

import { MantineProvider } from '@mantine/core'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { StrictMode } from 'react'
import { RouterProvider } from 'react-router/dom'
import { createMemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { pedir } from '../api/cliente'
import { obtenerToken } from '../api/sesion'
import { hoy, sumarDias } from '../entrenamientos/fechas'
import type { EntrenamientoCompleto, EntrenamientoResumen } from '../entrenamientos/tipos'
import { Marco } from '../Marco'
import {
  borrarCopiaLocal,
  cerrarBaseLocal,
  guardarCopiaLocal,
  leerEntrenamientosLocales,
  leerEstadoCopiaLocal,
} from '../offline/copiaLocal'
import { hayLogoutPendiente, limpiarLogoutPendiente, marcarLogoutPendiente } from '../offline/logoutPendiente'
import { invalidarSincronizacion } from '../offline/sincronizar'
import { Login } from '../paginas/Login'
import { apiFalsa, json, jwt, NO_AUTORIZADO, problema, sesionCon } from '../test/apiFalsa'
import { ProveedorSesion } from './ProveedorSesion'
import { RequiereSesion } from './RequiereSesion'

const RUTA_VENTANA = () => `GET /api/entrenamientos?desde=${hoy()}&hasta=${sumarDias(hoy(), 14)}`

function resumenPrueba(parcial: Partial<EntrenamientoResumen> & { id: number }): EntrenamientoResumen {
  return {
    equipoId: 1,
    equipoNombre: 'Sub 16',
    fecha: hoy(),
    hora: '18:00',
    objetivo: 'Saque',
    estado: 'PLANIFICADO',
    version: 1,
    creadoEn: '2026-12-01T10:00:00Z',
    actualizadoEn: '2026-12-01T10:00:00Z',
    ...parcial,
  }
}

function completoPrueba(r: EntrenamientoResumen): EntrenamientoCompleto {
  return { ...r, bloques: [] }
}

function Privada() {
  return (
    <>
      <p>Página privada</p>
      <button onClick={() => pedir('/api/yo').catch(() => {})}>Pedir datos</button>
    </>
  )
}

function montar(inicial = '/', conMarco = false) {
  const privadas = conMarco
    ? [{ element: <Marco />, children: [{ path: '/', element: <Privada /> }] }]
    : [{ path: '/', element: <Privada /> }]

  const router = createMemoryRouter(
    [
      {
        element: <ProveedorSesion />,
        children: [
          { path: '/login', element: <Login /> },
          {
            element: <RequiereSesion />,
            children: [...privadas, { path: '/cambiar-password', element: <p>Pantalla de cambio</p> }],
          },
        ],
      },
    ],
    { initialEntries: [inicial] },
  )
  render(
    <StrictMode>
      <MantineProvider env="test">
        <RouterProvider router={router} />
      </MantineProvider>
    </StrictMode>,
  )
  return router
}

beforeEach(async () => {
  localStorage.clear()
  limpiarLogoutPendiente()
  invalidarSincronizacion()
  await borrarCopiaLocal()
})

afterEach(async () => {
  localStorage.clear()
  limpiarLogoutPendiente()
  invalidarSincronizacion()
  await borrarCopiaLocal()
  await cerrarBaseLocal()
})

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

  it('al abrir con sesión y red descarga los próximos entrenamientos y muestra "Listo para usar sin internet"', async () => {
    const e1 = resumenPrueba({ id: 10, equipoId: 1, equipoNombre: 'Sub 16' })
    apiFalsa({
      'POST /api/auth/refresh': sesionCon(jwt({ sub: '1' })),
      [RUTA_VENTANA()]: json([e1]),
      'GET /api/entrenamientos/10': json(completoPrueba(e1)),
    })

    montar('/', true)

    expect(await screen.findByText('Página privada')).toBeInTheDocument()
    expect(await screen.findByRole('status')).toHaveTextContent('Listo para usar sin internet')
    expect((await leerEntrenamientosLocales(1)).map((e) => e.id)).toEqual([10])
  })

  it('actualiza la copia al volver a la app (visibilitychange/focus) y al recuperar la red (online)', async () => {
    const e1 = resumenPrueba({ id: 10 })
    const e2 = resumenPrueba({ id: 11 })
    let versionLista = 0
    const pedidos = apiFalsa({
      'POST /api/auth/refresh': sesionCon(jwt({ sub: '1' })),
      [RUTA_VENTANA()]: () => {
        versionLista++
        return json(versionLista === 1 ? [e1] : [e2])
      },
      'GET /api/entrenamientos/10': json(completoPrueba(e1)),
      'GET /api/entrenamientos/11': json(completoPrueba(e2)),
    })

    montar('/', true)
    await screen.findByText('Listo para usar sin internet')
    expect((await leerEntrenamientosLocales(1)).map((e) => e.id)).toEqual([10])

    // visibilitychange a hidden no dispara descarga.
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' })
    document.dispatchEvent(new Event('visibilitychange'))
    await new Promise((r) => setTimeout(r, 10))
    expect(pedidos.filter((p) => p.ruta.startsWith('/api/entrenamientos?'))).toHaveLength(1)

    // visibilitychange a visible + focus juntos disparan una sola descarga (sin solaparse).
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' })
    document.dispatchEvent(new Event('visibilitychange'))
    window.dispatchEvent(new Event('focus'))
    await waitFor(async () => expect((await leerEntrenamientosLocales(1)).map((e) => e.id)).toEqual([11]))
    expect(pedidos.filter((p) => p.ruta.startsWith('/api/entrenamientos?'))).toHaveLength(2)

    // online también actualiza.
    window.dispatchEvent(new Event('online'))
    await waitFor(() =>
      expect(pedidos.filter((p) => p.ruta.startsWith('/api/entrenamientos?'))).toHaveLength(3),
    )
  })

  it('al cerrar sesión sin red borra la copia local, registra logout pendiente y lo completa al volver la red', async () => {
    const e1 = resumenPrueba({ id: 10 })
    let redCaida = true
    const pedidos = apiFalsa({
      'POST /api/auth/refresh': sesionCon(jwt({ sub: '1' })),
      [RUTA_VENTANA()]: json([e1]),
      'GET /api/entrenamientos/10': json(completoPrueba(e1)),
      'POST /api/auth/logout': () =>
        redCaida ? new TypeError('sin red') : new Response(null, { status: 204 }),
    })

    const router = montar('/', true)
    await screen.findByText('Listo para usar sin internet')

    fireEvent.click(screen.getByRole('button', { name: 'Menú del usuario' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Cerrar sesión' }))

    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
    expect(await leerEstadoCopiaLocal()).toBeNull()
    expect(await leerEntrenamientosLocales()).toEqual([])
    expect(hayLogoutPendiente()).toBe(true)

    redCaida = false
    window.dispatchEvent(new Event('online'))

    await waitFor(() => expect(hayLogoutPendiente()).toBe(false))
    expect(pedidos.filter((p) => p.ruta === '/api/auth/logout')).toHaveLength(2)
    expect(obtenerToken()).toBeNull()
  })

  it('al recargar con un logout pendiente llama a logout antes que renovar, no reabre la sesión y va al login', async () => {
    await guardarCopiaLocal(1, [completoPrueba(resumenPrueba({ id: 10 }))])
    marcarLogoutPendiente()
    const pedidos = apiFalsa({
      'POST /api/auth/logout': new Response(null, { status: 204 }),
      'POST /api/auth/refresh': sesionCon(jwt({ sub: '1' })),
    })

    const router = montar('/')

    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
    expect(pedidos.map((p) => p.ruta)).toEqual(['/api/auth/logout'])
    expect(hayLogoutPendiente()).toBe(false)
    expect(await leerEstadoCopiaLocal()).toBeNull()
  })

  it('si al recargar con logout pendiente la red sigue caída, mantiene el pendiente y no llama a renovar', async () => {
    await guardarCopiaLocal(1, [completoPrueba(resumenPrueba({ id: 10 }))])
    marcarLogoutPendiente()
    const pedidos = apiFalsa({
      'POST /api/auth/logout': new TypeError('sin red'),
      'POST /api/auth/refresh': sesionCon(jwt({ sub: '1' })),
    })

    const router = montar('/')

    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
    expect(pedidos.map((p) => p.ruta)).toEqual(['/api/auth/logout'])
    expect(hayLogoutPendiente()).toBe(true)
    expect(await leerEstadoCopiaLocal()).toBeNull()
  })

  it('cuando la sesión vence sola la copia queda oculta hasta que entra el mismo usuario, y se borra si entra otro', async () => {
    const e1 = resumenPrueba({ id: 10 })
    let llamadasRefresh = 0
    apiFalsa({
      'POST /api/auth/refresh': () => (++llamadasRefresh === 1 ? sesionCon(jwt({ sub: '1' })) : NO_AUTORIZADO),
      'GET /api/yo': NO_AUTORIZADO,
      [RUTA_VENTANA()]: json([e1]),
      'GET /api/entrenamientos/10': json(completoPrueba(e1)),
      'POST /api/auth/login': sesionCon(jwt({ sub: '2' })),
    })

    montar('/', true)
    await screen.findByText('Listo para usar sin internet')

    fireEvent.click(screen.getByRole('button', { name: 'Pedir datos' }))
    expect(await screen.findByText('Tu sesión terminó, volvé a entrar')).toBeInTheDocument()
    await waitFor(async () => expect(await leerEstadoCopiaLocal(1)).toBeNull())
    expect(await leerEntrenamientosLocales(1)).toEqual([])

    // Entra otro usuario (id 2): la copia del usuario 1 se borra.
    apiFalsa({
      'POST /api/auth/login': sesionCon(jwt({ sub: '2' })),
      [RUTA_VENTANA()]: json([]),
    })
    fireEvent.change(screen.getByLabelText(/^Email/), { target: { value: 'otro@ejemplo.com' } })
    fireEvent.change(screen.getByLabelText(/^Contraseña/, { selector: 'input' }), {
      target: { value: 'clave-larga-1' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))

    await screen.findByText('Página privada')
    await waitFor(async () => expect((await leerEstadoCopiaLocal())?.usuarioId).toBe(2))
    expect(await leerEntrenamientosLocales(1)).toEqual([])
  })

  it('con cambio de contraseña pendiente no descarga entrenamientos, pero sí borra la copia de otro usuario', async () => {
    await guardarCopiaLocal(1, [completoPrueba(resumenPrueba({ id: 10 }))])
    const pedidos = apiFalsa({
      'POST /api/auth/refresh': sesionCon(jwt({ sub: '2', debeCambiarPassword: true })),
    })

    montar('/')

    expect(await screen.findByText('Pantalla de cambio')).toBeInTheDocument()
    await waitFor(async () => expect(await leerEstadoCopiaLocal(1)).toBeNull())
    expect(pedidos.some((p) => p.ruta.startsWith('/api/entrenamientos'))).toBe(false)
  })
})
