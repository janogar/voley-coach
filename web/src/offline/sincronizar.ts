import { pedir } from '../api/cliente'
import { ErrorApi } from '../api/errores'
import { obtenerToken } from '../api/sesion'
import { trasGuardar } from '../entrenamientos/guardadoPendiente'
import type { EntrenamientoCompleto, EntrenamientoResumen } from '../entrenamientos/tipos'
import { leerToken } from '../sesion/token'
import { guardarCopiaLocal, type MetaCopiaLocal, ventanaOffline } from './copiaLocal'

let generacion = 0
let corridaEnCurso: { generacion: number; usuarioId: number; promesa: Promise<MetaCopiaLocal | null> } | null = null

/**
 * Invalida cualquier sincronización en vuelo para que no vuelva a escribir en
 * IndexedDB después de cerrar sesión, vencer la sesión o cambiar de usuario.
 */
export function invalidarSincronizacion(): void {
  generacion++
  corridaEnCurso = null
}

async function ejecutarDescarga(
  usuarioId: number,
  sigueVigente: () => boolean,
): Promise<MetaCopiaLocal | null> {
  try {
    if (!sigueVigente()) return null

    const { desde, hasta } = ventanaOffline()
    const resumenes = await trasGuardar(() =>
      pedir<EntrenamientoResumen[]>(`/api/entrenamientos?desde=${desde}&hasta=${hasta}`),
    )
    if (!sigueVigente()) return null

    const planificados = resumenes.filter(
      (e) => e.estado === 'PLANIFICADO' && e.fecha >= desde && e.fecha <= hasta,
    )
    const detalles = await Promise.all(
      planificados.map(async (resumen) => {
        try {
          return await pedir<EntrenamientoCompleto>(`/api/entrenamientos/${resumen.id}`)
        } catch (error) {
          if (error instanceof ErrorApi && error.status === 404) {
            return null
          }
          throw error
        }
      }),
    )
    if (!sigueVigente()) return null

    const entrenamientos = detalles.filter(
      (e): e is EntrenamientoCompleto => e !== null && e.estado === 'PLANIFICADO',
    )
    const meta = await guardarCopiaLocal(usuarioId, entrenamientos, { desde, hasta })
    return sigueVigente() ? meta : null
  } catch {
    return null
  }
}

/**
 * Descarga en IndexedDB los entrenamientos planificados desde hoy hasta +14 días
 * de todos los equipos del usuario. Evita corridas solapadas para el mismo usuario.
 */
export function sincronizarCopiaLocal(usuarioId: number): Promise<MetaCopiaLocal | null> {
  if (corridaEnCurso !== null && corridaEnCurso.generacion === generacion && corridaEnCurso.usuarioId === usuarioId) {
    return corridaEnCurso.promesa
  }

  const generacionInicial = generacion
  const sigueVigente = () => {
    if (generacion !== generacionInicial) return false
    const token = obtenerToken()
    return token !== null && leerToken(token)?.id === usuarioId
  }

  const promesa = ejecutarDescarga(usuarioId, sigueVigente).finally(() => {
    if (corridaEnCurso?.promesa === promesa) {
      corridaEnCurso = null
    }
  })

  corridaEnCurso = { generacion: generacionInicial, usuarioId, promesa }
  return promesa
}
