export type Puesto = 'ARMADORA' | 'CENTRAL' | 'PUNTA' | 'OPUESTA' | 'LIBERO'

/** Un equipo como lo devuelve la lista (sin las jugadoras). */
export interface EquipoResumen {
  id: number
  nombre: string
  categoria: string | null
  temporada: string | null
  archivado: boolean
  creadoEn: string
  jugadorasActivas: number
}

export interface Jugadora {
  id: number
  nombre: string
  numero: number | null
  puesto: Puesto | null
  activa: boolean
  creadoEn: string
}

/** Un equipo con su plantel completo, incluidas las jugadoras dadas de baja. */
export interface Equipo {
  id: number
  nombre: string
  categoria: string | null
  temporada: string | null
  archivado: boolean
  creadoEn: string
  jugadoras: Jugadora[]
}

/** Lo que se manda al crear o editar un equipo: reemplaza todo, lo vacío va como null. */
export interface DatosEquipo {
  nombre: string
  categoria: string | null
  temporada: string | null
}

/** Lo que se manda al crear o editar una jugadora. */
export interface DatosJugadora {
  nombre: string
  numero: number | null
  puesto: Puesto | null
}
