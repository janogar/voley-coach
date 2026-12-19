import { openDB, type DBSchema, type IDBPDatabase } from 'idb'

import { hoy, sumarDias } from '../entrenamientos/fechas'
import type {
  EntrenamientoCompleto,
  EstadoEntrenamiento,
  RegistroRequest,
  RegistroResponse,
} from '../entrenamientos/tipos'

const NOMBRE_BASE = 'voley-coach-offline'
const VERSION_BASE = 3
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

interface RegistroCopiaLocal {
  entrenamientoId: number
  usuarioId: number
  fecha: string
  registro: RegistroResponse
}

export interface RegistroPendienteLocal {
  entrenamientoId: number
  usuarioId: number
  cuerpo: RegistroRequest
  registroBase?: RegistroResponse
  actualizadoEn: string
  orden: number
  revision: number
  conflicto: boolean
  oculta?: boolean
}

export interface TiemposCronometroLocal {
  entrenamientoId: number
  usuarioId: number
  /** Tiempo medido por bloqueId, en milisegundos (> 0). */
  bloquesMs: Record<number, number>
  /** Bloques cuyo tiempo ya se aplicó o se descartó en el registro. */
  aplicados?: Record<number, true>
  actualizadoEn: string
  oculta?: boolean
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
  registros: {
    key: number
    value: RegistroCopiaLocal
  }
  registrosPendientes: {
    key: number
    value: RegistroPendienteLocal
  }
  tiemposCronometro: {
    key: number
    value: TiemposCronometroLocal
  }
}

let baseEnCurso: Promise<IDBPDatabase<EsquemaOffline>> | null = null
const listenersPendientes = new Set<() => void>()

export function suscribirCambiosPendientes(listener: () => void): () => void {
  listenersPendientes.add(listener)
  return () => {
    listenersPendientes.delete(listener)
  }
}

function notificarCambiosPendientes(): void {
  for (const listener of listenersPendientes) {
    listener()
  }
}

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

export function disponibleEnVentana(
  item: { estado: EstadoEntrenamiento; fecha: string },
  desde: string,
  hasta: string,
): boolean {
  if (item.estado === 'PLANIFICADO') {
    return item.fecha >= desde && item.fecha <= hasta
  }
  if (item.estado === 'REALIZADO') {
    return item.fecha === desde
  }
  return false
}

export function aplicarPendienteARegistro(
  base: RegistroResponse,
  pendiente: RegistroPendienteLocal,
): RegistroResponse {
  if (base.estado === 'CANCELADO') {
    return base
  }
  const { cuerpo } = pendiente
  const bloquesPorId = new Map(cuerpo.bloques.map((b) => [b.bloqueId, b]))
  const jugadorasPorId = new Map(cuerpo.jugadoras.map((j) => [j.jugadoraId, j]))

  return {
    ...base,
    estado: cuerpo.realizado ? 'REALIZADO' : 'PLANIFICADO',
    notaGeneral: cuerpo.notaGeneral,
    version: cuerpo.version,
    bloques: base.bloques.map((b) => {
      const cambio = bloquesPorId.get(b.bloqueId)
      return cambio ? { ...b, hecho: cambio.hecho, minutosReales: cambio.minutosReales } : b
    }),
    jugadoras: base.jugadoras.map((j) => {
      const cambio = jugadorasPorId.get(j.jugadoraId)
      return cambio
        ? { ...j, asistencia: cambio.asistencia, nota: cambio.nota }
        : { ...j, asistencia: null, nota: null }
    }),
  }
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
        if (!db.objectStoreNames.contains('registros')) {
          db.createObjectStore('registros', { keyPath: 'entrenamientoId' })
        }
        if (!db.objectStoreNames.contains('registrosPendientes')) {
          db.createObjectStore('registrosPendientes', { keyPath: 'entrenamientoId' })
        }
        if (!db.objectStoreNames.contains('tiemposCronometro')) {
          db.createObjectStore('tiemposCronometro', { keyPath: 'entrenamientoId' })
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
 * Reemplaza de forma atómica la copia local del usuario con los entrenamientos y
 * registros planificados en [desde, hasta], los realizados de `desde` y los que
 * tengan cambios sin enviar. Nunca pisa `registrosPendientes`.
 */
export async function guardarCopiaLocal(
  usuarioId: number,
  entrenamientos: EntrenamientoCompleto[],
  opciones?: { desde?: string; hasta?: string; actualizadoEn?: string; registros?: RegistroResponse[] },
): Promise<MetaCopiaLocal> {
  const ventanaPorDefecto = ventanaOffline()
  const desde = opciones?.desde ?? ventanaPorDefecto.desde
  const hasta = opciones?.hasta ?? ventanaPorDefecto.hasta
  const actualizadoEn = opciones?.actualizadoEn ?? new Date().toISOString()
  const meta: MetaCopiaLocal = { usuarioId, actualizadoEn, oculta: false, desde, hasta }

  const db = await abrirBase()
  if (db === null) {
    return meta
  }

  let cambioPendientes = false
  const tx = db.transaction(
    ['estado', 'entrenamientos', 'registros', 'registrosPendientes', 'tiemposCronometro'],
    'readwrite',
  )
  const storeEstado = tx.objectStore('estado')
  const storeEntrenamientos = tx.objectStore('entrenamientos')
  const storeRegistros = tx.objectStore('registros')
  const storePendientes = tx.objectStore('registrosPendientes')
  const storeTiempos = tx.objectStore('tiemposCronometro')

  const metaPrevia = await storeEstado.get(CLAVE_META)
  const todosPendientes = await storePendientes.getAll()
  const todosTiempos = await storeTiempos.getAll()
  if (metaPrevia !== undefined && metaPrevia.usuarioId !== usuarioId) {
    if (todosPendientes.length > 0) {
      await storePendientes.clear()
      cambioPendientes = true
    }
    if (todosTiempos.length > 0) {
      await storeTiempos.clear()
    }
  } else {
    for (const p of todosPendientes) {
      if (p.usuarioId !== usuarioId) {
        await storePendientes.delete(p.entrenamientoId)
        cambioPendientes = true
      }
    }
    for (const t of todosTiempos) {
      if (t.usuarioId !== usuarioId) {
        await storeTiempos.delete(t.entrenamientoId)
      }
    }
  }

  const pendientesUsuario =
    metaPrevia !== undefined && metaPrevia.usuarioId !== usuarioId
      ? []
      : todosPendientes.filter((p) => p.usuarioId === usuarioId)
  const idsPendientes = new Set(pendientesUsuario.map((p) => p.entrenamientoId))

  const entrenamientosPrevios = await storeEntrenamientos.getAll()
  const registrosPrevios = await storeRegistros.getAll()

  const entrenamientosAGuardar = new Map<number, EntrenamientoCompleto>()
  for (const entrenamiento of entrenamientos) {
    if (disponibleEnVentana(entrenamiento, desde, hasta) || idsPendientes.has(entrenamiento.id)) {
      entrenamientosAGuardar.set(entrenamiento.id, entrenamiento)
    }
  }
  for (const previo of entrenamientosPrevios) {
    if (
      previo.usuarioId === usuarioId &&
      idsPendientes.has(previo.id) &&
      !entrenamientosAGuardar.has(previo.id)
    ) {
      entrenamientosAGuardar.set(previo.id, previo.entrenamiento)
    }
  }

  const registrosAGuardar = new Map<number, RegistroResponse>()
  for (const registro of opciones?.registros ?? []) {
    if (disponibleEnVentana(registro, desde, hasta) || idsPendientes.has(registro.entrenamientoId)) {
      registrosAGuardar.set(registro.entrenamientoId, registro)
    }
  }
  for (const previo of registrosPrevios) {
    if (
      previo.usuarioId === usuarioId &&
      idsPendientes.has(previo.entrenamientoId) &&
      !registrosAGuardar.has(previo.entrenamientoId)
    ) {
      registrosAGuardar.set(previo.entrenamientoId, previo.registro)
    }
  }

  await storeEntrenamientos.clear()
  for (const entrenamiento of entrenamientosAGuardar.values()) {
    await storeEntrenamientos.put({
      id: entrenamiento.id,
      usuarioId,
      fecha: entrenamiento.fecha,
      entrenamiento,
    })
  }

  await storeRegistros.clear()
  for (const registro of registrosAGuardar.values()) {
    await storeRegistros.put({
      entrenamientoId: registro.entrenamientoId,
      usuarioId,
      fecha: registro.fecha,
      registro,
    })
  }

  await storeEstado.put(meta, CLAVE_META)
  await tx.done

  if (cambioPendientes) {
    notificarCambiosPendientes()
  }
  return meta
}

/**
 * Prepara la copia local y los pendientes al iniciar o recuperar sesión con `usuarioId`:
 * - si pertenecían a otro usuario, los borra por completo;
 * - si eran del mismo usuario y habían quedado ocultos tras vencer la sesión, los vuelve a mostrar.
 */
export async function prepararUsuarioEnCopia(usuarioId: number): Promise<MetaCopiaLocal | null> {
  const db = await abrirBase()
  if (db === null) {
    return null
  }

  let cambioPendientes = false
  const tx = db.transaction(
    ['estado', 'entrenamientos', 'registros', 'registrosPendientes', 'tiemposCronometro'],
    'readwrite',
  )
  const storeEstado = tx.objectStore('estado')
  const storePendientes = tx.objectStore('registrosPendientes')
  const storeTiempos = tx.objectStore('tiemposCronometro')
  const meta = await storeEstado.get(CLAVE_META)
  const pendientes = await storePendientes.getAll()
  const tiempos = await storeTiempos.getAll()

  if (meta === undefined) {
    for (const p of pendientes) {
      if (p.usuarioId !== usuarioId) {
        await storePendientes.delete(p.entrenamientoId)
        cambioPendientes = true
      } else if (p.oculta) {
        await storePendientes.put({ ...p, oculta: false })
        cambioPendientes = true
      }
    }
    for (const t of tiempos) {
      if (t.usuarioId !== usuarioId) {
        await storeTiempos.delete(t.entrenamientoId)
      } else if (t.oculta) {
        await storeTiempos.put({ ...t, oculta: false })
      }
    }
    await tx.done
    if (cambioPendientes) {
      notificarCambiosPendientes()
    }
    return null
  }

  if (meta.usuarioId !== usuarioId) {
    await tx.objectStore('entrenamientos').clear()
    await tx.objectStore('registros').clear()
    await storePendientes.clear()
    await storeTiempos.clear()
    await storeEstado.delete(CLAVE_META)
    await tx.done
    if (pendientes.length > 0) {
      notificarCambiosPendientes()
    }
    return null
  }

  for (const p of pendientes) {
    if (p.usuarioId !== usuarioId) {
      await storePendientes.delete(p.entrenamientoId)
      cambioPendientes = true
    } else if (p.oculta) {
      await storePendientes.put({ ...p, oculta: false })
      cambioPendientes = true
    }
  }
  for (const t of tiempos) {
    if (t.usuarioId !== usuarioId) {
      await storeTiempos.delete(t.entrenamientoId)
    } else if (t.oculta) {
      await storeTiempos.put({ ...t, oculta: false })
    }
  }

  if (meta.oculta) {
    const visible: MetaCopiaLocal = { ...meta, oculta: false }
    await storeEstado.put(visible, CLAVE_META)
    await tx.done
    if (cambioPendientes) {
      notificarCambiosPendientes()
    }
    return visible
  }

  await tx.done
  if (cambioPendientes) {
    notificarCambiosPendientes()
  }
  return meta
}

/** Oculta la copia local, los pendientes y los tiempos sin borrarlos (cuando la sesión vence sola). */
export async function ocultarCopiaLocal(): Promise<void> {
  const db = await abrirBase()
  if (db === null) {
    return
  }

  let cambioPendientes = false
  const tx = db.transaction(['estado', 'registrosPendientes', 'tiemposCronometro'], 'readwrite')
  const storeEstado = tx.objectStore('estado')
  const storePendientes = tx.objectStore('registrosPendientes')
  const storeTiempos = tx.objectStore('tiemposCronometro')
  const meta = await storeEstado.get(CLAVE_META)
  if (meta !== undefined && !meta.oculta) {
    await storeEstado.put({ ...meta, oculta: true }, CLAVE_META)
  }
  const pendientes = await storePendientes.getAll()
  for (const p of pendientes) {
    if (!p.oculta) {
      await storePendientes.put({ ...p, oculta: true })
      cambioPendientes = true
    }
  }
  const tiempos = await storeTiempos.getAll()
  for (const t of tiempos) {
    if (!t.oculta) {
      await storeTiempos.put({ ...t, oculta: true })
    }
  }
  await tx.done
  if (cambioPendientes) {
    notificarCambiosPendientes()
  }
}

/** Borra por completo la copia local, los registros pendientes, los tiempos del cronómetro y su metadata. */
export async function borrarCopiaLocal(): Promise<void> {
  const db = await abrirBase()
  if (db === null) {
    return
  }

  const tx = db.transaction(
    ['estado', 'entrenamientos', 'registros', 'registrosPendientes', 'tiemposCronometro'],
    'readwrite',
  )
  await tx.objectStore('entrenamientos').clear()
  await tx.objectStore('registros').clear()
  await tx.objectStore('registrosPendientes').clear()
  await tx.objectStore('tiemposCronometro').clear()
  await tx.objectStore('estado').delete(CLAVE_META)
  await tx.done
  notificarCambiosPendientes()
}

/** Elimina entrenamientos y registros que salieron de la ventana y no tienen cambios pendientes. */
export async function depurarCopiaLocal(fechaHoy = hoy()): Promise<void> {
  const db = await abrirBase()
  if (db === null) {
    return
  }

  const tx = db.transaction(['estado', 'entrenamientos', 'registros', 'registrosPendientes'], 'readwrite')
  const meta = await tx.objectStore('estado').get(CLAVE_META)
  if (meta === undefined) {
    await tx.done
    return
  }

  const { desde, hasta } = ventanaOffline(fechaHoy)
  const pendientes = await tx.objectStore('registrosPendientes').getAll()
  const idsPendientes = new Set(
    pendientes.filter((p) => p.usuarioId === meta.usuarioId).map((p) => p.entrenamientoId),
  )

  const storeEntrenamientos = tx.objectStore('entrenamientos')
  const entrenamientos = await storeEntrenamientos.getAll()
  for (const item of entrenamientos) {
    const mantener =
      item.usuarioId === meta.usuarioId &&
      (disponibleEnVentana(item.entrenamiento, desde, hasta) || idsPendientes.has(item.id))
    if (!mantener) {
      await storeEntrenamientos.delete(item.id)
    }
  }

  const storeRegistros = tx.objectStore('registros')
  const registros = await storeRegistros.getAll()
  for (const item of registros) {
    const mantener =
      item.usuarioId === meta.usuarioId &&
      (disponibleEnVentana(item.registro, desde, hasta) || idsPendientes.has(item.entrenamientoId))
    if (!mantener) {
      await storeRegistros.delete(item.entrenamientoId)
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

/** Lista los entrenamientos visibles (planificados en ventana, realizados de hoy o con pendientes), ordenados. */
export async function leerEntrenamientosLocales(
  usuarioId?: number,
  fechaHoy = hoy(),
): Promise<EntrenamientoCompleto[]> {
  const db = await abrirBase()
  if (db === null) {
    return []
  }

  const tx = db.transaction(['estado', 'entrenamientos', 'registrosPendientes'], 'readonly')
  const meta = await tx.objectStore('estado').get(CLAVE_META)
  if (meta === undefined || meta.oculta || (usuarioId !== undefined && meta.usuarioId !== usuarioId)) {
    await tx.done
    return []
  }

  const [items, pendientes] = await Promise.all([
    tx.objectStore('entrenamientos').getAll(),
    tx.objectStore('registrosPendientes').getAll(),
  ])
  await tx.done

  const idsPendientes = new Set(
    pendientes.filter((p) => !p.oculta && p.usuarioId === meta.usuarioId).map((p) => p.entrenamientoId),
  )
  const { desde, hasta } = ventanaOffline(fechaHoy)
  return items
    .filter(
      (r) =>
        r.usuarioId === meta.usuarioId &&
        (disponibleEnVentana(r.entrenamiento, desde, hasta) || idsPendientes.has(r.id)),
    )
    .map((r) => r.entrenamiento)
    .sort(compararEntrenamientos)
}

/** Lee un entrenamiento completo de la copia local si está visible, coincide con el usuario y sigue disponible. */
export async function leerEntrenamientoLocal(
  id: number,
  usuarioId?: number,
  fechaHoy = hoy(),
): Promise<EntrenamientoCompleto | null> {
  const db = await abrirBase()
  if (db === null) {
    return null
  }

  const tx = db.transaction(['estado', 'entrenamientos', 'registrosPendientes'], 'readonly')
  const meta = await tx.objectStore('estado').get(CLAVE_META)
  if (meta === undefined || meta.oculta || (usuarioId !== undefined && meta.usuarioId !== usuarioId)) {
    await tx.done
    return null
  }

  const [item, pendiente] = await Promise.all([
    tx.objectStore('entrenamientos').get(id),
    tx.objectStore('registrosPendientes').get(id),
  ])
  await tx.done

  if (item === undefined || item.usuarioId !== meta.usuarioId) {
    return null
  }
  const tienePendiente = pendiente !== undefined && !pendiente.oculta && pendiente.usuarioId === meta.usuarioId
  const { desde, hasta } = ventanaOffline(fechaHoy)
  return disponibleEnVentana(item.entrenamiento, desde, hasta) || tienePendiente ? item.entrenamiento : null
}

/** Lee un registro descargado de la copia local si está visible, coincide con el usuario y sigue disponible. */
export async function leerRegistroLocal(
  entrenamientoId: number,
  usuarioId?: number,
  fechaHoy = hoy(),
): Promise<RegistroResponse | null> {
  const db = await abrirBase()
  if (db === null) {
    return null
  }

  const tx = db.transaction(['estado', 'registros', 'registrosPendientes'], 'readonly')
  const meta = await tx.objectStore('estado').get(CLAVE_META)
  if (meta === undefined || meta.oculta || (usuarioId !== undefined && meta.usuarioId !== usuarioId)) {
    await tx.done
    return null
  }

  const [item, pendiente] = await Promise.all([
    tx.objectStore('registros').get(entrenamientoId),
    tx.objectStore('registrosPendientes').get(entrenamientoId),
  ])
  await tx.done

  if (item === undefined || item.usuarioId !== meta.usuarioId) {
    return null
  }
  const tienePendiente = pendiente !== undefined && !pendiente.oculta && pendiente.usuarioId === meta.usuarioId
  const { desde, hasta } = ventanaOffline(fechaHoy)
  return disponibleEnVentana(item.registro, desde, hasta) || tienePendiente ? item.registro : null
}

/** Actualiza un registro en la copia local (y el estado del entrenamiento si ya estaba en la copia). */
export async function actualizarRegistroEnCopiaLocal(
  usuarioId: number,
  registro: RegistroResponse,
  fechaHoy = hoy(),
): Promise<void> {
  const db = await abrirBase()
  if (db === null) {
    return
  }

  const tx = db.transaction(['estado', 'entrenamientos', 'registros', 'registrosPendientes'], 'readwrite')
  const meta = await tx.objectStore('estado').get(CLAVE_META)
  if (meta === undefined || meta.usuarioId !== usuarioId) {
    await tx.done
    return
  }

  const storeRegistros = tx.objectStore('registros')
  const storeEntrenamientos = tx.objectStore('entrenamientos')
  const pendiente = await tx.objectStore('registrosPendientes').get(registro.entrenamientoId)
  const tienePendiente = pendiente !== undefined && pendiente.usuarioId === usuarioId
  const { desde, hasta } = ventanaOffline(fechaHoy)
  const mantener = disponibleEnVentana(registro, desde, hasta) || tienePendiente

  if (mantener) {
    await storeRegistros.put({
      entrenamientoId: registro.entrenamientoId,
      usuarioId,
      fecha: registro.fecha,
      registro,
    })
    const entLocal = await storeEntrenamientos.get(registro.entrenamientoId)
    if (entLocal !== undefined && entLocal.usuarioId === usuarioId) {
      await storeEntrenamientos.put({
        ...entLocal,
        entrenamiento: { ...entLocal.entrenamiento, estado: registro.estado },
      })
    }
  } else {
    await storeRegistros.delete(registro.entrenamientoId)
    await storeEntrenamientos.delete(registro.entrenamientoId)
  }

  await tx.done
}

/** Guarda o actualiza un cambio pendiente de registro en un almacén aparte de la copia local. */
export async function guardarRegistroPendiente(
  usuarioId: number,
  entrenamientoId: number,
  cuerpo: RegistroRequest,
  opciones?: { registroBase?: RegistroResponse; actualizadoEn?: string; conflicto?: boolean },
): Promise<RegistroPendienteLocal | null> {
  const db = await abrirBase()
  if (db === null) {
    return null
  }

  const tx = db.transaction(['estado', 'registros', 'registrosPendientes'], 'readwrite')
  const meta = await tx.objectStore('estado').get(CLAVE_META)
  if (meta !== undefined && meta.usuarioId !== usuarioId) {
    await tx.done
    return null
  }

  const storePendientes = tx.objectStore('registrosPendientes')
  const todos = await storePendientes.getAll()
  const existente = todos.find((p) => p.entrenamientoId === entrenamientoId && p.usuarioId === usuarioId)
  const maxOrden = todos.reduce((max, p) => (p.orden > max ? p.orden : max), 0)

  let registroBase = opciones?.registroBase ?? existente?.registroBase
  if (registroBase === undefined) {
    const copiaLocal = await tx.objectStore('registros').get(entrenamientoId)
    if (copiaLocal !== undefined && copiaLocal.usuarioId === usuarioId) {
      registroBase = copiaLocal.registro
    }
  }

  const nuevo: RegistroPendienteLocal = {
    entrenamientoId,
    usuarioId,
    cuerpo,
    registroBase,
    actualizadoEn: opciones?.actualizadoEn ?? new Date().toISOString(),
    orden: existente ? existente.orden : maxOrden + 1,
    revision: (existente?.revision ?? 0) + 1,
    conflicto: opciones?.conflicto ?? false,
    oculta: false,
  }

  await storePendientes.put(nuevo)
  await tx.done
  notificarCambiosPendientes()
  return nuevo
}

/** Lista los cambios pendientes visibles del usuario en el orden en que se crearon. */
export async function leerRegistrosPendientes(usuarioId?: number): Promise<RegistroPendienteLocal[]> {
  const db = await abrirBase()
  if (db === null) {
    return []
  }

  const tx = db.transaction(['estado', 'registrosPendientes'], 'readonly')
  const meta = await tx.objectStore('estado').get(CLAVE_META)
  if (meta !== undefined && (meta.oculta || (usuarioId !== undefined && meta.usuarioId !== usuarioId))) {
    await tx.done
    return []
  }

  const pendientes = await tx.objectStore('registrosPendientes').getAll()
  await tx.done

  return pendientes
    .filter((p) => !p.oculta && (usuarioId === undefined || p.usuarioId === usuarioId))
    .sort((a, b) => a.orden - b.orden || a.entrenamientoId - b.entrenamientoId)
}

/** Lee un cambio pendiente visible de un entrenamiento. */
export async function leerRegistroPendiente(
  entrenamientoId: number,
  usuarioId?: number,
): Promise<RegistroPendienteLocal | null> {
  const db = await abrirBase()
  if (db === null) {
    return null
  }

  const tx = db.transaction(['estado', 'registrosPendientes'], 'readonly')
  const meta = await tx.objectStore('estado').get(CLAVE_META)
  if (meta !== undefined && (meta.oculta || (usuarioId !== undefined && meta.usuarioId !== usuarioId))) {
    await tx.done
    return null
  }

  const pendiente = await tx.objectStore('registrosPendientes').get(entrenamientoId)
  await tx.done

  if (pendiente === undefined || pendiente.oculta) {
    return null
  }
  if (usuarioId !== undefined && pendiente.usuarioId !== usuarioId) {
    return null
  }
  return pendiente
}

/** Elimina el cambio pendiente de un entrenamiento si existe y coincide el usuario. */
export async function eliminarRegistroPendiente(entrenamientoId: number, usuarioId?: number): Promise<void> {
  const db = await abrirBase()
  if (db === null) {
    return
  }

  let borrado = false
  const tx = db.transaction('registrosPendientes', 'readwrite')
  const store = tx.objectStore('registrosPendientes')
  const actual = await store.get(entrenamientoId)
  if (actual !== undefined && (usuarioId === undefined || actual.usuarioId === usuarioId)) {
    await store.delete(entrenamientoId)
    borrado = true
  }
  await tx.done
  if (borrado) {
    notificarCambiosPendientes()
  }
}

/**
 * Confirma que el servidor aceptó el cambio pendiente de `revision`:
 * - si la revisión coincide, elimina el pendiente;
 * - si hubo una edición más nueva mientras viajaba el PUT, conserva el pendiente con la versión actualizada;
 * - actualiza `registros` (y el estado en `entrenamientos`) o los depura si salieron de la ventana.
 */
export async function confirmarEnvioRegistroPendiente(
  usuarioId: number,
  entrenamientoId: number,
  revision: number,
  respuesta: RegistroResponse,
  fechaHoy = hoy(),
): Promise<boolean> {
  const db = await abrirBase()
  if (db === null) {
    return false
  }

  let eliminado = false
  let conservaPendiente = false
  let cambioPendientes = false

  const tx = db.transaction(['estado', 'entrenamientos', 'registros', 'registrosPendientes'], 'readwrite')
  const meta = await tx.objectStore('estado').get(CLAVE_META)
  const storePendientes = tx.objectStore('registrosPendientes')
  const actual = await storePendientes.get(entrenamientoId)

  if (actual !== undefined && actual.usuarioId === usuarioId) {
    if (actual.revision === revision) {
      await storePendientes.delete(entrenamientoId)
      eliminado = true
      cambioPendientes = true
    } else {
      await storePendientes.put({
        ...actual,
        cuerpo: { ...actual.cuerpo, version: respuesta.version },
        registroBase: respuesta,
        conflicto: false,
      })
      conservaPendiente = true
      cambioPendientes = true
    }
  }

  if (meta !== undefined && meta.usuarioId === usuarioId) {
    const storeRegistros = tx.objectStore('registros')
    const storeEntrenamientos = tx.objectStore('entrenamientos')
    const { desde, hasta } = ventanaOffline(fechaHoy)
    const mantener = disponibleEnVentana(respuesta, desde, hasta) || conservaPendiente

    if (mantener) {
      await storeRegistros.put({
        entrenamientoId: respuesta.entrenamientoId,
        usuarioId,
        fecha: respuesta.fecha,
        registro: respuesta,
      })
      const entLocal = await storeEntrenamientos.get(respuesta.entrenamientoId)
      if (entLocal !== undefined && entLocal.usuarioId === usuarioId) {
        await storeEntrenamientos.put({
          ...entLocal,
          entrenamiento: { ...entLocal.entrenamiento, estado: respuesta.estado },
        })
      }
    } else {
      await storeRegistros.delete(respuesta.entrenamientoId)
      await storeEntrenamientos.delete(respuesta.entrenamientoId)
    }
  }

  await tx.done
  if (cambioPendientes) {
    notificarCambiosPendientes()
  }
  return eliminado
}

/** Marca un cambio pendiente como en conflicto (409) sin borrarlo. */
export async function marcarConflictoRegistroPendiente(
  usuarioId: number,
  entrenamientoId: number,
  revision?: number,
): Promise<void> {
  const db = await abrirBase()
  if (db === null) {
    return
  }

  let cambio = false
  const tx = db.transaction('registrosPendientes', 'readwrite')
  const store = tx.objectStore('registrosPendientes')
  const actual = await store.get(entrenamientoId)
  if (
    actual !== undefined &&
    actual.usuarioId === usuarioId &&
    (revision === undefined || actual.revision === revision) &&
    !actual.conflicto
  ) {
    await store.put({ ...actual, conflicto: true })
    cambio = true
  }
  await tx.done
  if (cambio) {
    notificarCambiosPendientes()
  }
}

/**
 * Guarda los tiempos medidos por bloque en el cronómetro de modo cancha para un usuario y entrenamiento.
 * Conserva la marca `aplicados` solo en los bloques cuyo tiempo no cambió desde la última vez.
 */
export async function guardarTiemposCronometro(
  usuarioId: number,
  entrenamientoId: number,
  bloquesMs: Record<number, number>,
): Promise<void> {
  const db = await abrirBase()
  if (db === null) {
    return
  }

  const limpios: Record<number, number> = {}
  for (const [k, ms] of Object.entries(bloquesMs)) {
    const bloqueId = Number(k)
    if (Number.isInteger(bloqueId) && Number.isFinite(ms) && ms > 0) {
      limpios[bloqueId] = ms
    }
  }

  const tx = db.transaction(['estado', 'tiemposCronometro'], 'readwrite')
  const meta = await tx.objectStore('estado').get(CLAVE_META)
  if (meta !== undefined && meta.usuarioId !== usuarioId) {
    await tx.done
    return
  }

  const storeTiempos = tx.objectStore('tiemposCronometro')
  const existente = await storeTiempos.get(entrenamientoId)
  const entradas = Object.entries(limpios)
  if (entradas.length === 0) {
    if (existente !== undefined && existente.usuarioId === usuarioId) {
      await storeTiempos.delete(entrenamientoId)
    }
    await tx.done
    return
  }

  const aplicados: Record<number, true> = {}
  if (existente !== undefined && existente.usuarioId === usuarioId && existente.aplicados !== undefined) {
    for (const [k, ms] of entradas) {
      const bloqueId = Number(k)
      if (existente.aplicados[bloqueId] === true && existente.bloquesMs[bloqueId] === ms) {
        aplicados[bloqueId] = true
      }
    }
  }

  await storeTiempos.put({
    entrenamientoId,
    usuarioId,
    bloquesMs: limpios,
    aplicados,
    actualizadoEn: new Date().toISOString(),
    oculta: false,
  })
  await tx.done
}

/** Lee los tiempos visibles del cronómetro guardados para un entrenamiento y usuario. */
export async function leerTiemposCronometro(
  entrenamientoId: number,
  usuarioId?: number,
): Promise<TiemposCronometroLocal | null> {
  const db = await abrirBase()
  if (db === null) {
    return null
  }

  const tx = db.transaction(['estado', 'tiemposCronometro'], 'readonly')
  const meta = await tx.objectStore('estado').get(CLAVE_META)
  if (meta !== undefined && (meta.oculta || (usuarioId !== undefined && meta.usuarioId !== usuarioId))) {
    await tx.done
    return null
  }

  const item = await tx.objectStore('tiemposCronometro').get(entrenamientoId)
  await tx.done

  if (item === undefined || item.oculta) {
    return null
  }
  if (usuarioId !== undefined && item.usuarioId !== usuarioId) {
    return null
  }
  return item
}

/** Marca bloques cuyos tiempos del cronómetro ya se consideraron (aplicados o respetados) en el registro. */
export async function marcarTiemposCronometroAplicados(
  usuarioId: number,
  entrenamientoId: number,
  bloqueIds: number[],
): Promise<void> {
  if (bloqueIds.length === 0) {
    return
  }
  const db = await abrirBase()
  if (db === null) {
    return
  }

  const tx = db.transaction('tiemposCronometro', 'readwrite')
  const store = tx.objectStore('tiemposCronometro')
  const item = await store.get(entrenamientoId)
  if (item === undefined || item.usuarioId !== usuarioId) {
    await tx.done
    return
  }

  const aplicados: Record<number, true> = { ...(item.aplicados ?? {}) }
  for (const bloqueId of bloqueIds) {
    if (item.bloquesMs[bloqueId] !== undefined) {
      aplicados[bloqueId] = true
    }
  }
  await store.put({ ...item, aplicados })
  await tx.done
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
