import type { Objetivo } from '../ejercicios/tipos'
import type { Puesto } from '../equipos/tipos'

const COLOR_OBJETIVO: Record<Objetivo, string> = {
  RECEPCION: 'blue',
  ATAQUE: 'red',
  SAQUE: 'orange',
  DEFENSA: 'green',
  TRANSICION: 'violet',
  ARMADO: 'teal',
  BLOQUEO: 'indigo',
  JUEGO: 'cyan',
  FISICO: 'yellow',
}

export function colorDeObjetivo(objetivo: Objetivo): string {
  return COLOR_OBJETIVO[objetivo] ?? 'teal'
}

const PALETA_EQUIPOS: readonly { color: string; hex: string }[] = [
  { color: 'blue', hex: '#2563eb' },
  { color: 'green', hex: '#16a34a' },
  { color: 'violet', hex: '#7c3aed' },
  { color: 'orange', hex: '#ea580c' },
  { color: 'teal', hex: '#0d9488' },
  { color: 'pink', hex: '#db2777' },
]

export function colorDeEquipo(equipoId: number): { color: string; hex: string } {
  const indice = Math.abs(equipoId) % PALETA_EQUIPOS.length
  return PALETA_EQUIPOS[indice]
}

const ESTILO_PUESTO_UI: Record<Puesto, { inicial: string; color: string }> = {
  ARMADORA: { inicial: 'S', color: '#2563eb' },
  CENTRAL: { inicial: 'M', color: '#dc2626' },
  PUNTA: { inicial: 'OH', color: '#16a34a' },
  OPUESTA: { inicial: 'OP', color: '#9333ea' },
  LIBERO: { inicial: 'L', color: '#d97706' },
}

export function estiloDePuesto(puesto: Puesto | null): { inicial: string; color: string } {
  if (puesto === null) {
    return { inicial: 'P', color: '#0f766e' }
  }
  return ESTILO_PUESTO_UI[puesto] ?? { inicial: 'P', color: '#0f766e' }
}

const COLOR_MATERIAL: Record<string, string> = {
  pelota: '#eab308',
  carrito: '#334155',
  cono: '#f97316',
  aro: '#2563eb',
  aroBasquet: '#ea580c',
  varilla: '#ef4444',
  tape: '#94a3b8',
}

export function colorDeMaterial(material: string): string {
  return COLOR_MATERIAL[material] ?? '#0f766e'
}
