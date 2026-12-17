import { describe, expect, it } from 'vitest'

import { CENTRO_CANCHA, X_MAX, X_MIN, Y_MAX, Y_MIN } from './coordenadas'
import {
  agregarElemento,
  borrarElemento,
  cuerpoParaGuardar,
  dibujoVacio,
  moverElemento,
  normalizarDibujo,
  posicionEnPasoInicial,
} from './modelo'

describe('modelo del dibujo', () => {
  it('normaliza dibujos inválidos devolviendo uno vacío con un paso', () => {
    expect(normalizarDibujo(null)).toEqual(dibujoVacio())
    expect(normalizarDibujo({ version: 2, elementos: [], pasos: [{ posiciones: {} }] })).toEqual(dibujoVacio())
    expect(normalizarDibujo({ version: 1, elementos: [], pasos: [] })).toEqual(dibujoVacio())
  })

  it('conserva elementos válidos y pasos al normalizar', () => {
    const crudo = {
      version: 1,
      elementos: [
        { id: 'j1', tipo: 'jugadora', puesto: 'armadora' },
        { id: 'p1', tipo: 'pelota' },
      ],
      pasos: [{ duracionMs: 1500, posiciones: { j1: { x: 6, y: 8 } } }],
    }

    expect(normalizarDibujo(crudo)).toEqual(crudo)
  })

  it('agrega jugadoras y pelotas en pasos[0].posiciones con ids únicos', () => {
    let dibujo = dibujoVacio()

    const r1 = agregarElemento(dibujo, { tipo: 'jugadora', puesto: 'armadora' })
    dibujo = r1.dibujo
    const r2 = agregarElemento(dibujo, { tipo: 'jugadora', puesto: 'coach' }, { x: 1, y: 2 })
    dibujo = r2.dibujo
    const r3 = agregarElemento(dibujo, { tipo: 'pelota' }, { x: 20, y: -10 })
    dibujo = r3.dibujo

    expect(r1.id).toBe('j1')
    expect(r2.id).toBe('j2')
    expect(r3.id).toBe('p1')
    expect(dibujo.elementos).toEqual([
      { id: 'j1', tipo: 'jugadora', puesto: 'armadora' },
      { id: 'j2', tipo: 'jugadora', puesto: 'coach' },
      { id: 'p1', tipo: 'pelota' },
    ])
    expect(posicionEnPasoInicial(dibujo, 'j1')).toEqual(CENTRO_CANCHA)
    expect(posicionEnPasoInicial(dibujo, 'j2')).toEqual({ x: 1, y: 2 })
    expect(posicionEnPasoInicial(dibujo, 'p1')).toEqual({ x: X_MAX, y: Y_MIN })
  })

  it('no reutiliza ids después de borrar un elemento', () => {
    let dibujo = agregarElemento(dibujoVacio(), { tipo: 'jugadora', puesto: 'punta' }).dibujo
    dibujo = agregarElemento(dibujo, { tipo: 'jugadora', puesto: 'central' }).dibujo
    dibujo = borrarElemento(dibujo, 'j1')
    const r3 = agregarElemento(dibujo, { tipo: 'jugadora', puesto: 'libero' })

    expect(r3.id).toBe('j3')
  })

  it('mueve un elemento dentro de los límites del área de 15 x 28 m', () => {
    let dibujo = agregarElemento(dibujoVacio(), { tipo: 'pelota' }).dibujo

    dibujo = moverElemento(dibujo, 'p1', { x: -20, y: 50 })

    expect(posicionEnPasoInicial(dibujo, 'p1')).toEqual({ x: X_MIN, y: Y_MAX })
  })

  it('borra el elemento y su posición en todos los pasos', () => {
    const dibujoInicial = normalizarDibujo({
      version: 1,
      elementos: [
        { id: 'j1', tipo: 'jugadora', puesto: 'opuesta' },
        { id: 'p1', tipo: 'pelota' },
      ],
      pasos: [
        { posiciones: { j1: { x: 4, y: 5 }, p1: { x: 4, y: 6 } } },
        { posiciones: { j1: { x: 5, y: 7 } } },
      ],
    })

    const resultado = borrarElemento(dibujoInicial, 'j1')

    expect(resultado.elementos).toEqual([{ id: 'p1', tipo: 'pelota' }])
    expect(resultado.pasos[0].posiciones).toEqual({ p1: { x: 4, y: 6 } })
    expect(resultado.pasos[1].posiciones).toEqual({})
  })

  it('arma el cuerpo para guardar con los datos del ejercicio, el dibujo y la versión', () => {
    const ejercicio = {
      id: 7,
      nombre: 'Saque dirigido',
      objetivo: 'SAQUE' as const,
      descripcion: 'A zona 1',
      nivel: 'INTERMEDIO' as const,
      duracionMinutos: 15,
      etiquetas: ['saque'],
      cantidadJugadoras: 1,
      materiales: ['pelota'],
      version: 3,
      creadoEn: '2026-01-01T00:00:00Z',
      actualizadoEn: '2026-01-01T00:00:00Z',
    }
    const dibujo = agregarElemento(dibujoVacio(), { tipo: 'pelota' }, { x: 4.5, y: 0 }).dibujo

    expect(cuerpoParaGuardar(ejercicio, dibujo, 3)).toEqual({
      nombre: 'Saque dirigido',
      objetivo: 'SAQUE',
      nivel: 'INTERMEDIO',
      descripcion: 'A zona 1',
      duracionMinutos: 15,
      etiquetas: ['saque'],
      dibujo,
      version: 3,
    })
  })
})
