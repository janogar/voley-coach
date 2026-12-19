import { pedir } from '../api/cliente'
import { ErrorApi } from '../api/errores'
import { obtenerToken } from '../api/sesion'
import { registrarGuardado, trasGuardar } from '../entrenamientos/guardadoPendiente'
import type { EntrenamientoCompleto, EntrenamientoResumen, RegistroResponse } from '../entrenamientos/tipos'
import { leerToken } from '../sesion/token'
import {
  confirmarEnvioRegistroPendiente,
  disponibleEnVentana,
  guardarCopiaLocal,
  leerRegistrosPendientes,
  marcarConflictoRegistroPendiente,
  type MetaCopiaLocal,
  ventanaOffline,
} from './copiaLocal'

export type EventoSyncRegistro =
  | { tipo: 'enviado'; entrenamientoId: number; revision: number; respuesta: RegistroResponse }
  | { tipo: 'conflicto'; entrenamientoId: number; revision: number }

export interface ResultadoEnvioPendientes {
  enviados: number
  conflictos: number
  detenidosPorError: boolean
}

let generacion = 0
let corridaEnCurso: { generacion: number; usuarioId: number; promesa: Promise<MetaCopiaLocal | null> } | null = null
let envioEnCurso: {
  generacion: number
  usuarioId: number
  promesa: Promise<ResultadoEnvioPendientes>
} | null = null

const listenersRegistro = new Set<(evento: EventoSyncRegistro) => void>()

export function suscribirSincronizacionRegistro(listener: (evento: EventoSyncRegistro) => void): () => void {
  listenersRegistro.add(listener)
  return () => {
    listenersRegistro.delete(listener)
  }
}

function notificarSyncRegistro(evento: EventoSyncRegistro): void {
  for (const listener of listenersRegistro) {
    listener(evento)
  }
}

function crearSigueVigente(usuarioId: number, generacionInicial: number): () => boolean {
  return () => {
    if (generacion !== generacionInicial) return false
    const token = obtenerToken()
    return token !== null && leerToken(token)?.id === usuarioId
  }
}

/**
 * Invalida cualquier sincronización en vuelo para que no vuelva a escribir en
 * IndexedDB después de cerrar sesión, vencer la sesión o cambiar de usuario.
 */
export function invalidarSincronizacion(): void {
  generacion++
  corridaEnCurso = null
  envioEnCurso = null
}

async function ejecutarEnvioPendientes(
  usuarioId: number,
  sigueVigente: () => boolean,
): Promise<ResultadoEnvioPendientes> {
  const resultado: ResultadoEnvioPendientes = { enviados: 0, conflictos: 0, detenidosPorError: false }

  await trasGuardar(async () => undefined)
  if (!sigueVigente()) {
    return resultado
  }

  const pendientes = await leerRegistrosPendientes(usuarioId)
  if (!sigueVigente()) {
    return resultado
  }

  for (const pendiente of pendientes) {
    if (!sigueVigente()) {
      return resultado
    }
    if (pendiente.conflicto) {
      continue
    }

    try {
      const promesaPut = pedir<RegistroResponse>(`/api/entrenamientos/${pendiente.entrenamientoId}/registro`, {
        metodo: 'PUT',
        cuerpo: pendiente.cuerpo,
      })
      registrarGuardado(promesaPut)
      const respuesta = await promesaPut
      if (!sigueVigente()) {
        return resultado
      }
      await confirmarEnvioRegistroPendiente(
        usuarioId,
        pendiente.entrenamientoId,
        pendiente.revision,
        respuesta,
      )
      resultado.enviados++
      notificarSyncRegistro({
        tipo: 'enviado',
        entrenamientoId: pendiente.entrenamientoId,
        revision: pendiente.revision,
        respuesta,
      })
    } catch (error) {
      if (!sigueVigente()) {
        return resultado
      }
      if (error instanceof ErrorApi && error.status === 409) {
        await marcarConflictoRegistroPendiente(usuarioId, pendiente.entrenamientoId, pendiente.revision)
        resultado.conflictos++
        notificarSyncRegistro({
          tipo: 'conflicto',
          entrenamientoId: pendiente.entrenamientoId,
          revision: pendiente.revision,
        })
        continue
      }
      resultado.detenidosPorError = true
      break
    }
  }

  return resultado
}

/**
 * Envía en orden los registros pendientes no conflictivos del usuario.
 * Evita corridas concurrentes para el mismo usuario.
 */
export function enviarRegistrosPendientes(usuarioId: number): Promise<ResultadoEnvioPendientes> {
  if (envioEnCurso !== null && envioEnCurso.generacion === generacion && envioEnCurso.usuarioId === usuarioId) {
    return envioEnCurso.promesa
  }

  const generacionInicial = generacion
  const sigueVigente = crearSigueVigente(usuarioId, generacionInicial)
  const promesa = ejecutarEnvioPendientes(usuarioId, sigueVigente).finally(() => {
    if (envioEnCurso?.promesa === promesa) {
      envioEnCurso = null
    }
  })

  envioEnCurso = { generacion: generacionInicial, usuarioId, promesa }
  return promesa
}

async function pedirOpcional<T>(ruta: string): Promise<T | null> {
  try {
    return await pedir<T>(ruta)
  } catch (error) {
    if (error instanceof ErrorApi && error.status === 404) {
      return null
    }
    throw error
  }
}

async function ejecutarDescarga(
  usuarioId: number,
  sigueVigente: () => boolean,
): Promise<MetaCopiaLocal | null> {
  try {
    if (!sigueVigente()) return null

    await enviarRegistrosPendientes(usuarioId)
    if (!sigueVigente()) return null

    const { desde, hasta } = ventanaOffline()
    const resumenes = await trasGuardar(() =>
      pedir<EntrenamientoResumen[]>(`/api/entrenamientos?desde=${desde}&hasta=${hasta}`),
    )
    if (!sigueVigente()) return null

    const pendientes = await leerRegistrosPendientes(usuarioId)
    if (!sigueVigente()) return null
    const idsPendientes = new Set(pendientes.map((p) => p.entrenamientoId))

    const idsADescargar = new Set<number>()
    for (const resumen of resumenes) {
      if (disponibleEnVentana(resumen, desde, hasta)) {
        idsADescargar.add(resumen.id)
      }
    }
    for (const idPendiente of idsPendientes) {
      idsADescargar.add(idPendiente)
    }

    const descargados = await Promise.all(
      [...idsADescargar].map(async (id) => {
        const [entrenamiento, registro] = await Promise.all([
          pedirOpcional<EntrenamientoCompleto>(`/api/entrenamientos/${id}`),
          pedirOpcional<RegistroResponse>(`/api/entrenamientos/${id}/registro`),
        ])
        return { entrenamiento, registro }
      }),
    )
    if (!sigueVigente()) return null

    const entrenamientos = descargados
      .map((item) => item.entrenamiento)
      .filter(
        (e): e is EntrenamientoCompleto =>
          e !== null && (disponibleEnVentana(e, desde, hasta) || idsPendientes.has(e.id)),
      )
    const registros = descargados
      .map((item) => item.registro)
      .filter(
        (r): r is RegistroResponse =>
          r !== null && (disponibleEnVentana(r, desde, hasta) || idsPendientes.has(r.entrenamientoId)),
      )

    const meta = await guardarCopiaLocal(usuarioId, entrenamientos, { desde, hasta, registros })
    return sigueVigente() ? meta : null
  } catch {
    return null
  }
}

/**
 * Envía los registros pendientes en orden y descarga en IndexedDB los entrenamientos y
 * registros planificados desde hoy hasta +14 días, los realizados de hoy y los que tengan
 * cambios pendientes. Evita corridas solapadas para el mismo usuario.
 */
export function sincronizarCopiaLocal(usuarioId: number): Promise<MetaCopiaLocal | null> {
  if (corridaEnCurso !== null && corridaEnCurso.generacion === generacion && corridaEnCurso.usuarioId === usuarioId) {
    return corridaEnCurso.promesa
  }

  const generacionInicial = generacion
  const sigueVigente = crearSigueVigente(usuarioId, generacionInicial)

  const promesa = ejecutarDescarga(usuarioId, sigueVigente).finally(() => {
    if (corridaEnCurso?.promesa === promesa) {
      corridaEnCurso = null
    }
  })

  corridaEnCurso = { generacion: generacionInicial, usuarioId, promesa }
  return promesa
}
