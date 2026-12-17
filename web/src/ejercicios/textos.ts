import type { Nivel, Objetivo } from './tipos'

export const NOMBRES_OBJETIVO: Record<Objetivo, string> = {
  SAQUE: 'Saque',
  RECEPCION: 'Recepción',
  ARMADO: 'Armado',
  ATAQUE: 'Ataque',
  BLOQUEO: 'Bloqueo',
  DEFENSA: 'Defensa',
  TRANSICION: 'Transición',
  JUEGO: 'Juego',
  FISICO: 'Físico',
}

export const NOMBRES_NIVEL: Record<Nivel, string> = {
  INICIAL: 'Inicial',
  INTERMEDIO: 'Intermedio',
  AVANZADO: 'Avanzado',
}

export const NOMBRES_MATERIAL: Record<string, string> = {
  pelota: 'Pelota',
  carrito: 'Carrito',
  cono: 'Cono',
  aro: 'Aro',
  aroBasquet: 'Aro de básquet',
  varilla: 'Varilla',
  tape: 'Tape',
}

export const OBJETIVOS = Object.keys(NOMBRES_OBJETIVO) as Objetivo[]
export const NIVELES = Object.keys(NOMBRES_NIVEL) as Nivel[]
export const MATERIALES = Object.keys(NOMBRES_MATERIAL)

/** Un material desconocido se muestra tal cual. */
export function nombreDeMaterial(material: string): string {
  return NOMBRES_MATERIAL[material] ?? material
}
