import type { Nivel, Objetivo } from './tipos'

export const NOMBRES_OBJETIVO: Record<Objetivo, string> = {
  SAQUE: 'Serve',
  RECEPCION: 'Reception',
  ARMADO: 'Setting',
  ATAQUE: 'Attack',
  BLOQUEO: 'Blocking',
  DEFENSA: 'Defense',
  TRANSICION: 'Transition',
  JUEGO: 'Game Play',
  FISICO: 'Conditioning',
}

export const NOMBRES_NIVEL: Record<Nivel, string> = {
  INICIAL: 'Beginner',
  INTERMEDIO: 'Intermediate',
  AVANZADO: 'Advanced',
}

export const NOMBRES_MATERIAL: Record<string, string> = {
  pelota: 'Ball',
  carrito: 'Ball cart',
  cono: 'Cone',
  aro: 'Hoop',
  aroBasquet: 'Basketball hoop',
  varilla: 'Antenna',
  tape: 'Tape',
}

export const OBJETIVOS = Object.keys(NOMBRES_OBJETIVO) as Objetivo[]
export const NIVELES = Object.keys(NOMBRES_NIVEL) as Nivel[]
export const MATERIALES = Object.keys(NOMBRES_MATERIAL)

/** Un material desconocido se muestra tal cual. */
export function nombreDeMaterial(material: string): string {
  return NOMBRES_MATERIAL[material] ?? material
}
