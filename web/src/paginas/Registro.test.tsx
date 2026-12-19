import 'fake-indexeddb/auto'

import { MantineProvider } from '@mantine/core'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { hoy } from '../entrenamientos/fechas'
import type { EntrenamientoCompleto, RegistroRequest, RegistroResponse } from '../entrenamientos/tipos'
import { Marco } from '../Marco'
import {
  borrarCopiaLocal,
  cerrarBaseLocal,
  guardarCopiaLocal,
  guardarRegistroPendiente,
  guardarTiemposCronometro,
  leerRegistroLocal,
  leerRegistroPendiente,
  prepararUsuarioEnCopia,
} from '../offline/copiaLocal'
import { invalidarSincronizacion } from '../offline/sincronizar'
import { ContextoSesion, type EstadoSesion, type Sesion } from '../sesion/contexto'
import { ProveedorSesion } from '../sesion/ProveedorSesion'
import { RequiereSesion } from '../sesion/RequiereSesion'
import { apiFalsa, json, jwt, type Pedido, problema, sesionCon } from '../test/apiFalsa'
import { Calendario } from './Calendario'
import { Entrenamiento } from './Entrenamiento'
import { ModoCancha } from './ModoCancha'
import { Registro } from './Registro'

const RUTA = '/api/entrenamientos/1/registro'
const RUTA_ENTRENAMIENTO = '/api/entrenamientos/1'

function bloqueEjercicio(datos: Record<string, unknown> = {}) {
  return {
    bloqueId: 11,
    tipo: 'EJERCICIO',
    titulo: 'Saque',
    duracionMinutos: 15,
    hecho: true,
    minutosReales: null,
    ...datos,
  }
}

function bloqueLibre(datos: Record<string, unknown> = {}) {
  return {
    bloqueId: 12,
    tipo: 'LIBRE',
    titulo: 'Charla',
    duracionMinutos: null,
    hecho: true,
    minutosReales: null,
    ...datos,
  }
}

function registro(datos: Record<string, unknown> = {}): RegistroResponse {
  return {
    entrenamientoId: 1,
    equipoId: 1,
    equipoNombre: 'Sub 16',
    fecha: '2026-03-18',
    hora: '18:30',
    objetivo: 'Mejorar el saque',
    estado: 'PLANIFICADO',
    notaGeneral: null,
    version: null,
    creadoEn: null,
    actualizadoEn: null,
    bloques: [bloqueEjercicio(), bloqueLibre()],
    jugadoras: [
      {
        jugadoraId: 1,
        nombre: 'Ana',
        numero: 7,
        puesto: 'PUNTA',
        activa: true,
        asistencia: null,
        nota: null,
      },
    ],
    ...datos,
  } as RegistroResponse
}

function ecoDe(base: RegistroResponse) {
  let estado = base.estado
  let version = base.version
  let notaGeneral = base.notaGeneral
  let bloques = base.bloques
  let jugadoras = base.jugadoras

  return (pedido: Pedido) => {
    const cuerpo = pedido.cuerpo as RegistroRequest
    version = version === null ? 0 : version + 1
    estado = cuerpo.realizado ? 'REALIZADO' : 'PLANIFICADO'
    notaGeneral = cuerpo.notaGeneral
    bloques = bloques.map((b) => {
      const enviado = cuerpo.bloques.find((x) => x.bloqueId === b.bloqueId)
      return enviado ? { ...b, hecho: enviado.hecho, minutosReales: enviado.minutosReales } : b
    })
    jugadoras = jugadoras.map((j) => {
      const enviada = cuerpo.jugadoras.find((x) => x.jugadoraId === j.jugadoraId)
      return enviada ? { ...j, asistencia: enviada.asistencia, nota: enviada.nota } : { ...j, asistencia: null, nota: null }
    })
    return json({
      ...base,
      estado,
      version,
      notaGeneral,
      creadoEn: base.creadoEn ?? '2026-03-18T20:00:00Z',
      actualizadoEn: '2026-03-18T20:01:00Z',
      bloques,
      jugadoras,
    })
  }
}

function pendiente<T>() {
  let resolver!: (valor: T) => void
  const promesa = new Promise<T>((r) => {
    resolver = r
  })
  return { promesa, resolver }
}

function montar(ruta = '/entrenamientos/1/registro') {
  const router = createMemoryRouter(
    [
      { path: '/entrenamientos/:id/registro', element: <Registro /> },
      { path: '/entrenamientos/:id', element: <p>Pantalla del armado</p> },
      { path: '/calendario', element: <p>Pantalla del calendario</p> },
    ],
    { initialEntries: [ruta] },
  )
  return render(
    <MantineProvider env="test">
      <RouterProvider router={router} />
    </MantineProvider>,
  )
}

async function abrir(nombre = /Sub 16/) {
  montar()
  await screen.findByRole('heading', { name: nombre, level: 1 })
  vi.useFakeTimers()
}

async function avanzar(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })
}

function bloque(nombre: string) {
  return within(screen.getByRole('group', { name: nombre }))
}

function jugadora(nombre: string) {
  return within(screen.getByRole('listitem', { name: nombre }))
}

function de(pedidos: Pedido[], metodo: string) {
  return pedidos.filter((p) => p.metodo === metodo)
}

function estadoGuardado() {
  return screen.getByRole('status')
}

function montarConSesion(estado: EstadoSesion, ruta = '/entrenamientos/1/registro') {
  const sesion: Sesion = {
    sesion: estado,
    entrar: vi.fn(),
    salir: vi.fn(async () => {}),
    reintentarConexion: vi.fn(async () => null),
  }
  const router = createMemoryRouter(
    [
      { path: '/entrenamientos/:id/registro', element: <Registro /> },
      { path: '/entrenamientos/:id/cancha', element: <p>Pantalla de cancha</p> },
      { path: '/entrenamientos/:id', element: <p>Pantalla del armado</p> },
      { path: '/calendario', element: <p>Pantalla del calendario</p> },
      { path: '/', element: <p>Lista offline</p> },
    ],
    { initialEntries: [ruta] },
  )
  return render(
    <MantineProvider env="test">
      <ContextoSesion value={sesion}>
        <RouterProvider router={router} />
      </ContextoSesion>
    </MantineProvider>,
  )
}

function entrenamientoCopia(parcial: Partial<EntrenamientoCompleto> = {}): EntrenamientoCompleto {
  return {
    id: 1,
    equipoId: 1,
    equipoNombre: 'Sub 16',
    fecha: hoy(),
    hora: '18:30',
    objetivo: 'Mejorar el saque',
    estado: 'PLANIFICADO',
    version: 1,
    creadoEn: '2026-03-01T00:00:00Z',
    actualizadoEn: '2026-03-01T00:00:00Z',
    bloques: [],
    ...parcial,
  }
}

beforeEach(async () => {
  invalidarSincronizacion()
  await borrarCopiaLocal()
})

afterEach(async () => {
  vi.useRealTimers()
  invalidarSincronizacion()
  await borrarCopiaLocal()
  await cerrarBaseLocal()
})

describe('Registro', () => {
  it('carga los datos del entrenamiento, los bloques en orden, enlaces y estado Guardado', async () => {
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(registro()),
    })
    montar()

    expect(screen.getByLabelText('Cargando')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { level: 1, name: 'Registro — Sub 16' })).toBeInTheDocument()
    expect(screen.getByText('Planificado')).toBeInTheDocument()
    expect(screen.getByText('miércoles 18 de marzo de 2026 · 18:30')).toBeInTheDocument()
    expect(screen.getByText('Mejorar el saque')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver al armado' })).toHaveAttribute('href', '/entrenamientos/1')
    expect(screen.getByRole('link', { name: 'Volver al calendario' })).toHaveAttribute('href', '/calendario')
    expect(estadoGuardado()).toHaveTextContent('Guardado')
    expect(screen.getByRole('button', { name: 'Marcar como realizado' })).toBeInTheDocument()

    const grupos = screen.getAllByRole('group')
    expect(grupos.map((g) => g.getAttribute('aria-label'))).toEqual(['Bloque 1: Saque', 'Bloque 2: Charla'])

    const primero = bloque('Bloque 1: Saque')
    expect(primero.getByText('Ejercicio')).toBeInTheDocument()
    expect(primero.getByText('Previsto: 15 min')).toBeInTheDocument()
    expect(primero.getByRole('switch', { name: 'Hecho' })).toBeChecked()
    expect(primero.getByLabelText('Minutos reales')).toHaveValue('')

    const segundo = bloque('Bloque 2: Charla')
    expect(segundo.getByText('Libre')).toBeInTheDocument()
    expect(segundo.getByText('Sin duración prevista')).toBeInTheDocument()
    expect(segundo.getByRole('switch', { name: 'Hecho' })).toBeChecked()
    expect(segundo.getByLabelText('Minutos reales')).toHaveValue('')

    expect(screen.getByLabelText('Nota general')).toHaveValue('')
    expect(pedidos).toHaveLength(1)
  })

  it('con un entrenamiento sin bloques lo avisa', async () => {
    apiFalsa({ [`GET ${RUTA}`]: json(registro({ bloques: [], hora: null, objetivo: null })) })
    montar()

    expect(await screen.findByText('Este entrenamiento no tiene bloques.')).toBeInTheDocument()
    expect(screen.getByText('miércoles 18 de marzo de 2026')).toBeInTheDocument()
  })

  it('si falla la carga muestra el detalle y Reintentar vuelve a pedir', async () => {
    let gets = 0
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: () => (++gets === 1 ? problema(500, 'Internal Server Error', 'Falló la base') : json(registro())),
    })
    montar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Falló la base')
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Registro — Sub 16' })).toBeInTheDocument()
    expect(pedidos).toHaveLength(2)
  })

  it('un 404 muestra "Entrenamiento no encontrado" con enlace al calendario', async () => {
    apiFalsa({ [`GET ${RUTA}`]: problema(404, 'Not Found', 'No existe') })
    montar()

    expect(await screen.findByRole('heading', { name: 'Entrenamiento no encontrado' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver al calendario' })).toHaveAttribute('href', '/calendario')
  })

  it('un id no numérico muestra "Entrenamiento no encontrado" sin llamar a la API', () => {
    const pedidos = apiFalsa({})
    montar('/entrenamientos/abc/registro')

    expect(screen.getByRole('heading', { name: 'Entrenamiento no encontrado' })).toBeInTheDocument()
    expect(pedidos).toHaveLength(0)
  })

  it('guarda automáticamente a los 2 s, manda version null la primera vez y preserva jugadoras con datos', async () => {
    const base = registro({
      jugadoras: [
        {
          jugadoraId: 1,
          nombre: 'Ana',
          numero: 7,
          puesto: 'PUNTA',
          activa: true,
          asistencia: 'PRESENTE',
          nota: 'Buen saque',
        },
        {
          jugadoraId: 2,
          nombre: 'Bea',
          numero: 4,
          puesto: 'LIBERO',
          activa: true,
          asistencia: null,
          nota: '   ',
        },
      ],
    })
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(base),
      [`PUT ${RUTA}`]: ecoDe(base),
    })
    await abrir()

    fireEvent.click(bloque('Bloque 1: Saque').getByRole('switch', { name: 'Hecho' }))
    expect(estadoGuardado()).toHaveTextContent('Cambios sin guardar')
    await avanzar(1900)
    fireEvent.change(bloque('Bloque 1: Saque').getByLabelText('Minutos reales'), { target: { value: '0' } })
    fireEvent.change(bloque('Bloque 2: Charla').getByLabelText('Minutos reales'), { target: { value: '05' } })
    fireEvent.change(screen.getByLabelText('Nota general'), { target: { value: '  Muy bien  ' } })
    await avanzar(1900)
    expect(de(pedidos, 'PUT')).toHaveLength(0)

    await avanzar(100)
    const puts = de(pedidos, 'PUT')
    expect(puts).toHaveLength(1)
    expect(puts[0].cuerpo).toEqual({
      notaGeneral: 'Muy bien',
      realizado: false,
      version: null,
      bloques: [
        { bloqueId: 11, hecho: false, minutosReales: 0 },
        { bloqueId: 12, hecho: true, minutosReales: 5 },
      ],
      jugadoras: [{ jugadoraId: 1, asistencia: 'PRESENTE', nota: 'Buen saque' }],
    })
    expect(estadoGuardado()).toHaveTextContent('Guardado')

    fireEvent.change(bloque('Bloque 2: Charla').getByLabelText('Minutos reales'), { target: { value: '' } })
    fireEvent.change(screen.getByLabelText('Nota general'), { target: { value: '   ' } })
    await avanzar(2000)
    expect(de(pedidos, 'PUT')).toHaveLength(2)
    expect(de(pedidos, 'PUT')[1].cuerpo).toEqual({
      notaGeneral: null,
      realizado: false,
      version: 0,
      bloques: [
        { bloqueId: 11, hecho: false, minutosReales: 0 },
        { bloqueId: 12, hecho: true, minutosReales: null },
      ],
      jugadoras: [{ jugadoraId: 1, asistencia: 'PRESENTE', nota: 'Buen saque' }],
    })
  })

  it('valida minutos reales (0 a 600), no guarda ni deja marcar realizado con error y guarda al corregir', async () => {
    const base = registro()
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(base),
      [`PUT ${RUTA}`]: ecoDe(base),
    })
    await abrir()

    fireEvent.change(bloque('Bloque 1: Saque').getByLabelText('Minutos reales'), { target: { value: '601' } })
    expect(bloque('Bloque 1: Saque').getByText('Tiene que ser un número entero de 0 a 600')).toBeInTheDocument()
    expect(estadoGuardado()).toHaveTextContent('Hay datos para corregir')
    expect(screen.getByRole('button', { name: 'Marcar como realizado' })).toBeDisabled()
    await avanzar(10000)
    expect(de(pedidos, 'PUT')).toHaveLength(0)

    fireEvent.change(bloque('Bloque 1: Saque').getByLabelText('Minutos reales'), { target: { value: '1000' } })
    expect(bloque('Bloque 1: Saque').getByText('Tiene que ser un número entero de 0 a 600')).toBeInTheDocument()
    await avanzar(10000)
    expect(de(pedidos, 'PUT')).toHaveLength(0)

    fireEvent.change(bloque('Bloque 1: Saque').getByLabelText('Minutos reales'), { target: { value: '-1' } })
    expect(bloque('Bloque 1: Saque').getByLabelText('Minutos reales')).toHaveValue('1')

    fireEvent.change(bloque('Bloque 1: Saque').getByLabelText('Minutos reales'), { target: { value: '600' } })
    expect(estadoGuardado()).toHaveTextContent('Cambios sin guardar')
    expect(screen.getByRole('button', { name: 'Marcar como realizado' })).toBeEnabled()
    await avanzar(2000)
    expect(de(pedidos, 'PUT')).toHaveLength(1)
    expect(de(pedidos, 'PUT')[0].cuerpo).toMatchObject({
      bloques: [
        { bloqueId: 11, hecho: true, minutosReales: 600 },
        { bloqueId: 12, hecho: true, minutosReales: null },
      ],
    })
  })

  it('encola un PUT a la vez y un cambio durante el guardado no se pierde ni se pisa', async () => {
    const base = registro()
    const responder = ecoDe(base)
    const primero = pendiente<Response>()
    let puts = 0
    let enCurso = 0
    let maximo = 0
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(base),
      [`PUT ${RUTA}`]: async (p) => {
        puts += 1
        enCurso += 1
        maximo = Math.max(maximo, enCurso)
        const respuesta = puts === 1 ? await primero.promesa : responder(p)
        enCurso -= 1
        return respuesta
      },
    })
    await abrir()

    fireEvent.change(screen.getByLabelText('Nota general'), { target: { value: 'Primera' } })
    await avanzar(2000)
    expect(estadoGuardado()).toHaveTextContent('Guardando…')

    fireEvent.change(screen.getByLabelText('Nota general'), { target: { value: 'Segunda' } })
    fireEvent.change(bloque('Bloque 1: Saque').getByLabelText('Minutos reales'), { target: { value: '18' } })
    await avanzar(5000)
    expect(de(pedidos, 'PUT')).toHaveLength(1)

    await act(async () => {
      primero.resolver(responder(de(pedidos, 'PUT')[0]))
    })
    expect(screen.getByLabelText('Nota general')).toHaveValue('Segunda')
    expect(bloque('Bloque 1: Saque').getByLabelText('Minutos reales')).toHaveValue('18')
    expect(estadoGuardado()).toHaveTextContent('Cambios sin guardar')

    await avanzar(2000)
    const lista = de(pedidos, 'PUT')
    expect(lista).toHaveLength(2)
    expect(lista[1].cuerpo).toMatchObject({
      version: 0,
      notaGeneral: 'Segunda',
      bloques: [
        { bloqueId: 11, hecho: true, minutosReales: 18 },
        { bloqueId: 12, hecho: true, minutosReales: null },
      ],
    })
    expect(maximo).toBe(1)
    expect(estadoGuardado()).toHaveTextContent('Guardado')
  })

  it('Marcar como realizado y Volver a planificado cambian el estado de inmediato sin perder lo cargado', async () => {
    const base = registro()
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(base),
      [`PUT ${RUTA}`]: ecoDe(base),
    })
    await abrir()

    fireEvent.change(bloque('Bloque 1: Saque').getByLabelText('Minutos reales'), { target: { value: '12' } })
    fireEvent.change(screen.getByLabelText('Nota general'), { target: { value: 'Gran actitud' } })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Marcar como realizado' }))
    })

    const puts = de(pedidos, 'PUT')
    expect(puts).toHaveLength(1)
    expect(puts[0].cuerpo).toMatchObject({
      realizado: true,
      version: null,
      notaGeneral: 'Gran actitud',
      bloques: [
        { bloqueId: 11, hecho: true, minutosReales: 12 },
        { bloqueId: 12, hecho: true, minutosReales: null },
      ],
    })
    expect(screen.getByText('Realizado')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Volver a planificado' })).toBeInTheDocument()
    expect(estadoGuardado()).toHaveTextContent('Guardado')

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Volver a planificado' }))
    })
    expect(de(pedidos, 'PUT')).toHaveLength(2)
    expect(de(pedidos, 'PUT')[1].cuerpo).toMatchObject({
      realizado: false,
      version: 0,
      notaGeneral: 'Gran actitud',
      bloques: [
        { bloqueId: 11, hecho: true, minutosReales: 12 },
        { bloqueId: 12, hecho: true, minutosReales: null },
      ],
    })
    expect(screen.getByText('Planificado')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Marcar como realizado' })).toBeInTheDocument()
    expect(bloque('Bloque 1: Saque').getByLabelText('Minutos reales')).toHaveValue('12')
    expect(screen.getByLabelText('Nota general')).toHaveValue('Gran actitud')
  })

  it('si falla el PUT muestra el error y Reintentar reenvía la misma intención de estado', async () => {
    const base = registro()
    const responder = ecoDe(base)
    let puts = 0
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(base),
      [`PUT ${RUTA}`]: (p) => (++puts === 1 ? problema(500, 'Internal Server Error', 'Error temporal') : responder(p)),
    })
    await abrir()

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Marcar como realizado' }))
    })
    expect(estadoGuardado()).toHaveTextContent('No se pudo guardar')
    expect(screen.getByRole('alert')).toHaveTextContent('Error temporal')
    expect(screen.getByText('Planificado')).toBeInTheDocument()

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    })
    expect(de(pedidos, 'PUT')).toHaveLength(2)
    expect(de(pedidos, 'PUT')[1].cuerpo).toMatchObject({ realizado: true, version: null })
    expect(screen.getByText('Realizado')).toBeInTheDocument()
    expect(estadoGuardado()).toHaveTextContent('Guardado')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('ante un 409 avisa, detiene el guardado automático y permite cargar la versión guardada', async () => {
    let gets = 0
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: () =>
        ++gets === 1
          ? json(registro())
          : json(
              registro({
                estado: 'REALIZADO',
                version: 5,
                notaGeneral: 'Del otro dispositivo',
                bloques: [bloqueEjercicio({ hecho: false, minutosReales: 20 }), bloqueLibre()],
                jugadoras: [
                  {
                    jugadoraId: 1,
                    nombre: 'Ana',
                    numero: 7,
                    puesto: 'PUNTA',
                    activa: true,
                    asistencia: 'TARDE',
                    nota: 'Llegó 10 min tarde',
                  },
                ],
              }),
            ),
      [`PUT ${RUTA}`]: problema(409, 'Conflict', 'Este registro se guardó desde otro lado.'),
    })
    await abrir()

    fireEvent.change(screen.getByLabelText('Nota general'), { target: { value: 'Mío' } })
    await avanzar(2000)

    expect(estadoGuardado()).toHaveTextContent('No se pudo guardar')
    expect(within(screen.getByRole('alert')).getByText('Otro dispositivo guardó este registro')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Marcar como realizado' })).toBeDisabled()
    expect(de(pedidos, 'PUT')).toHaveLength(1)

    fireEvent.change(screen.getByLabelText('Nota general'), { target: { value: 'Mío otra vez' } })
    await avanzar(10000)
    expect(de(pedidos, 'PUT')).toHaveLength(1)

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Cargar la versión guardada' }))
    })
    expect(screen.getByLabelText('Nota general')).toHaveValue('Del otro dispositivo')
    expect(bloque('Bloque 1: Saque').getByRole('switch', { name: 'Hecho' })).not.toBeChecked()
    expect(bloque('Bloque 1: Saque').getByLabelText('Minutos reales')).toHaveValue('20')
    expect(screen.getByText('Realizado')).toBeInTheDocument()
    expect(estadoGuardado()).toHaveTextContent('Guardado')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(jugadora('Ana').getByRole('button', { name: 'Tarde' })).toHaveAttribute('aria-pressed', 'true')
    expect(jugadora('Ana').getByRole('button', { name: 'Con nota' })).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(jugadora('Ana').getByRole('button', { name: 'Con nota' }))
    expect(jugadora('Ana').getByLabelText('Nota de Ana')).toHaveValue('Llegó 10 min tarde')
  })

  it('un entrenamiento cancelado muestra el aviso y deja todo de solo lectura sin guardar', async () => {
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(
        registro({
          estado: 'CANCELADO',
          notaGeneral: 'Cancelada',
          jugadoras: [
            {
              jugadoraId: 1,
              nombre: 'Ana',
              numero: 7,
              puesto: 'PUNTA',
              activa: true,
              asistencia: 'PRESENTE',
              nota: 'Nota guardada',
            },
          ],
        }),
      ),
    })
    await abrir()

    expect(screen.getByText('Cancelado')).toBeInTheDocument()
    expect(screen.getByText('Entrenamiento cancelado')).toBeInTheDocument()
    expect(bloque('Bloque 1: Saque').getByRole('switch', { name: 'Hecho' })).toBeDisabled()
    expect(bloque('Bloque 1: Saque').getByLabelText('Minutos reales')).toBeDisabled()
    expect(screen.getByLabelText('Nota general')).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Todas presentes' })).toBeDisabled()
    expect(jugadora('Ana').getByRole('button', { name: 'Presente' })).toBeDisabled()
    expect(jugadora('Ana').getByRole('button', { name: 'Ausente' })).toBeDisabled()
    expect(jugadora('Ana').getByRole('button', { name: 'Tarde' })).toBeDisabled()
    expect(jugadora('Ana').getByRole('button', { name: 'Con nota' })).toBeEnabled()
    fireEvent.click(jugadora('Ana').getByRole('button', { name: 'Con nota' }))
    expect(jugadora('Ana').getByLabelText('Nota de Ana')).toHaveValue('Nota guardada')
    expect(jugadora('Ana').getByLabelText('Nota de Ana')).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Marcar como realizado' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Volver a planificado' })).not.toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()

    await avanzar(5000)
    expect(de(pedidos, 'PUT')).toHaveLength(0)
  })

  it('lista jugadoras activas (con y sin número/puesto) y dadas de baja con datos, y avisa cuando está vacía', async () => {
    apiFalsa({
      [`GET ${RUTA}`]: json(
        registro({
          jugadoras: [
            {
              jugadoraId: 1,
              nombre: 'Ana',
              numero: 7,
              puesto: 'PUNTA',
              activa: true,
              asistencia: null,
              nota: null,
            },
            {
              jugadoraId: 2,
              nombre: 'Bea',
              numero: null,
              puesto: null,
              activa: true,
              asistencia: null,
              nota: null,
            },
            {
              jugadoraId: 3,
              nombre: 'Cata',
              numero: 12,
              puesto: 'LIBERO',
              activa: false,
              asistencia: 'AUSENTE',
              nota: 'Lesión leve',
            },
          ],
        }),
      ),
    })
    montar()

    expect(await screen.findByRole('heading', { level: 2, name: 'Asistencia y notas' })).toBeInTheDocument()
    const items = screen.getAllByRole('listitem')
    expect(items.map((el) => el.getAttribute('aria-label'))).toEqual(['Ana', 'Bea', 'Cata'])

    const ana = jugadora('Ana')
    expect(ana.getByText('N.º 7 · Punta')).toBeInTheDocument()
    expect(ana.queryByText('De baja')).not.toBeInTheDocument()
    expect(ana.getByRole('button', { name: 'Presente' })).toHaveAttribute('aria-pressed', 'false')
    expect(ana.getByRole('button', { name: 'Ausente' })).toHaveAttribute('aria-pressed', 'false')
    expect(ana.getByRole('button', { name: 'Tarde' })).toHaveAttribute('aria-pressed', 'false')
    expect(ana.getByRole('button', { name: 'Nota' })).toHaveAttribute('aria-expanded', 'false')

    const bea = jugadora('Bea')
    expect(bea.queryByText(/N\.º/)).not.toBeInTheDocument()
    expect(bea.queryByText('De baja')).not.toBeInTheDocument()

    const cata = jugadora('Cata')
    expect(cata.getByText('De baja')).toBeInTheDocument()
    expect(cata.getByText('N.º 12 · Líbero')).toBeInTheDocument()
    expect(cata.getByRole('button', { name: 'Ausente' })).toHaveAttribute('aria-pressed', 'true')
    expect(cata.getByRole('button', { name: 'Con nota' })).toHaveAttribute('aria-expanded', 'false')
  })

  it('sin jugadoras en el registro muestra el mensaje vacío y oculta Todas presentes', async () => {
    apiFalsa({ [`GET ${RUTA}`]: json(registro({ jugadoras: [] })) })
    montar()

    expect(await screen.findByText('No hay jugadoras en este registro.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Todas presentes' })).not.toBeInTheDocument()
  })

  it('permite marcar, cambiar y desmarcar asistencia guardando automáticamente', async () => {
    const base = registro()
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(base),
      [`PUT ${RUTA}`]: ecoDe(base),
    })
    await abrir()

    const ana = jugadora('Ana')
    expect(ana.getByRole('button', { name: 'Presente' })).toHaveAttribute('aria-pressed', 'false')
    expect(ana.getByRole('button', { name: 'Ausente' })).toHaveAttribute('aria-pressed', 'false')
    expect(ana.getByRole('button', { name: 'Tarde' })).toHaveAttribute('aria-pressed', 'false')

    fireEvent.click(ana.getByRole('button', { name: 'Presente' }))
    expect(ana.getByRole('button', { name: 'Presente' })).toHaveAttribute('aria-pressed', 'true')
    await avanzar(2000)
    expect(de(pedidos, 'PUT')).toHaveLength(1)
    expect(de(pedidos, 'PUT')[0].cuerpo).toMatchObject({
      jugadoras: [{ jugadoraId: 1, asistencia: 'PRESENTE', nota: null }],
    })

    fireEvent.click(ana.getByRole('button', { name: 'Tarde' }))
    expect(ana.getByRole('button', { name: 'Presente' })).toHaveAttribute('aria-pressed', 'false')
    expect(ana.getByRole('button', { name: 'Tarde' })).toHaveAttribute('aria-pressed', 'true')
    await avanzar(2000)
    expect(de(pedidos, 'PUT')).toHaveLength(2)
    expect(de(pedidos, 'PUT')[1].cuerpo).toMatchObject({
      version: 0,
      jugadoras: [{ jugadoraId: 1, asistencia: 'TARDE', nota: null }],
    })

    fireEvent.click(ana.getByRole('button', { name: 'Tarde' }))
    expect(ana.getByRole('button', { name: 'Tarde' })).toHaveAttribute('aria-pressed', 'false')
    await avanzar(2000)
    expect(de(pedidos, 'PUT')).toHaveLength(3)
    expect(de(pedidos, 'PUT')[2].cuerpo).toMatchObject({
      version: 1,
      jugadoras: [],
    })
  })

  it('Todas presentes marca presentes a todas las jugadoras visibles preservando notas y sin repetir PUT', async () => {
    const base = registro({
      jugadoras: [
        {
          jugadoraId: 1,
          nombre: 'Ana',
          numero: 7,
          puesto: 'PUNTA',
          activa: true,
          asistencia: null,
          nota: null,
        },
        {
          jugadoraId: 2,
          nombre: 'Bea',
          numero: 4,
          puesto: 'ARMADORA',
          activa: true,
          asistencia: 'AUSENTE',
          nota: null,
        },
        {
          jugadoraId: 3,
          nombre: 'Cata',
          numero: 12,
          puesto: 'LIBERO',
          activa: false,
          asistencia: 'TARDE',
          nota: 'Se suma luego',
        },
      ],
    })
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(base),
      [`PUT ${RUTA}`]: ecoDe(base),
    })
    await abrir()

    fireEvent.click(screen.getByRole('button', { name: 'Todas presentes' }))
    expect(jugadora('Ana').getByRole('button', { name: 'Presente' })).toHaveAttribute('aria-pressed', 'true')
    expect(jugadora('Bea').getByRole('button', { name: 'Presente' })).toHaveAttribute('aria-pressed', 'true')
    expect(jugadora('Cata').getByRole('button', { name: 'Presente' })).toHaveAttribute('aria-pressed', 'true')

    await avanzar(2000)
    expect(de(pedidos, 'PUT')).toHaveLength(1)
    expect(de(pedidos, 'PUT')[0].cuerpo).toMatchObject({
      jugadoras: [
        { jugadoraId: 1, asistencia: 'PRESENTE', nota: null },
        { jugadoraId: 2, asistencia: 'PRESENTE', nota: null },
        { jugadoraId: 3, asistencia: 'PRESENTE', nota: 'Se suma luego' },
      ],
    })

    fireEvent.click(screen.getByRole('button', { name: 'Todas presentes' }))
    await avanzar(5000)
    expect(de(pedidos, 'PUT')).toHaveLength(1)
  })

  it('abre, edita, valida hasta 2000 caracteres y recorta la nota individual', async () => {
    const base = registro()
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(base),
      [`PUT ${RUTA}`]: ecoDe(base),
    })
    await abrir()

    const ana = jugadora('Ana')
    expect(ana.queryByLabelText('Nota de Ana')).not.toBeInTheDocument()
    fireEvent.click(ana.getByRole('button', { name: 'Nota' }))
    expect(ana.getByRole('button', { name: 'Nota' })).toHaveAttribute('aria-expanded', 'true')
    expect(ana.getByLabelText('Nota de Ana')).toHaveValue('')

    fireEvent.click(ana.getByRole('button', { name: 'Nota' }))
    expect(ana.queryByLabelText('Nota de Ana')).not.toBeInTheDocument()

    fireEvent.click(ana.getByRole('button', { name: 'Nota' }))
    fireEvent.change(ana.getByLabelText('Nota de Ana'), { target: { value: '  Buen bloqueo  ' } })
    expect(ana.getByRole('button', { name: 'Con nota' })).toHaveAttribute('aria-expanded', 'true')
    await avanzar(2000)
    expect(de(pedidos, 'PUT')).toHaveLength(1)
    expect(de(pedidos, 'PUT')[0].cuerpo).toMatchObject({
      jugadoras: [{ jugadoraId: 1, asistencia: null, nota: 'Buen bloqueo' }],
    })

    fireEvent.change(ana.getByLabelText('Nota de Ana'), { target: { value: 'a'.repeat(2001) } })
    expect(ana.getByText('La nota no puede superar los 2000 caracteres')).toBeInTheDocument()
    expect(estadoGuardado()).toHaveTextContent('Hay datos para corregir')
    expect(screen.getByRole('button', { name: 'Marcar como realizado' })).toBeDisabled()
    await avanzar(10000)
    expect(de(pedidos, 'PUT')).toHaveLength(1)

    const exacta = 'a'.repeat(2000)
    fireEvent.change(ana.getByLabelText('Nota de Ana'), { target: { value: `  ${exacta}  ` } })
    expect(estadoGuardado()).toHaveTextContent('Cambios sin guardar')
    expect(screen.getByRole('button', { name: 'Marcar como realizado' })).toBeEnabled()
    await avanzar(2000)
    expect(de(pedidos, 'PUT')).toHaveLength(2)
    expect(de(pedidos, 'PUT')[1].cuerpo).toMatchObject({
      version: 0,
      jugadoras: [{ jugadoraId: 1, asistencia: null, nota: exacta }],
    })

    fireEvent.change(ana.getByLabelText('Nota de Ana'), { target: { value: '   ' } })
    expect(ana.getByRole('button', { name: 'Nota' })).toHaveAttribute('aria-expanded', 'true')
    await avanzar(2000)
    expect(de(pedidos, 'PUT')).toHaveLength(3)
    expect(de(pedidos, 'PUT')[2].cuerpo).toMatchObject({
      version: 1,
      jugadoras: [],
    })
  })

  it('al salir con cambios válidos manda el PUT inmediato', async () => {
    const base = registro()
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(base),
      [`PUT ${RUTA}`]: ecoDe(base),
    })
    await abrir()

    fireEvent.change(screen.getByLabelText('Nota general'), { target: { value: 'Salí rápido' } })
    await act(async () => {
      fireEvent.click(screen.getByRole('link', { name: 'Volver al calendario' }))
    })

    expect(screen.getByText('Pantalla del calendario')).toBeInTheDocument()
    expect(de(pedidos, 'PUT')).toHaveLength(1)
    expect(de(pedidos, 'PUT')[0].cuerpo).toMatchObject({ notaGeneral: 'Salí rápido', version: null })
  })

  it('al volver al armado o al calendario, la siguiente pantalla espera a que termine el guardado de salida', async () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    )
    const base = registro()
    const guardado = pendiente<Response>()
    let getsArmado = 0
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: json(base),
      [`PUT ${RUTA}`]: () => guardado.promesa,
      [`GET ${RUTA_ENTRENAMIENTO}`]: () => {
        getsArmado += 1
        return json({
          id: 1,
          equipoId: 1,
          equipoNombre: 'Sub 16',
          fecha: '2026-03-18',
          hora: '18:30',
          objetivo: 'Mejorar el saque',
          estado: 'REALIZADO',
          version: 4,
          creadoEn: '2026-03-01T00:00:00Z',
          actualizadoEn: '2026-03-01T00:00:00Z',
          bloques: [],
        })
      },
    })
    const router = createMemoryRouter(
      [
        { path: '/entrenamientos/:id/registro', element: <Registro /> },
        { path: '/entrenamientos/:id', element: <Entrenamiento /> },
        { path: '/calendario', element: <Calendario /> },
      ],
      { initialEntries: ['/entrenamientos/1/registro'] },
    )
    render(
      <MantineProvider env="test">
        <RouterProvider router={router} />
      </MantineProvider>,
    )
    await screen.findByRole('heading', { level: 1, name: 'Registro — Sub 16' })

    fireEvent.change(screen.getByLabelText('Nota general'), { target: { value: 'Antes de salir' } })
    await act(async () => {
      fireEvent.click(screen.getByRole('link', { name: 'Volver al armado' }))
    })
    expect(de(pedidos, 'PUT')).toHaveLength(1)
    expect(getsArmado).toBe(0)

    await act(async () => {
      guardado.resolver(ecoDe(base)(de(pedidos, 'PUT')[0]))
    })
    await waitFor(() => expect(getsArmado).toBe(1))
    expect(await screen.findByRole('heading', { name: 'Sub 16' })).toBeInTheDocument()
  })

  it('al abrir el registro desde el armado con cambios pendientes, espera al PUT del armado', async () => {
    const guardado = pendiente<Response>()
    let getsRegistro = 0
    const pedidos = apiFalsa({
      [`GET ${RUTA_ENTRENAMIENTO}`]: json({
        id: 1,
        equipoId: 1,
        equipoNombre: 'Sub 16',
        fecha: '2026-03-18',
        hora: '18:30',
        objetivo: 'Viejo',
        estado: 'PLANIFICADO',
        version: 3,
        creadoEn: '2026-03-01T00:00:00Z',
        actualizadoEn: '2026-03-01T00:00:00Z',
        bloques: [],
      }),
      [`PUT ${RUTA_ENTRENAMIENTO}`]: () => guardado.promesa,
      [`GET ${RUTA}`]: () => {
        getsRegistro += 1
        return json(registro({ objetivo: 'Nuevo', bloques: [] }))
      },
    })
    const router = createMemoryRouter(
      [
        { path: '/entrenamientos/:id', element: <Entrenamiento /> },
        { path: '/entrenamientos/:id/registro', element: <Registro /> },
      ],
      { initialEntries: ['/entrenamientos/1'] },
    )
    render(
      <MantineProvider env="test">
        <RouterProvider router={router} />
      </MantineProvider>,
    )
    await screen.findByRole('heading', { name: 'Sub 16' })

    fireEvent.change(screen.getByLabelText('Objetivo'), { target: { value: 'Nuevo' } })
    await act(async () => {
      fireEvent.click(screen.getByRole('link', { name: 'Abrir registro' }))
    })
    expect(de(pedidos, 'PUT')).toHaveLength(1)
    expect(getsRegistro).toBe(0)

    await act(async () => {
      guardado.resolver(
        json({
          id: 1,
          equipoId: 1,
          equipoNombre: 'Sub 16',
          fecha: '2026-03-18',
          hora: '18:30',
          objetivo: 'Nuevo',
          estado: 'PLANIFICADO',
          version: 4,
          creadoEn: '2026-03-01T00:00:00Z',
          actualizadoEn: '2026-03-01T00:00:00Z',
          bloques: [],
        }),
      )
    })
    await waitFor(() => expect(getsRegistro).toBe(1))
    expect(await screen.findByText('Nuevo')).toBeInTheDocument()
  })

  it('dentro de Marco marca Calendario como activo', async () => {
    apiFalsa({
      'POST /api/auth/refresh': sesionCon(jwt()),
      [`GET ${RUTA}`]: json(registro()),
    })
    const router = createMemoryRouter(
      [
        {
          element: <ProveedorSesion />,
          children: [
            {
              element: <RequiereSesion />,
              children: [
                {
                  element: <Marco />,
                  children: [{ path: '/entrenamientos/:id/registro', element: <Registro /> }],
                },
              ],
            },
          ],
        },
      ],
      { initialEntries: ['/entrenamientos/1/registro'] },
    )
    render(
      <MantineProvider env="test">
        <RouterProvider router={router} />
      </MantineProvider>,
    )

    expect(await screen.findByRole('heading', { level: 1, name: 'Registro — Sub 16' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Calendario' })).toHaveAttribute('data-active', 'true')
    expect(screen.getByRole('link', { name: 'Inicio' })).not.toHaveAttribute('data-active')
  })

  it('en modo sin conexión carga desde la copia local, edita bloques, asistencia, notas y estado, y recupera al reabrir sin red', async () => {
    const fechaHoy = hoy()
    const base = registro({ fecha: fechaHoy, version: 2 })
    await guardarCopiaLocal(1, [entrenamientoCopia({ fecha: fechaHoy })], { registros: [base] })
    const pedidos = apiFalsa({})

    const { unmount } = montarConSesion({
      estado: 'modo-offline',
      usuarioId: 1,
      actualizadoEn: '2026-12-19T10:00:00Z',
    })

    expect(await screen.findByRole('heading', { level: 1, name: 'Registro — Sub 16' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver a los entrenamientos descargados' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: 'Abrir en la cancha' })).toHaveAttribute(
      'href',
      '/entrenamientos/1/cancha',
    )

    fireEvent.click(bloque('Bloque 1: Saque').getByRole('switch', { name: 'Hecho' }))
    fireEvent.change(bloque('Bloque 1: Saque').getByLabelText('Minutos reales'), { target: { value: '18' } })
    fireEvent.change(screen.getByLabelText('Nota general'), { target: { value: 'Gran práctica' } })
    fireEvent.click(jugadora('Ana').getByRole('button', { name: 'Tarde' }))
    fireEvent.click(jugadora('Ana').getByRole('button', { name: 'Nota' }))
    fireEvent.change(jugadora('Ana').getByLabelText('Nota de Ana'), { target: { value: 'Llegó por tráfico' } })
    fireEvent.click(screen.getByRole('button', { name: 'Marcar como realizado' }))

    expect(estadoGuardado()).toHaveTextContent('Guardado en este dispositivo')
    expect(screen.getByText('Realizado')).toBeInTheDocument()
    await waitFor(async () => {
      const pendiente = await leerRegistroPendiente(1, 1)
      expect(pendiente?.cuerpo.realizado).toBe(true)
      expect(pendiente?.cuerpo.notaGeneral).toBe('Gran práctica')
      expect(pendiente?.cuerpo.bloques[0]).toMatchObject({ bloqueId: 11, hecho: false, minutosReales: 18 })
      expect(pendiente?.cuerpo.jugadoras).toEqual([
        { jugadoraId: 1, asistencia: 'TARDE', nota: 'Llegó por tráfico' },
      ])
    })
    expect(pedidos).toHaveLength(0)

    // Cierra y vuelve a abrir en modo offline: recupera todos los cambios.
    unmount()
    montarConSesion({
      estado: 'modo-offline',
      usuarioId: 1,
      actualizadoEn: '2026-12-19T10:00:00Z',
    })

    expect(await screen.findByRole('heading', { level: 1, name: 'Registro — Sub 16' })).toBeInTheDocument()
    expect(estadoGuardado()).toHaveTextContent('Guardado en este dispositivo')
    expect(screen.getByText('Realizado')).toBeInTheDocument()
    expect(bloque('Bloque 1: Saque').getByRole('switch', { name: 'Hecho' })).not.toBeChecked()
    expect(bloque('Bloque 1: Saque').getByLabelText('Minutos reales')).toHaveValue('18')
    expect(screen.getByLabelText('Nota general')).toHaveValue('Gran práctica')
    expect(jugadora('Ana').getByRole('button', { name: 'Tarde' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(jugadora('Ana').getByRole('button', { name: 'Con nota' }))
    expect(jugadora('Ana').getByLabelText('Nota de Ana')).toHaveValue('Llegó por tráfico')
    expect(pedidos).toHaveLength(0)
  })

  it('ante fallo de red en GET carga la copia local con sus pendientes, y ante fallo de red en PUT conserva el cambio en el dispositivo', async () => {
    const fechaHoy = hoy()
    const base = registro({ fecha: fechaHoy, version: 1 })
    await guardarCopiaLocal(1, [entrenamientoCopia({ fecha: fechaHoy })], { registros: [base] })
    await guardarRegistroPendiente(1, 1, {
      notaGeneral: 'Previa offline',
      realizado: false,
      version: 1,
      bloques: [
        { bloqueId: 11, hecho: true, minutosReales: 12 },
        { bloqueId: 12, hecho: true, minutosReales: null },
      ],
      jugadoras: [],
    })

    apiFalsa({
      [`GET ${RUTA}`]: new TypeError('sin red'),
    })
    const { unmount } = montarConSesion({
      estado: 'con-sesion',
      usuario: { id: 1, rol: 'COACH', debeCambiarPassword: false },
    })
    expect(await screen.findByLabelText('Nota general')).toHaveValue('Previa offline')
    expect(estadoGuardado()).toHaveTextContent('Guardado en este dispositivo')
    unmount()

    // Ahora GET funciona, luego PUT falla por red: queda guardado en el dispositivo.
    apiFalsa({
      [`GET ${RUTA}`]: json(base),
      [`PUT ${RUTA}`]: new TypeError('sin red'),
    })
    montarConSesion({
      estado: 'con-sesion',
      usuario: { id: 1, rol: 'COACH', debeCambiarPassword: false },
    })
    expect(await screen.findByLabelText('Nota general')).toHaveValue('Previa offline')
    await waitFor(async () => expect(estadoGuardado()).toHaveTextContent('Guardado en este dispositivo'))
    expect((await leerRegistroPendiente(1, 1))?.cuerpo.notaGeneral).toBe('Previa offline')
  })

  it('con sesión activa guarda primero en el dispositivo, limpia el pendiente al aceptar el servidor y lo marca en conflicto en 409', async () => {
    const fechaHoy = hoy()
    const base = registro({ fecha: fechaHoy, version: 1 })
    const responder = ecoDe(base)
    await guardarCopiaLocal(1, [entrenamientoCopia({ fecha: fechaHoy })], { registros: [base] })

    let respuestaPut: 'ok' | '409' = 'ok'
    let gets = 0
    apiFalsa({
      [`GET ${RUTA}`]: () =>
        ++gets === 1 ? json(base) : json(registro({ fecha: fechaHoy, version: 9, notaGeneral: 'Servidor' })),
      [`PUT ${RUTA}`]: (p) =>
        respuestaPut === 'ok' ? responder(p) : problema(409, 'Conflict', 'Modificado en otro dispositivo'),
    })

    montarConSesion({
      estado: 'con-sesion',
      usuario: { id: 1, rol: 'COACH', debeCambiarPassword: false },
    })
    await screen.findByRole('heading', { level: 1, name: 'Registro — Sub 16' })

    fireEvent.change(screen.getByLabelText('Nota general'), { target: { value: 'Guardado ok' } })
    expect(estadoGuardado()).toHaveTextContent('Cambios sin guardar')
    await waitFor(async () => expect((await leerRegistroPendiente(1, 1))?.cuerpo.notaGeneral).toBe('Guardado ok'))

    await waitFor(async () => expect(await leerRegistroPendiente(1, 1)).toBeNull(), { timeout: 4000 })
    expect(estadoGuardado()).toHaveTextContent('Guardado')
    expect((await leerRegistroLocal(1, 1))?.notaGeneral).toBe('Guardado ok')

    // Provoca 409: marca el pendiente en conflicto y "Cargar la versión guardada" lo limpia.
    respuestaPut = '409'
    fireEvent.change(screen.getByLabelText('Nota general'), { target: { value: 'En conflicto' } })
    expect(await screen.findByText('Otro dispositivo guardó este registro', {}, { timeout: 4000 })).toBeInTheDocument()
    await waitFor(async () => expect((await leerRegistroPendiente(1, 1))?.conflicto).toBe(true))

    fireEvent.click(screen.getByRole('button', { name: 'Cargar la versión guardada' }))
    await waitFor(() => expect(screen.getByLabelText('Nota general')).toHaveValue('Servidor'))
    await waitFor(async () => expect(await leerRegistroPendiente(1, 1)).toBeNull())
  })

  it('en modo sin conexión un entrenamiento CANCELADO sigue de solo lectura', async () => {
    const fechaHoy = hoy()
    const baseCancelado = registro({ fecha: fechaHoy, estado: 'CANCELADO', version: 1 })
    await guardarRegistroPendiente(
      1,
      1,
      { notaGeneral: 'Ignorar', realizado: true, version: 1, bloques: [], jugadoras: [] },
      { registroBase: baseCancelado },
    )
    const pedidos = apiFalsa({})

    montarConSesion({
      estado: 'modo-offline',
      usuarioId: 1,
      actualizadoEn: '2026-12-19T10:00:00Z',
    })

    expect(await screen.findByText('Entrenamiento cancelado')).toBeInTheDocument()
    expect(screen.getByLabelText('Nota general')).toBeDisabled()
    expect(bloque('Bloque 1: Saque').getByRole('switch', { name: 'Hecho' })).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Marcar como realizado' })).not.toBeInTheDocument()
    expect(pedidos).toHaveLength(0)
  })

  it('ante un 409 al marcar como realizado permite conservar entera la versión de este dispositivo sin combinar', async () => {
    const fechaHoy = hoy()
    const base = registro({ fecha: fechaHoy, version: 1 })
    const delOtro = registro({
      fecha: fechaHoy,
      version: 4,
      estado: 'PLANIFICADO',
      notaGeneral: 'Del otro dispositivo',
      bloques: [bloqueEjercicio({ hecho: false, minutosReales: 55 }), bloqueLibre()],
      jugadoras: [
        {
          jugadoraId: 1,
          nombre: 'Ana',
          numero: 7,
          puesto: 'PUNTA',
          activa: true,
          asistencia: 'AUSENTE',
          nota: 'Nota del otro',
        },
      ],
    })
    await guardarCopiaLocal(1, [entrenamientoCopia({ fecha: fechaHoy })], { registros: [base] })

    let gets = 0
    let puts = 0
    const pedidos = apiFalsa({
      [`GET ${RUTA}`]: () => (++gets === 1 ? json(base) : json(delOtro)),
      [`PUT ${RUTA}`]: (p) => {
        puts += 1
        if (puts === 1) {
          return problema(409, 'Conflict', 'Modificado en otro dispositivo')
        }
        const cuerpo = p.cuerpo as RegistroRequest
        return json(
          registro({
            fecha: fechaHoy,
            version: 5,
            estado: cuerpo.realizado ? 'REALIZADO' : 'PLANIFICADO',
            notaGeneral: cuerpo.notaGeneral,
            bloques: base.bloques.map((b) => {
              const enviado = cuerpo.bloques.find((x) => x.bloqueId === b.bloqueId)
              return enviado ? { ...b, hecho: enviado.hecho, minutosReales: enviado.minutosReales } : b
            }),
            jugadoras: base.jugadoras.map((j) => {
              const enviado = cuerpo.jugadoras.find((x) => x.jugadoraId === j.jugadoraId)
              return enviado
                ? { ...j, asistencia: enviado.asistencia, nota: enviado.nota }
                : { ...j, asistencia: null, nota: null }
            }),
          }),
        )
      },
    })

    montarConSesion({
      estado: 'con-sesion',
      usuario: { id: 1, rol: 'COACH', debeCambiarPassword: false },
    })
    await screen.findByRole('heading', { level: 1, name: 'Registro — Sub 16' })

    fireEvent.change(screen.getByLabelText('Nota general'), { target: { value: 'Versión local completa' } })
    fireEvent.change(bloque('Bloque 1: Saque').getByLabelText('Minutos reales'), { target: { value: '18' } })
    fireEvent.click(jugadora('Ana').getByRole('button', { name: 'Presente' }))
    fireEvent.click(screen.getByRole('button', { name: 'Marcar como realizado' }))

    expect(await screen.findByText('Otro dispositivo guardó este registro', {}, { timeout: 4000 })).toBeInTheDocument()
    await waitFor(async () => expect((await leerRegistroPendiente(1, 1))?.conflicto).toBe(true))

    fireEvent.click(screen.getByRole('button', { name: 'Usar la versión de este dispositivo' }))

    await waitFor(() => expect(estadoGuardado()).toHaveTextContent('Guardado'))
    await waitFor(async () => expect(await leerRegistroPendiente(1, 1)).toBeNull())
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Nota general')).toHaveValue('Versión local completa')
    expect(bloque('Bloque 1: Saque').getByLabelText('Minutos reales')).toHaveValue('18')
    expect(bloque('Bloque 1: Saque').getByRole('switch', { name: 'Hecho' })).toBeChecked()
    expect(jugadora('Ana').getByRole('button', { name: 'Presente' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('Realizado')).toBeInTheDocument()

    const putResolucion = de(pedidos, 'PUT')[1]
    expect(putResolucion.cuerpo).toMatchObject({
      version: 4,
      realizado: true,
      notaGeneral: 'Versión local completa',
      bloques: [
        { bloqueId: 11, hecho: true, minutosReales: 18 },
        { bloqueId: 12, hecho: true, minutosReales: null },
      ],
      jugadoras: [{ jugadoraId: 1, asistencia: 'PRESENTE', nota: null }],
    })
    expect((await leerRegistroLocal(1, 1))?.version).toBe(5)
    expect((await leerRegistroLocal(1, 1))?.notaGeneral).toBe('Versión local completa')
  })

  it('con un pendiente marcado en conflicto en segundo plano permite elegir cualquiera de las dos versiones enteras', async () => {
    const fechaHoy = hoy()
    const baseServidor = registro({
      fecha: fechaHoy,
      version: 7,
      estado: 'PLANIFICADO',
      notaGeneral: 'Servidor v7',
      bloques: [bloqueEjercicio({ hecho: false, minutosReales: 30 }), bloqueLibre()],
    })
    await guardarCopiaLocal(1, [entrenamientoCopia({ fecha: fechaHoy })], { registros: [baseServidor] })
    await guardarRegistroPendiente(
      1,
      1,
      {
        notaGeneral: 'Borrador offline v1',
        realizado: true,
        version: 1,
        bloques: [
          { bloqueId: 11, hecho: true, minutosReales: 14 },
          { bloqueId: 12, hecho: true, minutosReales: null },
        ],
        jugadoras: [{ jugadoraId: 1, asistencia: 'TARDE', nota: 'Tráfico' }],
      },
      { registroBase: baseServidor, conflicto: true },
    )

    apiFalsa({
      [`GET ${RUTA}`]: json(baseServidor),
      [`PUT ${RUTA}`]: problema(500, 'Internal Server Error', 'Falló al guardar'),
    })

    montarConSesion({
      estado: 'con-sesion',
      usuario: { id: 1, rol: 'COACH', debeCambiarPassword: false },
    })

    expect(await screen.findByText('Otro dispositivo guardó este registro')).toBeInTheDocument()
    expect(screen.getByLabelText('Nota general')).toHaveValue('Borrador offline v1')
    expect(screen.getByText('Realizado')).toBeInTheDocument()

    // Si falla el reintento, mantiene el conflicto y el pendiente local.
    fireEvent.click(screen.getByRole('button', { name: 'Usar la versión de este dispositivo' }))
    expect(await screen.findByText('Falló al guardar')).toBeInTheDocument()
    expect((await leerRegistroPendiente(1, 1))?.conflicto).toBe(true)

    // Al elegir la versión guardada, descarta el pendiente y carga entera la del servidor.
    fireEvent.click(screen.getByRole('button', { name: 'Cargar la versión guardada' }))
    await waitFor(() => expect(screen.getByLabelText('Nota general')).toHaveValue('Servidor v7'))
    await waitFor(async () => expect(await leerRegistroPendiente(1, 1)).toBeNull())
    expect(bloque('Bloque 1: Saque').getByLabelText('Minutos reales')).toHaveValue('30')
    expect(bloque('Bloque 1: Saque').getByRole('switch', { name: 'Hecho' })).not.toBeChecked()
    expect(screen.getByText('Planificado')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(estadoGuardado()).toHaveTextContent('Guardado')
  })

  it('prellena minutos reales desde el cronómetro de modo cancha al abrir el registro online (incluso corriendo), permite corregir y guarda', async () => {
    const fechaHoy = hoy()
    const ent: EntrenamientoCompleto = entrenamientoCopia({
      fecha: fechaHoy,
      bloques: [
        {
          id: 11,
          tipo: 'LIBRE',
          titulo: 'Saque',
          duracionMinutos: 15,
          notas: null,
          ejercicioId: null,
          ejercicio: null,
          asignaciones: [],
        },
        {
          id: 12,
          tipo: 'LIBRE',
          titulo: 'Charla',
          duracionMinutos: null,
          notas: null,
          ejercicioId: null,
          ejercicio: null,
          asignaciones: [],
        },
      ],
    })
    const base = registro({ fecha: fechaHoy, version: 1 })
    const responder = ecoDe(base)
    const pedidos = apiFalsa({
      [`GET ${RUTA_ENTRENAMIENTO}`]: json(ent),
      [`GET ${RUTA}`]: json(base),
      [`PUT ${RUTA}`]: responder,
    })

    const sesion: Sesion = {
      sesion: {
        estado: 'con-sesion',
        usuario: { id: 1, rol: 'COACH', debeCambiarPassword: false },
      },
      entrar: vi.fn(),
      salir: vi.fn(async () => {}),
      reintentarConexion: vi.fn(async () => null),
    }
    const router = createMemoryRouter(
      [
        { path: '/entrenamientos/:id/cancha', element: <ModoCancha /> },
        { path: '/entrenamientos/:id/registro', element: <Registro /> },
      ],
      { initialEntries: ['/entrenamientos/1/cancha'] },
    )
    render(
      <MantineProvider env="test">
        <ContextoSesion value={sesion}>
          <RouterProvider router={router} />
        </ContextoSesion>
      </MantineProvider>,
    )

    expect(await screen.findByText('Bloque 1 de 2')).toBeInTheDocument()
    vi.useFakeTimers()
    const crono = within(screen.getByRole('group', { name: 'Cronómetro' }))
    fireEvent.click(crono.getByRole('button', { name: 'Iniciar' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(14 * 60_000 + 35_000)
    })
    // Navega con el cronómetro todavía corriendo: bloque 1 se redondea a 15 min y bloque 2 queda vacío.
    fireEvent.click(screen.getByRole('link', { name: 'Abrir registro' }))
    vi.useRealTimers()
    expect(await screen.findByRole('heading', { level: 1, name: 'Registro — Sub 16' })).toBeInTheDocument()
    expect(bloque('Bloque 1: Saque').getByLabelText('Minutos reales')).toHaveValue('15')
    expect(bloque('Bloque 2: Charla').getByLabelText('Minutos reales')).toHaveValue('')

    // El usuario corrige manualmente a 18 min y el PUT guarda 18 para bloque 1 y null para bloque 2.
    fireEvent.change(bloque('Bloque 1: Saque').getByLabelText('Minutos reales'), { target: { value: '18' } })
    await waitFor(() => expect(de(pedidos, 'PUT')).toHaveLength(1), { timeout: 4000 })
    const cuerpo = de(pedidos, 'PUT')[0].cuerpo as RegistroRequest
    expect(cuerpo.bloques).toEqual([
      { bloqueId: 11, hecho: true, minutosReales: 18 },
      { bloqueId: 12, hecho: true, minutosReales: null },
    ])
  })

  it('en modo-offline prellena desde el cronómetro de modo cancha y guarda localmente sin tocar la red', async () => {
    const fechaHoy = hoy()
    const ent: EntrenamientoCompleto = entrenamientoCopia({
      fecha: fechaHoy,
      bloques: [
        {
          id: 11,
          tipo: 'LIBRE',
          titulo: 'Saque',
          duracionMinutos: 15,
          notas: null,
          ejercicioId: null,
          ejercicio: null,
          asignaciones: [],
        },
        {
          id: 12,
          tipo: 'LIBRE',
          titulo: 'Charla',
          duracionMinutos: null,
          notas: null,
          ejercicioId: null,
          ejercicio: null,
          asignaciones: [],
        },
      ],
    })
    await guardarCopiaLocal(1, [ent], { registros: [registro({ fecha: fechaHoy, version: 1 })] })
    const pedidos = apiFalsa({})

    const sesion: Sesion = {
      sesion: {
        estado: 'modo-offline',
        usuarioId: 1,
        actualizadoEn: '2026-12-19T10:00:00Z',
      },
      entrar: vi.fn(),
      salir: vi.fn(async () => {}),
      reintentarConexion: vi.fn(async () => null),
    }
    const router = createMemoryRouter(
      [
        { path: '/entrenamientos/:id/cancha', element: <ModoCancha /> },
        { path: '/entrenamientos/:id/registro', element: <Registro /> },
      ],
      { initialEntries: ['/entrenamientos/1/cancha'] },
    )
    render(
      <MantineProvider env="test">
        <ContextoSesion value={sesion}>
          <RouterProvider router={router} />
        </ContextoSesion>
      </MantineProvider>,
    )

    expect(await screen.findByText('Bloque 1 de 2')).toBeInTheDocument()
    vi.useFakeTimers()
    const crono = within(screen.getByRole('group', { name: 'Cronómetro' }))
    fireEvent.click(crono.getByRole('button', { name: 'Iniciar' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(11 * 60_000 + 20_000)
    })
    fireEvent.click(crono.getByRole('button', { name: 'Pausar' }))
    vi.useRealTimers()

    fireEvent.click(screen.getByRole('link', { name: 'Abrir registro' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Registro — Sub 16' })).toBeInTheDocument()
    expect(bloque('Bloque 1: Saque').getByLabelText('Minutos reales')).toHaveValue('11')
    expect(bloque('Bloque 2: Charla').getByLabelText('Minutos reales')).toHaveValue('')
    expect(estadoGuardado()).toHaveTextContent('Guardado en este dispositivo')
    await waitFor(async () => {
      const p = await leerRegistroPendiente(1, 1)
      expect(p?.cuerpo.bloques).toEqual([
        { bloqueId: 11, hecho: true, minutosReales: 11 },
        { bloqueId: 12, hecho: true, minutosReales: null },
      ])
    })
    expect(pedidos).toHaveLength(0)
  })

  it('no pisa minutos reales guardados (incluido 0) ni editados a mano, y no vuelve a prellenar si el usuario los borra', async () => {
    const fechaHoy = hoy()
    await guardarCopiaLocal(1, [entrenamientoCopia({ fecha: fechaHoy })], {
      registros: [registro({ fecha: fechaHoy, version: 1 })],
    })
    await guardarTiemposCronometro(1, 1, { 11: 10 * 60_000, 12: 7 * 60_000 })

    // Bloque 1 ya tenía 0 guardado; bloque 2 estaba vacío y sí se prellena con 7.
    const baseGuardado = registro({
      fecha: fechaHoy,
      version: 2,
      bloques: [bloqueEjercicio({ minutosReales: 0 }), bloqueLibre({ minutosReales: null })],
    })
    const responder = ecoDe(baseGuardado)
    let ultimoServidor = baseGuardado
    apiFalsa({
      [`GET ${RUTA}`]: () => json(ultimoServidor),
      [`PUT ${RUTA}`]: async (p) => {
        const res = responder(p)
        ultimoServidor = (await res.clone().json()) as RegistroResponse
        return res
      },
    })

    const primera = montarConSesion({
      estado: 'con-sesion',
      usuario: { id: 1, rol: 'COACH', debeCambiarPassword: false },
    })
    expect(await screen.findByRole('heading', { level: 1, name: 'Registro — Sub 16' })).toBeInTheDocument()
    expect(bloque('Bloque 1: Saque').getByLabelText('Minutos reales')).toHaveValue('0')
    expect(bloque('Bloque 2: Charla').getByLabelText('Minutos reales')).toHaveValue('7')

    // El usuario borra manualmente el bloque 2 y espera a que se guarde en el servidor (limpiando el pendiente).
    fireEvent.change(bloque('Bloque 2: Charla').getByLabelText('Minutos reales'), { target: { value: '' } })
    await waitFor(async () => expect(await leerRegistroPendiente(1, 1)).toBeNull(), { timeout: 4000 })
    expect(ultimoServidor.bloques[1].minutosReales).toBeNull()
    primera.unmount()

    // Al reabrir con el registro del servidor trayendo bloque 2 vacío:
    // como ya fue marcado como aplicado por la app, no debe re-prellenarse.
    const segunda = montarConSesion({
      estado: 'con-sesion',
      usuario: { id: 1, rol: 'COACH', debeCambiarPassword: false },
    })
    expect(await screen.findByRole('heading', { level: 1, name: 'Registro — Sub 16' })).toBeInTheDocument()
    expect(bloque('Bloque 1: Saque').getByLabelText('Minutos reales')).toHaveValue('0')
    expect(bloque('Bloque 2: Charla').getByLabelText('Minutos reales')).toHaveValue('')
    segunda.unmount()

    // Tampoco pisa un valor escrito en un borrador pendiente offline.
    await guardarTiemposCronometro(1, 1, { 11: 12 * 60_000 })
    await guardarRegistroPendiente(
      1,
      1,
      {
        notaGeneral: null,
        realizado: false,
        version: 3,
        bloques: [
          { bloqueId: 11, hecho: true, minutosReales: 22 },
          { bloqueId: 12, hecho: true, minutosReales: null },
        ],
        jugadoras: [],
      },
      { registroBase: registro({ fecha: fechaHoy, version: 3 }) },
    )
    montarConSesion({
      estado: 'modo-offline',
      usuarioId: 1,
      actualizadoEn: '2026-12-19T10:00:00Z',
    })
    expect(await screen.findByRole('heading', { level: 1, name: 'Registro — Sub 16' })).toBeInTheDocument()
    expect(bloque('Bloque 1: Saque').getByLabelText('Minutos reales')).toHaveValue('22')
    expect(bloque('Bloque 2: Charla').getByLabelText('Minutos reales')).toHaveValue('')
  })

  it('no prellena entrenamientos cancelados ni registros en conflicto, y deja vacío tras cerrar sesión o cambiar de usuario', async () => {
    const fechaHoy = hoy()
    await guardarTiemposCronometro(1, 1, { 11: 8 * 60_000 })

    // Cancelado: no se prellena.
    apiFalsa({ [`GET ${RUTA}`]: json(registro({ fecha: fechaHoy, estado: 'CANCELADO', version: 1 })) })
    const cancelado = montarConSesion({
      estado: 'con-sesion',
      usuario: { id: 1, rol: 'COACH', debeCambiarPassword: false },
    })
    expect(await screen.findByText('Entrenamiento cancelado')).toBeInTheDocument()
    expect(bloque('Bloque 1: Saque').getByLabelText('Minutos reales')).toHaveValue('')
    cancelado.unmount()

    // Conflicto 409: no se prellena.
    const baseConflicto = registro({ fecha: fechaHoy, version: 4 })
    await guardarRegistroPendiente(
      1,
      1,
      {
        notaGeneral: 'Local',
        realizado: false,
        version: 1,
        bloques: [
          { bloqueId: 11, hecho: true, minutosReales: null },
          { bloqueId: 12, hecho: true, minutosReales: null },
        ],
        jugadoras: [],
      },
      { registroBase: baseConflicto, conflicto: true },
    )
    apiFalsa({ [`GET ${RUTA}`]: json(baseConflicto) })
    const conflicto = montarConSesion({
      estado: 'con-sesion',
      usuario: { id: 1, rol: 'COACH', debeCambiarPassword: false },
    })
    expect(await screen.findByText('Otro dispositivo guardó este registro')).toBeInTheDocument()
    expect(bloque('Bloque 1: Saque').getByLabelText('Minutos reales')).toHaveValue('')
    conflicto.unmount()

    // Al cerrar sesión se limpian los tiempos.
    await borrarCopiaLocal()
    apiFalsa({ [`GET ${RUTA}`]: json(registro({ fecha: fechaHoy, version: 1 })) })
    const trasLogout = montarConSesion({
      estado: 'con-sesion',
      usuario: { id: 1, rol: 'COACH', debeCambiarPassword: false },
    })
    expect(await screen.findByRole('heading', { level: 1, name: 'Registro — Sub 16' })).toBeInTheDocument()
    expect(bloque('Bloque 1: Saque').getByLabelText('Minutos reales')).toHaveValue('')
    trasLogout.unmount()

    // Al cambiar de usuario se limpian los tiempos del usuario anterior.
    await guardarTiemposCronometro(1, 1, { 11: 9 * 60_000 })
    await prepararUsuarioEnCopia(2)
    const otroUsuario = montarConSesion({
      estado: 'con-sesion',
      usuario: { id: 2, rol: 'COACH', debeCambiarPassword: false },
    })
    expect(await screen.findByRole('heading', { level: 1, name: 'Registro — Sub 16' })).toBeInTheDocument()
    expect(bloque('Bloque 1: Saque').getByLabelText('Minutos reales')).toHaveValue('')
    otroUsuario.unmount()
  })
})
