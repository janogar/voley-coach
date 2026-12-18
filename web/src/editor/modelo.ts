import type { EjercicioResumen } from '../ejercicios/tipos'
import {
  DURACION_PASO_DEFECTO_MS,
  type EstadoElementoEnPaso,
  limitarDuracionMs,
  resolverEstadosDePasos,
  resolverPaso,
  type TipoRecorrido,
} from './animacion'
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
export const PASO_ROTACION_GRADOS = 15
export const DESPLAZAMIENTO_DUPLICADO = 0.5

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
  rotacion?: number
  [clave: string]: unknown
}

export interface ElementoCono {
  id: string
  tipo: 'cono'
  color: ColorMaterial
  rotacion?: number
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
  rotacion?: number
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
  rotacion?: number
  [clave: string]: unknown
}

export interface ElementoTexto {
  id: string
  tipo: 'texto'
  texto: string
  tamano: TamanoTexto
  color: ColorFlechaTexto
  rotacion?: number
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
  visible?: boolean
  recorrido?: TipoRecorrido
  curva?: Punto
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

export function esElementoRotable(el: ElementoDibujo): boolean {
  return (
    el.tipo === 'zona' ||
    el.tipo === 'carrito' ||
    el.tipo === 'texto' ||
    el.tipo === 'cono' ||
    (el.tipo === 'tape' && formaDeTape(el) === 'zona')
  )
}

export function normalizarRotacion(grados: number): number {
  if (!Number.isFinite(grados)) return 0
  return (((Math.round(grados) % 360) + 360) % 360) + 0
}

export function rotacionDeElemento(el: ElementoDibujo): number {
  if (!esElementoRotable(el)) return 0
  if (typeof el.rotacion === 'number' && Number.isFinite(el.rotacion)) {
    return normalizarRotacion(el.rotacion)
  }
  return 0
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

function normalizarIndicePaso(dibujo: Dibujo, pasoIndice: number): number {
  if (dibujo.pasos.length === 0) return 0
  return Math.min(dibujo.pasos.length - 1, Math.max(0, Math.trunc(pasoIndice)))
}

function limpiarCamposVacios(pos: PosicionElemento): PosicionElemento | null {
  const limpio: PosicionElemento = {}
  for (const [clave, valor] of Object.entries(pos)) {
    if (valor !== undefined) {
      limpio[clave] = valor
    }
  }
  return Object.keys(limpio).length > 0 ? limpio : null
}

function actualizarPosicionEnPaso(
  dibujo: Dibujo,
  pasoIndice: number,
  id: string,
  nuevaPos: PosicionElemento | null,
): Dibujo {
  const indice = normalizarIndicePaso(dibujo, pasoIndice)
  const paso = dibujo.pasos[indice]
  if (!paso) return dibujo

  const limpio = nuevaPos ? limpiarCamposVacios(nuevaPos) : null
  const posiciones = { ...paso.posiciones }
  if (limpio === null) {
    delete posiciones[id]
  } else {
    posiciones[id] = limpio
  }

  const pasos = [...dibujo.pasos]
  pasos[indice] = { ...paso, posiciones }
  return { ...dibujo, pasos }
}

function sinMovimiento(pos: PosicionElemento): PosicionElemento {
  const { x: _x, y: _y, x2: _x2, y2: _y2, recorrido: _r, curva: _c, ...resto } = pos
  void _x
  void _y
  void _x2
  void _y2
  void _r
  void _c
  return resto
}

interface PasoResueltoParaCompactar {
  pasoOriginal?: PasoDibujo
  duracionMs?: number
  estados: Record<string, EstadoElementoEnPaso>
}

function compactarPasos(dibujo: Dibujo, pasosResueltos: PasoResueltoParaCompactar[]): PasoDibujo[] {
  return pasosResueltos.map((item, i) => {
    const prevEstados = i > 0 ? pasosResueltos[i - 1].estados : undefined
    const posiciones: Record<string, PosicionElemento> = {}

    for (const el of dibujo.elementos) {
      const curr = item.estados[el.id]
      if (!curr) continue
      const prev = prevEstados?.[el.id]
      const esSeg = esSegmento(el)

      if (i === 0 || !prev) {
        const pos: PosicionElemento = { x: curr.x, y: curr.y }
        if (esSeg && curr.x2 !== undefined && curr.y2 !== undefined) {
          pos.x2 = curr.x2
          pos.y2 = curr.y2
        }
        if (!curr.visible) {
          pos.visible = false
        }
        posiciones[el.id] = pos
        continue
      }

      const cambioPos =
        curr.x !== prev.x ||
        curr.y !== prev.y ||
        (esSeg && (curr.x2 !== prev.x2 || curr.y2 !== prev.y2))
      const cambioVis = curr.visible !== prev.visible

      const pos: PosicionElemento = {}
      if (cambioPos) {
        pos.x = curr.x
        pos.y = curr.y
        if (esSeg && curr.x2 !== undefined && curr.y2 !== undefined) {
          pos.x2 = curr.x2
          pos.y2 = curr.y2
        }
        if (curr.recorridoExplicito) {
          pos.recorrido = curr.recorridoExplicito
        }
        if (curr.curva) {
          pos.curva = { x: curr.curva.x, y: curr.curva.y }
        }
      }
      if (cambioVis) {
        pos.visible = curr.visible
      }
      if (Object.keys(pos).length > 0) {
        posiciones[el.id] = pos
      }
    }

    const base: Partial<PasoDibujo> = item.pasoOriginal ? { ...item.pasoOriginal } : {}
    if (item.duracionMs !== undefined) {
      base.duracionMs = item.duracionMs
    }
    return {
      ...base,
      posiciones,
    }
  })
}

export function resolverPosicionAroBasquet(
  dibujo: Dibujo,
  posicion: Punto,
  ignorarId?: string,
  pasoIndice = 0,
): Punto | null {
  const ocupados = new Set<0 | 1>()
  for (const el of dibujo.elementos) {
    if (el.tipo === 'aroBasquet' && el.id !== ignorarId) {
      const pos = posicionEnPaso(dibujo, el.id, pasoIndice)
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
  pasoIndice = 0,
): { inicio: Punto; fin: Punto } | null {
  const estado = resolverPaso(dibujo, pasoIndice)[id]
  if (!estado) {
    return null
  }
  const inicio: Punto = { x: estado.x, y: estado.y }
  if (typeof estado.x2 === 'number' && typeof estado.y2 === 'number') {
    return { inicio, fin: { x: estado.x2, y: estado.y2 } }
  }
  return {
    inicio,
    fin: limitarAlArea({ x: estado.x, y: estado.y + LARGO_POR_DEFECTO_SEGMENTO }),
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
  pasoIndice = 0,
): { dibujo: Dibujo; id: string | null } {
  let posicionElemento: PosicionElemento
  if (item.tipo === 'aroBasquet') {
    const cantidad = dibujo.elementos.filter((e) => e.tipo === 'aroBasquet').length
    if (cantidad >= 2) {
      return { dibujo, id: null }
    }
    const resuelta = resolverPosicionAroBasquet(dibujo, posicion, undefined, pasoIndice)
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

export function moverElemento(
  dibujo: Dibujo,
  id: string,
  posicion: Punto,
  pasoIndice = 0,
): Dibujo {
  const elemento = dibujo.elementos.find((e) => e.id === id)
  if (!elemento) {
    return dibujo
  }

  const indice = normalizarIndicePaso(dibujo, pasoIndice)
  const estados = resolverEstadosDePasos(dibujo)
  const actual = estados[indice]?.[id]
  if (!actual) {
    return dibujo
  }
  const previo = indice > 0 ? estados[indice - 1]?.[id] : undefined

  if (esSegmento(elemento)) {
    const actuales = extremosDeSegmento(dibujo, id, indice)
    if (!actuales) return dibujo
    const { inicio, fin } = limitarDesplazamientoSegmento(actuales.inicio, actuales.fin, posicion)
    if (
      actual.x === inicio.x &&
      actual.y === inicio.y &&
      actual.x2 === fin.x &&
      actual.y2 === fin.y
    ) {
      return dibujo
    }
    const posicionAnterior = dibujo.pasos[indice]?.posiciones[id] ?? {}
    if (
      previo &&
      previo.x === inicio.x &&
      previo.y === inicio.y &&
      previo.x2 === fin.x &&
      previo.y2 === fin.y
    ) {
      return actualizarPosicionEnPaso(dibujo, indice, id, sinMovimiento(posicionAnterior))
    }
    return actualizarPosicionEnPaso(dibujo, indice, id, {
      ...posicionAnterior,
      x: inicio.x,
      y: inicio.y,
      x2: fin.x,
      y2: fin.y,
    })
  }

  let destino: Punto | null
  if (elemento.tipo === 'varilla') {
    destino = limitarALaRed(posicion)
  } else if (elemento.tipo === 'aroBasquet') {
    destino = resolverPosicionAroBasquet(dibujo, posicion, id, indice)
    if (destino === null) {
      return dibujo
    }
  } else if (esRectanguloRedimensionable(elemento)) {
    const { ancho, alto } = tamanoDeRectangulo(elemento)
    destino = limitarCentroRectangulo(posicion, ancho, alto)
  } else {
    destino = limitarAlArea(posicion)
  }

  if (actual.x === destino.x && actual.y === destino.y) {
    return dibujo
  }

  const posicionAnterior = dibujo.pasos[indice]?.posiciones[id] ?? {}
  if (previo && previo.x === destino.x && previo.y === destino.y) {
    return actualizarPosicionEnPaso(dibujo, indice, id, sinMovimiento(posicionAnterior))
  }
  return actualizarPosicionEnPaso(dibujo, indice, id, {
    ...posicionAnterior,
    x: destino.x,
    y: destino.y,
  })
}

export function moverExtremoSegmento(
  dibujo: Dibujo,
  id: string,
  extremo: ExtremoSegmento,
  posicion: Punto,
  pasoIndice = 0,
): Dibujo {
  const elemento = dibujo.elementos.find((e) => e.id === id)
  if (!elemento || !esSegmento(elemento)) {
    return dibujo
  }
  const indice = normalizarIndicePaso(dibujo, pasoIndice)
  const estados = resolverEstadosDePasos(dibujo)
  const actual = estados[indice]?.[id]
  const actuales = extremosDeSegmento(dibujo, id, indice)
  if (!actual || !actuales) {
    return dibujo
  }
  const destino = limitarAlArea(posicion)
  const nuevoInicio = extremo === 'inicio' ? destino : actuales.inicio
  const nuevoFin = extremo === 'fin' ? destino : actuales.fin
  if (
    actual.x === nuevoInicio.x &&
    actual.y === nuevoInicio.y &&
    actual.x2 === nuevoFin.x &&
    actual.y2 === nuevoFin.y
  ) {
    return dibujo
  }

  const previo = indice > 0 ? estados[indice - 1]?.[id] : undefined
  const posicionAnterior = dibujo.pasos[indice]?.posiciones[id] ?? {}
  if (
    previo &&
    previo.x === nuevoInicio.x &&
    previo.y === nuevoInicio.y &&
    previo.x2 === nuevoFin.x &&
    previo.y2 === nuevoFin.y
  ) {
    return actualizarPosicionEnPaso(dibujo, indice, id, sinMovimiento(posicionAnterior))
  }

  return actualizarPosicionEnPaso(dibujo, indice, id, {
    ...posicionAnterior,
    x: nuevoInicio.x,
    y: nuevoInicio.y,
    x2: nuevoFin.x,
    y2: nuevoFin.y,
  })
}

export function cambiarTamanoRectangulo(
  dibujo: Dibujo,
  id: string,
  cambio: { ancho?: number; alto?: number },
  pasoIndice = 0,
): Dibujo {
  const elementoIndice = dibujo.elementos.findIndex((e) => e.id === id)
  if (elementoIndice === -1) return dibujo
  const elemento = dibujo.elementos[elementoIndice]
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

  const indice = normalizarIndicePaso(dibujo, pasoIndice)
  const centroActual = posicionEnPaso(dibujo, id, indice)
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
    elementos[elementoIndice] = { ...elemento, ancho: nuevoAncho, alto: nuevoAlto }
  }

  let resultado: Dibujo = { ...dibujo, elementos }
  if (cambioCentro && nuevoCentro) {
    const posicionAnterior = resultado.pasos[indice]?.posiciones[id] ?? {}
    resultado = actualizarPosicionEnPaso(resultado, indice, id, {
      ...posicionAnterior,
      x: nuevoCentro.x,
      y: nuevoCentro.y,
    })
  }

  return resultado
}

export function redimensionarRectanguloDesdeEsquina(
  dibujo: Dibujo,
  id: string,
  esquina: EsquinaRectangulo,
  posicion: Punto,
  pasoIndice = 0,
): Dibujo {
  const elementoIndice = dibujo.elementos.findIndex((e) => e.id === id)
  if (elementoIndice === -1) return dibujo
  const elemento = dibujo.elementos[elementoIndice]
  if (!esRectanguloRedimensionable(elemento)) {
    return dibujo
  }
  const indice = normalizarIndicePaso(dibujo, pasoIndice)
  const centroActual = posicionEnPaso(dibujo, id, indice)
  if (!centroActual) return dibujo

  const { ancho, alto } = tamanoDeRectangulo(elemento)
  const resultado = limitarEsquinaRectangulo(centroActual, ancho, alto, esquina, posicion)

  const cambioTamano = elemento.ancho !== resultado.ancho || elemento.alto !== resultado.alto
  const cambioCentro = centroActual.x !== resultado.centro.x || centroActual.y !== resultado.centro.y
  if (!cambioTamano && !cambioCentro) {
    return dibujo
  }

  const elementos = [...dibujo.elementos]
  elementos[elementoIndice] = { ...elemento, ancho: resultado.ancho, alto: resultado.alto }
  const posicionAnterior = dibujo.pasos[indice]?.posiciones[id] ?? {}
  return actualizarPosicionEnPaso(
    { ...dibujo, elementos },
    indice,
    id,
    { ...posicionAnterior, x: resultado.centro.x, y: resultado.centro.y },
  )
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

export function repartirVarillas(dibujo: Dibujo, pasoIndice = 0): Dibujo {
  const varillas = dibujo.elementos
    .map((el, indice) => ({ el, indice }))
    .filter((item) => item.el.tipo === 'varilla')
  const total = varillas.length
  if (total === 0) {
    return dibujo
  }

  const indice = normalizarIndicePaso(dibujo, pasoIndice)
  const estados = resolverEstadosDePasos(dibujo)
  const estadosActuales = estados[indice] ?? {}
  const estadosPrevios = indice > 0 ? estados[indice - 1] : undefined
  const ordenadas = [...varillas].sort((a, b) => {
    const posA = estadosActuales[a.el.id]?.x
    const posB = estadosActuales[b.el.id]?.x
    const xA = typeof posA === 'number' ? posA : CENTRO_CANCHA.x
    const xB = typeof posB === 'number' ? posB : CENTRO_CANCHA.x
    if (xA !== xB) return xA - xB
    return a.indice - b.indice
  })

  const pasoActual = dibujo.pasos[indice] ?? { posiciones: {} }
  const nuevasPosiciones: Record<string, PosicionElemento> = { ...pasoActual.posiciones }
  let huboCambio = false
  ordenadas.forEach(({ el }, idx) => {
    const x = redondearMetros((CANCHA_ANCHO * (idx + 1)) / (total + 1))
    const actual = estadosActuales[el.id]
    if (!actual || actual.x !== x || actual.y !== RED_Y) {
      huboCambio = true
      const previo = estadosPrevios?.[el.id]
      const anterior = pasoActual.posiciones[el.id] ?? {}
      if (previo && previo.x === x && previo.y === RED_Y) {
        const limpio = limpiarCamposVacios(sinMovimiento(anterior))
        if (limpio === null) {
          delete nuevasPosiciones[el.id]
        } else {
          nuevasPosiciones[el.id] = limpio
        }
      } else {
        nuevasPosiciones[el.id] = { ...anterior, x, y: RED_Y }
      }
    }
  })

  if (!huboCambio) {
    return dibujo
  }

  const pasos = [...dibujo.pasos]
  pasos[indice] = {
    ...pasoActual,
    posiciones: nuevasPosiciones,
  }
  return {
    ...dibujo,
    pasos,
  }
}

export function agregarPaso(
  dibujo: Dibujo,
  despuesDeIndice = dibujo.pasos.length - 1,
): { dibujo: Dibujo; indice: number } {
  const indiceBase = normalizarIndicePaso(dibujo, despuesDeIndice)
  const nuevoIndice = indiceBase + 1
  const estadosPorPaso = resolverEstadosDePasos(dibujo)

  const resueltos: PasoResueltoParaCompactar[] = dibujo.pasos.map((paso, i) => ({
    pasoOriginal: paso,
    duracionMs: paso.duracionMs,
    estados: estadosPorPaso[i] ?? {},
  }))

  const baseEstados = estadosPorPaso[indiceBase] ?? {}
  const clonados: Record<string, EstadoElementoEnPaso> = {}
  for (const [id, estado] of Object.entries(baseEstados)) {
    clonados[id] = {
      ...estado,
      recorridoExplicito: undefined,
      curva: undefined,
      seMovio: false,
    }
  }

  resueltos.splice(nuevoIndice, 0, {
    duracionMs: DURACION_PASO_DEFECTO_MS,
    estados: clonados,
  })

  return {
    indice: nuevoIndice,
    dibujo: {
      ...dibujo,
      pasos: compactarPasos(dibujo, resueltos),
    },
  }
}

export function moverPaso(dibujo: Dibujo, desde: number, hacia: number): Dibujo {
  if (
    desde < 0 ||
    desde >= dibujo.pasos.length ||
    hacia < 0 ||
    hacia >= dibujo.pasos.length ||
    desde === hacia
  ) {
    return dibujo
  }
  const estadosPorPaso = resolverEstadosDePasos(dibujo)
  const resueltos: PasoResueltoParaCompactar[] = dibujo.pasos.map((paso, i) => ({
    pasoOriginal: paso,
    duracionMs: paso.duracionMs,
    estados: estadosPorPaso[i] ?? {},
  }))
  const [movido] = resueltos.splice(desde, 1)
  resueltos.splice(hacia, 0, movido)
  return {
    ...dibujo,
    pasos: compactarPasos(dibujo, resueltos),
  }
}

export function borrarPaso(dibujo: Dibujo, indice: number): Dibujo {
  if (dibujo.pasos.length <= 1 || indice < 0 || indice >= dibujo.pasos.length) {
    return dibujo
  }
  const estadosPorPaso = resolverEstadosDePasos(dibujo)
  const resueltos: PasoResueltoParaCompactar[] = dibujo.pasos.map((paso, i) => ({
    pasoOriginal: paso,
    duracionMs: paso.duracionMs,
    estados: estadosPorPaso[i] ?? {},
  }))
  resueltos.splice(indice, 1)
  return {
    ...dibujo,
    pasos: compactarPasos(dibujo, resueltos),
  }
}

export function cambiarDuracionPaso(dibujo: Dibujo, pasoIndice: number, duracionMs: number): Dibujo {
  if (pasoIndice < 0 || pasoIndice >= dibujo.pasos.length || !Number.isFinite(duracionMs)) {
    return dibujo
  }
  const limitada = limitarDuracionMs(duracionMs)
  const paso = dibujo.pasos[pasoIndice]
  if (paso.duracionMs === limitada) {
    return dibujo
  }
  const pasos = [...dibujo.pasos]
  pasos[pasoIndice] = { ...paso, duracionMs: limitada }
  return { ...dibujo, pasos }
}

export function alternarVisibilidadElemento(dibujo: Dibujo, id: string, pasoIndice: number): Dibujo {
  const indice = normalizarIndicePaso(dibujo, pasoIndice)
  const estados = resolverEstadosDePasos(dibujo)
  const actual = estados[indice]?.[id]
  if (!actual) return dibujo

  const nuevoVisible = !actual.visible
  const heredado = indice > 0 ? (estados[indice - 1]?.[id]?.visible ?? true) : true
  const posicionAnterior = dibujo.pasos[indice]?.posiciones[id] ?? {}

  if (nuevoVisible === heredado) {
    const { visible: _v, ...resto } = posicionAnterior
    void _v
    return actualizarPosicionEnPaso(dibujo, indice, id, resto)
  }
  return actualizarPosicionEnPaso(dibujo, indice, id, {
    ...posicionAnterior,
    visible: nuevoVisible,
  })
}

export function cambiarRecorridoElemento(
  dibujo: Dibujo,
  id: string,
  pasoIndice: number,
  recorrido: TipoRecorrido,
): Dibujo {
  const indice = normalizarIndicePaso(dibujo, pasoIndice)
  if (indice === 0) return dibujo
  const actual = resolverPaso(dibujo, indice)[id]
  if (!actual || !actual.seMovio) return dibujo

  const posicionAnterior = dibujo.pasos[indice]?.posiciones[id] ?? {}
  if (posicionAnterior.recorrido === recorrido) {
    return dibujo
  }
  return actualizarPosicionEnPaso(dibujo, indice, id, {
    ...posicionAnterior,
    recorrido,
  })
}

export function cambiarCurvaElemento(
  dibujo: Dibujo,
  id: string,
  pasoIndice: number,
  curva: Punto | null,
): Dibujo {
  const indice = normalizarIndicePaso(dibujo, pasoIndice)
  if (indice === 0) return dibujo
  const actual = resolverPaso(dibujo, indice)[id]
  if (!actual || !actual.seMovio) return dibujo

  const posicionAnterior = dibujo.pasos[indice]?.posiciones[id] ?? {}
  if (curva === null) {
    if (!posicionAnterior.curva) return dibujo
    const { curva: _c, ...resto } = posicionAnterior
    void _c
    return actualizarPosicionEnPaso(dibujo, indice, id, resto)
  }
  const limitada = limitarAlArea(curva)
  if (posicionAnterior.curva?.x === limitada.x && posicionAnterior.curva?.y === limitada.y) {
    return dibujo
  }
  return actualizarPosicionEnPaso(dibujo, indice, id, {
    ...posicionAnterior,
    curva: limitada,
  })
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

export function rotarElemento(dibujo: Dibujo, id: string, deltaGrados: number): Dibujo {
  if (!Number.isFinite(deltaGrados)) return dibujo
  const indice = dibujo.elementos.findIndex((e) => e.id === id)
  if (indice === -1) return dibujo
  const elemento = dibujo.elementos[indice]
  if (!esElementoRotable(elemento)) return dibujo

  const actual = rotacionDeElemento(elemento)
  const nueva = normalizarRotacion(actual + deltaGrados)
  if (nueva === actual && (nueva === 0 ? elemento.rotacion === undefined : elemento.rotacion === nueva)) {
    return dibujo
  }

  const elementos = [...dibujo.elementos]
  if (nueva === 0) {
    const { rotacion: _r, ...resto } = elemento
    void _r
    elementos[indice] = resto as ElementoDibujo
  } else {
    elementos[indice] = { ...elemento, rotacion: nueva }
  }
  return {
    ...dibujo,
    elementos,
  }
}

interface EstadoDuplicadoEnPaso {
  x: number
  y: number
  x2?: number
  y2?: number
  visible: boolean
  recorridoExplicito?: TipoRecorrido
  curva?: Punto
}

export function duplicarElemento(dibujo: Dibujo, id: string): { dibujo: Dibujo; id: string | null } {
  const elemento = dibujo.elementos.find((e) => e.id === id)
  if (!elemento || !(elemento.tipo in PREFIJO_POR_TIPO)) {
    return { dibujo, id: null }
  }
  if (elemento.tipo === 'aroBasquet') {
    const cantidad = dibujo.elementos.filter((e) => e.tipo === 'aroBasquet').length
    if (cantidad >= 2) {
      return { dibujo, id: null }
    }
  }

  const prefijo = PREFIJO_POR_TIPO[elemento.tipo as ItemPaleta['tipo']]
  const nuevoId = siguienteId(dibujo.elementos, prefijo)
  const nuevoElemento: ElementoDibujo = { ...elemento, id: nuevoId }

  const estadosPorPaso = resolverEstadosDePasos(dibujo)
  const esSeg = esSegmento(elemento)
  const esRect = esRectanguloRedimensionable(elemento)
  const rectTamano = esRect ? tamanoDeRectangulo(elemento) : null

  const desplazados: Array<EstadoDuplicadoEnPaso | undefined> = []
  for (let i = 0; i < dibujo.pasos.length; i++) {
    const orig = estadosPorPaso[i]?.[id]
    if (!orig) {
      desplazados.push(undefined)
      continue
    }

    let nuevoX: number
    let nuevoY: number
    let nuevoX2: number | undefined
    let nuevoY2: number | undefined

    if (elemento.tipo === 'aroBasquet') {
      const resuelto = resolverPosicionAroBasquet(dibujo, { x: orig.x, y: orig.y }, undefined, i)
      if (resuelto === null) {
        return { dibujo, id: null }
      }
      nuevoX = resuelto.x
      nuevoY = resuelto.y
    } else if (elemento.tipo === 'varilla') {
      const enRed = limitarALaRed({ x: orig.x + DESPLAZAMIENTO_DUPLICADO, y: RED_Y })
      nuevoX = enRed.x
      nuevoY = enRed.y
    } else if (esSeg) {
      const inicio: Punto = { x: orig.x, y: orig.y }
      const fin: Punto =
        typeof orig.x2 === 'number' && typeof orig.y2 === 'number'
          ? { x: orig.x2, y: orig.y2 }
          : limitarAlArea({ x: orig.x, y: orig.y + LARGO_POR_DEFECTO_SEGMENTO })
      const movido = limitarDesplazamientoSegmento(inicio, fin, {
        x: inicio.x + DESPLAZAMIENTO_DUPLICADO,
        y: inicio.y + DESPLAZAMIENTO_DUPLICADO,
      })
      nuevoX = movido.inicio.x
      nuevoY = movido.inicio.y
      nuevoX2 = movido.fin.x
      nuevoY2 = movido.fin.y
    } else if (rectTamano) {
      const centro = limitarCentroRectangulo(
        { x: orig.x + DESPLAZAMIENTO_DUPLICADO, y: orig.y + DESPLAZAMIENTO_DUPLICADO },
        rectTamano.ancho,
        rectTamano.alto,
      )
      nuevoX = centro.x
      nuevoY = centro.y
    } else {
      const punto = limitarAlArea({
        x: orig.x + DESPLAZAMIENTO_DUPLICADO,
        y: orig.y + DESPLAZAMIENTO_DUPLICADO,
      })
      nuevoX = punto.x
      nuevoY = punto.y
    }

    let nuevaCurva: Punto | undefined
    if (orig.curva) {
      const dx = nuevoX - orig.x
      const dy = nuevoY - orig.y
      nuevaCurva = limitarAlArea({
        x: orig.curva.x + dx,
        y: orig.curva.y + dy,
      })
    }

    desplazados.push({
      x: nuevoX,
      y: nuevoY,
      x2: nuevoX2,
      y2: nuevoY2,
      visible: orig.visible,
      recorridoExplicito: orig.recorridoExplicito,
      curva: nuevaCurva,
    })
  }

  const nuevosPasos: PasoDibujo[] = dibujo.pasos.map((paso, i) => {
    const curr = desplazados[i]
    if (!curr) {
      return paso
    }
    const prev = i > 0 ? desplazados[i - 1] : undefined
    const pos: PosicionElemento = {}

    if (i === 0 || !prev) {
      pos.x = curr.x
      pos.y = curr.y
      if (esSeg && curr.x2 !== undefined && curr.y2 !== undefined) {
        pos.x2 = curr.x2
        pos.y2 = curr.y2
      }
      if (!curr.visible) {
        pos.visible = false
      }
    } else {
      const cambioPos =
        curr.x !== prev.x ||
        curr.y !== prev.y ||
        (esSeg && (curr.x2 !== prev.x2 || curr.y2 !== prev.y2))
      if (cambioPos) {
        pos.x = curr.x
        pos.y = curr.y
        if (esSeg && curr.x2 !== undefined && curr.y2 !== undefined) {
          pos.x2 = curr.x2
          pos.y2 = curr.y2
        }
        if (curr.recorridoExplicito) {
          pos.recorrido = curr.recorridoExplicito
        }
        if (curr.curva) {
          pos.curva = { x: curr.curva.x, y: curr.curva.y }
        }
      }
      if (curr.visible !== prev.visible) {
        pos.visible = curr.visible
      }
    }

    if (Object.keys(pos).length === 0) {
      return paso
    }

    return {
      ...paso,
      posiciones: {
        ...paso.posiciones,
        [nuevoId]: pos,
      },
    }
  })

  return {
    id: nuevoId,
    dibujo: {
      ...dibujo,
      elementos: [...dibujo.elementos, nuevoElemento],
      pasos: nuevosPasos,
    },
  }
}

export function posicionEnPaso(dibujo: Dibujo, id: string, pasoIndice: number): Punto | null {
  const estado = resolverPaso(dibujo, pasoIndice)[id]
  if (!estado) {
    return null
  }
  return { x: estado.x, y: estado.y }
}

export function posicionEnPasoInicial(dibujo: Dibujo, id: string): Punto | null {
  return posicionEnPaso(dibujo, id, 0)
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
