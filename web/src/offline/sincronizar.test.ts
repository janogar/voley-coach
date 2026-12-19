import 'fake-indexeddb/auto'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { guardarToken } from '../api/sesion'
import { hoy, sumarDias } from '../entrenamientos/fechas'
import type {
  EntrenamientoCompleto,
  EntrenamientoResumen,
  RegistroRequest,
  RegistroResponse,
} from '../entrenamientos/tipos'
import { apiFalsa, json, jwt, problema } from '../test/apiFalsa'
import {
  borrarCopiaLocal,
  cerrarBaseLocal,
  guardarRegistroPendiente,
  leerEntrenamientosLocales,
  leerEstadoCopiaLocal,
  leerRegistroLocal,
  leerRegistroPendiente,
  leerRegistrosPendientes,
} from './copiaLocal'
import {
  enviarRegistrosPendientes,
  invalidarSincronizacion,
  sincronizarCopiaLocal,
} from './sincronizar'

function resumen(parcial: Partial<EntrenamientoResumen> & { id: number }): EntrenamientoResumen {
  return {
    equipoId: 1,
    equipoNombre: 'Sub 16',
    fecha: hoy(),
    hora: '18:00',
    objetivo: 'Recepción',
    estado: 'PLANIFICADO',
    version: 1,
    creadoEn: '2026-12-01T10:00:00Z',
    actualizadoEn: '2026-12-01T10:00:00Z',
    ...parcial,
  }
}

function completo(r: EntrenamientoResumen): EntrenamientoCompleto {
  return {
    ...r,
    bloques: [
      {
        id: r.id * 10,
        tipo: 'EJERCICIO',
        titulo: 'Bloque',
        duracionMinutos: 15,
        notas: null,
        ejercicioId: 3,
        ejercicio: {
          nombre: 'Bloque',
          objetivo: 'RECEPCION',
          descripcion: null,
          nivel: 'INTERMEDIO',
          duracionMinutos: 15,
          etiquetas: [],
          cantidadJugadoras: 1,
          materiales: [],
          dibujo: { pasos: [] },
        },
        asignaciones: [{ elementoId: 'j1', jugadoraId: 4, jugadoraNombre: 'Sofía' }],
      },
    ],
  }
}

function registroDe(r: EntrenamientoResumen, parcial: Partial<RegistroResponse> = {}): RegistroResponse {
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
    creadoEn: '2026-12-01T10:00:00Z',
    actualizadoEn: '2026-12-01T10:00:00Z',
    bloques: [
      {
        bloqueId: r.id * 10,
        tipo: 'EJERCICIO',
        titulo: 'Bloque',
        duracionMinutos: 15,
        hecho: true,
        minutosReales: null,
      },
    ],
    jugadoras: [
      {
        jugadoraId: 4,
        nombre: 'Sofía',
        numero: 10,
        puesto: 'OPUESTA',
        activa: true,
        asistencia: null,
        nota: null,
      },
    ],
    ...parcial,
  }
}

function cuerpoPendiente(parcial: Partial<RegistroRequest> = {}): RegistroRequest {
  return {
    notaGeneral: 'Nota offline',
    realizado: true,
    version: 1,
    bloques: [],
    jugadoras: [{ jugadoraId: 4, asistencia: 'PRESENTE', nota: null }],
    ...parcial,
  }
}

const desde = () => hoy()
const hasta = () => sumarDias(hoy(), 14)
const rutaLista = () => `GET /api/entrenamientos?desde=${desde()}&hasta=${hasta()}`

beforeEach(async () => {
  invalidarSincronizacion()
  await borrarCopiaLocal()
  guardarToken(jwt({ sub: '1' }))
})

afterEach(async () => {
  invalidarSincronizacion()
  await borrarCopiaLocal()
  await cerrarBaseLocal()
})

describe('sincronizarCopiaLocal', () => {
  it('descarga planificados hoy..+14, realizados de hoy y sus registros, excluyendo cancelados y realizados de otro día', async () => {
    const e1 = resumen({ id: 1, equipoId: 1, equipoNombre: 'Sub 16', fecha: desde() })
    const e2 = resumen({ id: 2, equipoId: 2, equipoNombre: 'Sub 18', fecha: hasta() })
    const realizadoHoy = resumen({ id: 4, fecha: desde(), estado: 'REALIZADO' })
    const realizadoManana = resumen({ id: 5, fecha: sumarDias(desde(), 1), estado: 'REALIZADO' })
    const cancelado = resumen({ id: 3, fecha: sumarDias(desde(), 1), estado: 'CANCELADO' })

    const pedidos = apiFalsa({
      [rutaLista()]: json([e1, e2, realizadoHoy, realizadoManana, cancelado]),
      'GET /api/entrenamientos/1': json(completo(e1)),
      'GET /api/entrenamientos/1/registro': json(registroDe(e1)),
      'GET /api/entrenamientos/2': json(completo(e2)),
      'GET /api/entrenamientos/2/registro': json(registroDe(e2)),
      'GET /api/entrenamientos/4': json(completo(realizadoHoy)),
      'GET /api/entrenamientos/4/registro': json(registroDe(realizadoHoy, { notaGeneral: 'Listo' })),
    })

    const meta = await sincronizarCopiaLocal(1)

    expect(meta).not.toBeNull()
    expect(pedidos.map((p) => `${p.metodo} ${p.ruta}`)).toEqual([
      rutaLista(),
      'GET /api/entrenamientos/1',
      'GET /api/entrenamientos/1/registro',
      'GET /api/entrenamientos/2',
      'GET /api/entrenamientos/2/registro',
      'GET /api/entrenamientos/4',
      'GET /api/entrenamientos/4/registro',
    ])
    const guardados = await leerEntrenamientosLocales(1)
    expect(guardados.map((e) => e.id)).toEqual([1, 4, 2])
    expect(guardados[0].bloques[0].asignaciones[0].jugadoraNombre).toBe('Sofía')
    expect((await leerRegistroLocal(4, 1))?.notaGeneral).toBe('Listo')
    expect(await leerRegistroLocal(1, 1)).not.toBeNull()
    expect(await leerRegistroLocal(2, 1)).not.toBeNull()
  })

  it('omite sin fallar un entrenamiento que devuelve 404 entre la lista y el detalle', async () => {
    const e1 = resumen({ id: 1 })
    const e2 = resumen({ id: 2 })
    apiFalsa({
      [rutaLista()]: json([e1, e2]),
      'GET /api/entrenamientos/1': problema(404, 'Not Found', 'No encontrado'),
      'GET /api/entrenamientos/1/registro': problema(404, 'Not Found', 'No encontrado'),
      'GET /api/entrenamientos/2': json(completo(e2)),
      'GET /api/entrenamientos/2/registro': json(registroDe(e2)),
    })

    const meta = await sincronizarCopiaLocal(1)

    expect(meta).not.toBeNull()
    expect((await leerEntrenamientosLocales(1)).map((e) => e.id)).toEqual([2])
    expect(await leerRegistroLocal(2, 1)).not.toBeNull()
  })

  it('si falla la red en una resincronización conserva la copia previa intacta', async () => {
    const e1 = resumen({ id: 1 })
    apiFalsa({
      [rutaLista()]: json([e1]),
      'GET /api/entrenamientos/1': json(completo(e1)),
      'GET /api/entrenamientos/1/registro': json(registroDe(e1)),
    })
    await sincronizarCopiaLocal(1)

    apiFalsa({
      [rutaLista()]: new TypeError('sin red'),
    })
    const resultado = await sincronizarCopiaLocal(1)

    expect(resultado).toBeNull()
    expect((await leerEntrenamientosLocales(1)).map((e) => e.id)).toEqual([1])
    expect(await leerRegistroLocal(1, 1)).not.toBeNull()
  })

  it('al resincronizar elimina entrenamientos cancelados o que ya no vienen en la ventana', async () => {
    const e1 = resumen({ id: 1 })
    const e2 = resumen({ id: 2 })
    apiFalsa({
      [rutaLista()]: json([e1, e2]),
      'GET /api/entrenamientos/1': json(completo(e1)),
      'GET /api/entrenamientos/1/registro': json(registroDe(e1)),
      'GET /api/entrenamientos/2': json(completo(e2)),
      'GET /api/entrenamientos/2/registro': json(registroDe(e2)),
    })
    await sincronizarCopiaLocal(1)

    apiFalsa({
      [rutaLista()]: json([resumen({ id: 1, estado: 'CANCELADO' })]),
    })
    await sincronizarCopiaLocal(1)

    expect(await leerEntrenamientosLocales(1)).toEqual([])
    expect(await leerRegistroLocal(1, 1)).toBeNull()
  })

  it('evita corridas solapadas para el mismo usuario', async () => {
    const e1 = resumen({ id: 1 })
    let resolverLista: (r: Response) => void = () => {}
    const pedidos = apiFalsa({
      [rutaLista()]: () =>
        new Promise<Response>((resolver) => {
          resolverLista = resolver
        }),
      'GET /api/entrenamientos/1': json(completo(e1)),
      'GET /api/entrenamientos/1/registro': json(registroDe(e1)),
    })

    const primera = sincronizarCopiaLocal(1)
    const segunda = sincronizarCopiaLocal(1)
    expect(segunda).toBe(primera)

    await new Promise((r) => setTimeout(r, 10))
    resolverLista(json([e1]))
    const [m1, m2] = await Promise.all([primera, segunda])

    expect(m1).toEqual(m2)
    expect(pedidos.filter((p) => p.ruta.startsWith('/api/entrenamientos?'))).toHaveLength(1)
  })

  it('si se invalida mientras descarga no escribe nada en IndexedDB al terminar', async () => {
    const e1 = resumen({ id: 1 })
    let resolverDetalle: (r: Response) => void = () => {}
    apiFalsa({
      [rutaLista()]: json([e1]),
      'GET /api/entrenamientos/1': () =>
        new Promise<Response>((resolver) => {
          resolverDetalle = resolver
        }),
      'GET /api/entrenamientos/1/registro': json(registroDe(e1)),
    })

    const descarga = sincronizarCopiaLocal(1)
    await new Promise((r) => setTimeout(r, 10))
    invalidarSincronizacion()
    resolverDetalle(json(completo(e1)))

    const meta = await descarga
    expect(meta).toBeNull()
    expect(await leerEstadoCopiaLocal(1)).toBeNull()
    expect(await leerEntrenamientosLocales(1)).toEqual([])
  })

  it('envía registros pendientes en orden, marca conflicto en 409 sin frenar los siguientes y detiene ante fallo de red', async () => {
    const r1 = resumen({ id: 1, fecha: sumarDias(hoy(), -2) })
    const r2 = resumen({ id: 2, fecha: hoy() })
    const r3 = resumen({ id: 3, fecha: hoy() })

    await guardarRegistroPendiente(1, 1, cuerpoPendiente({ notaGeneral: 'Primero' }))
    await guardarRegistroPendiente(1, 2, cuerpoPendiente({ notaGeneral: 'Segundo' }))
    await guardarRegistroPendiente(1, 3, cuerpoPendiente({ notaGeneral: 'Tercero' }))

    const ordenPuts: string[] = []
    let fallarTercero = true
    apiFalsa({
      'PUT /api/entrenamientos/1/registro': () => {
        ordenPuts.push('1')
        return json(registroDe(r1, { estado: 'REALIZADO', notaGeneral: 'Primero', version: 2 }))
      },
      'PUT /api/entrenamientos/2/registro': () => {
        ordenPuts.push('2')
        return problema(409, 'Conflict', 'Modificado en otro dispositivo')
      },
      'PUT /api/entrenamientos/3/registro': () => {
        ordenPuts.push('3')
        return fallarTercero
          ? new TypeError('sin red')
          : json(registroDe(r3, { estado: 'REALIZADO', notaGeneral: 'Tercero', version: 2 }))
      },
    })

    const primera = await enviarRegistrosPendientes(1)
    expect(ordenPuts).toEqual(['1', '2', '3'])
    expect(primera).toEqual({ enviados: 1, conflictos: 1, detenidosPorError: true })
    expect(await leerRegistroPendiente(1, 1)).toBeNull()
    expect((await leerRegistroPendiente(2, 1))?.conflicto).toBe(true)
    expect((await leerRegistroPendiente(3, 1))?.conflicto).toBe(false)

    // Al reintentar, el 2 (en conflicto) se omite y se envía el 3.
    fallarTercero = false
    const ordenSegunda: string[] = []
    apiFalsa({
      'PUT /api/entrenamientos/2/registro': () => {
        ordenSegunda.push('2')
        return json(registroDe(r2))
      },
      'PUT /api/entrenamientos/3/registro': () => {
        ordenSegunda.push('3')
        return json(registroDe(r3, { estado: 'REALIZADO', notaGeneral: 'Tercero', version: 2 }))
      },
    })

    const segunda = await enviarRegistrosPendientes(1)
    expect(ordenSegunda).toEqual(['3'])
    expect(segunda).toEqual({ enviados: 1, conflictos: 0, detenidosPorError: false })
    expect((await leerRegistrosPendientes(1)).map((p) => p.entrenamientoId)).toEqual([2])
  })

  it('al sincronizar envía pendientes primero y conserva en la copia los de días anteriores en conflicto', async () => {
    const ayer = sumarDias(hoy(), -1)
    const viejo = resumen({ id: 9, fecha: ayer, estado: 'PLANIFICADO' })
    const hoyPlan = resumen({ id: 10, fecha: hoy(), estado: 'PLANIFICADO' })

    await guardarRegistroPendiente(1, 9, cuerpoPendiente({ notaGeneral: 'Viejo en conflicto' }), {
      registroBase: registroDe(viejo),
    })

    apiFalsa({
      'PUT /api/entrenamientos/9/registro': problema(409, 'Conflict', 'Choque'),
      [rutaLista()]: json([hoyPlan]),
      'GET /api/entrenamientos/9': json(completo(viejo)),
      'GET /api/entrenamientos/9/registro': json(registroDe(viejo, { version: 5 })),
      'GET /api/entrenamientos/10': json(completo(hoyPlan)),
      'GET /api/entrenamientos/10/registro': json(registroDe(hoyPlan)),
    })

    const meta = await sincronizarCopiaLocal(1)

    expect(meta).not.toBeNull()
    expect((await leerRegistroPendiente(9, 1))?.conflicto).toBe(true)
    expect((await leerEntrenamientosLocales(1)).map((e) => e.id)).toEqual([9, 10])
    expect((await leerRegistroLocal(9, 1))?.version).toBe(5)
  })
})
