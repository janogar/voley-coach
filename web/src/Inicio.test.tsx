import { MantineProvider } from '@mantine/core'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'

import { obtenerToken } from './api/sesion'
import { hoy, sumarDias } from './entrenamientos/fechas'
import { Inicio } from './Inicio'
import { Marco } from './Marco'
import { Login } from './paginas/Login'
import { ProveedorSesion } from './sesion/ProveedorSesion'
import { RequiereSesion } from './sesion/RequiereSesion'
import { apiFalsa, jwt, json, NO_AUTORIZADO, problema, sesionCon } from './test/apiFalsa'

const YO = { id: 1, nombre: 'Ana', apellido: null, email: 'ana@ejemplo.com', rol: 'COACH' }
const ENTRENAMIENTOS = `GET /api/entrenamientos?desde=${hoy()}&hasta=${sumarDias(hoy(), 365)}`
const REALIZADOS = `GET /api/entrenamientos?desde=${sumarDias(hoy(), -365)}&hasta=${hoy()}`

const PROXIMO = {
  id: 7,
  equipoId: 1,
  equipoNombre: 'Sub 16',
  fecha: sumarDias(hoy(), 2),
  hora: null,
  objetivo: null,
  estado: 'PLANIFICADO',
  version: 0,
  creadoEn: '2026-01-01T00:00:00Z',
  actualizadoEn: '2026-01-01T00:00:00Z',
}

const PROXIMO_COMPLETO = {
  ...PROXIMO,
  bloques: [
    {
      id: 101,
      tipo: 'EJERCICIO',
      titulo: 'Saque dirigido',
      duracionMinutos: 15,
      notas: null,
      ejercicioId: 10,
      ejercicio: {
        nombre: 'Saque dirigido',
        objetivo: 'SAQUE',
        descripcion: null,
        nivel: 'INICIAL',
        duracionMinutos: 15,
        etiquetas: [],
        cantidadJugadoras: 6,
        materiales: [],
        dibujo: {
          version: 1,
          elementos: [{ id: 'j1', tipo: 'jugadora', puesto: 'armadora' }],
          pasos: [
            { posiciones: { j1: { x: 4.5, y: 12, visible: true } } },
            { posiciones: { j1: { x: 6, y: 10, visible: true, recorrido: 'desplazamiento' } } },
          ],
        },
      },
      asignaciones: [],
    },
    {
      id: 102,
      tipo: 'LIBRE',
      titulo: 'Vuelta a la calma',
      duracionMinutos: 10,
      notas: null,
      ejercicioId: null,
      ejercicio: null,
      asignaciones: [],
    },
  ],
}

const REALIZADO = {
  id: 8,
  equipoId: 2,
  equipoNombre: 'Mayores',
  fecha: sumarDias(hoy(), -1),
  hora: null,
  objetivo: 'Recepción',
  estado: 'REALIZADO',
  version: 0,
  creadoEn: '2026-01-01T00:00:00Z',
  actualizadoEn: '2026-01-01T00:00:00Z',
}

function abrirMenuDelUsuario() {
  fireEvent.click(screen.getByRole('button', { name: 'Menú del usuario' }))
}

function montar() {
  const router = createMemoryRouter(
    [
      {
        element: <ProveedorSesion />,
        children: [
          { path: '/login', element: <Login /> },
          {
            element: <RequiereSesion />,
            children: [
              { element: <Marco />, children: [{ path: '/', element: <Inicio /> }] },
              { path: '/cambiar-password', element: <p>Pantalla de cambio</p> },
            ],
          },
        ],
      },
    ],
    { initialEntries: ['/'] },
  )
  render(
    <MantineProvider env="test">
      <RouterProvider router={router} />
    </MantineProvider>,
  )
}

describe('Inicio', () => {
  it('muestra el nombre del usuario', async () => {
    apiFalsa({
      'POST /api/auth/refresh': sesionCon(jwt()),
      'GET /api/yo': json(YO),
      [ENTRENAMIENTOS]: json([]),
      [REALIZADOS]: json([]),
    })

    montar()

    expect(await screen.findByText('Hola, Ana')).toBeInTheDocument()
    abrirMenuDelUsuario()
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Cambiar contraseña' }))
    expect(await screen.findByText('Pantalla de cambio')).toBeInTheDocument()
  })

  it('si falla muestra el detalle, deja cambiar contraseña y cerrar sesión, y reintenta', async () => {
    let llamadas = 0
    apiFalsa({
      'POST /api/auth/refresh': sesionCon(jwt()),
      'GET /api/yo': () =>
        ++llamadas === 1 ? problema(500, 'Internal Server Error', 'Falló la consulta') : json(YO),
      [ENTRENAMIENTOS]: json([]),
      [REALIZADOS]: json([]),
    })

    montar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Falló la consulta')
    abrirMenuDelUsuario()
    expect(await screen.findByRole('menuitem', { name: 'Cambiar contraseña' })).toBeInTheDocument()
    expect(await screen.findByRole('menuitem', { name: 'Cerrar sesión' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByText('Hola, Ana')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('muestra los accesos rápidos con su destino', async () => {
    apiFalsa({
      'POST /api/auth/refresh': sesionCon(jwt()),
      'GET /api/yo': json(YO),
      [ENTRENAMIENTOS]: json([]),
      [REALIZADOS]: json([]),
    })

    montar()

    const accesos = within(await screen.findByRole('region', { name: 'Accesos rápidos' }))
    expect(accesos.getByRole('link', { name: 'Calendario' })).toHaveAttribute('href', '/calendario')
    expect(accesos.getByRole('link', { name: 'Biblioteca' })).toHaveAttribute('href', '/ejercicios')
    expect(accesos.getByRole('link', { name: 'Equipos' })).toHaveAttribute('href', '/equipos')
  })

  it('muestra el próximo entrenamiento arriba con sus miniaturas de ejercicio y su enlace', async () => {
    apiFalsa({
      'POST /api/auth/refresh': sesionCon(jwt()),
      'GET /api/yo': json(YO),
      [ENTRENAMIENTOS]: json([PROXIMO]),
      'GET /api/entrenamientos/7': json(PROXIMO_COMPLETO),
      [REALIZADOS]: json([]),
    })

    montar()

    const proximo = within(await screen.findByRole('region', { name: 'Próximo entrenamiento' }))
    expect(await proximo.findByRole('link', { name: /Sub 16/ })).toHaveAttribute('href', '/entrenamientos/7')
    expect(await proximo.findByRole('img', { name: 'Cancha de Saque dirigido' })).toBeInTheDocument()
    expect(proximo.getByText('Saque dirigido')).toBeInTheDocument()
    expect(proximo.queryByText('Vuelta a la calma')).not.toBeInTheDocument()
    expect(await screen.findByText('Hola, Ana')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Últimos realizados' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Accesos rápidos' })).toBeInTheDocument()
  })

  it('si falla la carga de los entrenamientos muestra el detalle, deja el saludo y los accesos, y reintenta', async () => {
    let llamadas = 0
    apiFalsa({
      'POST /api/auth/refresh': sesionCon(jwt()),
      'GET /api/yo': json(YO),
      [ENTRENAMIENTOS]: () =>
        ++llamadas === 1 ? problema(500, 'Internal Server Error', 'Fallaron los entrenamientos') : json([PROXIMO]),
      'GET /api/entrenamientos/7': json(PROXIMO_COMPLETO),
      [REALIZADOS]: json([]),
    })

    montar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Fallaron los entrenamientos')
    expect(await screen.findByText('Hola, Ana')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Accesos rápidos' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByRole('link', { name: /Sub 16/ })).toHaveAttribute('href', '/entrenamientos/7')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('muestra los últimos realizados con su enlace al registro', async () => {
    apiFalsa({
      'POST /api/auth/refresh': sesionCon(jwt()),
      'GET /api/yo': json(YO),
      [ENTRENAMIENTOS]: json([]),
      [REALIZADOS]: json([REALIZADO]),
    })

    montar()

    const realizados = within(await screen.findByRole('region', { name: 'Últimos realizados' }))
    const enlace = await realizados.findByRole('link', { name: /Mayores/ })
    expect(enlace).toHaveAttribute('href', '/entrenamientos/8/registro')
    expect(enlace).toHaveTextContent('Recepción')
  })

  it('si falla la carga de los últimos realizados muestra el detalle, deja el resto y reintenta', async () => {
    let llamadas = 0
    apiFalsa({
      'POST /api/auth/refresh': sesionCon(jwt()),
      'GET /api/yo': json(YO),
      [ENTRENAMIENTOS]: json([PROXIMO]),
      'GET /api/entrenamientos/7': json(PROXIMO_COMPLETO),
      [REALIZADOS]: () =>
        ++llamadas === 1
          ? problema(500, 'Internal Server Error', 'Fallaron los realizados')
          : json([REALIZADO]),
    })

    montar()

    const realizados = within(await screen.findByRole('region', { name: 'Últimos realizados' }))
    expect(await realizados.findByRole('alert')).toHaveTextContent('Fallaron los realizados')
    expect(await screen.findByText('Hola, Ana')).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: /Sub 16/ })).toHaveAttribute('href', '/entrenamientos/7')
    expect(screen.getByRole('region', { name: 'Accesos rápidos' })).toBeInTheDocument()

    fireEvent.click(realizados.getByRole('button', { name: 'Reintentar' }))

    expect(await realizados.findByRole('link', { name: /Mayores/ })).toHaveAttribute(
      'href',
      '/entrenamientos/8/registro',
    )
    expect(realizados.queryByRole('alert')).not.toBeInTheDocument()
  })

  it.each([
    ['la API responde', new Response(null, { status: 204 })],
    ['el logout falla', new TypeError('sin red')],
  ])('al cerrar sesión, cuando %s, llama al logout, borra el token y va al login', async (_, logout) => {
    const pedidos = apiFalsa({
      'POST /api/auth/refresh': sesionCon(jwt()),
      'GET /api/yo': json(YO),
      [ENTRENAMIENTOS]: json([]),
      [REALIZADOS]: json([]),
      'POST /api/auth/logout': logout,
    })
    montar()
    await screen.findByText('Hola, Ana')
    abrirMenuDelUsuario()
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Cerrar sesión' }))

    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument()
    expect(pedidos.some((p) => p.metodo === 'POST' && p.ruta === '/api/auth/logout')).toBe(true)
    await waitFor(() => expect(obtenerToken()).toBeNull())
  })

  it('si la sesión no se recupera, no muestra el inicio', async () => {
    apiFalsa({ 'POST /api/auth/refresh': NO_AUTORIZADO })

    montar()

    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument()
    expect(screen.queryByText(/Hola,/)).not.toBeInTheDocument()
  })
})

// Va último: importa el main.tsx real, que se monta una sola vez por archivo.
describe('recorrido completo', () => {
  it('login con contraseña temporal, cambio, inicio y cierre de sesión, sin tokens en el storage', async () => {
    const tokenTemporal = jwt({ debeCambiarPassword: true })
    const tokenFinal = jwt()
    const pedidos = apiFalsa({
      'POST /api/auth/refresh': NO_AUTORIZADO,
      'POST /api/auth/login': sesionCon(tokenTemporal),
      'POST /api/yo/password': sesionCon(tokenFinal),
      'GET /api/yo': json(YO),
      [ENTRENAMIENTOS]: json([]),
      [REALIZADOS]: json([]),
      'GET /api/ejercicios': json([
        {
          id: 1,
          nombre: 'Saque flotado',
          objetivo: 'SAQUE',
          descripcion: null,
          nivel: 'INICIAL',
          duracionMinutos: null,
          etiquetas: [],
          cantidadJugadoras: 2,
          materiales: ['pelota'],
          version: 0,
          creadoEn: '2026-01-01T00:00:00Z',
          actualizadoEn: '2026-01-01T00:00:00Z',
        },
      ]),
      'POST /api/auth/logout': new Response(null, { status: 204 }),
    })
    const sinTokensEnStorage = () => {
      const guardado = JSON.stringify([{ ...localStorage }, { ...sessionStorage }])
      expect(guardado).not.toContain(tokenTemporal)
      expect(guardado).not.toContain(tokenFinal)
    }
    const raiz = document.createElement('div')
    raiz.id = 'root'
    document.body.appendChild(raiz)
    await import('./main')

    // Sin sesión, va al login.
    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/login')
    expect(document.documentElement).toHaveAttribute('data-mantine-color-scheme', 'light')
    const estilosTema = Array.from(document.querySelectorAll('style'))
      .map((s) => s.textContent ?? '')
      .join('\n')
    expect(estilosTema).toMatch(/--vc-superficie:\s*#ffffff/)
    expect(estilosTema).toMatch(/--mantine-color-body:\s*#0f1717/)
    expect(estilosTema).toMatch(/--mantine-color-teal-7:\s*#0f766e/)

    // El botón de mostrar la contraseña tiene nombre en español (tema de main.tsx).
    expect(screen.getByRole('button', { name: 'Mostrar u ocultar la contraseña' })).toBeInTheDocument()

    // Entra con la contraseña temporal: solo ve cambiar contraseña.
    fireEvent.change(screen.getByLabelText(/^Email/), { target: { value: 'ana@ejemplo.com' } })
    fireEvent.change(screen.getByLabelText(/^Contraseña/, { selector: 'input' }), {
      target: { value: 'temporal-larga-1' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByRole('heading', { name: 'Cambiar contraseña' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/cambiar-password')
    expect(screen.queryByText(/Hola,/)).not.toBeInTheDocument()
    expect(pedidos.some((p) => p.ruta === '/api/yo')).toBe(false)
    sinTokensEnStorage()

    // La cambia y llega al inicio con su nombre.
    fireEvent.change(screen.getByLabelText(/^Contraseña actual/, { selector: 'input' }), {
      target: { value: 'temporal-larga-1' },
    })
    fireEvent.change(screen.getByLabelText(/^Contraseña nueva/, { selector: 'input' }), {
      target: { value: 'clave-nueva-larga' },
    })
    fireEvent.change(screen.getByLabelText(/^Repetí la contraseña nueva/, { selector: 'input' }), {
      target: { value: 'clave-nueva-larga' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar contraseña' }))
    expect(await screen.findByText('Hola, Ana')).toBeInTheDocument()
    expect(pedidos.find((p) => p.ruta === '/api/yo')?.authorization).toBe(`Bearer ${tokenFinal}`)
    sinTokensEnStorage()

    // Desde el menú lateral llega a la Biblioteca y ve la lista.
    fireEvent.click(within(screen.getByRole('navigation')).getByRole('link', { name: 'Biblioteca' }))
    expect(await screen.findByRole('heading', { name: 'Saque flotado' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/ejercicios')

    // Cierra la sesión desde el menú del usuario y vuelve al login.
    abrirMenuDelUsuario()
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Cerrar sesión' }))
    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/login')
    expect(obtenerToken()).toBeNull()

    // Una ruta inexistente muestra la página de no encontrada.
    window.history.pushState({}, '', '/no-existe')
    window.dispatchEvent(new PopStateEvent('popstate'))
    expect(await screen.findByRole('heading', { name: 'Página no encontrada' })).toBeInTheDocument()
    sinTokensEnStorage()
  })
})
