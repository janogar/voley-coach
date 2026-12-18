import { describe, expect, it } from 'vitest'

import {
  ajustarALaRedConGrilla,
  ajustarPuntoAGrilla,
  AREA_ANCHO,
  AREA_LARGO,
  CANCHA_ANCHO,
  CENTRO_CANCHA,
  dimensionesPantalla,
  limitarAlArea,
  metrosAPantalla,
  pantallaAMetros,
  PASO_GRILLA,
  RED_Y,
  redondearAGrilla,
  X_MAX,
  X_MIN,
  Y_MAX,
  Y_MIN,
} from './coordenadas'

describe('coordenadas', () => {
  it('calcula dimensiones horizontales manteniendo la proporción 28:15', () => {
    const dim = dimensionesPantalla(840)

    expect(dim.escala).toBe(30)
    expect(dim.ancho).toBe(840)
    expect(dim.alto).toBe(15 * 30)
    expect(dim.ancho / dim.alto).toBeCloseTo(AREA_LARGO / AREA_ANCHO)
  })

  it('convierte metros a pantalla con la cancha horizontal y la red vertical en el medio', () => {
    const { ancho, alto, escala } = dimensionesPantalla(840)

    const esquinaSupIzqArea = metrosAPantalla({ x: X_MIN, y: Y_MIN }, escala)
    expect(esquinaSupIzqArea).toEqual({ x: 0, y: 0 })

    const esquinaInfDerArea = metrosAPantalla({ x: X_MAX, y: Y_MAX }, escala)
    expect(esquinaInfDerArea).toEqual({ x: ancho, y: alto })

    const centro = metrosAPantalla(CENTRO_CANCHA, escala)
    expect(centro).toEqual({ x: ancho / 2, y: alto / 2 })

    // La cancha de 9 x 18 m deja 5 m a cada fondo (horizontal) y 3 m a cada lado (vertical).
    const inicioCancha = metrosAPantalla({ x: 0, y: 0 }, escala)
    expect(inicioCancha).toEqual({ x: 5 * escala, y: 3 * escala })
  })

  it('convierte de pantalla a metros (ida y vuelta)', () => {
    const { escala } = dimensionesPantalla(560)
    const original = { x: 6.25, y: 11.4 }

    const enPantalla = metrosAPantalla(original, escala)
    const recuperado = pantallaAMetros(enPantalla, escala)

    expect(recuperado).toEqual(original)
  })

  it('limita las coordenadas al área de 15 x 28 m', () => {
    expect(limitarAlArea({ x: -10, y: 30 })).toEqual({ x: X_MIN, y: Y_MAX })
    expect(limitarAlArea({ x: 15, y: -8 })).toEqual({ x: X_MAX, y: Y_MIN })
    expect(limitarAlArea({ x: 4.126, y: 9.004 })).toEqual({ x: 4.13, y: 9 })
  })

  it('redondea a la grilla de 0,5 m respetando los límites del área y la red', () => {
    expect(PASO_GRILLA).toBe(0.5)
    expect(redondearAGrilla(4.24)).toBe(4)
    expect(redondearAGrilla(4.26)).toBe(4.5)
    expect(redondearAGrilla(-0.24)).toBe(0)

    expect(ajustarPuntoAGrilla({ x: 4.26, y: 9.74 })).toEqual({ x: 4.5, y: 9.5 })
    expect(ajustarPuntoAGrilla({ x: -10, y: 40 })).toEqual({ x: X_MIN, y: Y_MAX })

    expect(ajustarALaRedConGrilla({ x: 2.34, y: 3 })).toEqual({ x: 2.5, y: RED_Y })
    expect(ajustarALaRedConGrilla({ x: -3, y: 1 })).toEqual({ x: 0, y: RED_Y })
    expect(ajustarALaRedConGrilla({ x: 12, y: 15 })).toEqual({ x: CANCHA_ANCHO, y: RED_Y })
  })
})
