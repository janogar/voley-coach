import { describe, expect, it } from 'vitest'

import { CANCHA_ANCHO, CENTRO_CANCHA, RED_Y, X_MAX, X_MIN, Y_MAX, Y_MIN } from './coordenadas'
import {
  agregarElemento,
  borrarElemento,
  cambiarColorElemento,
  COLOR_POR_DEFECTO_ARO,
  COLOR_POR_DEFECTO_CONO,
  cuerpoParaGuardar,
  dibujoVacio,
  FONDOS_ARO_BASQUET,
  moverElemento,
  normalizarDibujo,
  posicionEnPasoInicial,
  repartirVarillas,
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

  it('agrega los 5 materiales con ids únicos y colores por defecto en cono y aro', () => {
    let dibujo = dibujoVacio()

    const rCarrito = agregarElemento(dibujo, { tipo: 'carrito' }, { x: 1, y: 2 })
    dibujo = rCarrito.dibujo
    const rCono = agregarElemento(dibujo, { tipo: 'cono' }, { x: 3, y: 4 })
    dibujo = rCono.dibujo
    const rAro = agregarElemento(dibujo, { tipo: 'aro' }, { x: 5, y: 6 })
    dibujo = rAro.dibujo
    const rBasquet = agregarElemento(dibujo, { tipo: 'aroBasquet' }, { x: 2, y: 15 })
    dibujo = rBasquet.dibujo
    const rVarilla = agregarElemento(dibujo, { tipo: 'varilla' }, { x: 4, y: 12 })
    dibujo = rVarilla.dibujo

    expect(rCarrito.id).toBe('ca1')
    expect(rCono.id).toBe('c1')
    expect(rAro.id).toBe('a1')
    expect(rBasquet.id).toBe('ab1')
    expect(rVarilla.id).toBe('v1')
    expect(dibujo.elementos).toEqual([
      { id: 'ca1', tipo: 'carrito' },
      { id: 'c1', tipo: 'cono', color: COLOR_POR_DEFECTO_CONO },
      { id: 'a1', tipo: 'aro', color: COLOR_POR_DEFECTO_ARO },
      { id: 'ab1', tipo: 'aroBasquet' },
      { id: 'v1', tipo: 'varilla' },
    ])
    expect(posicionEnPasoInicial(dibujo, 'ca1')).toEqual({ x: 1, y: 2 })
    expect(posicionEnPasoInicial(dibujo, 'c1')).toEqual({ x: 3, y: 4 })
    expect(posicionEnPasoInicial(dibujo, 'a1')).toEqual({ x: 5, y: 6 })
    expect(posicionEnPasoInicial(dibujo, 'ab1')).toEqual(FONDOS_ARO_BASQUET[1])
    expect(posicionEnPasoInicial(dibujo, 'v1')).toEqual({ x: 4, y: RED_Y })
  })

  it('mueve carrito, cono y aro respetando el área de 15 x 28 m', () => {
    let dibujo = agregarElemento(dibujoVacio(), { tipo: 'carrito' }).dibujo
    dibujo = agregarElemento(dibujo, { tipo: 'cono' }).dibujo
    dibujo = agregarElemento(dibujo, { tipo: 'aro' }).dibujo

    dibujo = moverElemento(dibujo, 'ca1', { x: -10, y: 10 })
    dibujo = moverElemento(dibujo, 'c1', { x: 25, y: -10 })
    dibujo = moverElemento(dibujo, 'a1', { x: 2, y: 40 })

    expect(posicionEnPasoInicial(dibujo, 'ca1')).toEqual({ x: X_MIN, y: 10 })
    expect(posicionEnPasoInicial(dibujo, 'c1')).toEqual({ x: X_MAX, y: Y_MIN })
    expect(posicionEnPasoInicial(dibujo, 'a1')).toEqual({ x: 2, y: Y_MAX })
  })

  it('engancha las varillas a la red (y = 9, x en [0, 9]) al agregar y mover', () => {
    let dibujo = agregarElemento(dibujoVacio(), { tipo: 'varilla' }, { x: -2, y: 3 }).dibujo
    expect(posicionEnPasoInicial(dibujo, 'v1')).toEqual({ x: 0, y: RED_Y })

    dibujo = moverElemento(dibujo, 'v1', { x: 15, y: 16 })
    expect(posicionEnPasoInicial(dibujo, 'v1')).toEqual({ x: CANCHA_ANCHO, y: RED_Y })

    dibujo = moverElemento(dibujo, 'v1', { x: 3.25, y: 1 })
    expect(posicionEnPasoInicial(dibujo, 'v1')).toEqual({ x: 3.25, y: RED_Y })
  })

  it('engancha aros de básquet al centro del fondo libre (máximo 2) y permite saltar o borrar', () => {
    let dibujo = dibujoVacio()
    const r1 = agregarElemento(dibujo, { tipo: 'aroBasquet' }, { x: 1, y: 2 })
    dibujo = r1.dibujo
    expect(posicionEnPasoInicial(dibujo, 'ab1')).toEqual({ x: 4.5, y: -5 })

    // Aunque se intente agregar en el mismo fondo ocupado, va al fondo libre.
    const r2 = agregarElemento(dibujo, { tipo: 'aroBasquet' }, { x: 1, y: 2 })
    dibujo = r2.dibujo
    expect(r2.id).toBe('ab2')
    expect(posicionEnPasoInicial(dibujo, 'ab2')).toEqual({ x: 4.5, y: 23 })

    // Tercer intento: no agrega nada.
    const r3 = agregarElemento(dibujo, { tipo: 'aroBasquet' }, { x: 4.5, y: 0 })
    expect(r3.id).toBeNull()
    expect(r3.dibujo).toBe(dibujo)

    // Con ambos fondos ocupados, mover no cambia de lugar.
    const sinCambio = moverElemento(dibujo, 'ab1', { x: 4.5, y: 20 })
    expect(sinCambio).toBe(dibujo)

    // Al borrar ab2, ab1 puede saltar al otro fondo y luego volver a agregarse en el fondo libre.
    dibujo = borrarElemento(dibujo, 'ab2')
    dibujo = moverElemento(dibujo, 'ab1', { x: 2, y: 18 })
    expect(posicionEnPasoInicial(dibujo, 'ab1')).toEqual({ x: 4.5, y: 23 })

    const r4 = agregarElemento(dibujo, { tipo: 'aroBasquet' }, { x: 4.5, y: 9 })
    expect(r4.id).toBe('ab2')
    expect(posicionEnPasoInicial(r4.dibujo, 'ab2')).toEqual({ x: 4.5, y: -5 })
  })

  it('cambia el color solo en conos y aros', () => {
    let dibujo = agregarElemento(dibujoVacio(), { tipo: 'cono' }).dibujo
    dibujo = agregarElemento(dibujo, { tipo: 'aro' }).dibujo
    dibujo = agregarElemento(dibujo, { tipo: 'pelota' }).dibujo

    dibujo = cambiarColorElemento(dibujo, 'c1', 'verde')
    dibujo = cambiarColorElemento(dibujo, 'a1', 'rojo')
    const sinCambio = cambiarColorElemento(dibujo, 'p1', 'azul')

    expect(sinCambio).toBe(dibujo)
    expect(dibujo.elementos[0]).toEqual({ id: 'c1', tipo: 'cono', color: 'verde' })
    expect(dibujo.elementos[1]).toEqual({ id: 'a1', tipo: 'aro', color: 'rojo' })
  })

  it('reparte 1, 2 o 3 varillas a distancias iguales sobre la red manteniendo su orden', () => {
    const vacio = dibujoVacio()
    expect(repartirVarillas(vacio)).toBe(vacio)

    let uno = agregarElemento(vacio, { tipo: 'varilla' }, { x: 1, y: 9 }).dibujo
    uno = repartirVarillas(uno)
    expect(posicionEnPasoInicial(uno, 'v1')).toEqual({ x: 4.5, y: RED_Y })

    let dos = agregarElemento(vacio, { tipo: 'varilla' }, { x: 8, y: 9 }).dibujo
    dos = agregarElemento(dos, { tipo: 'varilla' }, { x: 2, y: 9 }).dibujo
    dos = repartirVarillas(dos)
    expect(posicionEnPasoInicial(dos, 'v2')).toEqual({ x: 3, y: RED_Y })
    expect(posicionEnPasoInicial(dos, 'v1')).toEqual({ x: 6, y: RED_Y })

    let tres = agregarElemento(dos, { tipo: 'varilla' }, { x: 4, y: 9 }).dibujo
    tres = repartirVarillas(tres)
    expect(posicionEnPasoInicial(tres, 'v2')).toEqual({ x: 2.25, y: RED_Y })
    expect(posicionEnPasoInicial(tres, 'v3')).toEqual({ x: 4.5, y: RED_Y })
    expect(posicionEnPasoInicial(tres, 'v1')).toEqual({ x: 6.75, y: RED_Y })
  })
})
