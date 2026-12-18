import { limitarAlArea, type Punto, redondearMetros } from './coordenadas'
import type { Dibujo, ElementoDibujo, PasoDibujo } from './modelo'

export type TipoRecorrido = 'desplazamiento' | 'saque' | 'pase' | 'armado' | 'ataque'

export const TIPOS_RECORRIDO: readonly TipoRecorrido[] = [
  'desplazamiento',
  'saque',
  'pase',
  'armado',
  'ataque',
]

export interface EstiloRecorrido {
  nombre: string
  color: string
  punteada: boolean
}

export const ESTILO_RECORRIDO: Record<TipoRecorrido, EstiloRecorrido> = {
  desplazamiento: { nombre: 'Desplazamiento', color: '#334155', punteada: false },
  saque: { nombre: 'Saque', color: '#ea580c', punteada: true },
  pase: { nombre: 'Pase', color: '#2563eb', punteada: true },
  armado: { nombre: 'Armado', color: '#16a34a', punteada: true },
  ataque: { nombre: 'Ataque', color: '#dc2626', punteada: false },
}

export const DURACION_PASO_DEFECTO_MS = 1500
export const DURACION_PASO_MIN_MS = 300
export const DURACION_PASO_MAX_MS = 10000

export const VELOCIDADES_REPRODUCCION = [0.5, 1, 1.5, 2] as const
export type VelocidadReproduccion = (typeof VELOCIDADES_REPRODUCCION)[number]

const LARGO_POR_DEFECTO_SEGMENTO = 3

export interface EstadoElementoEnPaso {
  id: string
  x: number
  y: number
  x2?: number
  y2?: number
  visible: boolean
  origen?: Punto
  origenFin?: Punto
  destino?: Punto
  recorrido?: TipoRecorrido
  recorridoExplicito?: TipoRecorrido
  curva?: Punto
  seMovio: boolean
}

export interface FotogramaAnimacion {
  pasoIndice: number
  progreso: number
  estados: Record<string, EstadoElementoEnPaso>
}

export function esTipoRecorrido(valor: unknown): valor is TipoRecorrido {
  return typeof valor === 'string' && (TIPOS_RECORRIDO as readonly string[]).includes(valor)
}

export function recorridoPorDefecto(elemento: ElementoDibujo): TipoRecorrido {
  return elemento.tipo === 'pelota' ? 'pase' : 'desplazamiento'
}

export function limitarDuracionMs(ms: number): number {
  if (!Number.isFinite(ms)) return DURACION_PASO_DEFECTO_MS
  return Math.round(Math.min(DURACION_PASO_MAX_MS, Math.max(DURACION_PASO_MIN_MS, ms)))
}

export function duracionDePaso(paso: PasoDibujo | undefined): number {
  if (paso && typeof paso.duracionMs === 'number' && Number.isFinite(paso.duracionMs) && paso.duracionMs > 0) {
    return limitarDuracionMs(paso.duracionMs)
  }
  return DURACION_PASO_DEFECTO_MS
}

function esSegmentoElemento(el: ElementoDibujo): boolean {
  return el.tipo === 'flecha' || (el.tipo === 'tape' && el.forma !== 'zona')
}

function numeroFinito(valor: unknown): number | undefined {
  return typeof valor === 'number' && Number.isFinite(valor) ? valor : undefined
}

function puntoFinito(valor: unknown): Punto | undefined {
  if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) return undefined
  const obj = valor as Record<string, unknown>
  const x = numeroFinito(obj.x)
  const y = numeroFinito(obj.y)
  if (x === undefined || y === undefined) return undefined
  return { x, y }
}

export function resolverEstadosDePasos(dibujo: Dibujo): Record<string, EstadoElementoEnPaso>[] {
  const resultado: Record<string, EstadoElementoEnPaso>[] = []
  let previos: Record<string, EstadoElementoEnPaso> = {}

  for (let i = 0; i < dibujo.pasos.length; i += 1) {
    const paso = dibujo.pasos[i]
    const posiciones = paso?.posiciones ?? {}
    const actuales: Record<string, EstadoElementoEnPaso> = {}

    for (const el of dibujo.elementos) {
      const pos = posiciones[el.id]
      const prev = previos[el.id]
      const esSeg = esSegmentoElemento(el)

      let x: number
      let y: number
      let x2: number | undefined
      let y2: number | undefined
      let visible: boolean

      if (prev) {
        x = numeroFinito(pos?.x) ?? prev.x
        y = numeroFinito(pos?.y) ?? prev.y
        if (esSeg) {
          x2 = numeroFinito(pos?.x2) ?? prev.x2
          y2 = numeroFinito(pos?.y2) ?? prev.y2
        }
        visible = typeof pos?.visible === 'boolean' ? pos.visible : prev.visible
      } else {
        const px = numeroFinito(pos?.x)
        const py = numeroFinito(pos?.y)
        if (px === undefined || py === undefined) {
          continue
        }
        x = px
        y = py
        if (esSeg) {
          const px2 = numeroFinito(pos?.x2)
          const py2 = numeroFinito(pos?.y2)
          if (px2 !== undefined && py2 !== undefined) {
            x2 = px2
            y2 = py2
          } else {
            const finDefecto = limitarAlArea({ x, y: y + LARGO_POR_DEFECTO_SEGMENTO })
            x2 = finDefecto.x
            y2 = finDefecto.y
          }
        }
        visible = typeof pos?.visible === 'boolean' ? pos.visible : true
      }

      const seMovio =
        i > 0 &&
        prev !== undefined &&
        (x !== prev.x || y !== prev.y || (esSeg && (x2 !== prev.x2 || y2 !== prev.y2)))

      if (seMovio && prev) {
        const recorridoExplicito = esTipoRecorrido(pos?.recorrido) ? pos.recorrido : undefined
        actuales[el.id] = {
          id: el.id,
          x,
          y,
          ...(esSeg ? { x2, y2 } : {}),
          visible,
          origen: { x: prev.x, y: prev.y },
          ...(esSeg && prev.x2 !== undefined && prev.y2 !== undefined
            ? { origenFin: { x: prev.x2, y: prev.y2 } }
            : {}),
          destino: { x, y },
          recorridoExplicito,
          recorrido: recorridoExplicito ?? recorridoPorDefecto(el),
          curva: puntoFinito(pos?.curva),
          seMovio: true,
        }
      } else {
        actuales[el.id] = {
          id: el.id,
          x,
          y,
          ...(esSeg ? { x2, y2 } : {}),
          visible,
          seMovio: false,
        }
      }
    }

    resultado.push(actuales)
    previos = actuales
  }

  return resultado
}

export function resolverPaso(dibujo: Dibujo, pasoIndice: number): Record<string, EstadoElementoEnPaso> {
  if (dibujo.pasos.length === 0) return {}
  const indice = Math.min(dibujo.pasos.length - 1, Math.max(0, Math.trunc(pasoIndice)))
  const estados = resolverEstadosDePasos(dibujo)
  return estados[indice] ?? {}
}

export function puntoMedio(a: Punto, b: Punto): Punto {
  return {
    x: redondearMetros((a.x + b.x) / 2),
    y: redondearMetros((a.y + b.y) / 2),
  }
}

export function interpolarLineal(a: Punto, b: Punto, t: number): Punto {
  const s = Math.min(1, Math.max(0, t))
  return {
    x: a.x + (b.x - a.x) * s,
    y: a.y + (b.y - a.y) * s,
  }
}

export function interpolarBezierCuadratica(inicio: Punto, control: Punto, fin: Punto, t: number): Punto {
  const s = Math.min(1, Math.max(0, t))
  const u = 1 - s
  return {
    x: u * u * inicio.x + 2 * u * s * control.x + s * s * fin.x,
    y: u * u * inicio.y + 2 * u * s * control.y + s * s * fin.y,
  }
}

export function evaluarRecorrido(inicio: Punto, fin: Punto, t: number, curva?: Punto): Punto {
  const s = Math.min(1, Math.max(0, t))
  if (curva) {
    return interpolarBezierCuadratica(inicio, curva, fin, s)
  }
  return interpolarLineal(inicio, fin, s)
}

export function muestrearRecorrido(inicio: Punto, fin: Punto, curva?: Punto, segmentos = 24): Punto[] {
  if (!curva) {
    return [inicio, fin]
  }
  const n = Math.max(2, Math.trunc(segmentos))
  const puntos: Punto[] = []
  for (let i = 0; i <= n; i += 1) {
    puntos.push(interpolarBezierCuadratica(inicio, curva, fin, i / n))
  }
  return puntos
}

export function duracionTotalAnimacion(dibujo: Dibujo): number {
  let total = 0
  for (let i = 1; i < dibujo.pasos.length; i += 1) {
    total += duracionDePaso(dibujo.pasos[i])
  }
  return total
}

export function tiempoDePaso(dibujo: Dibujo, pasoIndice: number): number {
  const limite = Math.min(dibujo.pasos.length - 1, Math.max(0, Math.trunc(pasoIndice)))
  let total = 0
  for (let i = 1; i <= limite; i += 1) {
    total += duracionDePaso(dibujo.pasos[i])
  }
  return total
}

export function avanzarTiempoAnimacion(
  tiempoActualMs: number,
  deltaRealMs: number,
  velocidad: number,
  duracionTotalMs: number,
  repetir: boolean,
): { tiempoMs: number; terminado: boolean } {
  if (duracionTotalMs <= 0) {
    return { tiempoMs: 0, terminado: true }
  }
  const siguiente = Math.max(0, tiempoActualMs) + Math.max(0, deltaRealMs) * velocidad
  if (siguiente >= duracionTotalMs) {
    if (repetir) {
      return { tiempoMs: siguiente % duracionTotalMs, terminado: false }
    }
    return { tiempoMs: duracionTotalMs, terminado: true }
  }
  return { tiempoMs: siguiente, terminado: false }
}

export function calcularFotograma(dibujo: Dibujo, tiempoMs: number): FotogramaAnimacion {
  const estadosPorPaso = resolverEstadosDePasos(dibujo)
  if (dibujo.pasos.length <= 1 || tiempoMs <= 0) {
    return {
      pasoIndice: 0,
      progreso: 0,
      estados: estadosPorPaso[0] ?? {},
    }
  }

  let acumulado = 0
  for (let i = 1; i < dibujo.pasos.length; i += 1) {
    const dur = duracionDePaso(dibujo.pasos[i])
    const esUltimo = i === dibujo.pasos.length - 1
    if (tiempoMs <= acumulado + dur || esUltimo) {
      const progreso = dur > 0 ? Math.min(1, Math.max(0, (tiempoMs - acumulado) / dur)) : 1
      const anteriores = estadosPorPaso[i - 1] ?? {}
      const destinos = estadosPorPaso[i] ?? {}
      const estados: Record<string, EstadoElementoEnPaso> = {}

      for (const el of dibujo.elementos) {
        const dest = destinos[el.id]
        if (!dest) continue
        const prev = anteriores[el.id]
        if (!prev) {
          estados[el.id] = dest
          continue
        }
        if (!dest.seMovio) {
          estados[el.id] = {
            ...dest,
            visible: dest.visible,
          }
          continue
        }
        const origen = dest.origen ?? { x: prev.x, y: prev.y }
        const destino = dest.destino ?? { x: dest.x, y: dest.y }
        const actual = evaluarRecorrido(origen, destino, progreso, dest.curva)
        const tieneSegmento =
          prev.x2 !== undefined && prev.y2 !== undefined && dest.x2 !== undefined && dest.y2 !== undefined
        const finActual = tieneSegmento
          ? interpolarLineal({ x: prev.x2!, y: prev.y2! }, { x: dest.x2!, y: dest.y2! }, progreso)
          : undefined

        estados[el.id] = {
          id: el.id,
          x: actual.x,
          y: actual.y,
          ...(finActual ? { x2: finActual.x, y2: finActual.y } : {}),
          visible: dest.visible,
          origen,
          ...(dest.origenFin ? { origenFin: dest.origenFin } : {}),
          destino,
          recorrido: dest.recorrido,
          recorridoExplicito: dest.recorridoExplicito,
          curva: dest.curva,
          seMovio: true,
        }
      }

      return {
        pasoIndice: i,
        progreso,
        estados,
      }
    }
    acumulado += dur
  }

  return {
    pasoIndice: dibujo.pasos.length - 1,
    progreso: 1,
    estados: estadosPorPaso[dibujo.pasos.length - 1] ?? {},
  }
}
