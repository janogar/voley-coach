import 'fake-indexeddb/auto'

import { MantineProvider } from '@mantine/core'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { StrictMode, type ReactNode } from 'react'
import { RouterProvider } from 'react-router/dom'
import { createMemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import * as cliente from '../api/cliente'
import { pedir } from '../api/cliente'
import { errorDeTiempoAgotado } from '../api/errores'
import { obtenerToken } from '../api/sesion'
import { hoy, sumarDias } from '../entrenamientos/fechas'
import type { Bloque, EntrenamientoCompleto, EntrenamientoResumen, RegistroResponse } from '../entrenamientos/tipos'
import { Marco } from '../Marco'
import {
  borrarCopiaLocal,
  cerrarBaseLocal,
  guardarCopiaLocal,
  guardarRegistroPendiente,
  leerEntrenamientosLocales,
  leerEstadoCopiaLocal,
  leerRegistroPendiente,
  leerRegistrosPendientes,
  ocultarCopiaLocal,
} from '../offline/copiaLocal'
import { hayLogoutPendiente, limpiarLogoutPendiente, marcarLogoutPendiente } from '../offline/logoutPendiente'
import { invalidarSincronizacion } from '../offline/sincronizar'
import { Login } from '../paginas/Login'
import { ModoCancha } from '../paginas/ModoCancha'
import { Registro } from '../paginas/Registro'
import { apiFalsa, json, jwt, NO_AUTORIZADO, problema, sesionCon } from '../test/apiFalsa'
import { ProveedorSesion } from './ProveedorSesion'
import { RequiereSesion } from './RequiereSesion'

vi.mock('react-konva', () => ({
  Stage: ({ children }: { children?: ReactNode }) => <div data-testid="konva-stage">{children}</div>,
  Layer: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Group: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Rect: () => <div />,
  Circle: () => <div />,
  Arrow: () => <div />,
  Line: () => <div />,
  Text: ({ text }: { text?: string }) => <span>{text}</span>,
}))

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

function completoPrueba(r: EntrenamientoResumen, bloques: Bloque[] = []): EntrenamientoCompleto {
  return { ...r, bloques }
}

function registroPrueba(r: EntrenamientoResumen, parcial: Partial<RegistroResponse> = {}): RegistroResponse {
  return {
    entrenamientoId: r.id,
    equipoId: r.equipoId,
    equipoNombre: r.equipoNombre,
    fecha: r.fecha,
    hora: r.hora,
    objetivo: r.objetivo,
    estado: r.estado,
    notaGeneral: null,
    version: 1,
    creadoEn: r.creadoEn,
    actualizadoEn: r.actualizadoEn,
    bloques: [],
    jugadoras: [],
    ...parcial,
  }
}

function bloqueLibrePrueba(id: number, titulo: string): Bloque {
  return {
    id,
    tipo: 'LIBRE',
    titulo,
    duracionMinutos: 15,
    notas: 'Notas de prueba',
    ejercicioId: null,
    ejercicio: null,
    asignaciones: [],
  }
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
            children: [
              ...privadas,
              { path: '/calendario', element: <p>Página calendario</p> },
              { path: '/ejercicios', element: <p>Página biblioteca</p> },
              { path: '/ejercicios/:id', element: <p>Página editor</p> },
              { path: '/equipos', element: <p>Página equipos</p> },
              { path: '/equipos/:id', element: <p>Página equipo</p> },
              { path: '/entrenamientos/:id', element: <p>Página entrenamiento</p> },
              { path: '/entrenamientos/:id/cancha', element: <ModoCancha /> },
              { path: '/entrenamientos/:id/registro', element: <Registro /> },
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
      <MantineProvider env="test">
        <RouterProvider router={router} />
      </MantineProvider>
    </StrictMode>,
  )
  return router
}

/** jsdom no trae service workers: `ready` se resuelve cuando hay uno activo y, si el registro falla, nunca. */
function simularServiceWorker(ready: Promise<unknown>) {
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { ready } })
}

beforeEach(async () => {
  simularServiceWorker(Promise.resolve({}))
  localStorage.clear()
  limpiarLogoutPendiente()
  invalidarSincronizacion()
  await borrarCopiaLocal()
})

afterEach(async () => {
  Reflect.deleteProperty(navigator, 'serviceWorker')
  vi.restoreAllMocks()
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
      'GET /api/entrenamientos/10/registro': json(registroPrueba(e1)),
    })

    montar('/', true)

    expect(await screen.findByText('Página privada')).toBeInTheDocument()
    expect(await screen.findByRole('status')).toHaveTextContent('Listo para usar sin internet')
    expect((await leerEntrenamientosLocales(1)).map((e) => e.id)).toEqual([10])
  })

  it('con los entrenamientos descargados, el aviso espera a que el service worker esté activo', async () => {
    let activar = () => {}
    simularServiceWorker(new Promise<void>((resolver) => (activar = resolver)))
    const e1 = resumenPrueba({ id: 10 })
    apiFalsa({
      'POST /api/auth/refresh': sesionCon(jwt({ sub: '1' })),
      [RUTA_VENTANA()]: json([e1]),
      'GET /api/entrenamientos/10': json(completoPrueba(e1)),
      'GET /api/entrenamientos/10/registro': json(registroPrueba(e1)),
    })

    montar('/', true)
    await waitFor(async () => expect(await leerEntrenamientosLocales(1)).toHaveLength(1))
    await act(() => new Promise((r) => setTimeout(r, 20)))
    expect(screen.queryByText('Listo para usar sin internet')).not.toBeInTheDocument()

    await act(async () => activar())
    expect(await screen.findByText('Listo para usar sin internet')).toBeInTheDocument()
  })

  it('si el navegador no tiene service workers, descarga los entrenamientos pero no muestra el aviso', async () => {
    Reflect.deleteProperty(navigator, 'serviceWorker')
    const e1 = resumenPrueba({ id: 10 })
    apiFalsa({
      'POST /api/auth/refresh': sesionCon(jwt({ sub: '1' })),
      [RUTA_VENTANA()]: json([e1]),
      'GET /api/entrenamientos/10': json(completoPrueba(e1)),
      'GET /api/entrenamientos/10/registro': json(registroPrueba(e1)),
    })

    montar('/', true)
    await waitFor(async () => expect(await leerEntrenamientosLocales(1)).toHaveLength(1))
    await act(() => new Promise((r) => setTimeout(r, 20)))
    expect(screen.getByText('Página privada')).toBeInTheDocument()
    expect(screen.queryByText('Listo para usar sin internet')).not.toBeInTheDocument()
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
      'GET /api/entrenamientos/10/registro': json(registroPrueba(e1)),
      'GET /api/entrenamientos/11': json(completoPrueba(e2)),
      'GET /api/entrenamientos/11/registro': json(registroPrueba(e2)),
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
      'GET /api/entrenamientos/10/registro': json(registroPrueba(e1)),
      'POST /api/auth/logout': () =>
        redCaida ? new TypeError('sin red') : new Response(null, { status: 204 }),
    })

    const router = montar('/', true)
    await screen.findByText('Listo para usar sin internet')
    await guardarRegistroPendiente(1, 10, {
      notaGeneral: 'Sin enviar',
      realizado: true,
      version: 1,
      bloques: [],
      jugadoras: [],
    })

    fireEvent.click(screen.getByRole('button', { name: 'Menú del usuario' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Cerrar sesión' }))

    const modal = await screen.findByRole('dialog', { name: 'Cerrar sesión con cambios sin enviar' })
    expect(modal).toHaveTextContent('se van a perder')
    fireEvent.click(within(modal).getByRole('button', { name: 'Cancelar' }))
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Cerrar sesión con cambios sin enviar' })).not.toBeInTheDocument(),
    )
    expect(await leerRegistrosPendientes(1)).toHaveLength(1)

    fireEvent.click(screen.getByRole('button', { name: 'Menú del usuario' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Cerrar sesión' }))
    const modalConfirm = await screen.findByRole('dialog', { name: 'Cerrar sesión con cambios sin enviar' })
    fireEvent.click(within(modalConfirm).getByRole('button', { name: 'Cerrar sesión igual' }))

    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
    expect(await leerEstadoCopiaLocal()).toBeNull()
    expect(await leerEntrenamientosLocales()).toEqual([])
    expect(await leerRegistrosPendientes()).toEqual([])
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
      'GET /api/entrenamientos/10/registro': json(registroPrueba(e1)),
      'POST /api/auth/login': sesionCon(jwt({ sub: '2' })),
    })

    montar('/', true)
    await screen.findByText('Listo para usar sin internet')
    await guardarRegistroPendiente(1, 10, {
      notaGeneral: 'De usuario 1',
      realizado: true,
      version: 1,
      bloques: [],
      jugadoras: [],
    })

    fireEvent.click(screen.getByRole('button', { name: 'Pedir datos' }))
    expect(await screen.findByText('Tu sesión terminó, volvé a entrar')).toBeInTheDocument()
    await waitFor(async () => expect(await leerEstadoCopiaLocal(1)).toBeNull())
    expect(await leerEntrenamientosLocales(1)).toEqual([])
    expect(await leerRegistrosPendientes(1)).toEqual([])

    // Entra otro usuario (id 2): la copia y pendientes del usuario 1 se borran.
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
    expect(await leerRegistrosPendientes()).toEqual([])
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

  it('sin red con copia local visible entra sin contraseña a los entrenamientos descargados y permite abrir modo cancha sin pedidos extra', async () => {
    const e1 = resumenPrueba({ id: 10, equipoNombre: 'Sub 16', fecha: hoy(), hora: '19:00', objetivo: 'Defensa' })
    const e2 = resumenPrueba({ id: 11, equipoNombre: 'Primera', fecha: hoy(), hora: '17:00', objetivo: 'Saque' })
    await guardarCopiaLocal(1, [
      completoPrueba(e1, [bloqueLibrePrueba(1, 'Charla final')]),
      completoPrueba(e2, [bloqueLibrePrueba(2, 'Entrada en calor')]),
    ])
    const pedidos = apiFalsa({ 'POST /api/auth/refresh': new TypeError('sin red') })

    const router = montar('/')

    expect(await screen.findByRole('heading', { name: 'Entrenamientos descargados' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Sin conexión')
    expect(screen.getByText('Estás sin conexión')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Entrar' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument()

    // Ordenados por fecha y hora: Primera (17:00) antes que Sub 16 (19:00).
    const botonesCancha = await screen.findAllByRole('link', { name: 'Abrir en la cancha' })
    expect(botonesCancha).toHaveLength(2)
    expect(botonesCancha[0]).toHaveAttribute('href', '/entrenamientos/11/cancha')
    expect(botonesCancha[1]).toHaveAttribute('href', '/entrenamientos/10/cancha')

    // Abre el modo cancha desde la copia sin hacer pedidos a la red.
    fireEvent.click(botonesCancha[0])
    expect(await screen.findByRole('heading', { name: 'Entrada en calor' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/entrenamientos/11/cancha')
    expect(pedidos.map((p) => p.ruta)).toEqual(['/api/auth/refresh'])
  })

  it('por tiempo límite (status 0) con copia local visible también entra en modo sin conexión', async () => {
    const e1 = resumenPrueba({ id: 10, equipoNombre: 'Sub 18' })
    await guardarCopiaLocal(1, [completoPrueba(e1)])
    vi.spyOn(cliente, 'renovar').mockRejectedValueOnce(errorDeTiempoAgotado())

    montar('/')

    expect(await screen.findByRole('heading', { name: 'Entrenamientos descargados' })).toBeInTheDocument()
    expect(await screen.findByText('Sub 18')).toBeInTheDocument()
  })

  it('sin red con copia oculta tras vencimiento o con 503 no entra en modo sin conexión ni muestra datos', async () => {
    const e1 = resumenPrueba({ id: 10, equipoNombre: 'Sub 16 Secreto' })
    await guardarCopiaLocal(1, [completoPrueba(e1)])
    await ocultarCopiaLocal()
    apiFalsa({ 'POST /api/auth/refresh': new TypeError('sin red') })

    montar('/')

    expect(await screen.findByText('No se pudo conectar con el servidor')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
    expect(screen.queryByText('Sub 16 Secreto')).not.toBeInTheDocument()
    expect(screen.queryByText('Entrenamientos descargados')).not.toBeInTheDocument()
  })

  it('con error 503 del servidor aunque haya copia local visible no entra en modo sin conexión', async () => {
    const e1 = resumenPrueba({ id: 10, equipoNombre: 'Sub 16' })
    await guardarCopiaLocal(1, [completoPrueba(e1)])
    apiFalsa({
      'POST /api/auth/refresh': problema(503, 'Service Unavailable', 'Servidor en mantenimiento'),
    })

    montar('/')

    expect(await screen.findByText('Servidor en mantenimiento')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
    expect(screen.queryByText('Entrenamientos descargados')).not.toBeInTheDocument()
  })

  it.each(['/calendario', '/ejercicios', '/ejercicios/1', '/equipos', '/equipos/1', '/entrenamientos/10', '/cambiar-password'])(
    'en modo sin conexión la ruta %s redirige a la vista de entrenamientos descargados',
    async (ruta) => {
      const e1 = resumenPrueba({ id: 10, equipoNombre: 'Sub 16' })
      await guardarCopiaLocal(1, [completoPrueba(e1)])
      apiFalsa({ 'POST /api/auth/refresh': new TypeError('sin red') })

      const router = montar(ruta)

      expect(await screen.findByRole('heading', { name: 'Entrenamientos descargados' })).toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/')
      expect(screen.queryByText(/Página /)).not.toBeInTheDocument()
      expect(screen.queryByText('Pantalla de cambio')).not.toBeInTheDocument()
      expect(screen.queryByRole('link', { name: /Biblioteca|Equipos|Calendario/ })).not.toBeInTheDocument()
    },
  )

  it('cerrar sesión desde modo sin conexión borra la copia local, marca logout pendiente y lo completa al volver la red', async () => {
    const e1 = resumenPrueba({ id: 10, equipoNombre: 'Sub 16' })
    await guardarCopiaLocal(1, [completoPrueba(e1)])
    let redCaida = true
    const pedidos = apiFalsa({
      'POST /api/auth/refresh': new TypeError('sin red'),
      'POST /api/auth/logout': () =>
        redCaida ? new TypeError('sin red') : new Response(null, { status: 204 }),
    })

    const router = montar('/')
    await screen.findByRole('heading', { name: 'Entrenamientos descargados' })

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }))

    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
    expect(await leerEstadoCopiaLocal()).toBeNull()
    expect(await leerEntrenamientosLocales()).toEqual([])
    expect(hayLogoutPendiente()).toBe(true)

    redCaida = false
    window.dispatchEvent(new Event('online'))

    await waitFor(() => expect(hayLogoutPendiente()).toBe(false))
    expect(pedidos.filter((p) => p.ruta === '/api/auth/logout')).toHaveLength(2)
  })

  it('en modo sin conexión reintenta manualmente y vuelve al modo normal al recuperar la red', async () => {
    const e1 = resumenPrueba({ id: 10, equipoNombre: 'Sub 16' })
    await guardarCopiaLocal(1, [completoPrueba(e1)])
    let redCaida = true
    apiFalsa({
      'POST /api/auth/refresh': () => (redCaida ? new TypeError('sin red') : sesionCon(jwt({ sub: '1' }))),
      [RUTA_VENTANA()]: json([e1]),
      'GET /api/entrenamientos/10': json(completoPrueba(e1)),
      'GET /api/entrenamientos/10/registro': json(registroPrueba(e1)),
    })

    montar('/', true)
    await screen.findByRole('heading', { name: 'Entrenamientos descargados' })

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar conexión' }))
    expect(await screen.findByText('No se pudo conectar con el servidor')).toBeInTheDocument()

    redCaida = false
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar conexión' }))
    expect(await screen.findByText('Página privada')).toBeInTheDocument()
    expect(await screen.findByText('Listo para usar sin internet')).toBeInTheDocument()
  })

  it('en modo sin conexión recupera la sesión automáticamente con el evento online y ante 401 oculta la copia y va al login', async () => {
    const e1 = resumenPrueba({ id: 10, equipoNombre: 'Sub 16' })
    await guardarCopiaLocal(1, [completoPrueba(e1)])
    let respuesta: 'red' | '401' = 'red'
    apiFalsa({
      'POST /api/auth/refresh': () => (respuesta === 'red' ? new TypeError('sin red') : NO_AUTORIZADO),
    })

    const router = montar('/')
    await screen.findByRole('heading', { name: 'Entrenamientos descargados' })

    respuesta = '401'
    window.dispatchEvent(new Event('online'))

    expect(await screen.findByText('Tu sesión terminó, volvé a entrar')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
    await waitFor(async () => expect(await leerEstadoCopiaLocal(1)).toBeNull())
  })

  it('en modo sin conexión vuelve al modo normal automáticamente al dispararse online con renovación exitosa', async () => {
    const e1 = resumenPrueba({ id: 10, equipoNombre: 'Sub 16' })
    await guardarCopiaLocal(1, [completoPrueba(e1)])
    let redCaida = true
    apiFalsa({
      'POST /api/auth/refresh': () => (redCaida ? new TypeError('sin red') : sesionCon(jwt({ sub: '1' }))),
      [RUTA_VENTANA()]: json([e1]),
      'GET /api/entrenamientos/10': json(completoPrueba(e1)),
      'GET /api/entrenamientos/10/registro': json(registroPrueba(e1)),
    })

    montar('/', true)
    await screen.findByRole('heading', { name: 'Entrenamientos descargados' })

    redCaida = false
    window.dispatchEvent(new Event('online'))

    expect(await screen.findByText('Página privada')).toBeInTheDocument()
  })

  it('en modo sin conexión permite abrir /entrenamientos/:id/registro y envía los cambios pendientes al recuperar la red', async () => {
    const e1 = resumenPrueba({ id: 10, equipoNombre: 'Sub 16', fecha: hoy(), hora: '19:00' })
    await guardarCopiaLocal(1, [completoPrueba(e1)], { registros: [registroPrueba(e1)] })
    let redCaida = true
    const pedidos = apiFalsa({
      'POST /api/auth/refresh': () => (redCaida ? new TypeError('sin red') : sesionCon(jwt({ sub: '1' }))),
      'PUT /api/entrenamientos/10/registro': (p) => {
        const cuerpo = p.cuerpo as { notaGeneral: string | null; realizado: boolean }
        return json(
          registroPrueba(e1, {
            estado: cuerpo.realizado ? 'REALIZADO' : 'PLANIFICADO',
            notaGeneral: cuerpo.notaGeneral,
            version: 2,
          }),
        )
      },
      [RUTA_VENTANA()]: json([e1]),
      'GET /api/entrenamientos/10': json(completoPrueba(e1)),
      'GET /api/entrenamientos/10/registro': json(registroPrueba(e1, { version: 2, notaGeneral: 'Tomada offline' })),
    })

    const router = montar('/entrenamientos/10/registro')
    expect(await screen.findByRole('heading', { level: 1, name: 'Registro — Sub 16' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/entrenamientos/10/registro')

    fireEvent.change(screen.getByLabelText('Nota general'), { target: { value: 'Tomada offline' } })
    expect(await screen.findByRole('status')).toHaveTextContent('Guardado en este dispositivo')
    await waitFor(async () => expect((await leerRegistroPendiente(10, 1))?.cuerpo.notaGeneral).toBe('Tomada offline'))

    redCaida = false
    window.dispatchEvent(new Event('online'))

    await waitFor(() => expect(pedidos.some((p) => p.metodo === 'PUT' && p.ruta === '/api/entrenamientos/10/registro')).toBe(true))
    await waitFor(async () => expect(await leerRegistroPendiente(10, 1)).toBeNull())
    expect(await screen.findByRole('status')).toHaveTextContent('Guardado')
  })

  it('al reconectar y recibir 409 en segundo plano muestra "Cambios sin enviar" y el enlace al conflicto en Marco', async () => {
    const e1 = resumenPrueba({ id: 10, equipoNombre: 'Sub 16', fecha: hoy(), hora: '19:00' })
    await guardarCopiaLocal(1, [completoPrueba(e1)], { registros: [registroPrueba(e1, { version: 1 })] })
    await guardarRegistroPendiente(
      1,
      10,
      { notaGeneral: 'Offline', realizado: true, version: 1, bloques: [], jugadoras: [] },
      { registroBase: registroPrueba(e1, { version: 1 }) },
    )
    let redCaida = true
    apiFalsa({
      'POST /api/auth/refresh': () => (redCaida ? new TypeError('sin red') : sesionCon(jwt({ sub: '1' }))),
      'PUT /api/entrenamientos/10/registro': problema(409, 'Conflict', 'Choque entre dispositivos'),
      [RUTA_VENTANA()]: json([e1]),
      'GET /api/entrenamientos/10': json(completoPrueba(e1)),
      'GET /api/entrenamientos/10/registro': json(registroPrueba(e1, { version: 3, notaGeneral: 'Otro' })),
    })

    montar('/', true)
    expect(await screen.findByRole('heading', { name: 'Entrenamientos descargados' })).toBeInTheDocument()
    expect(await screen.findByText('Cambios sin enviar')).toBeInTheDocument()

    redCaida = false
    window.dispatchEvent(new Event('online'))

    expect(await screen.findByText('Página privada')).toBeInTheDocument()
    expect(await screen.findByText('Cambios sin enviar')).toBeInTheDocument()
    const alerta = await screen.findByRole('alert')
    expect(alerta).toHaveTextContent('Otro dispositivo guardó un registro')
    expect(within(alerta).getByRole('link', { name: /Sub 16/ })).toHaveAttribute('href', '/entrenamientos/10/registro')
  })
})
