import type { Nivel, Objetivo } from '../ejercicios/tipos'
import type { Puesto } from '../equipos/tipos'

export type EstadoEntrenamiento = 'PLANIFICADO' | 'REALIZADO' | 'CANCELADO'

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

export type TipoBloque = 'EJERCICIO' | 'LIBRE'

/** La copia del ejercicio que lleva un bloque; el dibujo se guarda tal cual, sin interpretarlo. */
export interface EjercicioCopia {
  nombre: string
  objetivo: Objetivo
  descripcion: string | null
  nivel: Nivel
  duracionMinutos: number | null
  etiquetas: string[]
  cantidadJugadoras: number
  materiales: string[]
  dibujo: unknown
}

/** Una jugadora del plantel puesta en un círculo del dibujo del bloque; el nombre lo devuelve el servidor. */
export interface Asignacion {
  elementoId: string
  jugadoraId: number
  jugadoraNombre: string
}

/** `ejercicioId` es null en un bloque libre o si el ejercicio de origen se borró; `ejercicio`, la copia, solo en uno libre. */
export interface Bloque {
  id: number
  tipo: TipoBloque
  titulo: string
  duracionMinutos: number | null
  notas: string | null
  ejercicioId: number | null
  ejercicio: EjercicioCopia | null
  /** Vacía en un bloque libre; puede incluir a una jugadora dada de baja después de asignarla. */
  asignaciones: Asignacion[]
}

export interface EntrenamientoCompleto extends EntrenamientoResumen {
  bloques: Bloque[]
}

/** Un bloque del PUT: sin id es nuevo; con ejercicioId y sin id, sale de la biblioteca. */
export interface BloqueGuardado {
  id: number | null
  ejercicioId: number | null
  titulo: string
  duracionMinutos: number | null
  notas: string | null
  asignaciones: { elementoId: string; jugadoraId: number }[]
}

/** Lo que se manda al guardar un entrenamiento: los bloques van en el orden de la pantalla. */
export interface CuerpoGuardado {
  fecha: string
  hora: string | null
  objetivo: string | null
  version: number
  bloques: BloqueGuardado[]
}

export type Asistencia = 'PRESENTE' | 'AUSENTE' | 'TARDE'

export interface RegistroBloqueResponse {
  bloqueId: number
  tipo: TipoBloque
  titulo: string
  duracionMinutos: number | null
  hecho: boolean
  minutosReales: number | null
}

export interface RegistroJugadoraResponse {
  jugadoraId: number
  nombre: string
  numero: number | null
  puesto: Puesto | null
  activa: boolean
  asistencia: Asistencia | null
  nota: string | null
}

export interface RegistroResponse {
  entrenamientoId: number
  equipoId: number
  equipoNombre: string
  /** AAAA-MM-DD */
  fecha: string
  /** HH:mm */
  hora: string | null
  objetivo: string | null
  estado: EstadoEntrenamiento
  notaGeneral: string | null
  version: number | null
  creadoEn: string | null
  actualizadoEn: string | null
  bloques: RegistroBloqueResponse[]
  jugadoras: RegistroJugadoraResponse[]
}

export interface RegistroBloqueRequest {
  bloqueId: number
  hecho: boolean
  minutosReales: number | null
}

export interface RegistroJugadoraRequest {
  jugadoraId: number
  asistencia: Asistencia | null
  nota: string | null
}

export interface RegistroRequest {
  notaGeneral: string | null
  realizado: boolean
  version: number | null
  bloques: RegistroBloqueRequest[]
  jugadoras: RegistroJugadoraRequest[]
}
