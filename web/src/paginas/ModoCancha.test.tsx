import 'fake-indexeddb/auto'

import { MantineProvider } from '@mantine/core'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { hoy } from '../entrenamientos/fechas'
import { registrarGuardado } from '../entrenamientos/guardadoPendiente'
import type { Bloque, EjercicioCopia, EntrenamientoCompleto } from '../entrenamientos/tipos'
import {
  borrarCopiaLocal,
  cerrarBaseLocal,
  guardarCopiaLocal,
  leerTiemposCronometro,
  ocultarCopiaLocal,
} from '../offline/copiaLocal'
import { ContextoSesion, type EstadoSesion, type Sesion } from '../sesion/contexto'
import { apiFalsa, json, problema } from '../test/apiFalsa'
import { ModoCancha } from './ModoCancha'

vi.mock('react-konva', () => ({
  Stage: ({ children }: { children?: ReactNode }) => <div data-testid="konva-stage">{children}</div>,
  Layer: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Group: ({ name, x, y, children }: { name?: string; x?: number; y?: number; children?: ReactNode }) => (
    <div data-testid={name ? `grupo-${name}` : undefined} data-x={x} data-y={y}>
      {children}
    </div>
  ),
  Rect: () => <div />,
  Circle: () => <div />,
  Arrow: () => <div />,
  Line: () => <div />,
  Text: ({ text }: { text?: string }) => <span>{text}</span>,
}))

const DIBUJO_DOS_PASOS = {
  version: 1,
  elementos: [
    { id: 'c', tipo: 'jugadora', puesto: 'coach' },
    { id: 'j1', tipo: 'jugadora', puesto: 'punta' },
    { id: 'j2', tipo: 'jugadora', puesto: 'punta' },
    { id: 'j3', tipo: 'jugadora', puesto: 'libero' },
  ],
  pasos: [
    { posiciones: { c: { x: 1, y: 1 }, j1: { x: 0, y: 0 }, j2: { x: 2, y: 0 }, j3: { x: 5, y: 5 } } },
    { duracionMs: 1000, posiciones: { j1: { x: 6, y: 0 } } },
  ],
}

const DIBUJO_UN_PASO = {
  version: 1,
  elementos: [{ id: 'j1', tipo: 'jugadora', puesto: 'armadora' }],
  pasos: [{ posiciones: { j1: { x: 2, y: 2 } } }],
}

function copia(datos: Partial<EjercicioCopia> = {}): EjercicioCopia {
  return {
    nombre: 'Saque',
    objetivo: 'SAQUE',
    descripcion: null,
    nivel: 'INICIAL',
    duracionMinutos: 15,
    etiquetas: [],
    cantidadJugadoras: 3,
    materiales: ['pelota'],
    dibujo: DIBUJO_DOS_PASOS,
    ...datos,
  }
}

function bloqueEjercicio(datos: Partial<Bloque> = {}): Bloque {
  return {
    id: 1,
    tipo: 'EJERCICIO',
    titulo: 'Saque flotado',
    duracionMinutos: 15,
    notas: 'Apuntar a zona 5',
    ejercicioId: 10,
    ejercicio: copia(),
    asignaciones: [
      { elementoId: 'j1', jugadoraId: 1, jugadoraNombre: 'Ana' },
      { elementoId: 'c', jugadoraId: 9, jugadoraNombre: 'Coach Pérez' },
    ],
    ...datos,
  }
}

function bloqueLibre(datos: Partial<Bloque> = {}): Bloque {
  return {
    id: 2,
    tipo: 'LIBRE',
    titulo: 'Entrada en calor',
    duracionMinutos: null,
    notas: 'Trote suave\nMovilidad articular',
    ejercicioId: null,
    ejercicio: null,
    asignaciones: [],
    ...datos,
  }
}

function entrenamiento(datos: Partial<EntrenamientoCompleto> = {}): EntrenamientoCompleto {
  return {
    id: 1,
    equipoId: 1,
    equipoNombre: 'Sub 16',
    fecha: '2026-03-20',
    hora: '18:00',
    objetivo: 'Recepción',
    estado: 'PLANIFICADO',
    version: 1,
    creadoEn: '2026-03-01T00:00:00Z',
    actualizadoEn: '2026-03-01T00:00:00Z',
    bloques: [
      bloqueEjercicio({ id: 1, titulo: 'Saque flotado', duracionMinutos: 15, notas: 'Apuntar a zona 5' }),
      bloqueLibre({ id: 2, titulo: 'Charla técnica', duracionMinutos: null, notas: 'Repasar rotación 1' }),
      bloqueEjercicio({
        id: 3,
        titulo: 'Defensa estática',
        duracionMinutos: 10,
        notas: null,
        ejercicio: copia({ dibujo: DIBUJO_UN_PASO }),
        asignaciones: [],
      }),
    ],
    ...datos,
  }
}

function montar(ruta = '/entrenamientos/1/cancha', estadoSesion?: EstadoSesion) {
  const router = createMemoryRouter(
    [
      { path: '/', element: <p>Entrenamientos descargados</p> },
      { path: '/entrenamientos/:id/cancha', element: <ModoCancha /> },
      { path: '/entrenamientos/:id', element: <p>Armado</p> },
      { path: '/calendario', element: <p>Calendario</p> },
    ],
    { initialEntries: [ruta] },
  )
  const arbol = <RouterProvider router={router} />
  const conSesion = estadoSesion
    ? (() => {
        const valor: Sesion = {
          sesion: estadoSesion,
          entrar: vi.fn(),
          salir: vi.fn(async () => {}),
          reintentarConexion: vi.fn(async () => null),
        }
        return <ContextoSesion value={valor}>{arbol}</ContextoSesion>
      })()
    : arbol
  return render(<MantineProvider env="test">{conSesion}</MantineProvider>)
}

function posicionJ1() {
  const grupo = screen.getByTestId('grupo-j1')
  return `${grupo.getAttribute('data-x')},${grupo.getAttribute('data-y')}`
}

async function avanzar(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })
}

const restauradores: Array<() => void> = []

function reemplazarPropiedad(objeto: object, propiedad: PropertyKey, descriptor: PropertyDescriptor) {
  const original = Object.getOwnPropertyDescriptor(objeto, propiedad)
  Object.defineProperty(objeto, propiedad, { configurable: true, ...descriptor })
  restauradores.push(() => {
    if (original) {
      Object.defineProperty(objeto, propiedad, original)
    } else {
      delete (objeto as Record<PropertyKey, unknown>)[propiedad]
    }
  })
}

function configurarPantallaCompleta(opciones: { habilitada: boolean }) {
  let actual: Element | null = null
  const fijarElemento = (elemento: Element | null) => {
    actual = elemento
    document.dispatchEvent(new Event('fullscreenchange'))
  }
  reemplazarPropiedad(document, 'fullscreenEnabled', { get: () => opciones.habilitada })
  reemplazarPropiedad(document, 'fullscreenElement', { get: () => actual })
  const requestFullscreen = vi.fn(function (this: Element) {
    fijarElemento(this)
    return Promise.resolve()
  })
  const exitFullscreen = vi.fn(() => {
    fijarElemento(null)
    return Promise.resolve()
  })
  reemplazarPropiedad(HTMLElement.prototype, 'requestFullscreen', {
    writable: true,
    value: requestFullscreen,
  })
  reemplazarPropiedad(document, 'exitFullscreen', {
    writable: true,
    value: exitFullscreen,
  })
  return {
    requestFullscreen,
    exitFullscreen,
    fijarElemento,
  }
}

function crearCentinelaWakeLock() {
  const listeners = new Set<() => void>()
  let liberado = false
  const release = vi.fn(() => {
    liberado = true
    for (const listener of listeners) listener()
    return Promise.resolve()
  })
  const sentinel = {
    get released() {
      return liberado
    },
    type: 'screen' as const,
    onrelease: null,
    release,
    addEventListener: vi.fn((evento: string, cb: () => void) => {
      if (evento === 'release') listeners.add(cb)
    }),
    removeEventListener: vi.fn((evento: string, cb: () => void) => {
      if (evento === 'release') listeners.delete(cb)
    }),
    dispatchEvent: vi.fn(() => true),
  }
  return { sentinel, release }
}

afterEach(async () => {
  vi.useRealTimers()
  while (restauradores.length > 0) {
    restauradores.pop()?.()
  }
  await borrarCopiaLocal()
  await cerrarBaseLocal()
})

describe('ModoCancha', () => {
  it('recorre los bloques con Anterior y Siguiente, muestra posición, título, duración y enlace Salir', async () => {
    apiFalsa({ 'GET /api/entrenamientos/1': json(entrenamiento()) })

    montar()

    expect(await screen.findByText('Bloque 1 de 3')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Saque flotado' })).toBeInTheDocument()
    expect(screen.getByText('15 min')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Salir' })).toHaveAttribute('href', '/entrenamientos/1')
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeEnabled()

    // Pasa al bloque libre (sin duración prevista).
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getByText('Bloque 2 de 3')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Charla técnica' })).toBeInTheDocument()
    expect(screen.queryByText(/min$/)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeEnabled()

    // Pasa al último bloque.
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getByText('Bloque 3 de 3')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Defensa estática' })).toBeInTheDocument()
    expect(screen.getByText('10 min')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeDisabled()

    // Vuelve al bloque 2.
    fireEvent.click(screen.getByRole('button', { name: 'Anterior' }))
    expect(screen.getByText('Bloque 2 de 3')).toBeInTheDocument()
  })

  it('en bloque con ejercicio muestra cancha, nombres (sin el coach), puestos repetidos numerados y controles', async () => {
    apiFalsa({ 'GET /api/entrenamientos/1': json(entrenamiento()) })

    montar()

    expect(await screen.findByTestId('konva-stage')).toBeInTheDocument()
    expect(screen.getByText('Ana')).toBeInTheDocument()
    expect(screen.queryByText('Coach Pérez')).not.toBeInTheDocument()
    expect(screen.getByText('P1')).toBeInTheDocument()
    expect(screen.getByText('P2')).toBeInTheDocument()
    expect(screen.getByText('L')).toBeInTheDocument()

    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Paso anterior' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Paso siguiente' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Repetir' })).toBeEnabled()

    const velocidades = within(screen.getByRole('group', { name: 'Velocidad' }))
    expect(velocidades.getByRole('button', { name: '0,5×' })).toBeEnabled()
    expect(velocidades.getByRole('button', { name: '1×' })).toHaveAttribute('aria-pressed', 'true')
    expect(velocidades.getByRole('button', { name: '1,5×' })).toBeEnabled()
    expect(velocidades.getByRole('button', { name: '2×' })).toBeEnabled()
  })

  it('con un solo paso deshabilita todos los controles de reproducción pero deja habilitado Notas', async () => {
    apiFalsa({
      'GET /api/entrenamientos/1': json(
        entrenamiento({
          bloques: [
            bloqueEjercicio({
              notas: 'Posición de base baja',
              ejercicio: copia({ dibujo: DIBUJO_UN_PASO }),
            }),
          ],
        }),
      ),
    })

    montar()

    await screen.findByTestId('konva-stage')
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Paso anterior' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Paso siguiente' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Repetir' })).toBeDisabled()
    const velocidades = within(screen.getByRole('group', { name: 'Velocidad' }))
    for (const etiqueta of ['0,5×', '1×', '1,5×', '2×']) {
      expect(velocidades.getByRole('button', { name: etiqueta })).toBeDisabled()
    }
    expect(screen.getByRole('button', { name: 'Notas' })).toBeEnabled()
  })

  it('al cambiar de bloque la animación queda en pausa al inicio y conserva repetir y velocidad', async () => {
    apiFalsa({
      'GET /api/entrenamientos/1': json(
        entrenamiento({
          bloques: [
            bloqueEjercicio({ id: 1, titulo: 'Bloque A' }),
            bloqueEjercicio({ id: 2, titulo: 'Bloque B', notas: null }),
          ],
        }),
      ),
    })

    montar()
    await screen.findByRole('heading', { name: 'Bloque A' })
    vi.useFakeTimers()

    const inicio = posicionJ1()
    fireEvent.click(screen.getByRole('button', { name: 'Repetir' }))
    fireEvent.click(within(screen.getByRole('group', { name: 'Velocidad' })).getByRole('button', { name: '2×' }))
    fireEvent.click(screen.getByRole('button', { name: 'Reproducir' }))
    await avanzar(250)
    expect(posicionJ1()).not.toBe(inicio)

    // Pasa al bloque B: debe volver al inicio y quedar en pausa, conservando repetir y velocidad.
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getByRole('heading', { name: 'Bloque B' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeInTheDocument()
    expect(posicionJ1()).toBe(inicio)
    expect(screen.getByRole('button', { name: 'Repetir' })).toHaveAttribute('aria-pressed', 'true')
    expect(
      within(screen.getByRole('group', { name: 'Velocidad' })).getByRole('button', { name: '2×' }),
    ).toHaveAttribute('aria-pressed', 'true')
  })

  it('oculta las notas del bloque con ejercicio hasta tocar Notas, las cierra al cambiar y omite el botón sin notas', async () => {
    apiFalsa({ 'GET /api/entrenamientos/1': json(entrenamiento()) })

    montar()
    await screen.findByRole('heading', { name: 'Saque flotado' })

    expect(screen.queryByText('Apuntar a zona 5')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Notas' }))
    const dialogo = screen.getByRole('dialog', { name: 'Notas — Saque flotado' })
    expect(within(dialogo).getByText('Apuntar a zona 5')).toBeInTheDocument()

    // Al cambiar de bloque se cierran las notas.
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    // El bloque 3 es de ejercicio sin notas: no aparece el botón Notas.
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getByRole('heading', { name: 'Defensa estática' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Notas' })).not.toBeInTheDocument()
  })

  it('muestra el bloque libre con título y notas, sin cancha, controles ni botón Notas', async () => {
    apiFalsa({ 'GET /api/entrenamientos/1': json(entrenamiento({ bloques: [bloqueLibre()] })) })

    montar()

    expect(await screen.findByRole('heading', { name: 'Entrada en calor' })).toBeInTheDocument()
    expect(screen.getByText(/Trote suave/)).toBeInTheDocument()
    expect(screen.getByText(/Movilidad articular/)).toBeInTheDocument()
    expect(screen.queryByTestId('konva-stage')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Reproducir' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Notas' })).not.toBeInTheDocument()
  })

  it('muestra el indicador de carga mientras espera la respuesta', () => {
    apiFalsa({ 'GET /api/entrenamientos/1': () => new Promise<Response>(() => {}) })

    montar()

    expect(screen.getByLabelText('Cargando')).toBeInTheDocument()
  })

  it('avisa cuando no hay bloques y ofrece volver al armado', async () => {
    apiFalsa({ 'GET /api/entrenamientos/1': json(entrenamiento({ bloques: [] })) })

    montar()

    expect(await screen.findByText('Este entrenamiento no tiene bloques.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver al armado' })).toHaveAttribute('href', '/entrenamientos/1')
  })

  it('avisa si el entrenamiento está cancelado y no muestra bloques ni cancha', async () => {
    apiFalsa({ 'GET /api/entrenamientos/1': json(entrenamiento({ estado: 'CANCELADO' })) })

    montar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Este entrenamiento está cancelado.')
    expect(screen.queryByText('Saque flotado')).not.toBeInTheDocument()
    expect(screen.queryByTestId('konva-stage')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver al armado' })).toHaveAttribute('href', '/entrenamientos/1')
  })

  it('muestra no encontrado ante 404 y ante id no numérico sin pedir nada', async () => {
    apiFalsa({ 'GET /api/entrenamientos/1': problema(404, 'Not Found', 'No existe') })
    const { unmount } = montar()
    expect(await screen.findByRole('heading', { name: 'Entrenamiento no encontrado' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver al calendario' })).toHaveAttribute('href', '/calendario')
    unmount()

    const pedidos = apiFalsa({})
    montar('/entrenamientos/abc/cancha')
    expect(screen.getByRole('heading', { name: 'Entrenamiento no encontrado' })).toBeInTheDocument()
    expect(pedidos).toHaveLength(0)
  })

  it('si falla la carga muestra el error y permite reintentar', async () => {
    let llamadas = 0
    apiFalsa({
      'GET /api/entrenamientos/1': () =>
        ++llamadas === 1 ? problema(500, 'Internal Server Error', 'Error temporal') : json(entrenamiento()),
    })

    montar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Error temporal')
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText('Bloque 1 de 3')).toBeInTheDocument()
    expect(llamadas).toBe(2)
  })

  it('espera a que termine un guardado pendiente antes de pedir los datos', async () => {
    let resolverGuardado!: () => void
    const guardado = new Promise<void>((resolve) => {
      resolverGuardado = resolve
    })
    registrarGuardado(guardado)
    const pedidos = apiFalsa({ 'GET /api/entrenamientos/1': json(entrenamiento()) })

    montar()

    expect(screen.getByLabelText('Cargando')).toBeInTheDocument()
    expect(pedidos).toHaveLength(0)

    await act(async () => {
      resolverGuardado()
    })

    await waitFor(() => expect(pedidos).toHaveLength(1))
    expect(await screen.findByText('Bloque 1 de 3')).toBeInTheDocument()
  })

  it('en bloque con duración hace cuenta regresiva, muestra tiempo de más al pasarse, pausa y reinicia', async () => {
    apiFalsa({
      'GET /api/entrenamientos/1': json(
        entrenamiento({
          bloques: [bloqueEjercicio({ id: 1, duracionMinutos: 1 })],
        }),
      ),
    })

    montar()
    await screen.findByRole('heading', { name: 'Saque flotado' })
    vi.useFakeTimers()

    const grupo = within(screen.getByRole('group', { name: 'Cronómetro' }))
    const reloj = grupo.getByRole('timer', { name: 'Tiempo del bloque' })
    expect(reloj).toHaveTextContent('01:00')
    expect(reloj).toHaveAttribute('data-excedido', 'false')
    expect(grupo.getByRole('button', { name: 'Reiniciar' })).toBeDisabled()

    await avanzar(5_000)
    expect(reloj).toHaveTextContent('01:00')

    fireEvent.click(grupo.getByRole('button', { name: 'Iniciar' }))
    expect(grupo.getByRole('button', { name: 'Pausar' })).toBeInTheDocument()
    expect(grupo.getByRole('button', { name: 'Reiniciar' })).toBeEnabled()

    await avanzar(15_000)
    expect(reloj).toHaveTextContent('00:45')
    expect(reloj).toHaveAttribute('data-excedido', 'false')

    // Llega a 00:00 y sigue contando tiempo de más (+01:23).
    await avanzar(45_000)
    expect(reloj).toHaveTextContent('00:00')
    expect(reloj).toHaveAttribute('data-excedido', 'false')

    await avanzar(83_000)
    expect(reloj).toHaveTextContent('+01:23')
    expect(reloj).toHaveAttribute('data-excedido', 'true')

    // Pausa y no avanza.
    fireEvent.click(grupo.getByRole('button', { name: 'Pausar' }))
    await avanzar(10_000)
    expect(reloj).toHaveTextContent('+01:23')

    // Reinicia al valor inicial.
    fireEvent.click(grupo.getByRole('button', { name: 'Reiniciar' }))
    expect(reloj).toHaveTextContent('01:00')
    expect(reloj).toHaveAttribute('data-excedido', 'false')
    expect(grupo.getByRole('button', { name: 'Iniciar' })).toBeInTheDocument()
    expect(grupo.getByRole('button', { name: 'Reiniciar' })).toBeDisabled()
  })

  it('en bloque libre sin duración cuenta hacia arriba desde 00:00', async () => {
    apiFalsa({ 'GET /api/entrenamientos/1': json(entrenamiento({ bloques: [bloqueLibre()] })) })

    montar()
    await screen.findByRole('heading', { name: 'Entrada en calor' })
    vi.useFakeTimers()

    const grupo = within(screen.getByRole('group', { name: 'Cronómetro' }))
    const reloj = grupo.getByRole('timer', { name: 'Tiempo del bloque' })
    expect(reloj).toHaveTextContent('00:00')
    expect(reloj).toHaveAttribute('data-excedido', 'false')

    fireEvent.click(grupo.getByRole('button', { name: 'Iniciar' }))
    await avanzar(65_000)
    expect(reloj).toHaveTextContent('01:05')
    expect(reloj).toHaveAttribute('data-excedido', 'false')
  })

  it('conserva el tiempo por bloque y pausa el bloque anterior al cambiar', async () => {
    apiFalsa({ 'GET /api/entrenamientos/1': json(entrenamiento()) })

    montar()
    await screen.findByRole('heading', { name: 'Saque flotado' })
    vi.useFakeTimers()

    const crono = () => within(screen.getByRole('group', { name: 'Cronómetro' }))
    const reloj = () => crono().getByRole('timer', { name: 'Tiempo del bloque' })

    expect(reloj()).toHaveTextContent('15:00')
    fireEvent.click(crono().getByRole('button', { name: 'Iniciar' }))
    await avanzar(5_000)
    expect(reloj()).toHaveTextContent('14:55')

    // Cambia a bloque 2 (libre, sin duración).
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getByRole('heading', { name: 'Charla técnica' })).toBeInTheDocument()
    expect(reloj()).toHaveTextContent('00:00')
    expect(crono().getByRole('button', { name: 'Iniciar' })).toBeInTheDocument()

    fireEvent.click(crono().getByRole('button', { name: 'Iniciar' }))
    await avanzar(3_000)
    expect(reloj()).toHaveTextContent('00:03')

    // Vuelve a bloque 1: quedó en pausa en 14:55 y retoma desde ahí.
    fireEvent.click(screen.getByRole('button', { name: 'Anterior' }))
    expect(screen.getByRole('heading', { name: 'Saque flotado' })).toBeInTheDocument()
    expect(reloj()).toHaveTextContent('14:55')
    expect(crono().getByRole('button', { name: 'Iniciar' })).toBeInTheDocument()

    await avanzar(4_000)
    expect(reloj()).toHaveTextContent('14:55')

    fireEvent.click(crono().getByRole('button', { name: 'Iniciar' }))
    await avanzar(2_000)
    expect(reloj()).toHaveTextContent('14:53')

    // Vuelve a bloque 2: conserva 00:03 en pausa.
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(reloj()).toHaveTextContent('00:03')
    expect(crono().getByRole('button', { name: 'Iniciar' })).toBeInTheDocument()
  })

  it('entra y sale de pantalla completa, sincroniza fullscreenchange y degrada si falla el pedido', async () => {
    const pantalla = configurarPantallaCompleta({ habilitada: true })
    apiFalsa({ 'GET /api/entrenamientos/1': json(entrenamiento()) })

    montar()
    const boton = await screen.findByRole('button', { name: 'Pantalla completa' })
    fireEvent.click(boton)

    expect(pantalla.requestFullscreen).toHaveBeenCalledTimes(1)
    const contenedor = pantalla.requestFullscreen.mock.instances[0] as HTMLElement
    expect(contenedor).toContainElement(boton)
    expect(await screen.findByRole('button', { name: 'Salir de pantalla completa' })).toBeInTheDocument()

    // Salida mediante el botón.
    fireEvent.click(screen.getByRole('button', { name: 'Salir de pantalla completa' }))
    expect(pantalla.exitFullscreen).toHaveBeenCalledTimes(1)
    expect(await screen.findByRole('button', { name: 'Pantalla completa' })).toBeInTheDocument()

    // Sincronización ante salida externa (p. ej. tecla Escape).
    await act(async () => {
      pantalla.fijarElemento(contenedor)
    })
    expect(screen.getByRole('button', { name: 'Salir de pantalla completa' })).toBeInTheDocument()
    await act(async () => {
      pantalla.fijarElemento(null)
    })
    expect(screen.getByRole('button', { name: 'Pantalla completa' })).toBeInTheDocument()

    // Rechazo silencioso de requestFullscreen no rompe la pantalla.
    pantalla.requestFullscreen.mockRejectedValueOnce(new Error('Rechazado'))
    fireEvent.click(screen.getByRole('button', { name: 'Pantalla completa' }))
    await waitFor(() => expect(pantalla.requestFullscreen).toHaveBeenCalledTimes(2))
    expect(screen.getByRole('button', { name: 'Pantalla completa' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('oculta el botón de pantalla completa cuando el navegador no la soporta', async () => {
    configurarPantallaCompleta({ habilitada: false })
    apiFalsa({ 'GET /api/entrenamientos/1': json(entrenamiento()) })

    montar()
    await screen.findByText('Bloque 1 de 3')
    expect(screen.queryByRole('button', { name: /pantalla completa/i })).not.toBeInTheDocument()
  })

  it('pide mantener la pantalla encendida, libera al desmontar y readquiere al volver visible', async () => {
    const primero = crearCentinelaWakeLock()
    const segundo = crearCentinelaWakeLock()
    const request = vi.fn().mockResolvedValueOnce(primero.sentinel).mockResolvedValueOnce(segundo.sentinel)
    let visibilidad: DocumentVisibilityState = 'visible'
    reemplazarPropiedad(navigator, 'wakeLock', { configurable: true, value: { request } })
    reemplazarPropiedad(document, 'visibilityState', { get: () => visibilidad })
    apiFalsa({ 'GET /api/entrenamientos/1': json(entrenamiento()) })

    const { unmount } = montar()
    await screen.findByText('Bloque 1 de 3')
    await waitFor(() => expect(request).toHaveBeenCalledWith('screen'))
    expect(request).toHaveBeenCalledTimes(1)

    // Se oculta y vuelve visible: readquiere wake lock.
    await act(async () => {
      visibilidad = 'hidden'
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await act(async () => {
      visibilidad = 'visible'
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await waitFor(() => expect(request).toHaveBeenCalledTimes(2))

    // Al salir del modo cancha libera el bloqueo activo.
    unmount()
    expect(segundo.release).toHaveBeenCalledTimes(1)
  })

  it('degrada silenciosamente sin soporte de wakeLock o si el pedido es rechazado', async () => {
    reemplazarPropiedad(navigator, 'wakeLock', { configurable: true, value: undefined })
    apiFalsa({ 'GET /api/entrenamientos/1': json(entrenamiento()) })

    const { unmount } = montar()
    expect(await screen.findByText('Bloque 1 de 3')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    unmount()

    const request = vi.fn().mockRejectedValue(new Error('No permitido'))
    reemplazarPropiedad(navigator, 'wakeLock', { configurable: true, value: { request } })
    montar()
    expect(await screen.findByText('Bloque 1 de 3')).toBeInTheDocument()
    await waitFor(() => expect(request).toHaveBeenCalledWith('screen'))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('permite dibujar con tres colores, deshacer, borrar todo y no persiste trazos en el servidor', async () => {
    const pedidos = apiFalsa({ 'GET /api/entrenamientos/1': json(entrenamiento()) })

    montar()
    await screen.findByTestId('konva-stage')

    const capa = screen.getByTestId('capa-dibujo-libre')
    Object.defineProperty(capa, 'getBoundingClientRect', {
      configurable: true,
      value: () => ({
        x: 0,
        y: 0,
        left: 0,
        top: 0,
        width: 560,
        height: 300,
        right: 560,
        bottom: 300,
        toJSON: () => ({}),
      }),
    })

    const botonDibujar = screen.getByRole('button', { name: 'Dibujar' })
    expect(botonDibujar).toHaveAttribute('aria-pressed', 'false')
    expect(screen.queryByRole('group', { name: 'Dibujo libre' })).not.toBeInTheDocument()

    // Activa el modo dibujo.
    fireEvent.click(botonDibujar)
    expect(botonDibujar).toHaveAttribute('aria-pressed', 'true')
    expect(capa).toHaveAttribute('data-activo', 'true')
    expect(screen.getByRole('button', { name: 'Deshacer' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Borrar todo' })).toBeDisabled()

    const dibujar = (x1: number, y1: number, x2: number, y2: number, pointerType = 'touch') => {
      fireEvent.pointerDown(capa, {
        pointerType,
        pointerId: 1,
        isPrimary: true,
        button: 0,
        clientX: x1,
        clientY: y1,
      })
      fireEvent.pointerMove(capa, {
        pointerType,
        pointerId: 1,
        isPrimary: true,
        clientX: x2,
        clientY: y2,
      })
      fireEvent.pointerUp(capa, {
        pointerType,
        pointerId: 1,
        isPrimary: true,
        clientX: x2,
        clientY: y2,
      })
    }

    // Trazo 1: rojo (por defecto).
    dibujar(20, 20, 120, 80, 'touch')
    // Trazo 2: azul con lápiz.
    fireEvent.click(screen.getByRole('button', { name: 'Azul' }))
    dibujar(140, 40, 260, 120, 'pen')
    // Trazo 3: amarillo con mouse.
    fireEvent.click(screen.getByRole('button', { name: 'Amarillo' }))
    dibujar(300, 60, 420, 180, 'mouse')

    const trazos = screen.getAllByTestId('trazo-libre')
    expect(trazos.map((t) => t.getAttribute('data-color'))).toEqual(['rojo', 'azul', 'amarillo'])
    expect(screen.getByRole('button', { name: 'Deshacer' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Borrar todo' })).toBeEnabled()

    // Deshacer quita solo el último trazo.
    fireEvent.click(screen.getByRole('button', { name: 'Deshacer' }))
    expect(screen.getAllByTestId('trazo-libre').map((t) => t.getAttribute('data-color'))).toEqual([
      'rojo',
      'azul',
    ])

    // Al desactivar Dibujar los trazos siguen visibles y no acepta nuevos.
    fireEvent.click(botonDibujar)
    expect(botonDibujar).toHaveAttribute('aria-pressed', 'false')
    expect(capa).toHaveAttribute('data-activo', 'false')
    expect(screen.queryByRole('group', { name: 'Dibujo libre' })).not.toBeInTheDocument()
    dibujar(10, 10, 50, 50, 'mouse')
    expect(screen.getAllByTestId('trazo-libre')).toHaveLength(2)

    // Reactiva y borra todo.
    fireEvent.click(botonDibujar)
    fireEvent.click(screen.getByRole('button', { name: 'Borrar todo' }))
    expect(screen.queryAllByTestId('trazo-libre')).toHaveLength(0)
    expect(screen.getByRole('button', { name: 'Deshacer' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Borrar todo' })).toBeDisabled()

    // Nunca envía trazos al servidor.
    expect(pedidos).toHaveLength(1)
  })

  it('borra los trazos y desactiva el modo dibujo al cambiar de bloque', async () => {
    apiFalsa({
      'GET /api/entrenamientos/1': json(
        entrenamiento({
          bloques: [
            bloqueEjercicio({ id: 1, titulo: 'Bloque A' }),
            bloqueEjercicio({ id: 2, titulo: 'Bloque B', notas: null }),
          ],
        }),
      ),
    })

    montar()
    await screen.findByRole('heading', { name: 'Bloque A' })

    const capa = screen.getByTestId('capa-dibujo-libre')
    Object.defineProperty(capa, 'getBoundingClientRect', {
      configurable: true,
      value: () => ({
        x: 0,
        y: 0,
        left: 0,
        top: 0,
        width: 560,
        height: 300,
        right: 560,
        bottom: 300,
        toJSON: () => ({}),
      }),
    })

    fireEvent.click(screen.getByRole('button', { name: 'Dibujar' }))
    fireEvent.pointerDown(capa, {
      pointerType: 'mouse',
      pointerId: 1,
      isPrimary: true,
      button: 0,
      clientX: 40,
      clientY: 40,
    })
    fireEvent.pointerUp(capa, {
      pointerType: 'mouse',
      pointerId: 1,
      isPrimary: true,
      clientX: 140,
      clientY: 120,
    })
    expect(screen.getAllByTestId('trazo-libre')).toHaveLength(1)

    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getByRole('heading', { name: 'Bloque B' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Dibujar' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.queryAllByTestId('trazo-libre')).toHaveLength(0)

    fireEvent.click(screen.getByRole('button', { name: 'Anterior' }))
    expect(screen.getByRole('heading', { name: 'Bloque A' })).toBeInTheDocument()
    expect(screen.queryAllByTestId('trazo-libre')).toHaveLength(0)
  })

  it('no muestra herramientas de dibujo en bloques libres', async () => {
    apiFalsa({ 'GET /api/entrenamientos/1': json(entrenamiento({ bloques: [bloqueLibre()] })) })

    montar()
    await screen.findByRole('heading', { name: 'Entrada en calor' })

    expect(screen.queryByRole('button', { name: 'Dibujar' })).not.toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Dibujo libre' })).not.toBeInTheDocument()
    expect(screen.queryByTestId('capa-dibujo-libre')).not.toBeInTheDocument()
  })

  it('convive con la animación y el cronómetro, y sigue habilitado en ejercicios de un solo paso', async () => {
    apiFalsa({
      'GET /api/entrenamientos/1': json(
        entrenamiento({
          bloques: [
            bloqueEjercicio({ id: 1, titulo: 'Saque flotado', duracionMinutos: 1 }),
            bloqueEjercicio({
              id: 2,
              titulo: 'Estático',
              duracionMinutos: 5,
              ejercicio: copia({ dibujo: DIBUJO_UN_PASO }),
            }),
          ],
        }),
      ),
    })

    montar()
    await screen.findByRole('heading', { name: 'Saque flotado' })
    vi.useFakeTimers()

    const capa = screen.getByTestId('capa-dibujo-libre')
    Object.defineProperty(capa, 'getBoundingClientRect', {
      configurable: true,
      value: () => ({
        x: 0,
        y: 0,
        left: 0,
        top: 0,
        width: 560,
        height: 300,
        right: 560,
        bottom: 300,
        toJSON: () => ({}),
      }),
    })

    fireEvent.click(screen.getByRole('button', { name: 'Dibujar' }))
    fireEvent.pointerDown(capa, {
      pointerType: 'pen',
      pointerId: 1,
      isPrimary: true,
      button: 0,
      clientX: 60,
      clientY: 60,
    })
    fireEvent.pointerUp(capa, {
      pointerType: 'pen',
      pointerId: 1,
      isPrimary: true,
      clientX: 180,
      clientY: 140,
    })
    expect(screen.getAllByTestId('trazo-libre')).toHaveLength(1)

    const inicioJ1 = posicionJ1()
    const crono = within(screen.getByRole('group', { name: 'Cronómetro' }))
    fireEvent.click(screen.getByRole('button', { name: 'Reproducir' }))
    fireEvent.click(crono.getByRole('button', { name: 'Iniciar' }))
    await avanzar(2_000)

    expect(posicionJ1()).not.toBe(inicioJ1)
    expect(crono.getByRole('timer', { name: 'Tiempo del bloque' })).toHaveTextContent('00:58')
    expect(screen.getAllByTestId('trazo-libre')).toHaveLength(1)

    // En bloque de un solo paso Dibujar permanece habilitado.
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getByRole('heading', { name: 'Estático' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Dibujar' })).toBeEnabled()
  })

  it('en modo sin conexión lee desde IndexedDB sin pedidos a la red y mantiene animación con nombres, cronómetro y dibujo', async () => {
    const local = entrenamiento({ id: 1, fecha: hoy() })
    await guardarCopiaLocal(1, [local])
    const pedidos = apiFalsa({})

    montar('/entrenamientos/1/cancha', {
      estado: 'modo-offline',
      usuarioId: 1,
      actualizadoEn: '2026-12-19T10:00:00Z',
    })

    expect(await screen.findByText('Bloque 1 de 3')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Salir' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: 'Abrir registro' })).toHaveAttribute('href', '/entrenamientos/1/registro')
    expect(screen.getByText('Ana')).toBeInTheDocument()
    expect(pedidos).toHaveLength(0)

    vi.useFakeTimers()
    // Reproducción y cronómetro funcionan desde la copia local.
    const inicioJ1 = posicionJ1()
    const crono = within(screen.getByRole('group', { name: 'Cronómetro' }))
    fireEvent.click(screen.getByRole('button', { name: 'Reproducir' }))
    fireEvent.click(crono.getByRole('button', { name: 'Iniciar' }))
    await avanzar(2_000)

    expect(posicionJ1()).not.toBe(inicioJ1)
    expect(crono.getByRole('timer', { name: 'Tiempo del bloque' })).toHaveTextContent('14:58')

    // Dibujo a mano alzada funciona en modo sin conexión.
    fireEvent.click(screen.getByRole('button', { name: 'Dibujar' }))
    const capa = screen.getByTestId('capa-dibujo-libre')
    Object.defineProperty(capa, 'getBoundingClientRect', {
      configurable: true,
      value: () => ({
        x: 0,
        y: 0,
        left: 0,
        top: 0,
        right: 280,
        bottom: 150,
        width: 280,
        height: 150,
        toJSON: () => {},
      }),
    })
    fireEvent.pointerDown(capa, {
      pointerType: 'pen',
      pointerId: 1,
      isPrimary: true,
      button: 0,
      clientX: 40,
      clientY: 40,
    })
    fireEvent.pointerMove(capa, {
      pointerType: 'pen',
      pointerId: 1,
      isPrimary: true,
      button: 0,
      clientX: 120,
      clientY: 120,
    })
    fireEvent.pointerUp(capa, {
      pointerType: 'pen',
      pointerId: 1,
      isPrimary: true,
      clientX: 120,
      clientY: 120,
    })
    expect(screen.getAllByTestId('trazo-libre')).toHaveLength(1)
    expect(pedidos).toHaveLength(0)
  })

  it('en modo sin conexión si el entrenamiento no está descargado avisa y vuelve a la lista sin hacer pedidos', async () => {
    await guardarCopiaLocal(1, [])
    const pedidos = apiFalsa({})

    montar('/entrenamientos/99/cancha', {
      estado: 'modo-offline',
      usuarioId: 1,
      actualizadoEn: '2026-12-19T10:00:00Z',
    })

    expect(await screen.findByRole('heading', { name: 'Entrenamiento no disponible sin conexión' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver a los entrenamientos descargados' })).toHaveAttribute('href', '/')
    expect(pedidos).toHaveLength(0)
  })

  it('si falla la red al abrir modo cancha con sesión normal usa la copia local visible, y no la usa si está oculta', async () => {
    await guardarCopiaLocal(1, [entrenamiento({ id: 1, fecha: hoy() })])
    apiFalsa({ 'GET /api/entrenamientos/1': new TypeError('sin red') })

    const { unmount } = montar('/entrenamientos/1/cancha', {
      estado: 'con-sesion',
      usuario: { id: 1, rol: 'COACH', debeCambiarPassword: false },
    })

    expect(await screen.findByText('Bloque 1 de 3')).toBeInTheDocument()
    expect(screen.getByText('Ana')).toBeInTheDocument()
    unmount()

    await ocultarCopiaLocal()
    montar('/entrenamientos/1/cancha', {
      estado: 'con-sesion',
      usuario: { id: 1, rol: 'COACH', debeCambiarPassword: false },
    })

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo conectar con el servidor')
    expect(screen.queryByText('Bloque 1 de 3')).not.toBeInTheDocument()
  })

  it('ofrece acceso directo a Abrir registro en modo normal y sin bloques sin mostrar notas individuales', async () => {
    apiFalsa({
      'GET /api/entrenamientos/1': json(entrenamiento()),
      'GET /api/entrenamientos/2': json(entrenamiento({ id: 2, bloques: [] })),
    })

    const { unmount } = montar('/entrenamientos/1/cancha')
    expect(await screen.findByText('Bloque 1 de 3')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Abrir registro' })).toHaveAttribute('href', '/entrenamientos/1/registro')
    expect(screen.queryByLabelText(/Nota de /)).not.toBeInTheDocument()
    expect(screen.queryByText(/Asistencia/)).not.toBeInTheDocument()
    unmount()

    montar('/entrenamientos/2/cancha')
    expect(await screen.findByText('Este entrenamiento no tiene bloques.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Abrir registro' })).toHaveAttribute('href', '/entrenamientos/2/registro')
  })

  it('guarda los tiempos medidos del cronómetro por usuario, los restaura al reabrir y los limpia al reiniciar', async () => {
    apiFalsa({ 'GET /api/entrenamientos/1': json(entrenamiento()) })
    const sesion: EstadoSesion = {
      estado: 'con-sesion',
      usuario: { id: 1, rol: 'COACH', debeCambiarPassword: false },
    }

    const primero = montar('/entrenamientos/1/cancha', sesion)
    expect(await screen.findByRole('heading', { name: 'Saque flotado' })).toBeInTheDocument()
    vi.useFakeTimers()

    const crono = () => within(screen.getByRole('group', { name: 'Cronómetro' }))
    fireEvent.click(crono().getByRole('button', { name: 'Iniciar' }))
    await avanzar(2 * 60_000)
    fireEvent.click(crono().getByRole('button', { name: 'Pausar' }))

    // Pasa al bloque 2 y desmonta con el cronómetro corriendo para verificar el guardado en vivo.
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    fireEvent.click(crono().getByRole('button', { name: 'Iniciar' }))
    await avanzar(60_000)
    primero.unmount()
    vi.useRealTimers()

    await waitFor(async () => {
      const guardados = await leerTiemposCronometro(1, 1)
      expect(guardados?.bloquesMs).toEqual({ 1: 120_000, 2: 60_000 })
    })
    expect(await leerTiemposCronometro(1, 2)).toBeNull()

    // Al reabrir con el mismo usuario restaura el tiempo y al reiniciar limpia ese bloque.
    montar('/entrenamientos/1/cancha', sesion)
    expect(await screen.findByRole('heading', { name: 'Saque flotado' })).toBeInTheDocument()
    expect(crono().getByRole('timer', { name: 'Tiempo del bloque' })).toHaveTextContent('13:00')

    fireEvent.click(crono().getByRole('button', { name: 'Reiniciar' }))
    await waitFor(async () => {
      expect((await leerTiemposCronometro(1, 1))?.bloquesMs).toEqual({ 2: 60_000 })
    })
  })
})
