import 'fake-indexeddb/auto'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { guardarToken } from '../api/sesion'
import { hoy, sumarDias } from '../entrenamientos/fechas'
import type { EntrenamientoCompleto, EntrenamientoResumen } from '../entrenamientos/tipos'
import { apiFalsa, json, jwt, problema } from '../test/apiFalsa'
import {
  borrarCopiaLocal,
  cerrarBaseLocal,
  leerEntrenamientosLocales,
  leerEstadoCopiaLocal,
} from './copiaLocal'
import { invalidarSincronizacion, sincronizarCopiaLocal } from './sincronizar'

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
  it('descarga solo planificados en hoy..+14 con su detalle completo y los guarda en IndexedDB', async () => {
    const e1 = resumen({ id: 1, equipoId: 1, equipoNombre: 'Sub 16', fecha: desde() })
    const e2 = resumen({ id: 2, equipoId: 2, equipoNombre: 'Sub 18', fecha: hasta() })
    const cancelado = resumen({ id: 3, fecha: sumarDias(desde(), 1), estado: 'CANCELADO' })

    const pedidos = apiFalsa({
      [rutaLista()]: json([e1, e2, cancelado]),
      'GET /api/entrenamientos/1': json(completo(e1)),
      'GET /api/entrenamientos/2': json(completo(e2)),
    })

    const meta = await sincronizarCopiaLocal(1)

    expect(meta).not.toBeNull()
    expect(pedidos.map((p) => `${p.metodo} ${p.ruta}`)).toEqual([
      rutaLista(),
      'GET /api/entrenamientos/1',
      'GET /api/entrenamientos/2',
    ])
    const guardados = await leerEntrenamientosLocales(1)
    expect(guardados.map((e) => e.id)).toEqual([1, 2])
    expect(guardados[0].bloques[0].asignaciones[0].jugadoraNombre).toBe('Sofía')
  })

  it('omite sin fallar un entrenamiento que devuelve 404 entre la lista y el detalle', async () => {
    const e1 = resumen({ id: 1 })
    const e2 = resumen({ id: 2 })
    apiFalsa({
      [rutaLista()]: json([e1, e2]),
      'GET /api/entrenamientos/1': problema(404, 'Not Found', 'No encontrado'),
      'GET /api/entrenamientos/2': json(completo(e2)),
    })

    const meta = await sincronizarCopiaLocal(1)

    expect(meta).not.toBeNull()
    expect((await leerEntrenamientosLocales(1)).map((e) => e.id)).toEqual([2])
  })

  it('si falla la red en una resincronización conserva la copia previa intacta', async () => {
    const e1 = resumen({ id: 1 })
    apiFalsa({
      [rutaLista()]: json([e1]),
      'GET /api/entrenamientos/1': json(completo(e1)),
    })
    await sincronizarCopiaLocal(1)

    apiFalsa({
      [rutaLista()]: new TypeError('sin red'),
    })
    const resultado = await sincronizarCopiaLocal(1)

    expect(resultado).toBeNull()
    expect((await leerEntrenamientosLocales(1)).map((e) => e.id)).toEqual([1])
  })

  it('al resincronizar elimina entrenamientos cancelados o que ya no vienen en la ventana', async () => {
    const e1 = resumen({ id: 1 })
    const e2 = resumen({ id: 2 })
    apiFalsa({
      [rutaLista()]: json([e1, e2]),
      'GET /api/entrenamientos/1': json(completo(e1)),
      'GET /api/entrenamientos/2': json(completo(e2)),
    })
    await sincronizarCopiaLocal(1)

    apiFalsa({
      [rutaLista()]: json([resumen({ id: 1, estado: 'CANCELADO' })]),
    })
    await sincronizarCopiaLocal(1)

    expect(await leerEntrenamientosLocales(1)).toEqual([])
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
    })

    const primera = sincronizarCopiaLocal(1)
    const segunda = sincronizarCopiaLocal(1)
    expect(segunda).toBe(primera)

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
})
