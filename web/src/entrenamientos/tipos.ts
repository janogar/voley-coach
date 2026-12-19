export type EstadoEntrenamiento = 'PLANIFICADO' | 'CANCELADO'

/** Un entrenamiento como lo devuelve la lista de un rango de fechas (sin los bloques). */
export interface EntrenamientoResumen {
  id: number
  equipoId: number
  equipoNombre: string
  /** AAAA-MM-DD */
  fecha: string
  /** HH:mm */
  hora: string | null
  objetivo: string | null
  estado: EstadoEntrenamiento
  version: number
  creadoEn: string
  actualizadoEn: string
}

/** Lo que se manda al crear un entrenamiento: lo vacío va como null. */
export interface DatosEntrenamiento {
  equipoId: number
  fecha: string
  hora: string | null
  objetivo: string | null
}

/** Lo que se manda al duplicar un entrenamiento: la copia lleva la hora, el objetivo y los bloques del original. */
export interface DatosDuplicado {
  fecha: string
  equipoId: number
}
