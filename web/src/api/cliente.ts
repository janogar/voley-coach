import {
  type ErrorApi,
  errorDeCuerpoInvalido,
  errorDeRed,
  errorDeRespuesta,
  errorDeTiempoAgotado,
} from './errores'
import { borrarToken, guardarToken, obtenerToken, terminarSesion } from './sesion'

// Reglas del cliente:
// - agrega el access token como Bearer;
// - corta los pedidos que superan TIMEOUT_PEDIDO_MS;
// - ante un 401 fuera de /api/auth/, hace un solo refresh compartido por todos
//   los pedidos en curso y repite cada pedido una vez;
// - toda respuesta que no es 2xx se lanza como ErrorApi.

/** Lo que devuelven el login, el refresh y el cambio de contraseña. */
export interface RespuestaSesion {
  accessToken: string
}

interface Opciones {
  metodo?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  cuerpo?: unknown
}

export const TIMEOUT_PEDIDO_MS = 15_000

const RUTAS_DE_AUTH = '/api/auth/'

let refreshEnCurso: Promise<void> | null = null

async function enviar(ruta: string, opciones: Opciones, token: string | null): Promise<Response> {
  const headers: Record<string, string> = {}
  if (opciones.cuerpo !== undefined) {
    headers['Content-Type'] = 'application/json'
  }
  if (token !== null) {
    headers.Authorization = `Bearer ${token}`
  }
  const controlador = new AbortController()
  const temporizador = setTimeout(() => controlador.abort(), TIMEOUT_PEDIDO_MS)
  try {
    return await fetch(ruta, {
      method: opciones.metodo ?? 'GET',
      headers,
      body: opciones.cuerpo === undefined ? undefined : JSON.stringify(opciones.cuerpo),
      signal: controlador.signal,
    })
  } catch {
    throw controlador.signal.aborted ? errorDeTiempoAgotado() : errorDeRed()
  } finally {
    clearTimeout(temporizador)
  }
}

async function leer<T>(respuesta: Response): Promise<T> {
  if (respuesta.status === 204) {
    return undefined as T
  }
  try {
    return (await respuesta.json()) as T
  } catch {
    throw errorDeCuerpoInvalido(respuesta)
  }
}

async function hacerRefresh(): Promise<void> {
  const respuesta = await enviar('/api/auth/refresh', { metodo: 'POST' }, null)
  if (!respuesta.ok) {
    // Solo un 401 corta la sesión: con un fallo de red o un 5xx se conserva el token.
    if (respuesta.status === 401) {
      terminarSesion()
    }
    throw await errorDeRespuesta(respuesta)
  }
  const { accessToken } = await leer<RespuestaSesion>(respuesta)
  guardarToken(accessToken)
}

// Los 401 simultáneos comparten una sola renovación. La usa también la
// recuperación de la sesión al cargar la página, porque StrictMode monta dos veces.
export function renovar(): Promise<void> {
  refreshEnCurso ??= hacerRefresh().finally(() => {
    refreshEnCurso = null
  })
  return refreshEnCurso
}

/**
 * Hace un pedido a la API y devuelve el cuerpo de la respuesta (undefined si es 204).
 * Si la respuesta no es 2xx, lanza un ErrorApi.
 */
export async function pedir<T>(ruta: string, opciones: Opciones = {}): Promise<T> {
  // Las rutas /api/auth/ nunca llevan Authorization ni disparan una renovación:
  // la API responde 401 a un Bearer vencido incluso en rutas públicas, y un
  // logout con el token vencido no cerraría la sesión.
  if (ruta.startsWith(RUTAS_DE_AUTH)) {
    const respuesta = await enviar(ruta, opciones, null)
    if (!respuesta.ok) {
      throw await errorDeRespuesta(respuesta)
    }
    return leer<T>(respuesta)
  }

  const tokenUsado = obtenerToken()
  let respuesta = await enviar(ruta, opciones, tokenUsado)
  if (respuesta.status === 401 && tokenUsado !== null) {
    const error401: ErrorApi = await errorDeRespuesta(respuesta)
    // Si el token ya es otro, otro pedido lo renovó: no se renueva de nuevo.
    if (obtenerToken() === tokenUsado) {
      await renovar()
    }
    const tokenActual = obtenerToken()
    // Sin token, la sesión terminó o se cerró: no se repite.
    if (tokenActual === null) {
      throw error401
    }
    respuesta = await enviar(ruta, opciones, tokenActual)
  }
  if (!respuesta.ok) {
    throw await errorDeRespuesta(respuesta)
  }
  return leer<T>(respuesta)
}

/** Cierra la sesión en la API y borra el token. */
export async function cerrarSesion(): Promise<void> {
  // Una renovación que terminara después del logout dejaría una cookie nueva.
  try {
    await refreshEnCurso
  } catch {
    // Su error no impide salir.
  }
  borrarToken()
  await pedir('/api/auth/logout', { metodo: 'POST' })
}
