import { AREA_ANCHO, AREA_LARGO } from '../editor/coordenadas'

export const ANCHO_CANCHA_LIBRE = AREA_LARGO
export const ALTO_CANCHA_LIBRE = AREA_ANCHO
export const GROSOR_TRAZO_LIBRE = 0.22
export const DISTANCIA_MINIMA_PUNTO = 0.06

export type ColorTrazoLibre = 'rojo' | 'azul' | 'amarillo'

export interface ConfigColorTrazo {
  id: ColorTrazoLibre
  nombre: string
  hex: string
  contrasteOscuro?: boolean
}

export const COLORES_TRAZO_LIBRE: readonly ConfigColorTrazo[] = [
  { id: 'rojo', nombre: 'Rojo', hex: '#dc2626' },
  { id: 'azul', nombre: 'Azul', hex: '#1d4ed8' },
  { id: 'amarillo', nombre: 'Amarillo', hex: '#facc15', contrasteOscuro: true },
]

export const COLOR_TRAZO_POR_DEFECTO: ColorTrazoLibre = 'rojo'

export function configDeColorTrazo(color: ColorTrazoLibre): ConfigColorTrazo {
  return COLORES_TRAZO_LIBRE.find((c) => c.id === color) ?? COLORES_TRAZO_LIBRE[0]
}

export interface PuntoTrazo {
  x: number
  y: number
}

export interface TrazoLibre {
  id: number
  color: ColorTrazoLibre
  puntos: PuntoTrazo[]
}

export interface RectanguloSuperficie {
  left: number
  top: number
  width: number
  height: number
}

function redondearDosDecimales(valor: number): number {
  return Math.round(valor * 100) / 100 + 0
}

function limitar(valor: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, valor))
}

export function clienteAPuntoCancha(
  clientX: number,
  clientY: number,
  rect: RectanguloSuperficie,
): PuntoTrazo | null {
  if (
    rect.width <= 0 ||
    rect.height <= 0 ||
    !Number.isFinite(clientX) ||
    !Number.isFinite(clientY)
  ) {
    return null
  }
  const x = limitar(((clientX - rect.left) / rect.width) * ANCHO_CANCHA_LIBRE, 0, ANCHO_CANCHA_LIBRE)
  const y = limitar(((clientY - rect.top) / rect.height) * ALTO_CANCHA_LIBRE, 0, ALTO_CANCHA_LIBRE)
  return {
    x: redondearDosDecimales(x),
    y: redondearDosDecimales(y),
  }
}

export function agregarPuntoSiDista(
  puntos: readonly PuntoTrazo[],
  punto: PuntoTrazo,
): readonly PuntoTrazo[] {
  if (puntos.length === 0) return [punto]
  const ultimo = puntos[puntos.length - 1]
  const dx = punto.x - ultimo.x
  const dy = punto.y - ultimo.y
  if (dx * dx + dy * dy < DISTANCIA_MINIMA_PUNTO * DISTANCIA_MINIMA_PUNTO) {
    return puntos
  }
  return [...puntos, punto]
}

export function caminoSvgDeTrazo(puntos: readonly PuntoTrazo[]): string {
  if (puntos.length === 0) return ''
  const [primero, ...resto] = puntos
  if (resto.length === 0) {
    return `M ${primero.x} ${primero.y} L ${primero.x} ${primero.y}`
  }
  return `M ${primero.x} ${primero.y} ${resto.map((p) => `L ${p.x} ${p.y}`).join(' ')}`
}
