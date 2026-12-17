import type { EjercicioResumen } from '../ejercicios/tipos'
import {
  CANCHA_ANCHO,
  CENTRO_CANCHA,
  limitarAlArea,
  type Punto,
  RED_Y,
  redondearMetros,
  Y_MAX,
  Y_MIN,
} from './coordenadas'

export const TIPO_ARRASTRE = 'application/x-voley-elemento'

export type Puesto = 'armadora' | 'central' | 'punta' | 'opuesta' | 'libero' | 'coach'

export type ColorMaterial = 'naranja' | 'amarillo' | 'azul' | 'rojo' | 'verde'

export const COLORES_MATERIAL: ColorMaterial[] = ['naranja', 'amarillo', 'azul', 'rojo', 'verde']

export const ESTILO_COLOR_MATERIAL: Record<ColorMaterial, { nombre: string; hex: string }> = {
  naranja: { nombre: 'Naranja', hex: '#f97316' },
  amarillo: { nombre: 'Amarillo', hex: '#eab308' },
  azul: { nombre: 'Azul', hex: '#2563eb' },
  rojo: { nombre: 'Rojo', hex: '#dc2626' },
  verde: { nombre: 'Verde', hex: '#16a34a' },
}

export const COLOR_POR_DEFECTO_CONO: ColorMaterial = 'naranja'
export const COLOR_POR_DEFECTO_ARO: ColorMaterial = 'azul'

export const FONDOS_ARO_BASQUET: readonly [Punto, Punto] = [
  { x: CANCHA_ANCHO / 2, y: Y_MIN },
  { x: CANCHA_ANCHO / 2, y: Y_MAX },
]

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

export interface ElementoCarrito {
  id: string
  tipo: 'carrito'
  [clave: string]: unknown
}

export interface ElementoCono {
  id: string
  tipo: 'cono'
  color: ColorMaterial
  [clave: string]: unknown
}

export interface ElementoAro {
  id: string
  tipo: 'aro'
  color: ColorMaterial
  [clave: string]: unknown
}

export interface ElementoAroBasquet {
  id: string
  tipo: 'aroBasquet'
  [clave: string]: unknown
}

export interface ElementoVarilla {
  id: string
  tipo: 'varilla'
  [clave: string]: unknown
}

export interface ElementoOtro {
  id: string
  tipo: string
  [clave: string]: unknown
}

export type ElementoDibujo =
  | ElementoJugadora
  | ElementoPelota
  | ElementoCarrito
  | ElementoCono
  | ElementoAro
  | ElementoAroBasquet
  | ElementoVarilla
  | ElementoOtro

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

export type ItemPaleta =
  | { tipo: 'jugadora'; puesto: Puesto }
  | { tipo: 'pelota' }
  | { tipo: 'carrito' }
  | { tipo: 'cono' }
  | { tipo: 'aro' }
  | { tipo: 'aroBasquet' }
  | { tipo: 'varilla' }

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

export function esColorMaterial(valor: unknown): valor is ColorMaterial {
  return typeof valor === 'string' && COLORES_MATERIAL.includes(valor as ColorMaterial)
}

export function esElementoConColor(el: ElementoDibujo): el is ElementoCono | ElementoAro {
  return el.tipo === 'cono' || el.tipo === 'aro'
}

export function colorDeElemento(el: { tipo: 'cono' | 'aro'; color?: unknown }): ColorMaterial {
  if (esColorMaterial(el.color)) {
    return el.color
  }
  return el.tipo === 'cono' ? COLOR_POR_DEFECTO_CONO : COLOR_POR_DEFECTO_ARO
}

export function esItemPaleta(valor: unknown): valor is ItemPaleta {
  if (!esObjeto(valor)) return false
  if (
    valor.tipo === 'pelota' ||
    valor.tipo === 'carrito' ||
    valor.tipo === 'cono' ||
    valor.tipo === 'aro' ||
    valor.tipo === 'aroBasquet' ||
    valor.tipo === 'varilla'
  ) {
    return true
  }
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

export type PrefijoId = 'j' | 'p' | 'ca' | 'c' | 'a' | 'ab' | 'v'

const PREFIJO_POR_TIPO: Record<ItemPaleta['tipo'], PrefijoId> = {
  jugadora: 'j',
  pelota: 'p',
  carrito: 'ca',
  cono: 'c',
  aro: 'a',
  aroBasquet: 'ab',
  varilla: 'v',
}

export function siguienteId(elementos: ElementoDibujo[], prefijo: PrefijoId): string {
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

export function limitarALaRed(punto: Punto): Punto {
  const x = Math.min(CANCHA_ANCHO, Math.max(0, punto.x))
  return { x: redondearMetros(x), y: RED_Y }
}

function fondoDe(posicion: Punto): 0 | 1 {
  return posicion.y <= RED_Y ? 0 : 1
}

export function resolverPosicionAroBasquet(
  dibujo: Dibujo,
  posicion: Punto,
  ignorarId?: string,
): Punto | null {
  const ocupados = new Set<0 | 1>()
  for (const el of dibujo.elementos) {
    if (el.tipo === 'aroBasquet' && el.id !== ignorarId) {
      const pos = posicionEnPasoInicial(dibujo, el.id)
      if (pos) {
        ocupados.add(fondoDe(pos))
      }
    }
  }
  const preferido = fondoDe(posicion)
  const otro: 0 | 1 = preferido === 0 ? 1 : 0
  if (!ocupados.has(preferido)) return FONDOS_ARO_BASQUET[preferido]
  if (!ocupados.has(otro)) return FONDOS_ARO_BASQUET[otro]
  return null
}

export function agregarElemento(
  dibujo: Dibujo,
  item: ItemPaleta,
  posicion: Punto = CENTRO_CANCHA,
): { dibujo: Dibujo; id: string | null } {
  let posicionFinal: Punto
  if (item.tipo === 'aroBasquet') {
    const cantidad = dibujo.elementos.filter((e) => e.tipo === 'aroBasquet').length
    if (cantidad >= 2) {
      return { dibujo, id: null }
    }
    const resuelta = resolverPosicionAroBasquet(dibujo, posicion)
    if (resuelta === null) {
      return { dibujo, id: null }
    }
    posicionFinal = resuelta
  } else if (item.tipo === 'varilla') {
    posicionFinal = limitarALaRed(posicion)
  } else {
    posicionFinal = limitarAlArea(posicion)
  }

  const id = siguienteId(dibujo.elementos, PREFIJO_POR_TIPO[item.tipo])
  let nuevoElemento: ElementoDibujo
  switch (item.tipo) {
    case 'jugadora':
      nuevoElemento = { id, tipo: 'jugadora', puesto: item.puesto }
      break
    case 'cono':
      nuevoElemento = { id, tipo: 'cono', color: COLOR_POR_DEFECTO_CONO }
      break
    case 'aro':
      nuevoElemento = { id, tipo: 'aro', color: COLOR_POR_DEFECTO_ARO }
      break
    case 'pelota':
    case 'carrito':
    case 'aroBasquet':
    case 'varilla':
      nuevoElemento = { id, tipo: item.tipo }
      break
  }

  const [primerPaso, ...restoPasos] = dibujo.pasos
  const pasoInicial: PasoDibujo = {
    ...(primerPaso ?? {}),
    posiciones: {
      ...(primerPaso?.posiciones ?? {}),
      [id]: { x: posicionFinal.x, y: posicionFinal.y },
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
  const elemento = dibujo.elementos.find((e) => e.id === id)
  if (!elemento) {
    return dibujo
  }

  let destino: Punto | null
  if (elemento.tipo === 'varilla') {
    destino = limitarALaRed(posicion)
  } else if (elemento.tipo === 'aroBasquet') {
    destino = resolverPosicionAroBasquet(dibujo, posicion, id)
    if (destino === null) {
      return dibujo
    }
  } else {
    destino = limitarAlArea(posicion)
  }

  const [primerPaso, ...restoPasos] = dibujo.pasos
  const posicionAnterior = primerPaso?.posiciones[id] ?? {}
  if (posicionAnterior.x === destino.x && posicionAnterior.y === destino.y) {
    return dibujo
  }

  const pasoInicial: PasoDibujo = {
    ...(primerPaso ?? {}),
    posiciones: {
      ...(primerPaso?.posiciones ?? {}),
      [id]: { ...posicionAnterior, x: destino.x, y: destino.y },
    },
  }

  return {
    ...dibujo,
    pasos: [pasoInicial, ...restoPasos],
  }
}

export function cambiarColorElemento(dibujo: Dibujo, id: string, color: ColorMaterial): Dibujo {
  const indice = dibujo.elementos.findIndex((e) => e.id === id)
  if (indice === -1) return dibujo
  const elemento = dibujo.elementos[indice]
  if (!esElementoConColor(elemento) || elemento.color === color) {
    return dibujo
  }
  const elementos = [...dibujo.elementos]
  elementos[indice] = { ...elemento, color }
  return {
    ...dibujo,
    elementos,
  }
}

export function repartirVarillas(dibujo: Dibujo): Dibujo {
  const varillas = dibujo.elementos
    .map((el, indice) => ({ el, indice }))
    .filter((item) => item.el.tipo === 'varilla')
  const total = varillas.length
  if (total === 0) {
    return dibujo
  }

  const [primerPaso, ...restoPasos] = dibujo.pasos
  const posicionesActuales = primerPaso?.posiciones ?? {}
  const ordenadas = [...varillas].sort((a, b) => {
    const posA = posicionesActuales[a.el.id]?.x
    const posB = posicionesActuales[b.el.id]?.x
    const xA = typeof posA === 'number' ? posA : CENTRO_CANCHA.x
    const xB = typeof posB === 'number' ? posB : CENTRO_CANCHA.x
    if (xA !== xB) return xA - xB
    return a.indice - b.indice
  })

  const nuevasPosiciones: Record<string, PosicionElemento> = { ...posicionesActuales }
  let huboCambio = false
  ordenadas.forEach(({ el }, idx) => {
    const x = redondearMetros((CANCHA_ANCHO * (idx + 1)) / (total + 1))
    const anterior = posicionesActuales[el.id] ?? {}
    if (anterior.x !== x || anterior.y !== RED_Y) {
      huboCambio = true
      nuevasPosiciones[el.id] = { ...anterior, x, y: RED_Y }
    }
  })

  if (!huboCambio) {
    return dibujo
  }

  const pasoInicial: PasoDibujo = {
    ...(primerPaso ?? {}),
    posiciones: nuevasPosiciones,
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
