import { MantineProvider } from '@mantine/core'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { apiFalsa, json, problema } from '../test/apiFalsa'
import { ProximoEntrenamiento } from './ProximoEntrenamiento'

// Miércoles 18 de marzo de 2026, 10:00.
const RANGO = 'GET /api/entrenamientos?desde=2026-03-18&hasta=2027-03-18'

function entrenamiento(datos: Record<string, unknown>) {
  return {
    id: 1,
    equipoId: 1,
    equipoNombre: 'Sub 16',
    fecha: '2026-03-18',
    hora: null,
    objetivo: null,
    estado: 'PLANIFICADO',
    version: 0,
    creadoEn: '2026-03-01T00:00:00Z',
    actualizadoEn: '2026-03-01T00:00:00Z',
    ...datos,
  }
}

function completo(datos: Record<string, unknown>, bloques: Record<string, unknown>[] = []) {
  return { ...entrenamiento(datos), bloques }
}

const DIBUJO_CON_MOVIMIENTO = {
  version: 1,
  elementos: [{ id: 'j1', tipo: 'jugadora', puesto: 'armadora' }],
  pasos: [
    { posiciones: { j1: { x: 4.5, y: 12, visible: true } } },
    { posiciones: { j1: { x: 6, y: 10, visible: true, recorrido: 'desplazamiento' } } },
  ],
}

function bloqueEjercicio(id: number, titulo: string, dibujo: unknown = DIBUJO_CON_MOVIMIENTO) {
  return {
    id,
    tipo: 'EJERCICIO',
    titulo,
    duracionMinutos: 15,
    notas: null,
    ejercicioId: id,
    ejercicio: {
      nombre: titulo,
      objetivo: 'SAQUE',
      descripcion: null,
      nivel: 'INICIAL',
      duracionMinutos: 15,
      etiquetas: [],
      cantidadJugadoras: 6,
      materiales: [],
      dibujo,
    },
    asignaciones: [],
  }
}

function bloqueLibre(id: number, titulo: string) {
  return {
    id,
    tipo: 'LIBRE',
    titulo,
    duracionMinutos: 10,
    notas: null,
    ejercicioId: null,
    ejercicio: null,
    asignaciones: [],
  }
}

function montar() {
  render(
    <MantineProvider env="test">
      <MemoryRouter>
        <ProximoEntrenamiento />
      </MemoryRouter>
    </MantineProvider>,
  )
}

describe('ProximoEntrenamiento', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 2, 18, 10))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('muestra solo el próximo de varios días, con sus datos y su enlace', async () => {
    apiFalsa({
      [RANGO]: json([
        entrenamiento({ id: 5, equipoNombre: 'Mayores', fecha: '2026-03-20', hora: '18:30', objetivo: 'Saque' }),
        entrenamiento({ id: 6, equipoNombre: 'Sub 14', fecha: '2026-03-25' }),
      ]),
      'GET /api/entrenamientos/5': json(completo({ id: 5, equipoNombre: 'Mayores', fecha: '2026-03-20' })),
    })

    montar()

    const enlace = await screen.findByRole('link', { name: /Mayores/ })
    expect(enlace).toHaveAttribute('href', '/entrenamientos/5')
    expect(enlace).toHaveTextContent('Mayores')
    expect(enlace).toHaveTextContent('viernes 20 de marzo de 2026')
    expect(enlace).toHaveTextContent('18:30')
    expect(enlace).toHaveTextContent('Saque')
    const cancha = screen.getByRole('link', { name: 'Abrir en la cancha' })
    expect(cancha).toHaveAttribute('href', '/entrenamientos/5/cancha')
    expect(enlace).not.toContainElement(cancha)
    expect(screen.queryByText('Sub 14')).not.toBeInTheDocument()
    expect(screen.getAllByRole('link')).toHaveLength(2)
  })

  it('salta los cancelados, incluso uno del mismo día', async () => {
    apiFalsa({
      [RANGO]: json([
        entrenamiento({ id: 1, equipoNombre: 'Cancelado temprano', fecha: '2026-03-19', estado: 'CANCELADO' }),
        entrenamiento({ id: 2, equipoNombre: 'Sub 16', fecha: '2026-03-20' }),
        entrenamiento({ id: 3, equipoNombre: 'Cancelado del día', fecha: '2026-03-20', estado: 'CANCELADO' }),
      ]),
      'GET /api/entrenamientos/2': json(completo({ id: 2, equipoNombre: 'Sub 16', fecha: '2026-03-20' })),
    })

    montar()

    expect(await screen.findByRole('link', { name: /Sub 16/ })).toHaveAttribute('href', '/entrenamientos/2')
    expect(screen.queryByText('Cancelado temprano')).not.toBeInTheDocument()
    expect(screen.queryByText('Cancelado del día')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Abrir en la cancha' })).toHaveAttribute('href', '/entrenamientos/2/cancha')
    expect(screen.getAllByRole('link')).toHaveLength(2)
  })

  it('muestra todos los del mismo día, en el orden de la API, y no los del día siguiente', async () => {
    const pedidos = apiFalsa({
      [RANGO]: json([
        entrenamiento({ id: 1, equipoNombre: 'Primero', fecha: '2026-03-19', hora: '09:00' }),
        entrenamiento({ id: 2, equipoNombre: 'Segundo', fecha: '2026-03-19', hora: '17:00' }),
        entrenamiento({ id: 3, equipoNombre: 'Tercero', fecha: '2026-03-19' }),
        entrenamiento({ id: 4, equipoNombre: 'Otro día', fecha: '2026-03-20' }),
      ]),
      'GET /api/entrenamientos/1': json(completo({ id: 1, equipoNombre: 'Primero', fecha: '2026-03-19' })),
      'GET /api/entrenamientos/2': json(completo({ id: 2, equipoNombre: 'Segundo', fecha: '2026-03-19' })),
      'GET /api/entrenamientos/3': json(completo({ id: 3, equipoNombre: 'Tercero', fecha: '2026-03-19' })),
    })

    montar()

    await screen.findByRole('link', { name: /Primero/ })
    const enlaces = screen.getAllByRole('link')
    expect(enlaces.map((e) => e.getAttribute('href'))).toEqual([
      '/entrenamientos/1',
      '/entrenamientos/1/cancha',
      '/entrenamientos/2',
      '/entrenamientos/2/cancha',
      '/entrenamientos/3',
      '/entrenamientos/3/cancha',
    ])
    expect(screen.queryByText('Otro día')).not.toBeInTheDocument()
    expect(pedidos.some((p) => p.ruta === '/api/entrenamientos/4')).toBe(false)
  })

  it('muestra uno de hoy aunque su hora ya haya pasado', async () => {
    apiFalsa({
      [RANGO]: json([entrenamiento({ id: 9, hora: '08:00' })]),
      'GET /api/entrenamientos/9': json(completo({ id: 9, hora: '08:00' })),
    })

    montar()

    const enlace = await screen.findByRole('link', { name: /Sub 16/ })
    expect(enlace).toHaveAttribute('href', '/entrenamientos/9')
    expect(enlace).toHaveTextContent('miércoles 18 de marzo de 2026')
    expect(enlace).toHaveTextContent('08:00')
  })

  it('sin hora ni objetivo muestra solo el equipo y la fecha', async () => {
    apiFalsa({
      [RANGO]: json([entrenamiento({})]),
      'GET /api/entrenamientos/1': json(completo({})),
    })

    montar()

    const enlace = await screen.findByRole('link', { name: /Sub 16/ })
    expect(enlace.textContent).toBe('Sub 16miércoles 18 de marzo de 2026')
  })

  it.each([
    ['no hay entrenamientos', []],
    ['solo hay cancelados', [entrenamiento({ estado: 'CANCELADO' })]],
  ])('cuando %s, avisa y ofrece crear uno en el calendario', async (_, lista) => {
    apiFalsa({ [RANGO]: json(lista) })

    montar()

    expect(await screen.findByText('No hay entrenamientos planificados.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Crear uno en el calendario' })).toHaveAttribute('href', '/calendario')
    expect(screen.getAllByRole('link')).toHaveLength(1)
  })

  it('pide a la API desde hoy hasta un año adelante, una sola vez', async () => {
    const pedidos = apiFalsa({ [RANGO]: json([]) })

    montar()

    await screen.findByText('No hay entrenamientos planificados.')
    expect(pedidos.map((p) => `${p.metodo} ${p.ruta}`)).toEqual([RANGO])
  })

  it('si falla muestra el detalle y reintenta', async () => {
    let llamadas = 0
    apiFalsa({
      [RANGO]: () =>
        ++llamadas === 1 ? problema(500, 'Internal Server Error', 'Falló la consulta') : json([entrenamiento({})]),
      'GET /api/entrenamientos/1': json(completo({})),
    })

    montar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Falló la consulta')

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByRole('link', { name: /Sub 16/ })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(llamadas).toBe(2)
  })

  it('muestra las miniaturas de los bloques EJERCICIO con elementos y flechas, y omite los bloques LIBRE', async () => {
    apiFalsa({
      [RANGO]: json([entrenamiento({ id: 10, equipoNombre: 'Sub 16', hora: '18:00', objetivo: 'Saque y recepción' })]),
      'GET /api/entrenamientos/10': json(
        completo({ id: 10, equipoNombre: 'Sub 16' }, [
          bloqueEjercicio(101, 'Saque flotado'),
          bloqueLibre(102, 'Charla inicial'),
          bloqueEjercicio(103, 'Recepción en pareja', null),
        ]),
      ),
    })

    montar()

    const miniatura1 = await screen.findByRole('img', { name: 'Cancha de Saque flotado' })
    expect(miniatura1.querySelectorAll('[data-elemento]')).toHaveLength(1)
    expect(miniatura1.querySelectorAll('[data-trayectoria]')).toHaveLength(1)
    expect(screen.getByText('Saque flotado')).toBeInTheDocument()

    expect(screen.getByRole('img', { name: 'Cancha de Recepción en pareja' })).toBeInTheDocument()
    expect(screen.getByText('Recepción en pareja')).toBeInTheDocument()

    expect(screen.queryByRole('img', { name: 'Cancha de Charla inicial' })).not.toBeInTheDocument()
    expect(screen.queryByText('Charla inicial')).not.toBeInTheDocument()
    expect(screen.getAllByRole('link')).toHaveLength(2)
  })

  it('cuando solo tiene bloques LIBRE, muestra los datos y enlaces sin miniaturas', async () => {
    apiFalsa({
      [RANGO]: json([entrenamiento({ id: 11, equipoNombre: 'Mayores' })]),
      'GET /api/entrenamientos/11': json(completo({ id: 11, equipoNombre: 'Mayores' }, [bloqueLibre(201, 'Elongación')])),
    })

    montar()

    expect(await screen.findByRole('link', { name: /Mayores/ })).toHaveAttribute('href', '/entrenamientos/11')
    expect(screen.getByRole('link', { name: 'Abrir en la cancha' })).toHaveAttribute('href', '/entrenamientos/11/cancha')
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(screen.queryByText('Elongación')).not.toBeInTheDocument()
  })

  it('si falla la carga del detalle, conserva los datos y accesos sin mostrar alerta', async () => {
    apiFalsa({
      [RANGO]: json([entrenamiento({ id: 12, equipoNombre: 'Sub 18', hora: '19:00', objetivo: 'Defensa' })]),
      'GET /api/entrenamientos/12': problema(500, 'Internal Server Error', 'Falló el detalle'),
    })

    montar()

    const enlace = await screen.findByRole('link', { name: /Sub 18/ })
    expect(enlace).toHaveAttribute('href', '/entrenamientos/12')
    expect(enlace).toHaveTextContent('19:00')
    expect(enlace).toHaveTextContent('Defensa')
    expect(screen.getByRole('link', { name: 'Abrir en la cancha' })).toHaveAttribute('href', '/entrenamientos/12/cancha')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })

  it('con varios entrenamientos del mismo día, si falla un detalle el otro igual muestra sus miniaturas', async () => {
    apiFalsa({
      [RANGO]: json([
        entrenamiento({ id: 20, equipoNombre: 'Primero', fecha: '2026-03-19' }),
        entrenamiento({ id: 21, equipoNombre: 'Segundo', fecha: '2026-03-19' }),
      ]),
      'GET /api/entrenamientos/20': new TypeError('sin red'),
      'GET /api/entrenamientos/21': json(
        completo({ id: 21, equipoNombre: 'Segundo', fecha: '2026-03-19' }, [
          bloqueEjercicio(301, 'Ataque por 4'),
        ]),
      ),
    })

    montar()

    expect(await screen.findByRole('img', { name: 'Cancha de Ataque por 4' })).toBeInTheDocument()
    expect(screen.getByText('Ataque por 4')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Primero/ })).toHaveAttribute('href', '/entrenamientos/20')
    expect(screen.getByRole('link', { name: /Segundo/ })).toHaveAttribute('href', '/entrenamientos/21')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('muestra los minutos de cada ejercicio y el total, que suma también los bloques libres', async () => {
    apiFalsa({
      [RANGO]: json([entrenamiento({ id: 30 })]),
      'GET /api/entrenamientos/30': json(
        completo({ id: 30 }, [
          bloqueLibre(401, 'Entrada en calor'),
          bloqueEjercicio(402, 'Saque flotado'),
          { ...bloqueEjercicio(403, 'Defensa'), duracionMinutos: 20 },
        ]),
      ),
    })

    montar()

    expect(await screen.findByText('Tiempo total: 45 min')).toBeInTheDocument()
    expect(screen.getByText('15 min')).toBeInTheDocument()
    expect(screen.getByText('20 min')).toBeInTheDocument()
    expect(screen.queryByText('10 min')).not.toBeInTheDocument()
  })

  it('avisa cuántos bloques no tienen duración y, si ninguno tiene, no muestra el total', async () => {
    const sinDuracion = (id: number, titulo: string) => ({ ...bloqueEjercicio(id, titulo), duracionMinutos: null })
    apiFalsa({
      [RANGO]: json([entrenamiento({ id: 31 }), entrenamiento({ id: 32 })]),
      'GET /api/entrenamientos/31': json(
        completo({ id: 31 }, [bloqueEjercicio(501, 'Saque'), sinDuracion(502, 'Juego')]),
      ),
      'GET /api/entrenamientos/32': json(completo({ id: 32 }, [sinDuracion(503, 'Bloqueo')])),
    })

    montar()

    expect(await screen.findByText('Tiempo total: 15 min (1 bloque sin duración)')).toBeInTheDocument()
    expect(await screen.findByText('Bloqueo')).toBeInTheDocument()
    expect(screen.getAllByText(/Tiempo total/)).toHaveLength(1)
  })
})
