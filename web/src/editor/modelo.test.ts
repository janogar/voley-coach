import { describe, expect, it } from 'vitest'

import { resolverEstadosDePasos, resolverPaso } from './animacion'
import { AREA_ANCHO, AREA_LARGO, CANCHA_ANCHO, CENTRO_CANCHA, RED_Y, X_MAX, X_MIN, Y_MAX, Y_MIN } from './coordenadas'
import {
  agregarElemento,
  agregarPaso,
  alternarVisibilidadElemento,
  borrarElemento,
  borrarPaso,
  cambiarColorElemento,
  cambiarCurvaElemento,
  cambiarDuracionPaso,
  cambiarRecorridoElemento,
  cambiarTamanoRectangulo,
  cambiarTamanoTexto,
  cambiarTextoElemento,
  cambiarTrazoFlecha,
  COLOR_POR_DEFECTO_ARO,
  COLOR_POR_DEFECTO_CONO,
  COLOR_POR_DEFECTO_FLECHA,
  COLOR_POR_DEFECTO_TAPE,
  COLOR_POR_DEFECTO_TEXTO,
  COLOR_POR_DEFECTO_ZONA,
  cuerpoParaGuardar,
  dibujoVacio,
  duplicarElemento,
  esElementoRotable,
  extremosDeSegmento,
  FONDOS_ARO_BASQUET,
  moverElemento,
  moverExtremoSegmento,
  moverPaso,
  normalizarDibujo,
  posicionEnPaso,
  posicionEnPasoInicial,
  redimensionarRectanguloDesdeEsquina,
  repartirVarillas,
  rotacionDeElemento,
  rotarElemento,
  TAMANO_MIN_ZONA,
  TEXTO_POR_DEFECTO,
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

  it('agrega marcas (tape línea, tape zona, flecha, zona y texto) con ids únicos, valores por defecto y límites', () => {
    let dibujo = dibujoVacio()

    const rTapeLinea = agregarElemento(dibujo, { tipo: 'tape', forma: 'linea' })
    dibujo = rTapeLinea.dibujo
    const rTapeZona = agregarElemento(dibujo, { tipo: 'tape', forma: 'zona' }, { x: 100, y: 100 })
    dibujo = rTapeZona.dibujo
    const rFlecha = agregarElemento(dibujo, { tipo: 'flecha' }, { x: 0, y: -5 })
    dibujo = rFlecha.dibujo
    const rZona = agregarElemento(dibujo, { tipo: 'zona' })
    dibujo = rZona.dibujo
    const rTexto = agregarElemento(dibujo, { tipo: 'texto' }, { x: -20, y: 50 })
    dibujo = rTexto.dibujo

    expect(rTapeLinea.id).toBe('t1')
    expect(rTapeZona.id).toBe('t2')
    expect(rFlecha.id).toBe('f1')
    expect(rZona.id).toBe('z1')
    expect(rTexto.id).toBe('tx1')
    expect(dibujo.elementos).toEqual([
      { id: 't1', tipo: 'tape', forma: 'linea', color: COLOR_POR_DEFECTO_TAPE },
      { id: 't2', tipo: 'tape', forma: 'zona', color: COLOR_POR_DEFECTO_TAPE, ancho: 3, alto: 3 },
      { id: 'f1', tipo: 'flecha', color: COLOR_POR_DEFECTO_FLECHA, trazo: 'continua' },
      { id: 'z1', tipo: 'zona', color: COLOR_POR_DEFECTO_ZONA, ancho: 3, alto: 3 },
      { id: 'tx1', tipo: 'texto', texto: TEXTO_POR_DEFECTO, tamano: 'mediano', color: COLOR_POR_DEFECTO_TEXTO },
    ])
    expect(extremosDeSegmento(dibujo, 't1')).toEqual({
      inicio: { x: 4.5, y: 7.5 },
      fin: { x: 4.5, y: 10.5 },
    })
    expect(posicionEnPasoInicial(dibujo, 't2')).toEqual({ x: 10.5, y: 21.5 })
    expect(extremosDeSegmento(dibujo, 'f1')).toEqual({
      inicio: { x: 0, y: Y_MIN },
      fin: { x: 0, y: -2 },
    })
    expect(posicionEnPasoInicial(dibujo, 'z1')).toEqual(CENTRO_CANCHA)
    expect(posicionEnPasoInicial(dibujo, 'tx1')).toEqual({ x: X_MIN, y: Y_MAX })
  })

  it('mueve segmentos enteros sin aplastarlos y permite mover cada extremo dentro del área', () => {
    let dibujo = agregarElemento(dibujoVacio(), { tipo: 'tape', forma: 'linea' }).dibujo
    dibujo = agregarElemento(dibujo, { tipo: 'flecha' }).dibujo

    dibujo = moverElemento(dibujo, 'f1', { x: -20, y: 22 })
    expect(extremosDeSegmento(dibujo, 'f1')).toEqual({
      inicio: { x: X_MIN, y: 20 },
      fin: { x: X_MIN, y: 23 },
    })

    dibujo = moverExtremoSegmento(dibujo, 't1', 'inicio', { x: 1, y: -10 })
    expect(extremosDeSegmento(dibujo, 't1')).toEqual({
      inicio: { x: 1, y: Y_MIN },
      fin: { x: 4.5, y: 10.5 },
    })

    dibujo = moverExtremoSegmento(dibujo, 'f1', 'fin', { x: 20, y: 50 })
    expect(extremosDeSegmento(dibujo, 'f1')).toEqual({
      inicio: { x: X_MIN, y: 20 },
      fin: { x: X_MAX, y: Y_MAX },
    })
  })

  it('redimensiona zonas y tapes zona por medidas, esquinas y dentro del área', () => {
    let dibujo = agregarElemento(dibujoVacio(), { tipo: 'zona' }).dibujo
    dibujo = agregarElemento(dibujo, { tipo: 'tape', forma: 'zona' }, { x: 11, y: 22 }).dibujo

    dibujo = redimensionarRectanguloDesdeEsquina(dibujo, 'z1', 'se', { x: 7, y: 12 })
    expect(dibujo.elementos[0]).toMatchObject({ id: 'z1', ancho: 4.5, alto: 4 })
    expect(posicionEnPasoInicial(dibujo, 'z1')).toEqual({ x: 5, y: 9.75 })

    // No deja reducir por debajo del mínimo ni salir del área.
    dibujo = redimensionarRectanguloDesdeEsquina(dibujo, 'z1', 'nw', { x: 20, y: 30 })
    expect(dibujo.elementos[0]).toMatchObject({ ancho: TAMANO_MIN_ZONA, alto: TAMANO_MIN_ZONA })
    expect(posicionEnPasoInicial(dibujo, 'z1')).toEqual({ x: 6.75, y: 11.75 })

    // Cambiar tamaño desde paleta clampa min/max y reubica el centro si sobresale del borde.
    dibujo = cambiarTamanoRectangulo(dibujo, 't1', { ancho: 4, alto: 4 })
    expect(dibujo.elementos[1]).toMatchObject({ ancho: 4, alto: 4 })
    expect(posicionEnPasoInicial(dibujo, 't1')).toEqual({ x: 10, y: 21 })

    dibujo = cambiarTamanoRectangulo(dibujo, 't1', { ancho: 99, alto: 99 })
    expect(dibujo.elementos[1]).toMatchObject({ ancho: AREA_LARGO, alto: AREA_ANCHO })

    dibujo = cambiarTamanoRectangulo(dibujo, 't1', { ancho: 0.1, alto: 0.1 })
    expect(dibujo.elementos[1]).toMatchObject({ ancho: TAMANO_MIN_ZONA, alto: TAMANO_MIN_ZONA })
  })

  it('cambia color, trazo, contenido y tamaño de texto respetando las paletas permitidas', () => {
    let dibujo = agregarElemento(dibujoVacio(), { tipo: 'tape', forma: 'linea' }).dibujo
    dibujo = agregarElemento(dibujo, { tipo: 'zona' }).dibujo
    dibujo = agregarElemento(dibujo, { tipo: 'flecha' }).dibujo
    dibujo = agregarElemento(dibujo, { tipo: 'texto' }).dibujo

    dibujo = cambiarColorElemento(dibujo, 't1', 'rojo')
    expect(cambiarColorElemento(dibujo, 't1', 'negro')).toBe(dibujo)

    dibujo = cambiarColorElemento(dibujo, 'z1', 'verde')
    expect(cambiarColorElemento(dibujo, 'z1', 'blanco')).toBe(dibujo)

    dibujo = cambiarColorElemento(dibujo, 'f1', 'azul')
    expect(cambiarColorElemento(dibujo, 'f1', 'blanco')).toBe(dibujo)
    dibujo = cambiarTrazoFlecha(dibujo, 'f1', 'punteada')

    dibujo = cambiarColorElemento(dibujo, 'tx1', 'amarillo')
    dibujo = cambiarTextoElemento(dibujo, 'tx1', 'Cobertura')
    dibujo = cambiarTamanoTexto(dibujo, 'tx1', 'grande')

    expect(dibujo.elementos).toEqual([
      { id: 't1', tipo: 'tape', forma: 'linea', color: 'rojo' },
      { id: 'z1', tipo: 'zona', color: 'verde', ancho: 3, alto: 3 },
      { id: 'f1', tipo: 'flecha', color: 'azul', trazo: 'punteada' },
      { id: 'tx1', tipo: 'texto', texto: 'Cobertura', tamano: 'grande', color: 'amarillo' },
    ])

    const sinFlecha = borrarElemento(dibujo, 'f1')
    expect(sinFlecha.elementos.map((e) => e.id)).toEqual(['t1', 'z1', 'tx1'])
    expect(sinFlecha.pasos[0].posiciones.f1).toBeUndefined()
  })

  it('agrega pasos, mueve elementos en pasos posteriores y compacta al volver a la posición heredada', () => {
    let dibujo = agregarElemento(dibujoVacio(), { tipo: 'jugadora', puesto: 'armadora' }, { x: 2, y: 3 }).dibujo
    dibujo = agregarElemento(dibujo, { tipo: 'pelota' }, { x: 4, y: 5 }).dibujo

    const agregado = agregarPaso(dibujo, 0)
    dibujo = agregado.dibujo
    expect(agregado.indice).toBe(1)
    expect(dibujo.pasos).toHaveLength(2)
    expect(dibujo.pasos[1]).toEqual({ duracionMs: 1500, posiciones: {} })
    expect(posicionEnPaso(dibujo, 'j1', 1)).toEqual({ x: 2, y: 3 })

    // Mover j1 en el paso 2 solo cambia pasos[1].
    dibujo = moverElemento(dibujo, 'j1', { x: 6, y: 7 }, 1)
    expect(posicionEnPaso(dibujo, 'j1', 0)).toEqual({ x: 2, y: 3 })
    expect(posicionEnPaso(dibujo, 'j1', 1)).toEqual({ x: 6, y: 7 })

    // Volver j1 a (2, 3) limpia la entrada en pasos[1] para mantener la herencia compacta.
    dibujo = cambiarRecorridoElemento(dibujo, 'j1', 1, 'ataque')
    dibujo = cambiarCurvaElemento(dibujo, 'j1', 1, { x: 5, y: 5 })
    dibujo = moverElemento(dibujo, 'j1', { x: 2, y: 3 }, 1)
    expect(dibujo.pasos[1].posiciones.j1).toBeUndefined()
  })

  it('reordena y borra pasos conservando el estado efectivo de cada paso sin dejar menos de uno', () => {
    let dibujo = agregarElemento(dibujoVacio(), { tipo: 'jugadora', puesto: 'punta' }, { x: 1, y: 1 }).dibujo
    dibujo = agregarPaso(dibujo, 0).dibujo
    dibujo = moverElemento(dibujo, 'j1', { x: 4, y: 4 }, 1)
    dibujo = cambiarRecorridoElemento(dibujo, 'j1', 1, 'ataque')
    dibujo = alternarVisibilidadElemento(dibujo, 'j1', 1) // oculta en paso 2

    dibujo = agregarPaso(dibujo, 1).dibujo
    dibujo = moverElemento(dibujo, 'j1', { x: 7, y: 7 }, 2)
    dibujo = alternarVisibilidadElemento(dibujo, 'j1', 2) // vuelve a mostrar en paso 3

    const antes = resolverEstadosDePasos(dibujo).map((e) => ({
      x: e.j1.x,
      y: e.j1.y,
      visible: e.j1.visible,
    }))

    // Mover paso 2 (índice 1) al principio (índice 0): cada paso conserva exactamente su apariencia.
    const reordenado = moverPaso(dibujo, 1, 0)
    const despuesReordenar = resolverEstadosDePasos(reordenado).map((e) => ({
      x: e.j1.x,
      y: e.j1.y,
      visible: e.j1.visible,
    }))
    expect(despuesReordenar).toEqual([antes[1], antes[0], antes[2]])
    // El nuevo paso 0 no conserva recorrido/curva.
    expect(reordenado.pasos[0].posiciones.j1?.recorrido).toBeUndefined()

    // Borrar el paso 1 (índice 0) de reordenado: el paso restante que tenía (1,1) visible conserva su estado.
    const trasBorrar = borrarPaso(reordenado, 0)
    expect(trasBorrar.pasos).toHaveLength(2)
    expect(resolverPaso(trasBorrar, 0).j1).toMatchObject({ x: 1, y: 1, visible: true })
    expect(resolverPaso(trasBorrar, 1).j1).toMatchObject({ x: 7, y: 7, visible: true })

    // No borra el último paso.
    const unoSolo = borrarPaso(trasBorrar, 0)
    expect(unoSolo.pasos).toHaveLength(1)
    expect(borrarPaso(unoSolo, 0)).toBe(unoSolo)
  })

  it('edita duración, visibilidad, recorrido y curva respetando límites y condiciones', () => {
    let dibujo = agregarElemento(dibujoVacio(), { tipo: 'pelota' }, { x: 2, y: 2 }).dibujo
    dibujo = cambiarDuracionPaso(dibujo, 0, 50)
    expect(dibujo.pasos[0].duracionMs).toBe(300)
    dibujo = cambiarDuracionPaso(dibujo, 0, 15000)
    expect(dibujo.pasos[0].duracionMs).toBe(10000)

    // No cambia recorrido ni curva en el paso 0 ni si no se movió.
    expect(cambiarRecorridoElemento(dibujo, 'p1', 0, 'saque')).toBe(dibujo)
    dibujo = agregarPaso(dibujo, 0).dibujo
    expect(cambiarCurvaElemento(dibujo, 'p1', 1, { x: 3, y: 3 })).toBe(dibujo)

    // Al mover p1 en paso 2, se habilitan recorrido y curva (limitada al área y removible con null).
    dibujo = moverElemento(dibujo, 'p1', { x: 6, y: 10 }, 1)
    dibujo = cambiarRecorridoElemento(dibujo, 'p1', 1, 'saque')
    dibujo = cambiarCurvaElemento(dibujo, 'p1', 1, { x: 50, y: 50 })
    expect(dibujo.pasos[1].posiciones.p1).toMatchObject({
      x: 6,
      y: 10,
      recorrido: 'saque',
      curva: { x: X_MAX, y: Y_MAX },
    })

    dibujo = cambiarCurvaElemento(dibujo, 'p1', 1, null)
    expect(dibujo.pasos[1].posiciones.p1.curva).toBeUndefined()

    // Ocultar en paso 1 se hereda al paso 2; volver a mostrar en paso 2 restaura visible y compacta si vuelve al estado heredado.
    dibujo = alternarVisibilidadElemento(dibujo, 'p1', 0)
    expect(resolverPaso(dibujo, 0).p1.visible).toBe(false)
    expect(resolverPaso(dibujo, 1).p1.visible).toBe(false)

    dibujo = alternarVisibilidadElemento(dibujo, 'p1', 1)
    expect(resolverPaso(dibujo, 1).p1.visible).toBe(true)
    dibujo = alternarVisibilidadElemento(dibujo, 'p1', 1)
    expect(dibujo.pasos[1].posiciones.p1.visible).toBeUndefined()
  })

  it('rota en ±15° solo zona, tape zona, carrito, texto y cono normalizando 0..359', () => {
    let dibujo = dibujoVacio()
    dibujo = agregarElemento(dibujo, { tipo: 'zona' }).dibujo // z1
    dibujo = agregarElemento(dibujo, { tipo: 'tape', forma: 'zona' }).dibujo // t1
    dibujo = agregarElemento(dibujo, { tipo: 'carrito' }).dibujo // ca1
    dibujo = agregarElemento(dibujo, { tipo: 'texto' }).dibujo // tx1
    dibujo = agregarElemento(dibujo, { tipo: 'cono' }).dibujo // c1
    dibujo = agregarElemento(dibujo, { tipo: 'jugadora', puesto: 'armadora' }).dibujo // j1
    dibujo = agregarElemento(dibujo, { tipo: 'pelota' }).dibujo // p1
    dibujo = agregarElemento(dibujo, { tipo: 'aro' }).dibujo // a1
    dibujo = agregarElemento(dibujo, { tipo: 'aroBasquet' }).dibujo // ab1
    dibujo = agregarElemento(dibujo, { tipo: 'varilla' }).dibujo // v1
    dibujo = agregarElemento(dibujo, { tipo: 'flecha' }).dibujo // f1
    dibujo = agregarElemento(dibujo, { tipo: 'tape', forma: 'linea' }).dibujo // t2

    for (const idRotable of ['z1', 't1', 'ca1', 'tx1', 'c1']) {
      const el = dibujo.elementos.find((e) => e.id === idRotable)!
      expect(esElementoRotable(el)).toBe(true)
      dibujo = rotarElemento(dibujo, idRotable, 15)
      expect(rotacionDeElemento(dibujo.elementos.find((e) => e.id === idRotable)!)).toBe(15)
    }

    // Envuelve a 345° al restar desde 0° y limpia rotacion al volver a 0°.
    dibujo = rotarElemento(dibujo, 'z1', -30)
    expect(rotacionDeElemento(dibujo.elementos[0])).toBe(345)
    dibujo = rotarElemento(dibujo, 'z1', 15)
    expect(rotacionDeElemento(dibujo.elementos[0])).toBe(0)
    expect('rotacion' in dibujo.elementos[0]).toBe(false)

    // Elementos no rotables no cambian.
    for (const idFijo of ['j1', 'p1', 'a1', 'ab1', 'v1', 'f1', 't2']) {
      const el = dibujo.elementos.find((e) => e.id === idFijo)!
      expect(esElementoRotable(el)).toBe(false)
      expect(rotarElemento(dibujo, idFijo, 15)).toBe(dibujo)
    }
  })

  it('duplica elementos conservando propiedades y recorrido en todos los pasos respetando límites', () => {
    let dibujo = agregarElemento(dibujoVacio(), { tipo: 'zona' }, { x: 4, y: 8 }).dibujo // z1
    dibujo = cambiarColorElemento(dibujo, 'z1', 'verde')
    dibujo = cambiarTamanoRectangulo(dibujo, 'z1', { ancho: 4, alto: 2 })
    dibujo = rotarElemento(dibujo, 'z1', 30)
    dibujo = agregarPaso(dibujo, 0).dibujo
    dibujo = moverElemento(dibujo, 'z1', { x: 6, y: 12 }, 1)
    dibujo = cambiarRecorridoElemento(dibujo, 'z1', 1, 'pase')
    dibujo = cambiarCurvaElemento(dibujo, 'z1', 1, { x: 5, y: 10 })

    // Paso 3 oculta z1.
    dibujo = agregarPaso(dibujo, 1).dibujo
    dibujo = alternarVisibilidadElemento(dibujo, 'z1', 2)

    const dupZona = duplicarElemento(dibujo, 'z1')
    expect(dupZona.id).toBe('z2')
    dibujo = dupZona.dibujo
    expect(dibujo.elementos.find((e) => e.id === 'z2')).toEqual({
      id: 'z2',
      tipo: 'zona',
      color: 'verde',
      ancho: 4,
      alto: 2,
      rotacion: 30,
    })
    expect(resolverPaso(dibujo, 0).z2).toMatchObject({ x: 4.5, y: 8.5, visible: true })
    expect(resolverPaso(dibujo, 1).z2).toMatchObject({
      x: 6.5,
      y: 12.5,
      visible: true,
      recorrido: 'pase',
      curva: { x: 5.5, y: 10.5 },
    })
    expect(resolverPaso(dibujo, 2).z2).toMatchObject({ x: 6.5, y: 12.5, visible: false })

    // Flecha en el borde mantiene su largo al duplicar sin aplastarse.
    const segDib = agregarElemento(dibujoVacio(), { tipo: 'flecha' }, { x: X_MAX, y: 20 }).dibujo
    const dupFlecha = duplicarElemento(segDib, 'f1')
    expect(dupFlecha.id).toBe('f2')
    expect(extremosDeSegmento(dupFlecha.dibujo, 'f2')).toEqual({
      inicio: { x: X_MAX, y: 19 },
      fin: { x: X_MAX, y: 22 },
    })

    // Varilla duplicada queda sobre la red.
    const varDib = agregarElemento(dibujoVacio(), { tipo: 'varilla' }, { x: 8.8, y: 9 }).dibujo
    const dupVar = duplicarElemento(varDib, 'v1')
    expect(dupVar.id).toBe('v2')
    expect(posicionEnPasoInicial(dupVar.dibujo, 'v2')).toEqual({ x: CANCHA_ANCHO, y: RED_Y })

    // Aro de básquet duplicado va al fondo libre y si ya hay 2 devuelve null.
    const abDib = agregarElemento(dibujoVacio(), { tipo: 'aroBasquet' }, { x: 4.5, y: 0 }).dibujo
    const dupAb1 = duplicarElemento(abDib, 'ab1')
    expect(dupAb1.id).toBe('ab2')
    expect(posicionEnPasoInicial(dupAb1.dibujo, 'ab2')).toEqual(FONDOS_ARO_BASQUET[1])

    const dupAb2 = duplicarElemento(dupAb1.dibujo, 'ab1')
    expect(dupAb2.id).toBeNull()
    expect(dupAb2.dibujo).toBe(dupAb1.dibujo)
  })
})
