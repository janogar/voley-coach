import 'fake-indexeddb/auto'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { hoy, sumarDias } from '../entrenamientos/fechas'
import type { EntrenamientoCompleto, RegistroRequest, RegistroResponse } from '../entrenamientos/tipos'
import {
  aplicarPendienteARegistro,
  borrarCopiaLocal,
  cerrarBaseLocal,
  confirmarEnvioRegistroPendiente,
  depurarCopiaLocal,
  guardarCopiaLocal,
  guardarRegistroPendiente,
  guardarTiemposCronometro,
  leerEntrenamientoLocal,
  leerEntrenamientosLocales,
  leerEstadoCopiaLocal,
  leerRegistroLocal,
  leerRegistroPendiente,
  leerRegistrosPendientes,
  leerTiemposCronometro,
  marcarConflictoRegistroPendiente,
  marcarTiemposCronometroAplicados,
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

function registro(parcial: Partial<RegistroResponse> & { entrenamientoId: number }): RegistroResponse {
  return {
    equipoId: 1,
    equipoNombre: 'Sub 16',
    fecha: hoy(),
    hora: '18:00',
    objetivo: 'Saque y recepción',
    estado: 'PLANIFICADO',
    notaGeneral: null,
    version: 1,
    creadoEn: '2026-12-01T10:00:00Z',
    actualizadoEn: '2026-12-01T10:00:00Z',
    bloques: [
      {
        bloqueId: parcial.entrenamientoId * 10,
        tipo: 'EJERCICIO',
        titulo: 'Saque flotado',
        duracionMinutos: 15,
        hecho: true,
        minutosReales: null,
      },
    ],
    jugadoras: [
      {
        jugadoraId: 10,
        nombre: 'Lucía',
        numero: 4,
        puesto: 'ARMADORA',
        activa: true,
        asistencia: null,
        nota: null,
      },
    ],
    ...parcial,
  }
}

function cuerpoRegistro(parcial: Partial<RegistroRequest> = {}): RegistroRequest {
  return {
    notaGeneral: 'Bien trabajada la recepción',
    realizado: true,
    version: 1,
    bloques: [],
    jugadoras: [{ jugadoraId: 10, asistencia: 'PRESENTE', nota: 'Firme en saque' }],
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
  it('guarda por usuario entrenamientos planificados de hoy..+14 y realizados de hoy con sus registros', async () => {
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
    const realizadoHoy = entrenamiento({ id: 7, fecha: fechaHoy, hora: '19:00', estado: 'REALIZADO' })
    const realizadoAyer = entrenamiento({
      id: 8,
      fecha: sumarDias(fechaHoy, -1),
      estado: 'REALIZADO',
    })
    const realizadoManana = entrenamiento({
      id: 9,
      fecha: sumarDias(fechaHoy, 1),
      estado: 'REALIZADO',
    })
    const cancelado = entrenamiento({ id: 4, fecha: sumarDias(fechaHoy, 1), estado: 'CANCELADO' })
    const pasado = entrenamiento({ id: 5, fecha: sumarDias(fechaHoy, -1) })
    const lejano = entrenamiento({ id: 6, fecha: sumarDias(fechaHoy, 15) })

    const regTemprano = registro({ entrenamientoId: 2, fecha: fechaHoy, hora: '17:00' })
    const regRealizadoHoy = registro({
      entrenamientoId: 7,
      fecha: fechaHoy,
      hora: '19:00',
      estado: 'REALIZADO',
      notaGeneral: 'Hecho hoy',
    })
    const regRealizadoAyer = registro({
      entrenamientoId: 8,
      fecha: sumarDias(fechaHoy, -1),
      estado: 'REALIZADO',
    })
    const regCancelado = registro({ entrenamientoId: 4, fecha: sumarDias(fechaHoy, 1), estado: 'CANCELADO' })

    const meta = await guardarCopiaLocal(
      42,
      [sinHora, bordeFinal, realizadoHoy, realizadoAyer, realizadoManana, cancelado, pasado, lejano, temprano],
      { registros: [regTemprano, regRealizadoHoy, regRealizadoAyer, regCancelado] },
    )

    expect(meta.usuarioId).toBe(42)
    expect(meta.oculta).toBe(false)
    expect(meta.desde).toBe(fechaHoy)
    expect(meta.hasta).toBe(sumarDias(fechaHoy, 14))

    expect(await leerEstadoCopiaLocal(42)).toEqual(meta)
    expect(await leerEstadoCopiaLocal(99)).toBeNull()

    const lista = await leerEntrenamientosLocales(42)
    expect(lista.map((e) => e.id)).toEqual([2, 7, 1, 3])
    expect(lista[0].bloques).toHaveLength(2)
    expect(lista[0].bloques[0].ejercicio?.dibujo).toEqual(temprano.bloques[0].ejercicio?.dibujo)
    expect(lista[0].bloques[0].asignaciones[0].jugadoraNombre).toBe('Lucía')
    expect(await leerEntrenamientoLocal(2, 42)).toEqual(temprano)
    expect(await leerEntrenamientoLocal(7, 42)).toEqual(realizadoHoy)
    expect(await leerEntrenamientoLocal(8, 42)).toBeNull()
    expect(await leerEntrenamientoLocal(9, 42)).toBeNull()
    expect(await leerEntrenamientoLocal(4, 42)).toBeNull()
    expect(await leerEntrenamientoLocal(2, 99)).toBeNull()

    expect(await leerRegistroLocal(2, 42)).toEqual(regTemprano)
    expect(await leerRegistroLocal(7, 42)).toEqual(regRealizadoHoy)
    expect(await leerRegistroLocal(8, 42)).toBeNull()
    expect(await leerRegistroLocal(4, 42)).toBeNull()
    expect(await leerRegistroLocal(2, 99)).toBeNull()
  })

  it('al guardar una nueva instantánea depura cancelados y fuera de ventana sin pisar cambios pendientes ni días anteriores con pendientes', async () => {
    const fechaHoy = hoy()
    const ayer = sumarDias(fechaHoy, -1)
    await guardarCopiaLocal(
      1,
      [
        entrenamiento({ id: 10, fecha: fechaHoy }),
        entrenamiento({ id: 11, fecha: sumarDias(fechaHoy, 3) }),
      ],
      {
        registros: [
          registro({ entrenamientoId: 10, fecha: fechaHoy }),
          registro({ entrenamientoId: 11, fecha: sumarDias(fechaHoy, 3) }),
        ],
      },
    )

    // El entrenamiento 10 queda con cambio pendiente (y pasa a ser de ayer en el siguiente día).
    const pendiente = await guardarRegistroPendiente(
      1,
      10,
      cuerpoRegistro({ notaGeneral: 'Borrador local', realizado: true, version: 1 }),
      { registroBase: registro({ entrenamientoId: 10, fecha: ayer }) },
    )
    expect(pendiente).not.toBeNull()

    // Nueva descarga: ya no trae 10 en la ventana (o lo trae como de ayer) y cancela 11.
    await guardarCopiaLocal(
      1,
      [
        entrenamiento({ id: 10, fecha: ayer, estado: 'REALIZADO' }),
        entrenamiento({ id: 11, fecha: sumarDias(fechaHoy, 3), estado: 'CANCELADO' }),
        entrenamiento({ id: 12, fecha: sumarDias(fechaHoy, 2) }),
      ],
      {
        registros: [
          registro({ entrenamientoId: 10, fecha: ayer, estado: 'REALIZADO', notaGeneral: 'Versión servidor' }),
          registro({ entrenamientoId: 11, fecha: sumarDias(fechaHoy, 3), estado: 'CANCELADO' }),
          registro({ entrenamientoId: 12, fecha: sumarDias(fechaHoy, 2) }),
        ],
      },
    )

    // 10 sobrevive por tener pendiente; 11 fue depurado; 12 se agregó.
    expect((await leerEntrenamientosLocales(1)).map((e) => e.id)).toEqual([10, 12])
    expect(await leerEntrenamientoLocal(11, 1)).toBeNull()
    expect(await leerRegistroLocal(11, 1)).toBeNull()

    // El pendiente no fue pisado por la descarga posterior.
    const guardado = await leerRegistroPendiente(10, 1)
    expect(guardado?.cuerpo.notaGeneral).toBe('Borrador local')
    expect(guardado?.cuerpo.realizado).toBe(true)

    // La copia descargada del registro 10 sigue separada de la cola de pendientes.
    const baseLocal = await leerRegistroLocal(10, 1)
    expect(baseLocal?.notaGeneral).toBe('Versión servidor')
    const aplicado = aplicarPendienteARegistro(baseLocal!, guardado!)
    expect(aplicado.notaGeneral).toBe('Borrador local')
    expect(aplicado.estado).toBe('REALIZADO')
  })

  it('depurarCopiaLocal y leerEntrenamientosLocales descartan los que vencen al avanzar el día salvo los que tienen pendientes', async () => {
    const fechaHoy = hoy()
    const enTresDias = sumarDias(fechaHoy, 3)
    await guardarCopiaLocal(
      1,
      [
        entrenamiento({ id: 1, fecha: fechaHoy }),
        entrenamiento({ id: 2, fecha: enTresDias }),
        entrenamiento({ id: 3, fecha: fechaHoy }),
      ],
      {
        registros: [
          registro({ entrenamientoId: 1, fecha: fechaHoy }),
          registro({ entrenamientoId: 2, fecha: enTresDias }),
          registro({ entrenamientoId: 3, fecha: fechaHoy }),
        ],
      },
    )
    await guardarRegistroPendiente(1, 3, cuerpoRegistro({ notaGeneral: 'Sin enviar' }))

    const manana = sumarDias(fechaHoy, 1)
    expect((await leerEntrenamientosLocales(1, manana)).map((e) => e.id)).toEqual([3, 2])
    await depurarCopiaLocal(manana)
    expect(await leerEntrenamientoLocal(1, 1, fechaHoy)).toBeNull()
    expect(await leerRegistroLocal(1, 1, fechaHoy)).toBeNull()
    expect(await leerEntrenamientoLocal(2, 1, manana)).not.toBeNull()
    expect(await leerEntrenamientoLocal(3, 1, manana)).not.toBeNull()
    expect(await leerRegistroLocal(3, 1, manana)).not.toBeNull()
  })

  it('ocultarCopiaLocal oculta copia y pendientes y vuelve a mostrarlos solo para el mismo usuario', async () => {
    await guardarCopiaLocal(7, [entrenamiento({ id: 20, fecha: hoy() })], {
      registros: [registro({ entrenamientoId: 20, fecha: hoy() })],
    })
    await guardarRegistroPendiente(7, 20, cuerpoRegistro({ notaGeneral: 'Privado' }))

    await ocultarCopiaLocal()

    expect(await leerEstadoCopiaLocal(7)).toBeNull()
    expect(await leerEntrenamientosLocales(7)).toEqual([])
    expect(await leerEntrenamientoLocal(20, 7)).toBeNull()
    expect(await leerRegistroLocal(20, 7)).toBeNull()
    expect(await leerRegistrosPendientes(7)).toEqual([])
    expect(await leerRegistroPendiente(20, 7)).toBeNull()

    const restaurada = await prepararUsuarioEnCopia(7)
    expect(restaurada).not.toBeNull()
    expect(restaurada?.oculta).toBe(false)
    expect((await leerEntrenamientosLocales(7)).map((e) => e.id)).toEqual([20])
    expect(await leerRegistroLocal(20, 7)).not.toBeNull()
    expect((await leerRegistrosPendientes(7)).map((p) => p.cuerpo.notaGeneral)).toEqual(['Privado'])
  })

  it('prepararUsuarioEnCopia y borrarCopiaLocal borran también los pendientes al cambiar de persona o cerrar sesión', async () => {
    await guardarCopiaLocal(7, [entrenamiento({ id: 20, fecha: hoy() })], {
      registros: [registro({ entrenamientoId: 20, fecha: hoy() })],
    })
    await guardarRegistroPendiente(7, 20, cuerpoRegistro({ notaGeneral: 'De 7' }))
    await ocultarCopiaLocal()

    const resultado = await prepararUsuarioEnCopia(8)

    expect(resultado).toBeNull()
    expect(await leerEstadoCopiaLocal(7)).toBeNull()
    expect(await leerRegistrosPendientes(7)).toEqual([])
    expect(await prepararUsuarioEnCopia(7)).toBeNull()
    expect(await leerEntrenamientosLocales(7)).toEqual([])
    expect(await leerRegistrosPendientes(7)).toEqual([])

    await guardarCopiaLocal(9, [entrenamiento({ id: 30, fecha: hoy() })])
    await guardarRegistroPendiente(9, 30, cuerpoRegistro({ notaGeneral: 'De 9' }))
    await borrarCopiaLocal()

    expect(await leerEstadoCopiaLocal()).toBeNull()
    expect(await leerEntrenamientosLocales()).toEqual([])
    expect(await leerRegistrosPendientes()).toEqual([])
  })

  it('confirmarEnvioRegistroPendiente borra si coincide la revisión o conserva con la nueva versión si hubo otra edición', async () => {
    const fechaHoy = hoy()
    await guardarCopiaLocal(1, [entrenamiento({ id: 10, fecha: fechaHoy })], {
      registros: [registro({ entrenamientoId: 10, fecha: fechaHoy, version: 1 })],
    })

    const primera = await guardarRegistroPendiente(1, 10, cuerpoRegistro({ notaGeneral: 'V1', version: 1 }))
    const segunda = await guardarRegistroPendiente(1, 10, cuerpoRegistro({ notaGeneral: 'V2', version: 1 }))

    const respServidor = registro({
      entrenamientoId: 10,
      fecha: fechaHoy,
      estado: 'REALIZADO',
      notaGeneral: 'V1',
      version: 2,
    })

    // Confirma la primera mientras la segunda ya existe: conserva V2 pero con version=2.
    const eliminadoPrimero = await confirmarEnvioRegistroPendiente(1, 10, primera!.revision, respServidor)
    expect(eliminadoPrimero).toBe(false)
    const pendienteTrasPrimero = await leerRegistroPendiente(10, 1)
    expect(pendienteTrasPrimero?.cuerpo.notaGeneral).toBe('V2')
    expect(pendienteTrasPrimero?.cuerpo.version).toBe(2)

    // Marca conflicto y luego confirma la segunda revisión: se limpia el pendiente y se actualiza la copia.
    await marcarConflictoRegistroPendiente(1, 10, segunda!.revision)
    expect((await leerRegistroPendiente(10, 1))?.conflicto).toBe(true)

    const respFinal = registro({
      entrenamientoId: 10,
      fecha: fechaHoy,
      estado: 'REALIZADO',
      notaGeneral: 'V2',
      version: 3,
    })
    const eliminadoSegundo = await confirmarEnvioRegistroPendiente(1, 10, segunda!.revision, respFinal)
    expect(eliminadoSegundo).toBe(true)
    expect(await leerRegistroPendiente(10, 1)).toBeNull()
    expect((await leerRegistroLocal(10, 1))?.version).toBe(3)
    expect((await leerEntrenamientoLocal(10, 1))?.estado).toBe('REALIZADO')
  })

  it('guarda, lee, marca aplicados y filtra los tiempos del cronómetro por usuario y entrenamiento', async () => {
    await guardarCopiaLocal(1, [entrenamiento({ id: 10, fecha: hoy() })])
    await guardarTiemposCronometro(1, 10, { 100: 120_000, 101: 0, 102: -500 })

    expect(await leerTiemposCronometro(10, 1)).toMatchObject({
      entrenamientoId: 10,
      usuarioId: 1,
      bloquesMs: { 100: 120_000 },
      aplicados: {},
    })
    expect(await leerTiemposCronometro(10, 2)).toBeNull()

    await marcarTiemposCronometroAplicados(1, 10, [100])
    expect((await leerTiemposCronometro(10, 1))?.aplicados).toEqual({ 100: true })

    // Mismo usuario: refrescar la copia no borra tiempos; conservar tiempo mantiene `aplicados` y cambiarlo lo limpia.
    await guardarCopiaLocal(1, [entrenamiento({ id: 10, fecha: hoy() })])
    expect((await leerTiemposCronometro(10, 1))?.bloquesMs).toEqual({ 100: 120_000 })

    await guardarTiemposCronometro(1, 10, { 100: 120_000, 101: 90_000 })
    expect((await leerTiemposCronometro(10, 1))?.aplicados).toEqual({ 100: true })

    await guardarTiemposCronometro(1, 10, { 100: 180_000, 101: 90_000 })
    expect((await leerTiemposCronometro(10, 1))?.aplicados).toEqual({})

    // Reiniciar todos los bloques elimina el registro de tiempos.
    await guardarTiemposCronometro(1, 10, { 100: 0, 101: 0 })
    expect(await leerTiemposCronometro(10, 1)).toBeNull()
  })

  it('oculta los tiempos al vencer la sesión y los borra al cerrar sesión o cambiar de usuario', async () => {
    await guardarCopiaLocal(7, [entrenamiento({ id: 20, fecha: hoy() })])
    await guardarTiemposCronometro(7, 20, { 200: 60_000 })

    await ocultarCopiaLocal()
    expect(await leerTiemposCronometro(20, 7)).toBeNull()

    // Mismo usuario vuelve a entrar: recupera sus tiempos.
    await prepararUsuarioEnCopia(7)
    expect((await leerTiemposCronometro(20, 7))?.bloquesMs).toEqual({ 200: 60_000 })

    // Al entrar otra persona se borran.
    await ocultarCopiaLocal()
    await prepararUsuarioEnCopia(8)
    await prepararUsuarioEnCopia(7)
    expect(await leerTiemposCronometro(20, 7)).toBeNull()

    // Al cerrar sesión se borran también.
    await guardarTiemposCronometro(7, 20, { 200: 90_000 })
    await borrarCopiaLocal()
    expect(await leerTiemposCronometro(20, 7)).toBeNull()
  })
})
