import type { EjercicioResumen } from '../ejercicios/tipos'
import {
  AREA_ANCHO,
  AREA_LARGO,
  CANCHA_ANCHO,
  CENTRO_CANCHA,
  limitarAlArea,
  type Punto,
  RED_Y,
  redondearMetros,
  X_MAX,
  X_MIN,
  Y_MAX,
  Y_MIN,
} from './coordenadas'

export const TIPO_ARRASTRE = 'application/x-voley-elemento'

export type Puesto = 'armadora' | 'central' | 'punta' | 'opuesta' | 'libero' | 'coach'

export type ColorMaterial = 'naranja' | 'amarillo' | 'azul' | 'rojo' | 'verde'
export type ColorTape = 'blanco' | ColorMaterial
export type ColorFlechaTexto = 'negro' | ColorMaterial
export type ColorMarca = ColorMaterial | 'blanco' | 'negro'

export const COLORES_MATERIAL: ColorMaterial[] = ['naranja', 'amarillo', 'azul', 'rojo', 'verde']
export const COLORES_TAPE: ColorTape[] = ['blanco', ...COLORES_MATERIAL]
export const COLORES_FLECHA_TEXTO: ColorFlechaTexto[] = ['negro', ...COLORES_MATERIAL]

export const ESTILO_COLOR_MATERIAL: Record<ColorMaterial, { nombre: string; hex: string }> = {
  naranja: { nombre: 'Naranja', hex: '#f97316' },
  amarillo: { nombre: 'Amarillo', hex: '#eab308' },
  azul: { nombre: 'Azul', hex: '#2563eb' },
  rojo: { nombre: 'Rojo', hex: '#dc2626' },
  verde: { nombre: 'Verde', hex: '#16a34a' },
}

export const ESTILO_COLOR: Record<ColorMarca, { nombre: string; hex: string }> = {
  ...ESTILO_COLOR_MATERIAL,
  blanco: { nombre: 'Blanco', hex: '#ffffff' },
  negro: { nombre: 'Negro', hex: '#0f172a' },
}

export const COLOR_POR_DEFECTO_CONO: ColorMaterial = 'naranja'
export const COLOR_POR_DEFECTO_ARO: ColorMaterial = 'azul'
export const COLOR_POR_DEFECTO_TAPE: ColorTape = 'blanco'
export const COLOR_POR_DEFECTO_FLECHA: ColorFlechaTexto = 'negro'
export const COLOR_POR_DEFECTO_ZONA: ColorMaterial = 'azul'
export const COLOR_POR_DEFECTO_TEXTO: ColorFlechaTexto = 'negro'

export type FormaTape = 'linea' | 'zona'
export type TrazoFlecha = 'continua' | 'punteada'
export type TamanoTexto = 'chico' | 'mediano' | 'grande'
export type ExtremoSegmento = 'inicio' | 'fin'
export type EsquinaRectangulo = 'nw' | 'ne' | 'sw' | 'se'

export const LARGO_POR_DEFECTO_SEGMENTO = 3
export const TAMANO_MIN_ZONA = 0.5
export const TAMANO_POR_DEFECTO_ZONA = { ancho: 3, alto: 3 } as const
export const TEXTO_POR_DEFECTO = 'Texto'
export const TRAZOS_FLECHA: TrazoFlecha[] = ['continua', 'punteada']
export const TAMANOS_TEXTO: TamanoTexto[] = ['chico', 'mediano', 'grande']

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

export interface ElementoTape {
  id: string
  tipo: 'tape'
  forma: FormaTape
  color: ColorTape
  ancho?: number
  alto?: number
  [clave: string]: unknown
}

export interface ElementoFlecha {
  id: string
  tipo: 'flecha'
  color: ColorFlechaTexto
  trazo: TrazoFlecha
  [clave: string]: unknown
}

export interface ElementoZona {
  id: string
  tipo: 'zona'
  color: ColorMaterial
  ancho: number
  alto: number
  [clave: string]: unknown
}

export interface ElementoTexto {
  id: string
  tipo: 'texto'
  texto: string
  tamano: TamanoTexto
  color: ColorFlechaTexto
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
  | ElementoTape
  | ElementoFlecha
  | ElementoZona
  | ElementoTexto
  | ElementoOtro

export interface PosicionElemento {
  x?: number
  y?: number
  x2?: number
  y2?: number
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
  | { tipo: 'tape'; forma: FormaTape }
  | { tipo: 'flecha' }
  | { tipo: 'zona' }
  | { tipo: 'texto' }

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

function limitarNumero(valor: number, min: number, max: number): number {
  return redondearMetros(Math.min(max, Math.max(min, valor)))
}

export function esPuesto(valor: unknown): valor is Puesto {
  return typeof valor === 'string' && PUESTOS.includes(valor as Puesto)
}

export function esColorMaterial(valor: unknown): valor is ColorMaterial {
  return typeof valor === 'string' && COLORES_MATERIAL.includes(valor as ColorMaterial)
}

export function formaDeTape(el: ElementoDibujo): FormaTape {
  return el.forma === 'zona' ? 'zona' : 'linea'
}

export function esSegmento(el: ElementoDibujo): el is ElementoTape | ElementoFlecha {
  return el.tipo === 'flecha' || (el.tipo === 'tape' && formaDeTape(el) === 'linea')
}

export function esRectanguloRedimensionable(el: ElementoDibujo): el is ElementoZona | ElementoTape {
  return el.tipo === 'zona' || (el.tipo === 'tape' && formaDeTape(el) === 'zona')
}

export function coloresDisponiblesPara(el: ElementoDibujo): readonly ColorMarca[] | null {
  switch (el.tipo) {
    case 'cono':
    case 'aro':
    case 'zona':
      return COLORES_MATERIAL
    case 'tape':
      return COLORES_TAPE
    case 'flecha':
    case 'texto':
      return COLORES_FLECHA_TEXTO
    default:
      return null
  }
}

export function esElementoConColor(el: ElementoDibujo): boolean {
  return coloresDisponiblesPara(el) !== null
}

function colorPorDefectoDe(tipo: string): ColorMarca {
  switch (tipo) {
    case 'cono':
      return COLOR_POR_DEFECTO_CONO
    case 'aro':
      return COLOR_POR_DEFECTO_ARO
    case 'tape':
      return COLOR_POR_DEFECTO_TAPE
    case 'flecha':
      return COLOR_POR_DEFECTO_FLECHA
    case 'zona':
      return COLOR_POR_DEFECTO_ZONA
    case 'texto':
      return COLOR_POR_DEFECTO_TEXTO
    default:
      return COLOR_POR_DEFECTO_CONO
  }
}

export function colorDeElemento(el: ElementoDibujo): ColorMarca {
  const disponibles = coloresDisponiblesPara(el)
  if (disponibles && typeof el.color === 'string' && (disponibles as readonly string[]).includes(el.color)) {
    return el.color as ColorMarca
  }
  return colorPorDefectoDe(el.tipo)
}

export function trazoDeFlecha(el: ElementoDibujo): TrazoFlecha {
  return el.trazo === 'punteada' ? 'punteada' : 'continua'
}

export function textoDeElemento(el: ElementoDibujo): string {
  return typeof el.texto === 'string' ? el.texto : TEXTO_POR_DEFECTO
}

export function tamanoTextoDeElemento(el: ElementoDibujo): TamanoTexto {
  return typeof el.tamano === 'string' && TAMANOS_TEXTO.includes(el.tamano as TamanoTexto)
    ? (el.tamano as TamanoTexto)
    : 'mediano'
}

export function tamanoDeRectangulo(el: ElementoDibujo): {
  ancho: number
  alto: number
} {
  const ancho =
    typeof el.ancho === 'number' && Number.isFinite(el.ancho) && el.ancho > 0
      ? limitarNumero(el.ancho, TAMANO_MIN_ZONA, AREA_LARGO)
      : TAMANO_POR_DEFECTO_ZONA.ancho
  const alto =
    typeof el.alto === 'number' && Number.isFinite(el.alto) && el.alto > 0
      ? limitarNumero(el.alto, TAMANO_MIN_ZONA, AREA_ANCHO)
      : TAMANO_POR_DEFECTO_ZONA.alto
  return { ancho, alto }
}

export function esItemPaleta(valor: unknown): valor is ItemPaleta {
  if (!esObjeto(valor)) return false
  if (
    valor.tipo === 'pelota' ||
    valor.tipo === 'carrito' ||
    valor.tipo === 'cono' ||
    valor.tipo === 'aro' ||
    valor.tipo === 'aroBasquet' ||
    valor.tipo === 'varilla' ||
    valor.tipo === 'flecha' ||
    valor.tipo === 'zona' ||
    valor.tipo === 'texto'
  ) {
    return true
  }
  if (valor.tipo === 'jugadora' && esPuesto(valor.puesto)) return true
  if (valor.tipo === 'tape' && (valor.forma === 'linea' || valor.forma === 'zona')) return true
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

export type PrefijoId = 'j' | 'p' | 'ca' | 'c' | 'a' | 'ab' | 'v' | 't' | 'f' | 'z' | 'tx'

const PREFIJO_POR_TIPO: Record<ItemPaleta['tipo'], PrefijoId> = {
  jugadora: 'j',
  pelota: 'p',
  carrito: 'ca',
  cono: 'c',
  aro: 'a',
  aroBasquet: 'ab',
  varilla: 'v',
  tape: 't',
  flecha: 'f',
  zona: 'z',
  texto: 'tx',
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

export function limitarCentroRectangulo(centro: Punto, ancho: number, alto: number): Punto {
  const mitadAlto = alto / 2
  const mitadAncho = ancho / 2
  const x = limitarNumero(centro.x, X_MIN + mitadAlto, X_MAX - mitadAlto)
  const y = limitarNumero(centro.y, Y_MIN + mitadAncho, Y_MAX - mitadAncho)
  return { x, y }
}

export function extremosDeSegmento(
  dibujo: Dibujo,
  id: string,
): { inicio: Punto; fin: Punto } | null {
  const pos = dibujo.pasos[0]?.posiciones[id]
  if (!pos || typeof pos.x !== 'number' || typeof pos.y !== 'number') {
    return null
  }
  const inicio: Punto = { x: pos.x, y: pos.y }
  if (typeof pos.x2 === 'number' && typeof pos.y2 === 'number') {
    return { inicio, fin: { x: pos.x2, y: pos.y2 } }
  }
  return {
    inicio,
    fin: limitarAlArea({ x: pos.x, y: pos.y + LARGO_POR_DEFECTO_SEGMENTO }),
  }
}

export function limitarDesplazamientoSegmento(
  inicio: Punto,
  fin: Punto,
  nuevoInicio: Punto,
): { inicio: Punto; fin: Punto } {
  const dxMin = X_MIN - Math.min(inicio.x, fin.x)
  const dxMax = X_MAX - Math.max(inicio.x, fin.x)
  const dyMin = Y_MIN - Math.min(inicio.y, fin.y)
  const dyMax = Y_MAX - Math.max(inicio.y, fin.y)
  const dx = Math.min(dxMax, Math.max(dxMin, nuevoInicio.x - inicio.x))
  const dy = Math.min(dyMax, Math.max(dyMin, nuevoInicio.y - inicio.y))
  return {
    inicio: { x: redondearMetros(inicio.x + dx), y: redondearMetros(inicio.y + dy) },
    fin: { x: redondearMetros(fin.x + dx), y: redondearMetros(fin.y + dy) },
  }
}

export function limitarEsquinaRectangulo(
  centro: Punto,
  ancho: number,
  alto: number,
  esquina: EsquinaRectangulo,
  punto: Punto,
): { centro: Punto; ancho: number; alto: number } {
  let xMin = centro.x - alto / 2
  let xMax = centro.x + alto / 2
  let yMin = centro.y - ancho / 2
  let yMax = centro.y + ancho / 2

  if (esquina === 'nw' || esquina === 'ne') {
    xMin = limitarNumero(punto.x, X_MIN, xMax - TAMANO_MIN_ZONA)
  } else {
    xMax = limitarNumero(punto.x, xMin + TAMANO_MIN_ZONA, X_MAX)
  }

  if (esquina === 'nw' || esquina === 'sw') {
    yMin = limitarNumero(punto.y, Y_MIN, yMax - TAMANO_MIN_ZONA)
  } else {
    yMax = limitarNumero(punto.y, yMin + TAMANO_MIN_ZONA, Y_MAX)
  }

  return {
    ancho: redondearMetros(yMax - yMin),
    alto: redondearMetros(xMax - xMin),
    centro: {
      x: redondearMetros((xMin + xMax) / 2),
      y: redondearMetros((yMin + yMax) / 2),
    },
  }
}

export function agregarElemento(
  dibujo: Dibujo,
  item: ItemPaleta,
  posicion: Punto = CENTRO_CANCHA,
): { dibujo: Dibujo; id: string | null } {
  let posicionElemento: PosicionElemento
  if (item.tipo === 'aroBasquet') {
    const cantidad = dibujo.elementos.filter((e) => e.tipo === 'aroBasquet').length
    if (cantidad >= 2) {
      return { dibujo, id: null }
    }
    const resuelta = resolverPosicionAroBasquet(dibujo, posicion)
    if (resuelta === null) {
      return { dibujo, id: null }
    }
    posicionElemento = { x: resuelta.x, y: resuelta.y }
  } else if (item.tipo === 'varilla') {
    const enRed = limitarALaRed(posicion)
    posicionElemento = { x: enRed.x, y: enRed.y }
  } else if (item.tipo === 'flecha' || (item.tipo === 'tape' && item.forma === 'linea')) {
    const mitad = LARGO_POR_DEFECTO_SEGMENTO / 2
    const cx = limitarNumero(posicion.x, X_MIN, X_MAX)
    const cy = limitarNumero(posicion.y, Y_MIN + mitad, Y_MAX - mitad)
    posicionElemento = {
      x: cx,
      y: redondearMetros(cy - mitad),
      x2: cx,
      y2: redondearMetros(cy + mitad),
    }
  } else if (item.tipo === 'zona' || (item.tipo === 'tape' && item.forma === 'zona')) {
    const centro = limitarCentroRectangulo(
      posicion,
      TAMANO_POR_DEFECTO_ZONA.ancho,
      TAMANO_POR_DEFECTO_ZONA.alto,
    )
    posicionElemento = { x: centro.x, y: centro.y }
  } else {
    const limitada = limitarAlArea(posicion)
    posicionElemento = { x: limitada.x, y: limitada.y }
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
    case 'tape':
      nuevoElemento =
        item.forma === 'zona'
          ? {
              id,
              tipo: 'tape',
              forma: 'zona',
              color: COLOR_POR_DEFECTO_TAPE,
              ancho: TAMANO_POR_DEFECTO_ZONA.ancho,
              alto: TAMANO_POR_DEFECTO_ZONA.alto,
            }
          : { id, tipo: 'tape', forma: 'linea', color: COLOR_POR_DEFECTO_TAPE }
      break
    case 'flecha':
      nuevoElemento = { id, tipo: 'flecha', color: COLOR_POR_DEFECTO_FLECHA, trazo: 'continua' }
      break
    case 'zona':
      nuevoElemento = {
        id,
        tipo: 'zona',
        color: COLOR_POR_DEFECTO_ZONA,
        ancho: TAMANO_POR_DEFECTO_ZONA.ancho,
        alto: TAMANO_POR_DEFECTO_ZONA.alto,
      }
      break
    case 'texto':
      nuevoElemento = {
        id,
        tipo: 'texto',
        texto: TEXTO_POR_DEFECTO,
        tamano: 'mediano',
        color: COLOR_POR_DEFECTO_TEXTO,
      }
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
      [id]: posicionElemento,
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

  if (esSegmento(elemento)) {
    const actuales = extremosDeSegmento(dibujo, id)
    if (!actuales) return dibujo
    const { inicio, fin } = limitarDesplazamientoSegmento(actuales.inicio, actuales.fin, posicion)
    const [primerPaso, ...restoPasos] = dibujo.pasos
    const posicionAnterior = primerPaso?.posiciones[id] ?? {}
    if (
      posicionAnterior.x === inicio.x &&
      posicionAnterior.y === inicio.y &&
      posicionAnterior.x2 === fin.x &&
      posicionAnterior.y2 === fin.y
    ) {
      return dibujo
    }
    const pasoInicial: PasoDibujo = {
      ...(primerPaso ?? {}),
      posiciones: {
        ...(primerPaso?.posiciones ?? {}),
        [id]: { ...posicionAnterior, x: inicio.x, y: inicio.y, x2: fin.x, y2: fin.y },
      },
    }
    return {
      ...dibujo,
      pasos: [pasoInicial, ...restoPasos],
    }
  }

  let destino: Punto | null
  if (elemento.tipo === 'varilla') {
    destino = limitarALaRed(posicion)
  } else if (elemento.tipo === 'aroBasquet') {
    destino = resolverPosicionAroBasquet(dibujo, posicion, id)
    if (destino === null) {
      return dibujo
    }
  } else if (esRectanguloRedimensionable(elemento)) {
    const { ancho, alto } = tamanoDeRectangulo(elemento)
    destino = limitarCentroRectangulo(posicion, ancho, alto)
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

export function moverExtremoSegmento(
  dibujo: Dibujo,
  id: string,
  extremo: ExtremoSegmento,
  posicion: Punto,
): Dibujo {
  const elemento = dibujo.elementos.find((e) => e.id === id)
  if (!elemento || !esSegmento(elemento)) {
    return dibujo
  }
  const actuales = extremosDeSegmento(dibujo, id)
  if (!actuales) {
    return dibujo
  }
  const destino = limitarAlArea(posicion)
  const nuevoInicio = extremo === 'inicio' ? destino : actuales.inicio
  const nuevoFin = extremo === 'fin' ? destino : actuales.fin
  const [primerPaso, ...restoPasos] = dibujo.pasos
  const posicionAnterior = primerPaso?.posiciones[id] ?? {}
  if (
    posicionAnterior.x === nuevoInicio.x &&
    posicionAnterior.y === nuevoInicio.y &&
    posicionAnterior.x2 === nuevoFin.x &&
    posicionAnterior.y2 === nuevoFin.y
  ) {
    return dibujo
  }

  const pasoInicial: PasoDibujo = {
    ...(primerPaso ?? {}),
    posiciones: {
      ...(primerPaso?.posiciones ?? {}),
      [id]: {
        ...posicionAnterior,
        x: nuevoInicio.x,
        y: nuevoInicio.y,
        x2: nuevoFin.x,
        y2: nuevoFin.y,
      },
    },
  }
  return {
    ...dibujo,
    pasos: [pasoInicial, ...restoPasos],
  }
}

export function cambiarTamanoRectangulo(
  dibujo: Dibujo,
  id: string,
  cambio: { ancho?: number; alto?: number },
): Dibujo {
  const indice = dibujo.elementos.findIndex((e) => e.id === id)
  if (indice === -1) return dibujo
  const elemento = dibujo.elementos[indice]
  if (!esRectanguloRedimensionable(elemento)) {
    return dibujo
  }
  const actual = tamanoDeRectangulo(elemento)
  const nuevoAncho =
    cambio.ancho !== undefined && Number.isFinite(cambio.ancho)
      ? limitarNumero(cambio.ancho, TAMANO_MIN_ZONA, AREA_LARGO)
      : actual.ancho
  const nuevoAlto =
    cambio.alto !== undefined && Number.isFinite(cambio.alto)
      ? limitarNumero(cambio.alto, TAMANO_MIN_ZONA, AREA_ANCHO)
      : actual.alto

  const centroActual = posicionEnPasoInicial(dibujo, id)
  const nuevoCentro = centroActual ? limitarCentroRectangulo(centroActual, nuevoAncho, nuevoAlto) : null

  const cambioTamano = elemento.ancho !== nuevoAncho || elemento.alto !== nuevoAlto
  const cambioCentro =
    centroActual !== null &&
    nuevoCentro !== null &&
    (centroActual.x !== nuevoCentro.x || centroActual.y !== nuevoCentro.y)

  if (!cambioTamano && !cambioCentro) {
    return dibujo
  }

  let elementos = dibujo.elementos
  if (cambioTamano) {
    elementos = [...dibujo.elementos]
    elementos[indice] = { ...elemento, ancho: nuevoAncho, alto: nuevoAlto }
  }

  let pasos = dibujo.pasos
  if (cambioCentro && nuevoCentro) {
    const [primerPaso, ...restoPasos] = dibujo.pasos
    const posicionAnterior = primerPaso?.posiciones[id] ?? {}
    pasos = [
      {
        ...(primerPaso ?? {}),
        posiciones: {
          ...(primerPaso?.posiciones ?? {}),
          [id]: { ...posicionAnterior, x: nuevoCentro.x, y: nuevoCentro.y },
        },
      },
      ...restoPasos,
    ]
  }

  return {
    ...dibujo,
    elementos,
    pasos,
  }
}

export function redimensionarRectanguloDesdeEsquina(
  dibujo: Dibujo,
  id: string,
  esquina: EsquinaRectangulo,
  posicion: Punto,
): Dibujo {
  const indice = dibujo.elementos.findIndex((e) => e.id === id)
  if (indice === -1) return dibujo
  const elemento = dibujo.elementos[indice]
  if (!esRectanguloRedimensionable(elemento)) {
    return dibujo
  }
  const centroActual = posicionEnPasoInicial(dibujo, id)
  if (!centroActual) return dibujo

  const { ancho, alto } = tamanoDeRectangulo(elemento)
  const resultado = limitarEsquinaRectangulo(centroActual, ancho, alto, esquina, posicion)

  const cambioTamano = elemento.ancho !== resultado.ancho || elemento.alto !== resultado.alto
  const cambioCentro = centroActual.x !== resultado.centro.x || centroActual.y !== resultado.centro.y
  if (!cambioTamano && !cambioCentro) {
    return dibujo
  }

  const elementos = [...dibujo.elementos]
  elementos[indice] = { ...elemento, ancho: resultado.ancho, alto: resultado.alto }
  const [primerPaso, ...restoPasos] = dibujo.pasos
  const posicionAnterior = primerPaso?.posiciones[id] ?? {}
  const pasos: PasoDibujo[] = [
    {
      ...(primerPaso ?? {}),
      posiciones: {
        ...(primerPaso?.posiciones ?? {}),
        [id]: { ...posicionAnterior, x: resultado.centro.x, y: resultado.centro.y },
      },
    },
    ...restoPasos,
  ]

  return {
    ...dibujo,
    elementos,
    pasos,
  }
}

export function cambiarColorElemento(dibujo: Dibujo, id: string, color: ColorMarca): Dibujo {
  const indice = dibujo.elementos.findIndex((e) => e.id === id)
  if (indice === -1) return dibujo
  const elemento = dibujo.elementos[indice]
  const disponibles = coloresDisponiblesPara(elemento)
  if (!disponibles || !(disponibles as readonly string[]).includes(color) || elemento.color === color) {
    return dibujo
  }
  const elementos = [...dibujo.elementos]
  elementos[indice] = { ...elemento, color }
  return {
    ...dibujo,
    elementos,
  }
}

export function cambiarTrazoFlecha(dibujo: Dibujo, id: string, trazo: TrazoFlecha): Dibujo {
  const indice = dibujo.elementos.findIndex((e) => e.id === id)
  if (indice === -1) return dibujo
  const elemento = dibujo.elementos[indice]
  if (elemento.tipo !== 'flecha' || elemento.trazo === trazo) {
    return dibujo
  }
  const elementos = [...dibujo.elementos]
  elementos[indice] = { ...elemento, trazo }
  return {
    ...dibujo,
    elementos,
  }
}

export function cambiarTextoElemento(dibujo: Dibujo, id: string, texto: string): Dibujo {
  const indice = dibujo.elementos.findIndex((e) => e.id === id)
  if (indice === -1) return dibujo
  const elemento = dibujo.elementos[indice]
  if (elemento.tipo !== 'texto' || elemento.texto === texto) {
    return dibujo
  }
  const elementos = [...dibujo.elementos]
  elementos[indice] = { ...elemento, texto }
  return {
    ...dibujo,
    elementos,
  }
}

export function cambiarTamanoTexto(dibujo: Dibujo, id: string, tamano: TamanoTexto): Dibujo {
  const indice = dibujo.elementos.findIndex((e) => e.id === id)
  if (indice === -1) return dibujo
  const elemento = dibujo.elementos[indice]
  if (elemento.tipo !== 'texto' || elemento.tamano === tamano) {
    return dibujo
  }
  const elementos = [...dibujo.elementos]
  elementos[indice] = { ...elemento, tamano }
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
