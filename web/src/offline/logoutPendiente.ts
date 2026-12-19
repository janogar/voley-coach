import { cerrarSesion } from '../api/cliente'

// Nunca se guardan tokens en localStorage: solo una marca booleana para completar
// el POST /api/auth/logout al volver la conexión o recargar con red.
export const CLAVE_LOGOUT_PENDIENTE = 'voley_coach_logout_pendiente'

let pendienteEnMemoria = false
let enCurso: Promise<boolean> | null = null

export function marcarLogoutPendiente(): void {
  pendienteEnMemoria = true
  try {
    localStorage.setItem(CLAVE_LOGOUT_PENDIENTE, '1')
  } catch {
    // Si localStorage no está disponible, queda marcado en memoria.
  }
}

export function limpiarLogoutPendiente(): void {
  pendienteEnMemoria = false
  try {
    localStorage.removeItem(CLAVE_LOGOUT_PENDIENTE)
  } catch {
    // Ignora fallos de almacenamiento al limpiar.
  }
}

export function hayLogoutPendiente(): boolean {
  try {
    return localStorage.getItem(CLAVE_LOGOUT_PENDIENTE) === '1'
  } catch {
    return pendienteEnMemoria
  }
}

/**
 * Intenta completar en el servidor el cierre de sesión pendiente.
 * Deduplica llamadas concurrentes y devuelve true si quedó resuelto.
 */
export function completarLogoutPendiente(): Promise<boolean> {
  if (!hayLogoutPendiente()) {
    return Promise.resolve(true)
  }
  if (enCurso !== null) {
    return enCurso
  }
  enCurso = cerrarSesion()
    .then(
      () => {
        limpiarLogoutPendiente()
        return true
      },
      () => false,
    )
    .finally(() => {
      enCurso = null
    })
  return enCurso
}
