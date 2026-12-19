import { openDB, type DBSchema, type IDBPDatabase } from 'idb'

import { hoy, sumarDias } from '../entrenamientos/fechas'
import type { EntrenamientoCompleto } from '../entrenamientos/tipos'

const NOMBRE_BASE = 'voley-coach-offline'
const VERSION_BASE = 1
const CLAVE_META = 'copia'

export const VENTANA_DIAS_OFFLINE = 14

export interface MetaCopiaLocal {
  usuarioId: number
  /** ISO timestamp de la última descarga completa exitosa. */
  actualizadoEn: string
  /** true cuando la sesión venció sola (401): la copia sigue en IDB pero queda oculta hasta volver a entrar. */
  oculta: boolean
  /** AAAA-MM-DD (inclusive). */
  desde: string
  /** AAAA-MM-DD (inclusive). */
  hasta: string
}

interface RegistroEntrenamientoLocal {
  id: number
  usuarioId: number
  fecha: string
  entrenamiento: EntrenamientoCompleto
}

interface EsquemaOffline extends DBSchema {
  estado: {
    key: string
    value: MetaCopiaLocal
  }
  entrenamientos: {
    key: number
    value: RegistroEntrenamientoLocal
  }
}

let baseEnCurso: Promise<IDBPDatabase<EsquemaOffline>> | null = null

export function ventanaOffline(desde = hoy()): { desde: string; hasta: string } {
  return { desde, hasta: sumarDias(desde, VENTANA_DIAS_OFFLINE) }
}

function compararEntrenamientos(a: EntrenamientoCompleto, b: EntrenamientoCompleto): number {
  if (a.fecha !== b.fecha) return a.fecha.localeCompare(b.fecha)
  if (a.hora !== b.hora) {
    if (a.hora === null) return 1
    if (b.hora === null) return -1
    return a.hora.localeCompare(b.hora)
  }
  return a.id - b.id
}

function dentroDeVentana(entrenamiento: EntrenamientoCompleto, desde: string, hasta: string): boolean {
  return entrenamiento.estado === 'PLANIFICADO' && entrenamiento.fecha >= desde && entrenamiento.fecha <= hasta
}

async function abrirBase(): Promise<IDBPDatabase<EsquemaOffline> | null> {
  if (typeof indexedDB === 'undefined') {
    return null
  }
  if (baseEnCurso === null) {
    baseEnCurso = openDB<EsquemaOffline>(NOMBRE_BASE, VERSION_BASE, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('estado')) {
          db.createObjectStore('estado')
        }
        if (!db.objectStoreNames.contains('entrenamientos')) {
          db.createObjectStore('entrenamientos', { keyPath: 'id' })
        }
      },
    })
  }
  try {
    return await baseEnCurso
  } catch {
    baseEnCurso = null
    return null
  }
}

/**
 * Reemplaza de forma atómica la copia local del usuario con los entrenamientos
 * planificados dentro de la ventana [desde, hasta]. Cualquier entrenamiento
 * previo cancelado, borrado, fuera de ventana o de otro usuario se depura.
 */
export async function guardarCopiaLocal(
  usuarioId: number,
  entrenamientos: EntrenamientoCompleto[],
  opciones?: { desde?: string; hasta?: string; actualizadoEn?: string },
): Promise<MetaCopiaLocal> {
  const ventanaPorDefecto = ventanaOffline()
  const desde = opciones?.desde ?? ventanaPorDefecto.desde
  const hasta = opciones?.hasta ?? ventanaPorDefecto.hasta
  const actualizadoEn = opciones?.actualizadoEn ?? new Date().toISOString()
  const meta: MetaCopiaLocal = { usuarioId, actualizadoEn, oculta: false, desde, hasta }

  const validos = entrenamientos.filter((e) => dentroDeVentana(e, desde, hasta))
  const db = await abrirBase()
  if (db === null) {
    return meta
  }

  const tx = db.transaction(['estado', 'entrenamientos'], 'readwrite')
  const storeEntrenamientos = tx.objectStore('entrenamientos')
  await storeEntrenamientos.clear()
  for (const entrenamiento of validos) {
    await storeEntrenamientos.put({
      id: entrenamiento.id,
      usuarioId,
      fecha: entrenamiento.fecha,
      entrenamiento,
    })
  }
  await tx.objectStore('estado').put(meta, CLAVE_META)
  await tx.done
  return meta
}

/**
 * Prepara la copia local al iniciar sesión o recuperar sesión con `usuarioId`:
 * - si la copia pertenecía a otro usuario, la borra por completo;
 * - si era del mismo usuario y había quedado oculta tras vencer la sesión, la vuelve a mostrar.
 */
export async function prepararUsuarioEnCopia(usuarioId: number): Promise<MetaCopiaLocal | null> {
  const db = await abrirBase()
  if (db === null) {
    return null
  }

  const tx = db.transaction(['estado', 'entrenamientos'], 'readwrite')
  const storeEstado = tx.objectStore('estado')
  const meta = await storeEstado.get(CLAVE_META)
  if (meta === undefined) {
    await tx.done
    return null
  }
  if (meta.usuarioId !== usuarioId) {
    await tx.objectStore('entrenamientos').clear()
    await storeEstado.delete(CLAVE_META)
    await tx.done
    return null
  }
  if (meta.oculta) {
    const visible: MetaCopiaLocal = { ...meta, oculta: false }
    await storeEstado.put(visible, CLAVE_META)
    await tx.done
    return visible
  }
  await tx.done
  return meta
}

/** Oculta la copia local sin borrarla (cuando la sesión vence sola). */
export async function ocultarCopiaLocal(): Promise<void> {
  const db = await abrirBase()
  if (db === null) {
    return
  }

  const tx = db.transaction('estado', 'readwrite')
  const storeEstado = tx.objectStore('estado')
  const meta = await storeEstado.get(CLAVE_META)
  if (meta !== undefined && !meta.oculta) {
    await storeEstado.put({ ...meta, oculta: true }, CLAVE_META)
  }
  await tx.done
}

/** Borra por completo la copia local y su metadata. */
export async function borrarCopiaLocal(): Promise<void> {
  const db = await abrirBase()
  if (db === null) {
    return
  }

  const tx = db.transaction(['estado', 'entrenamientos'], 'readwrite')
  await tx.objectStore('entrenamientos').clear()
  await tx.objectStore('estado').delete(CLAVE_META)
  await tx.done
}

/** Elimina los entrenamientos que salieron de la ventana o no son planificados del usuario actual. */
export async function depurarCopiaLocal(fechaHoy = hoy()): Promise<void> {
  const db = await abrirBase()
  if (db === null) {
    return
  }

  const tx = db.transaction(['estado', 'entrenamientos'], 'readwrite')
  const meta = await tx.objectStore('estado').get(CLAVE_META)
  if (meta === undefined) {
    await tx.done
    return
  }

  const { desde, hasta } = ventanaOffline(fechaHoy)
  const storeEntrenamientos = tx.objectStore('entrenamientos')
  const registros = await storeEntrenamientos.getAll()
  for (const registro of registros) {
    if (registro.usuarioId !== meta.usuarioId || !dentroDeVentana(registro.entrenamiento, desde, hasta)) {
      await storeEntrenamientos.delete(registro.id)
    }
  }
  await tx.done
}

/** Devuelve la metadata visible de la copia local (null si no hay o está oculta o es de otro usuario). */
export async function leerEstadoCopiaLocal(usuarioId?: number): Promise<MetaCopiaLocal | null> {
  const db = await abrirBase()
  if (db === null) {
    return null
  }

  const meta = await db.get('estado', CLAVE_META)
  if (meta === undefined || meta.oculta) {
    return null
  }
  if (usuarioId !== undefined && meta.usuarioId !== usuarioId) {
    return null
  }
  return meta
}

/** Lista los entrenamientos planificados visibles dentro de la ventana actual, ordenados por fecha y hora. */
export async function leerEntrenamientosLocales(
  usuarioId?: number,
  fechaHoy = hoy(),
): Promise<EntrenamientoCompleto[]> {
  const db = await abrirBase()
  if (db === null) {
    return []
  }

  const tx = db.transaction(['estado', 'entrenamientos'], 'readonly')
  const meta = await tx.objectStore('estado').get(CLAVE_META)
  if (meta === undefined || meta.oculta || (usuarioId !== undefined && meta.usuarioId !== usuarioId)) {
    await tx.done
    return []
  }

  const registros = await tx.objectStore('entrenamientos').getAll()
  await tx.done

  const { desde, hasta } = ventanaOffline(fechaHoy)
  return registros
    .filter((r) => r.usuarioId === meta.usuarioId && dentroDeVentana(r.entrenamiento, desde, hasta))
    .map((r) => r.entrenamiento)
    .sort(compararEntrenamientos)
}

/** Lee un entrenamiento completo de la copia local si está visible, coincide con el usuario y sigue en ventana. */
export async function leerEntrenamientoLocal(
  id: number,
  usuarioId?: number,
  fechaHoy = hoy(),
): Promise<EntrenamientoCompleto | null> {
  const db = await abrirBase()
  if (db === null) {
    return null
  }

  const tx = db.transaction(['estado', 'entrenamientos'], 'readonly')
  const meta = await tx.objectStore('estado').get(CLAVE_META)
  if (meta === undefined || meta.oculta || (usuarioId !== undefined && meta.usuarioId !== usuarioId)) {
    await tx.done
    return null
  }

  const registro = await tx.objectStore('entrenamientos').get(id)
  await tx.done

  if (registro === undefined || registro.usuarioId !== meta.usuarioId) {
    return null
  }
  const { desde, hasta } = ventanaOffline(fechaHoy)
  return dentroDeVentana(registro.entrenamiento, desde, hasta) ? registro.entrenamiento : null
}

/** Cierra la conexión cacheada con IndexedDB (usado en tests para reiniciar la base). */
export async function cerrarBaseLocal(): Promise<void> {
  if (baseEnCurso === null) {
    return
  }
  const promesa = baseEnCurso
  baseEnCurso = null
  try {
    const db = await promesa
    db.close()
  } catch {
    // Si la apertura había fallado, no hay nada que cerrar.
  }
}
