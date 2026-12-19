import 'fake-indexeddb/auto'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { hoy, sumarDias } from '../entrenamientos/fechas'
import type { EntrenamientoCompleto } from '../entrenamientos/tipos'
import {
  borrarCopiaLocal,
  cerrarBaseLocal,
  depurarCopiaLocal,
  guardarCopiaLocal,
  leerEntrenamientoLocal,
  leerEntrenamientosLocales,
  leerEstadoCopiaLocal,
  ocultarCopiaLocal,
  prepararUsuarioEnCopia,
} from './copiaLocal'

function entrenamiento(parcial: Partial<EntrenamientoCompleto> & { id: number }): EntrenamientoCompleto {
  return {
    equipoId: 1,
    equipoNombre: 'Sub 16',
    fecha: hoy(),
    hora: '18:00',
    objetivo: 'Saque y recepción',
    estado: 'PLANIFICADO',
    version: 1,
    creadoEn: '2026-12-01T10:00:00Z',
    actualizadoEn: '2026-12-01T10:00:00Z',
    bloques: [
      {
        id: parcial.id * 10,
        tipo: 'EJERCICIO',
        titulo: 'Saque flotado',
        duracionMinutos: 15,
        notas: 'Cuidar el armado',
        ejercicioId: 5,
        ejercicio: {
          nombre: 'Saque flotado',
          objetivo: 'SAQUE',
          descripcion: 'Desde zona 1',
          nivel: 'INICIAL',
          duracionMinutos: 15,
          etiquetas: ['saque'],
          cantidadJugadoras: 2,
          materiales: ['pelota'],
          dibujo: { pasos: [{ id: 'p1', elementos: [{ id: 'j1', tipo: 'jugadora', x: 2, y: 3 }] }] },
        },
        asignaciones: [{ elementoId: 'j1', jugadoraId: 10, jugadoraNombre: 'Lucía' }],
      },
      {
        id: parcial.id * 10 + 1,
        tipo: 'LIBRE',
        titulo: 'Elongación',
        duracionMinutos: 10,
        notas: 'Vuelta a la calma',
        ejercicioId: null,
        ejercicio: null,
        asignaciones: [],
      },
    ],
    ...parcial,
  }
}

beforeEach(async () => {
  await borrarCopiaLocal()
})

afterEach(async () => {
  await borrarCopiaLocal()
  await cerrarBaseLocal()
})

describe('copiaLocal', () => {
  it('guarda por usuario entrenamientos planificados de varios equipos en hoy..+14 con su detalle completo y los devuelve ordenados', async () => {
    const fechaHoy = hoy()
    const sinHora = entrenamiento({ id: 1, equipoId: 1, equipoNombre: 'Sub 16', fecha: fechaHoy, hora: null })
    const temprano = entrenamiento({ id: 2, equipoId: 2, equipoNombre: 'Sub 18', fecha: fechaHoy, hora: '17:00' })
    const bordeFinal = entrenamiento({
      id: 3,
      equipoId: 3,
      equipoNombre: 'Primera',
      fecha: sumarDias(fechaHoy, 14),
      hora: '20:00',
    })
    const cancelado = entrenamiento({ id: 4, fecha: sumarDias(fechaHoy, 1), estado: 'CANCELADO' })
    const pasado = entrenamiento({ id: 5, fecha: sumarDias(fechaHoy, -1) })
    const lejano = entrenamiento({ id: 6, fecha: sumarDias(fechaHoy, 15) })

    const meta = await guardarCopiaLocal(42, [sinHora, bordeFinal, cancelado, pasado, lejano, temprano])

    expect(meta.usuarioId).toBe(42)
    expect(meta.oculta).toBe(false)
    expect(meta.desde).toBe(fechaHoy)
    expect(meta.hasta).toBe(sumarDias(fechaHoy, 14))

    expect(await leerEstadoCopiaLocal(42)).toEqual(meta)
    expect(await leerEstadoCopiaLocal(99)).toBeNull()

    const lista = await leerEntrenamientosLocales(42)
    expect(lista.map((e) => e.id)).toEqual([2, 1, 3])
    expect(lista[0].bloques).toHaveLength(2)
    expect(lista[0].bloques[0].ejercicio?.dibujo).toEqual(temprano.bloques[0].ejercicio?.dibujo)
    expect(lista[0].bloques[0].asignaciones[0].jugadoraNombre).toBe('Lucía')
    expect(await leerEntrenamientoLocal(2, 42)).toEqual(temprano)
    expect(await leerEntrenamientoLocal(4, 42)).toBeNull()
    expect(await leerEntrenamientoLocal(2, 99)).toBeNull()
  })

  it('al guardar una nueva instantánea depura cancelados y los que salieron de la ventana', async () => {
    const fechaHoy = hoy()
    await guardarCopiaLocal(1, [
      entrenamiento({ id: 10, fecha: fechaHoy }),
      entrenamiento({ id: 11, fecha: sumarDias(fechaHoy, 3) }),
    ])

    await guardarCopiaLocal(1, [
      entrenamiento({ id: 10, fecha: fechaHoy, estado: 'CANCELADO' }),
      entrenamiento({ id: 11, fecha: sumarDias(fechaHoy, 15) }),
      entrenamiento({ id: 12, fecha: sumarDias(fechaHoy, 2) }),
    ])

    expect((await leerEntrenamientosLocales(1)).map((e) => e.id)).toEqual([12])
    expect(await leerEntrenamientoLocal(10, 1)).toBeNull()
    expect(await leerEntrenamientoLocal(11, 1)).toBeNull()
  })

  it('depurarCopiaLocal y leerEntrenamientosLocales descartan los que vencen al avanzar el día', async () => {
    const fechaHoy = hoy()
    const enTresDias = sumarDias(fechaHoy, 3)
    await guardarCopiaLocal(1, [
      entrenamiento({ id: 1, fecha: fechaHoy }),
      entrenamiento({ id: 2, fecha: enTresDias }),
    ])

    expect((await leerEntrenamientosLocales(1, sumarDias(fechaHoy, 1))).map((e) => e.id)).toEqual([2])
    await depurarCopiaLocal(sumarDias(fechaHoy, 1))
    expect(await leerEntrenamientoLocal(1, 1, fechaHoy)).toBeNull()
    expect(await leerEntrenamientoLocal(2, 1, sumarDias(fechaHoy, 1))).not.toBeNull()
  })

  it('borrarCopiaLocal elimina entrenamientos y metadata', async () => {
    await guardarCopiaLocal(1, [entrenamiento({ id: 1, fecha: hoy() })])

    await borrarCopiaLocal()

    expect(await leerEstadoCopiaLocal()).toBeNull()
    expect(await leerEntrenamientosLocales()).toEqual([])
    expect(await leerEntrenamientoLocal(1)).toBeNull()
  })

  it('ocultarCopiaLocal oculta la copia sin borrarla y vuelve a ser visible si entra el mismo usuario', async () => {
    await guardarCopiaLocal(7, [entrenamiento({ id: 20, fecha: hoy() })])

    await ocultarCopiaLocal()

    expect(await leerEstadoCopiaLocal(7)).toBeNull()
    expect(await leerEntrenamientosLocales(7)).toEqual([])
    expect(await leerEntrenamientoLocal(20, 7)).toBeNull()

    const restaurada = await prepararUsuarioEnCopia(7)
    expect(restaurada).not.toBeNull()
    expect(restaurada?.oculta).toBe(false)
    expect((await leerEntrenamientosLocales(7)).map((e) => e.id)).toEqual([20])
  })

  it('prepararUsuarioEnCopia borra la copia (visible u oculta) si entra otra persona', async () => {
    await guardarCopiaLocal(7, [entrenamiento({ id: 20, fecha: hoy() })])
    await ocultarCopiaLocal()

    const resultado = await prepararUsuarioEnCopia(8)

    expect(resultado).toBeNull()
    expect(await leerEstadoCopiaLocal(7)).toBeNull()
    expect(await leerEstadoCopiaLocal(8)).toBeNull()
    // Incluso si el usuario 7 vuelve después, su copia ya fue borrada.
    expect(await prepararUsuarioEnCopia(7)).toBeNull()
    expect(await leerEntrenamientosLocales(7)).toEqual([])
  })
})
