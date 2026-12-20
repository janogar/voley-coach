import type { Puesto } from './tipos'

export const NOMBRES_PUESTO: Record<Puesto, string> = {
  ARMADORA: 'Setter',
  CENTRAL: 'Middle',
  PUNTA: 'Outside',
  OPUESTA: 'Opposite',
  LIBERO: 'Libero',
}

export const PUESTOS = Object.keys(NOMBRES_PUESTO) as Puesto[]
