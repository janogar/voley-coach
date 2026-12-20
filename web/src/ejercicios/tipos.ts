export type Objetivo =
  | 'SAQUE'
  | 'RECEPCION'
  | 'ARMADO'
  | 'ATAQUE'
  | 'BLOQUEO'
  | 'DEFENSA'
  | 'TRANSICION'
  | 'JUEGO'
  | 'FISICO'

export type Nivel = 'INICIAL' | 'INTERMEDIO' | 'AVANZADO'

/** Un ejercicio como lo devuelve la lista (sin el dibujo completo, con su miniatura). */
export interface EjercicioResumen {
  id: number
  nombre: string
  objetivo: Objetivo
  descripcion: string | null
  nivel: Nivel
  duracionMinutos: number | null
  etiquetas: string[]
  cantidadJugadoras: number
  materiales: string[]
  version: number
  creadoEn: string
  actualizadoEn: string
  miniatura?: unknown
}

/** Lo que se manda al crear o editar un ejercicio (sin dibujo). */
export interface DatosEjercicio {
  nombre: string
  objetivo: Objetivo
  nivel: Nivel
  descripcion: string | null
  duracionMinutos: number | null
  etiquetas: string[]
}
