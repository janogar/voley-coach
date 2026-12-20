import { MATERIALES } from '../ejercicios/textos'
import { ESTILO_PUESTO, esPuesto, type Puesto } from '../editor/modelo'
import type { Jugadora } from '../equipos/tipos'
import type { Asignacion, Bloque, CuerpoGuardado, EjercicioCopia, EntrenamientoCompleto, TipoBloque } from './tipos'

/** Un bloque como se edita en pantalla. */
export interface BloqueArmado {
  /** Fija mientras el bloque vive en la pantalla: es la key de React y no cambia al recibir el id. */
  clave: string
  id: number | null
  tipo: TipoBloque
  titulo: string
  /** '' = sin duración; es el valor que maneja el NumberInput. */
  duracion: number | string
  notas: string
  ejercicioId: number | null
  ejercicio: EjercicioCopia | null
  /** Miniatura temporal del ejercicio recién agregado desde la biblioteca, hasta que se guarde la copia. */
  miniatura?: unknown
  asignaciones: Asignacion[]
}

/** Lo que se edita de un entrenamiento; los textos vacíos son ''. */
export interface Armado {
  fecha: string
  hora: string
  objetivo: string
  bloques: BloqueArmado[]
}

export const DURACION_MAXIMA = 180

const ERROR_DURACION = 'Tiene que ser un número entero de 1 a 180'

export function armadoDe(entrenamiento: EntrenamientoCompleto): Armado {
  return {
    fecha: entrenamiento.fecha,
    hora: entrenamiento.hora ?? '',
    objetivo: entrenamiento.objetivo ?? '',
    bloques: entrenamiento.bloques.map((b) => ({
      clave: `b${b.id}`,
      id: b.id,
      tipo: b.tipo,
      titulo: b.titulo,
      duracion: b.duracionMinutos ?? '',
      notas: b.notas ?? '',
      ejercicioId: b.ejercicioId,
      ejercicio: b.ejercicio,
      asignaciones: b.asignaciones,
    })),
  }
}

export const DURACION_INVALIDA = 'invalida'

/** Un entero de 1 a 180, null si está vacía o DURACION_INVALIDA. Un texto como '05' vale 5. */
export function leerDuracion(valor: number | string): number | null | typeof DURACION_INVALIDA {
  let numero: number
  if (typeof valor === 'number') {
    numero = valor
  } else {
    const texto = valor.trim()
    if (texto === '') return null
    if (!/^\d+$/.test(texto)) return DURACION_INVALIDA
    numero = Number(texto)
  }
  return Number.isInteger(numero) && numero >= 1 && numero <= DURACION_MAXIMA ? numero : DURACION_INVALIDA
}

export function errorDeFecha(fecha: string): string | null {
  if (fecha === '') return 'La fecha es obligatoria'
  return /^\d{4}-\d{2}-\d{2}$/.test(fecha) ? null : 'La fecha no es válida'
}

/** Solo el bloque libre exige título: el de ejercicio lo toma de la biblioteca. */
export function errorDeTitulo(bloque: BloqueArmado): string | null {
  return bloque.tipo === 'LIBRE' && bloque.titulo.trim() === '' ? 'El título es obligatorio' : null
}

export function errorDeDuracion(bloque: BloqueArmado): string | null {
  return leerDuracion(bloque.duracion) === DURACION_INVALIDA ? ERROR_DURACION : null
}

export function esValido(armado: Armado): boolean {
  return (
    errorDeFecha(armado.fecha) === null &&
    armado.bloques.every((b) => errorDeTitulo(b) === null && errorDeDuracion(b) === null)
  )
}

function textoONulo(texto: string): string | null {
  const recortado = texto.trim()
  return recortado === '' ? null : recortado
}

/** El cuerpo del PUT; solo se usa con un armado válido. */
export function cuerpoDe(armado: Armado, version: number): CuerpoGuardado {
  return {
    fecha: armado.fecha,
    hora: textoONulo(armado.hora),
    objetivo: textoONulo(armado.objetivo),
    version,
    bloques: armado.bloques.map((b) => {
      const duracion = leerDuracion(b.duracion)
      return {
        id: b.id,
        ejercicioId: b.ejercicioId,
        titulo: b.titulo.trim(),
        duracionMinutos: duracion === DURACION_INVALIDA ? null : duracion,
        notas: textoONulo(b.notas),
        asignaciones: b.asignaciones.map((a) => ({ elementoId: a.elementoId, jugadoraId: a.jugadoraId })),
      }
    }),
  }
}

/**
 * Pasa a lo actual lo que solo el servidor sabe de lo enviado. El PUT devuelve los
 * bloques en el orden enviado, así que se emparejan por posición. Lo que el usuario
 * editó mientras tanto no se toca: orden, notas, título libre, fecha, hora y objetivo.
 */
export function fusionar(actual: Armado, enviado: Armado, respuesta: EntrenamientoCompleto): Armado {
  return {
    ...actual,
    bloques: actual.bloques.map((b) => {
      const posicion = enviado.bloques.findIndex((e) => e.clave === b.clave)
      const recibido = posicion === -1 ? undefined : respuesta.bloques[posicion]
      if (recibido === undefined) return b
      const nuevo: BloqueArmado = {
        ...b,
        id: recibido.id,
        ejercicioId: recibido.ejercicioId,
        ejercicio: recibido.ejercicio,
        titulo: b.tipo === 'LIBRE' ? b.titulo : recibido.titulo,
      }
      if (recibido.ejercicio !== null) {
        delete nuevo.miniatura
      }
      // Un ejercicio nuevo sin duración toma la del ejercicio, salvo que ya se haya editado.
      if (enviado.bloques[posicion].id === null && b.duracion === enviado.bloques[posicion].duracion) {
        nuevo.duracion = recibido.duracionMinutos ?? ''
      }
      return nuevo
    }),
  }
}

export function tiempoTotal(bloques: BloqueArmado[]): { minutos: number; sinDuracion: number } {
  let minutos = 0
  let sinDuracion = 0
  for (const b of bloques) {
    const duracion = leerDuracion(b.duracion)
    if (typeof duracion === 'number') {
      minutos += duracion
    } else {
      sinDuracion += 1
    }
  }
  return { minutos, sinDuracion }
}

/** Un bloque de ejercicio recién agregado no tiene copia hasta que se guarda. */
export function hayBloquesSinCopia(bloques: BloqueArmado[]): boolean {
  return bloques.some((b) => b.tipo === 'EJERCICIO' && b.ejercicio === null)
}

/** Los elementos del dibujo, o null si no tiene la forma esperada: el dibujo se guarda sin interpretar y puede tener cualquier forma. */
function elementosDe(dibujo: unknown): unknown[] | null {
  const elementos = typeof dibujo === 'object' && dibujo !== null ? (dibujo as { elementos?: unknown }).elementos : null
  return Array.isArray(elementos) ? elementos : null
}

/** De cada material, la cantidad máxima que pide un solo bloque (no la suma), en el orden de MATERIALES. */
export function materialesDe(bloques: BloqueArmado[]): { material: string; cantidad: number }[] {
  const maximos = new Map<string, number>()
  for (const b of bloques) {
    const elementos = elementosDe(b.ejercicio?.dibujo)
    if (elementos === null) continue
    const conteo = new Map<string, number>()
    for (const e of elementos) {
      const tipo = typeof e === 'object' && e !== null ? (e as { tipo?: unknown }).tipo : null
      if (typeof tipo === 'string' && MATERIALES.includes(tipo)) {
        conteo.set(tipo, (conteo.get(tipo) ?? 0) + 1)
      }
    }
    for (const [material, cantidad] of conteo) {
      if (cantidad > (maximos.get(material) ?? 0)) maximos.set(material, cantidad)
    }
  }
  return MATERIALES.filter((m) => maximos.has(m)).map((m) => ({ material: m, cantidad: maximos.get(m)! }))
}

/** Una jugadora del dibujo (no el coach) a la que se le puede poner nombre. */
export interface JugadoraDelDibujo {
  id: string
  puesto: Puesto
  /** Nombre del puesto, con número si ese puesto se repite en el dibujo: "Punta 1", "Punta 2". */
  etiqueta: string
  /** Letra del círculo en la animación, con el mismo número si el puesto se repite: "P1", "P2". */
  inicial: string
}

/** Las jugadoras del dibujo en su orden, sin el coach. Un puesto desconocido o faltante vale 'armadora', como en la cancha. */
export function jugadorasDelDibujo(dibujo: unknown): JugadoraDelDibujo[] {
  const elementos = elementosDe(dibujo)
  if (elementos === null) return []
  const encontradas: { id: string; puesto: Puesto }[] = []
  for (const e of elementos) {
    if (typeof e !== 'object' || e === null) continue
    const { id, tipo, puesto } = e as { id?: unknown; tipo?: unknown; puesto?: unknown }
    if (tipo !== 'jugadora' || typeof id !== 'string') continue
    const valor: Puesto = esPuesto(puesto) ? puesto : 'armadora'
    if (valor === 'coach') continue
    encontradas.push({ id, puesto: valor })
  }
  const total = new Map<Puesto, number>()
  for (const j of encontradas) total.set(j.puesto, (total.get(j.puesto) ?? 0) + 1)
  const visto = new Map<Puesto, number>()
  return encontradas.map((j) => {
    const numero = (visto.get(j.puesto) ?? 0) + 1
    visto.set(j.puesto, numero)
    const nombre = ESTILO_PUESTO[j.puesto].nombre
    const repetido = (total.get(j.puesto) ?? 0) > 1
    return {
      id: j.id,
      puesto: j.puesto,
      etiqueta: repetido ? `${nombre} ${numero}` : nombre,
      inicial: repetido ? `${ESTILO_PUESTO[j.puesto].inicial}${numero}` : ESTILO_PUESTO[j.puesto].inicial,
    }
  })
}

/** Una opción del selector de nombre de un círculo. */
export interface OpcionJugadora {
  value: string
  label: string
}

function textoDeOpcion(nombre: string, detalle: string[]): string {
  return detalle.length === 0 ? nombre : `${nombre} (${detalle.join(', ')})`
}

/**
 * Las opciones del selector de un círculo. Primero la asignada hoy si ya no está activa o no está
 * en el plantel (con su nombre guardado); después las activas que no están en otro círculo del
 * bloque, primero las del mismo puesto y, dentro de cada grupo, en el orden del plantel.
 */
export function opcionesDeJugadora(
  bloque: BloqueArmado,
  elemento: JugadoraDelDibujo,
  plantel: Jugadora[],
): OpcionJugadora[] {
  const opciones: OpcionJugadora[] = []
  const actual = bloque.asignaciones.find((a) => a.elementoId === elemento.id)
  if (actual !== undefined) {
    const delPlantel = plantel.find((j) => j.id === actual.jugadoraId)
    if (delPlantel === undefined) {
      opciones.push({ value: String(actual.jugadoraId), label: actual.jugadoraNombre })
    } else if (!delPlantel.activa) {
      opciones.push({ value: String(actual.jugadoraId), label: `${actual.jugadoraNombre} (dada de baja)` })
    }
  }
  const usadas = new Set(
    bloque.asignaciones.filter((a) => a.elementoId !== elemento.id).map((a) => a.jugadoraId),
  )
  const libres = plantel.filter((j) => j.activa && !usadas.has(j.id))
  // El puesto del dibujo va en minúscula y el del plantel en mayúscula.
  const delPuesto = (j: Jugadora) => j.puesto !== null && j.puesto.toLowerCase() === elemento.puesto
  for (const j of [...libres.filter(delPuesto), ...libres.filter((x) => !delPuesto(x))]) {
    const detalle: string[] = []
    if (j.numero !== null && j.puesto !== null) {
      detalle.push(`n.º ${j.numero}`, ESTILO_PUESTO[j.puesto.toLowerCase() as Puesto].nombre)
    } else if (j.numero !== null) {
      detalle.push(`n.º ${j.numero}`)
    } else if (j.puesto !== null) {
      detalle.push(ESTILO_PUESTO[j.puesto.toLowerCase() as Puesto].nombre)
    }
    opciones.push({ value: String(j.id), label: textoDeOpcion(j.nombre, detalle) })
  }
  return opciones
}

/** El bloque con la asignación de ese círculo puesta, cambiada (en su lugar) o quitada (null). */
export function asignar(
  bloque: BloqueArmado,
  elementoId: string,
  jugadora: { id: number; nombre: string } | null,
): BloqueArmado {
  if (jugadora === null) {
    return { ...bloque, asignaciones: bloque.asignaciones.filter((a) => a.elementoId !== elementoId) }
  }
  const nueva: Asignacion = { elementoId, jugadoraId: jugadora.id, jugadoraNombre: jugadora.nombre }
  const existe = bloque.asignaciones.some((a) => a.elementoId === elementoId)
  return {
    ...bloque,
    asignaciones: existe
      ? bloque.asignaciones.map((a) => (a.elementoId === elementoId ? nueva : a))
      : [...bloque.asignaciones, nueva],
  }
}

/**
 * Lo que trae "Actualizar desde la biblioteca": título, ejercicio y copia nuevos. Las asignaciones
 * son las actuales de la pantalla (no las del servidor) filtradas a los círculos que siguen
 * siendo jugadoras en el dibujo nuevo, así no se pierde lo asignado mientras el pedido estaba en curso.
 */
export function conBiblioteca(bloque: BloqueArmado, recibido: Bloque): BloqueArmado {
  const ids = new Set(jugadorasDelDibujo(recibido.ejercicio?.dibujo).map((j) => j.id))
  const nuevo: BloqueArmado = {
    ...bloque,
    titulo: recibido.titulo,
    ejercicioId: recibido.ejercicioId,
    ejercicio: recibido.ejercicio,
    asignaciones: bloque.asignaciones.filter((a) => ids.has(a.elementoId)),
  }
  if (recibido.ejercicio !== null) {
    delete nuevo.miniatura
  }
  return nuevo
}
