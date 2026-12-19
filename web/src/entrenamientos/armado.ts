import { MATERIALES } from '../ejercicios/textos'
import type { CuerpoGuardado, EjercicioCopia, EntrenamientoCompleto, TipoBloque } from './tipos'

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

/** De cada material, la cantidad máxima que pide un solo bloque (no la suma), en el orden de MATERIALES. */
export function materialesDe(bloques: BloqueArmado[]): { material: string; cantidad: number }[] {
  const maximos = new Map<string, number>()
  for (const b of bloques) {
    // El dibujo se guarda sin interpretar: puede tener cualquier forma.
    const dibujo = b.ejercicio?.dibujo
    const elementos = typeof dibujo === 'object' && dibujo !== null ? (dibujo as { elementos?: unknown }).elementos : null
    if (!Array.isArray(elementos)) continue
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
