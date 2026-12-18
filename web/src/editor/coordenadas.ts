export const CANCHA_ANCHO = 9
export const CANCHA_LARGO = 18
export const ZONA_LIBRE_LADOS = 3
export const ZONA_LIBRE_FONDOS = 5

export const X_MIN = -ZONA_LIBRE_LADOS
export const X_MAX = CANCHA_ANCHO + ZONA_LIBRE_LADOS
export const Y_MIN = -ZONA_LIBRE_FONDOS
export const Y_MAX = CANCHA_LARGO + ZONA_LIBRE_FONDOS

export const AREA_ANCHO = X_MAX - X_MIN // 15 m
export const AREA_LARGO = Y_MAX - Y_MIN // 28 m

export const RED_Y = 9
export const LINEA_ATAQUE_1 = 6
export const LINEA_ATAQUE_2 = 12
export const PASO_GRILLA = 0.5

export interface Punto {
  x: number
  y: number
}

export const CENTRO_CANCHA: Punto = { x: CANCHA_ANCHO / 2, y: CANCHA_LARGO / 2 }

export function redondearMetros(valor: number): number {
  return Math.round(valor * 100) / 100 + 0
}

export function limitarAlArea(punto: Punto): Punto {
  const x = Math.min(X_MAX, Math.max(X_MIN, punto.x))
  const y = Math.min(Y_MAX, Math.max(Y_MIN, punto.y))
  return { x: redondearMetros(x), y: redondearMetros(y) }
}

export function redondearAGrilla(valor: number, paso = PASO_GRILLA): number {
  return redondearMetros(Math.round(valor / paso) * paso)
}

export function ajustarPuntoAGrilla(punto: Punto, paso = PASO_GRILLA): Punto {
  return limitarAlArea({
    x: redondearAGrilla(punto.x, paso),
    y: redondearAGrilla(punto.y, paso),
  })
}

export function ajustarALaRedConGrilla(punto: Punto, paso = PASO_GRILLA): Punto {
  const x = Math.min(CANCHA_ANCHO, Math.max(0, redondearAGrilla(punto.x, paso)))
  return { x: redondearMetros(x), y: RED_Y }
}

/**
 * En pantalla la cancha va horizontal (decisión 29): 28 m a lo ancho y 15 m a lo alto.
 */
export function dimensionesPantalla(anchoDisponible: number): {
  ancho: number
  alto: number
  escala: number
} {
  const escala = anchoDisponible / AREA_LARGO
  return {
    ancho: anchoDisponible,
    alto: escala * AREA_ANCHO,
    escala,
  }
}

export function metrosAPantalla(punto: Punto, escala: number): Punto {
  return {
    x: (punto.y - Y_MIN) * escala,
    y: (punto.x - X_MIN) * escala,
  }
}

export function pantallaAMetros(punto: Punto, escala: number): Punto {
  return {
    x: redondearMetros(punto.y / escala + X_MIN),
    y: redondearMetros(punto.x / escala + Y_MIN),
  }
}
