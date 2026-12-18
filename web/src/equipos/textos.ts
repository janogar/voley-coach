import type { Puesto } from './tipos'

export const NOMBRES_PUESTO: Record<Puesto, string> = {
  ARMADORA: 'Armadora',
  CENTRAL: 'Central',
  PUNTA: 'Punta',
  OPUESTA: 'Opuesta',
  LIBERO: 'Líbero',
}

export const PUESTOS = Object.keys(NOMBRES_PUESTO) as Puesto[]
