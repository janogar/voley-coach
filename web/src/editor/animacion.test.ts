import { describe, expect, it } from 'vitest'

import {
  avanzarTiempoAnimacion,
  calcularFotograma,
  DURACION_PASO_DEFECTO_MS,
  DURACION_PASO_MAX_MS,
  DURACION_PASO_MIN_MS,
  duracionDePaso,
  duracionTotalAnimacion,
  esTipoRecorrido,
  ESTILO_RECORRIDO,
  evaluarRecorrido,
  interpolarBezierCuadratica,
  interpolarLineal,
  limitarDuracionMs,
  muestrearRecorrido,
  puntoMedio,
  recorridoPorDefecto,
  resolverEstadosDePasos,
  resolverPaso,
  tiempoDePaso,
} from './animacion'
import { normalizarDibujo } from './modelo'

describe('animación y herencia por pasos', () => {
  it('resuelve herencia de posiciones, segmentos, visibilidad y detecta movimiento entre pasos', () => {
    const dibujo = normalizarDibujo({
      version: 1,
      elementos: [
        { id: 'j1', tipo: 'jugadora', puesto: 'armadora' },
        { id: 'p1', tipo: 'pelota' },
        { id: 'f1', tipo: 'flecha', color: 'negro', trazo: 'continua' },
      ],
      pasos: [
        {
          posiciones: {
            j1: { x: 2, y: 4 },
            p1: { x: 4, y: 6 },
            f1: { x: 1, y: 1, x2: 1, y2: 4 },
          },
        },
        {
          duracionMs: 1200,
          posiciones: {
            p1: { x: 6, y: 8, curva: { x: 5, y: 5 } },
            j1: { visible: false },
          },
        },
        {
          posiciones: {
            j1: { x: 4, y: 5, recorrido: 'ataque' },
            f1: { x: 2, y: 2, x2: 3, y2: 5 },
          },
        },
      ],
    })

    const estados = resolverEstadosDePasos(dibujo)

    expect(estados[0].j1).toEqual({
      id: 'j1',
      x: 2,
      y: 4,
      visible: true,
      seMovio: false,
    })

    // Paso 2: j1 hereda posición y pasa a oculto; p1 se mueve con recorrido por defecto 'pase' y curva.
    expect(estados[1].j1).toEqual({
      id: 'j1',
      x: 2,
      y: 4,
      visible: false,
      seMovio: false,
    })
    expect(estados[1].p1).toEqual({
      id: 'p1',
      x: 6,
      y: 8,
      visible: true,
      origen: { x: 4, y: 6 },
      destino: { x: 6, y: 8 },
      recorridoExplicito: undefined,
      recorrido: 'pase',
      curva: { x: 5, y: 5 },
      seMovio: true,
    })
    expect(estados[1].f1).toEqual({
      id: 'f1',
      x: 1,
      y: 1,
      x2: 1,
      y2: 4,
      visible: true,
      seMovio: false,
    })

    // Paso 3: j1 hereda visible=false y se mueve con recorrido explícito 'ataque'; f1 mueve segmento.
    expect(estados[2].j1).toMatchObject({
      x: 4,
      y: 5,
      visible: false,
      origen: { x: 2, y: 4 },
      destino: { x: 4, y: 5 },
      recorridoExplicito: 'ataque',
      recorrido: 'ataque',
      seMovio: true,
    })
    expect(estados[2].p1).toEqual({
      id: 'p1',
      x: 6,
      y: 8,
      visible: true,
      seMovio: false,
    })
    expect(estados[2].f1).toMatchObject({
      x: 2,
      y: 2,
      x2: 3,
      y2: 5,
      origen: { x: 1, y: 1 },
      origenFin: { x: 1, y: 4 },
      recorrido: 'desplazamiento',
      seMovio: true,
    })
    expect(resolverPaso(dibujo, 99)).toEqual(estados[2])
  })

  it('asigna recorridos por defecto y estilos distintos para los 5 tipos', () => {
    expect(recorridoPorDefecto({ id: 'p1', tipo: 'pelota' })).toBe('pase')
    expect(recorridoPorDefecto({ id: 'j1', tipo: 'jugadora', puesto: 'punta' })).toBe('desplazamiento')
    expect(esTipoRecorrido('armado')).toBe(true)
    expect(esTipoRecorrido('otro')).toBe(false)

    expect(ESTILO_RECORRIDO.desplazamiento.punteada).toBe(false)
    expect(ESTILO_RECORRIDO.saque.punteada).toBe(true)
    expect(ESTILO_RECORRIDO.pase.punteada).toBe(true)
    expect(ESTILO_RECORRIDO.armado.punteada).toBe(true)
    expect(ESTILO_RECORRIDO.ataque.punteada).toBe(false)

    const colores = new Set(Object.values(ESTILO_RECORRIDO).map((e) => e.color))
    expect(colores.size).toBe(5)
  })

  it('interpola recorridos rectos y curvos Bézier cuadráticos y muestrea puntos', () => {
    const a = { x: 0, y: 0 }
    const b = { x: 4, y: 8 }
    const c = { x: 4, y: 0 }

    expect(puntoMedio(a, b)).toEqual({ x: 2, y: 4 })
    expect(interpolarLineal(a, b, 0.25)).toEqual({ x: 1, y: 2 })
    expect(evaluarRecorrido(a, b, 0.5)).toEqual({ x: 2, y: 4 })

    // B(0.5) = 0.25*(0,0) + 0.5*(4,0) + 0.25*(4,8) = (3, 2)
    expect(interpolarBezierCuadratica(a, c, b, 0.5)).toEqual({ x: 3, y: 2 })
    expect(evaluarRecorrido(a, b, 0.5, c)).toEqual({ x: 3, y: 2 })
    expect(evaluarRecorrido(a, b, 2, c)).toEqual(b)
    expect(evaluarRecorrido(a, b, -1, c)).toEqual(a)

    expect(muestrearRecorrido(a, b)).toEqual([a, b])
    const curvo = muestrearRecorrido(a, b, c, 4)
    expect(curvo).toHaveLength(5)
    expect(curvo[0]).toEqual(a)
    expect(curvo[2]).toEqual({ x: 3, y: 2 })
    expect(curvo[4]).toEqual(b)
  })

  it('limita duraciones, avanza la línea de tiempo con velocidad/repetición y calcula fotogramas', () => {
    expect(limitarDuracionMs(100)).toBe(DURACION_PASO_MIN_MS)
    expect(limitarDuracionMs(20000)).toBe(DURACION_PASO_MAX_MS)
    expect(duracionDePaso(undefined)).toBe(DURACION_PASO_DEFECTO_MS)
    expect(duracionDePaso({ duracionMs: 2400, posiciones: {} })).toBe(2400)

    const dibujo = normalizarDibujo({
      version: 1,
      elementos: [
        { id: 'j1', tipo: 'jugadora', puesto: 'central' },
        { id: 'p1', tipo: 'pelota' },
      ],
      pasos: [
        { posiciones: { j1: { x: 0, y: 0 }, p1: { x: 2, y: 2 } } },
        { duracionMs: 1000, posiciones: { j1: { x: 4, y: 0 }, p1: { visible: false } } },
        { duracionMs: 2000, posiciones: { j1: { x: 4, y: 8, curva: { x: 8, y: 4 } } } },
      ],
    })

    expect(duracionTotalAnimacion(dibujo)).toBe(3000)
    expect(tiempoDePaso(dibujo, 0)).toBe(0)
    expect(tiempoDePaso(dibujo, 1)).toBe(1000)
    expect(tiempoDePaso(dibujo, 2)).toBe(3000)

    // Avance con velocidad 2x y sin repetir vs repitiendo.
    expect(avanzarTiempoAnimacion(200, 300, 2, 3000, false)).toEqual({
      tiempoMs: 800,
      terminado: false,
    })
    expect(avanzarTiempoAnimacion(2500, 500, 2, 3000, false)).toEqual({
      tiempoMs: 3000,
      terminado: true,
    })
    expect(avanzarTiempoAnimacion(2500, 500, 2, 3000, true)).toEqual({
      tiempoMs: 500,
      terminado: false,
    })

    // Fotograma a la mitad del paso 2 (500 ms) -> j1 en (2, 0), p1 oculta.
    const f1 = calcularFotograma(dibujo, 500)
    expect(f1.pasoIndice).toBe(1)
    expect(f1.progreso).toBe(0.5)
    expect(f1.estados.j1).toMatchObject({ x: 2, y: 0, visible: true })
    expect(f1.estados.p1.visible).toBe(false)

    // Fotograma a la mitad del paso 3 (1000 + 1000 ms) -> curva de (4,0) a (4,8) con control (8,4) -> (6,4).
    const f2 = calcularFotograma(dibujo, 2000)
    expect(f2.pasoIndice).toBe(2)
    expect(f2.progreso).toBe(0.5)
    expect(f2.estados.j1).toMatchObject({ x: 6, y: 4 })
  })
})
