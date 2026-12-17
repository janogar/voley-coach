import type { EjercicioResumen } from '../ejercicios/tipos'
import { CENTRO_CANCHA, limitarAlArea, type Punto } from './coordenadas'

export const TIPO_ARRASTRE = 'application/x-voley-elemento'

export type Puesto = 'armadora' | 'central' | 'punta' | 'opuesta' | 'libero' | 'coach'

export interface EjercicioConDibujo extends EjercicioResumen {
  dibujo: unknown
}

export interface ElementoJugadora {
  id: string
  tipo: 'jugadora'
  puesto: Puesto
  [clave: string]: unknown
}

export interface ElementoPelota {
  id: string
  tipo: 'pelota'
  [clave: string]: unknown
}

export interface ElementoOtro {
  id: string
  tipo: string
  [clave: string]: unknown
}

export type ElementoDibujo = ElementoJugadora | ElementoPelota | ElementoOtro

export interface PosicionElemento {
  x?: number
  y?: number
  [clave: string]: unknown
}

export interface PasoDibujo {
  duracionMs?: number
  posiciones: Record<string, PosicionElemento>
  [clave: string]: unknown
}

export interface Dibujo {
  version: 1
  elementos: ElementoDibujo[]
  pasos: PasoDibujo[]
}

export type ItemPaleta = { tipo: 'jugadora'; puesto: Puesto } | { tipo: 'pelota' }

export interface EstiloPuesto {
  nombre: string
  inicial: string
  color: string
  forma: 'circulo' | 'cuadrado'
}

export const PUESTOS: Puesto[] = ['armadora', 'central', 'punta', 'opuesta', 'libero', 'coach']

export const ESTILO_PUESTO: Record<Puesto, EstiloPuesto> = {
  armadora: { nombre: 'Armadora', inicial: 'A', color: '#2563eb', forma: 'circulo' },
  central: { nombre: 'Central', inicial: 'C', color: '#dc2626', forma: 'circulo' },
  punta: { nombre: 'Punta', inicial: 'P', color: '#16a34a', forma: 'circulo' },
  opuesta: { nombre: 'Opuesta', inicial: 'O', color: '#9333ea', forma: 'circulo' },
  libero: { nombre: 'Líbero', inicial: 'L', color: '#d97706', forma: 'circulo' },
  coach: { nombre: 'Coach', inicial: 'E', color: '#64748b', forma: 'cuadrado' },
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

export function esPuesto(valor: unknown): valor is Puesto {
  return typeof valor === 'string' && PUESTOS.includes(valor as Puesto)
}

export function esItemPaleta(valor: unknown): valor is ItemPaleta {
  if (!esObjeto(valor)) return false
  if (valor.tipo === 'pelota') return true
  if (valor.tipo === 'jugadora' && esPuesto(valor.puesto)) return true
  return false
}

export function dibujoVacio(): Dibujo {
  return {
    version: 1,
    elementos: [],
    pasos: [{ posiciones: {} }],
  }
}

export function normalizarDibujo(crudo: unknown): Dibujo {
  if (!esObjeto(crudo) || crudo.version !== 1) {
    return dibujoVacio()
  }
  if (!Array.isArray(crudo.elementos) || !Array.isArray(crudo.pasos) || crudo.pasos.length === 0) {
    return dibujoVacio()
  }

  const elementos: ElementoDibujo[] = crudo.elementos.filter(
    (e): e is ElementoDibujo =>
      esObjeto(e) && typeof e.id === 'string' && e.id !== '' && typeof e.tipo === 'string' && e.tipo !== '',
  )

  const pasos: PasoDibujo[] = crudo.pasos.map((p) => {
    if (!esObjeto(p)) {
      return { posiciones: {} }
    }
    const posiciones: Record<string, PosicionElemento> = {}
    if (esObjeto(p.posiciones)) {
      for (const [id, pos] of Object.entries(p.posiciones)) {
        if (esObjeto(pos)) {
          posiciones[id] = { ...pos } as PosicionElemento
        }
      }
    }
    return { ...p, posiciones }
  })

  return {
    version: 1,
    elementos,
    pasos,
  }
}

export function siguienteId(elementos: ElementoDibujo[], prefijo: 'j' | 'p'): string {
  const patron = new RegExp(`^${prefijo}(\\d+)$`)
  let max = 0
  for (const el of elementos) {
    const coincidencia = patron.exec(el.id)
    if (coincidencia) {
      const n = Number(coincidencia[1])
      if (n > max) max = n
    }
  }
  return `${prefijo}${max + 1}`
}

export function agregarElemento(
  dibujo: Dibujo,
  item: ItemPaleta,
  posicion: Punto = CENTRO_CANCHA,
): { dibujo: Dibujo; id: string } {
  const id = siguienteId(dibujo.elementos, item.tipo === 'jugadora' ? 'j' : 'p')
  const nuevoElemento: ElementoDibujo =
    item.tipo === 'jugadora' ? { id, tipo: 'jugadora', puesto: item.puesto } : { id, tipo: 'pelota' }
  const { x, y } = limitarAlArea(posicion)
  const [primerPaso, ...restoPasos] = dibujo.pasos
  const pasoInicial: PasoDibujo = {
    ...(primerPaso ?? {}),
    posiciones: {
      ...(primerPaso?.posiciones ?? {}),
      [id]: { x, y },
    },
  }

  return {
    id,
    dibujo: {
      ...dibujo,
      elementos: [...dibujo.elementos, nuevoElemento],
      pasos: [pasoInicial, ...restoPasos],
    },
  }
}

export function moverElemento(dibujo: Dibujo, id: string, posicion: Punto): Dibujo {
  if (!dibujo.elementos.some((e) => e.id === id)) {
    return dibujo
  }
  const { x, y } = limitarAlArea(posicion)
  const [primerPaso, ...restoPasos] = dibujo.pasos
  const posicionAnterior = primerPaso?.posiciones[id] ?? {}
  const pasoInicial: PasoDibujo = {
    ...(primerPaso ?? {}),
    posiciones: {
      ...(primerPaso?.posiciones ?? {}),
      [id]: { ...posicionAnterior, x, y },
    },
  }

  return {
    ...dibujo,
    pasos: [pasoInicial, ...restoPasos],
  }
}

export function borrarElemento(dibujo: Dibujo, id: string): Dibujo {
  const elementos = dibujo.elementos.filter((e) => e.id !== id)
  if (elementos.length === dibujo.elementos.length) {
    return dibujo
  }
  const pasos = dibujo.pasos.map((paso) => {
    if (!(id in paso.posiciones)) {
      return paso
    }
    const { [id]: _, ...restoPosiciones } = paso.posiciones
    void _
    return {
      ...paso,
      posiciones: restoPosiciones,
    }
  })

  return {
    ...dibujo,
    elementos,
    pasos,
  }
}

export function posicionEnPasoInicial(dibujo: Dibujo, id: string): Punto | null {
  const pos = dibujo.pasos[0]?.posiciones[id]
  if (!pos || typeof pos.x !== 'number' || typeof pos.y !== 'number') {
    return null
  }
  return { x: pos.x, y: pos.y }
}

export function cuerpoParaGuardar(ejercicio: EjercicioResumen, dibujo: Dibujo, version: number) {
  return {
    nombre: ejercicio.nombre,
    objetivo: ejercicio.objetivo,
    nivel: ejercicio.nivel,
    descripcion: ejercicio.descripcion,
    duracionMinutos: ejercicio.duracionMinutos,
    etiquetas: ejercicio.etiquetas,
    dibujo,
    version,
  }
}
