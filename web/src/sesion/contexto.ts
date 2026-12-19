import { createContext, useContext } from 'react'

import type { UsuarioDelToken } from './token'

export type EstadoSesion =
  | { estado: 'cargando' }
  // No se pudo recuperar la sesión (sin red o error del servidor): no es un logout.
  | { estado: 'sin-conexion'; detalle: string }
  // terminada: la sesión se cortó (falló un refresh) y el login muestra el aviso.
  // salio: el usuario tocó "Cerrar sesión"; el login no vuelve a la página que tenía abierta.
  | { estado: 'sin-sesion'; motivo?: 'terminada' | 'salio' }
  // Sin red al entrar, pero hay una copia local visible en el dispositivo (decisión 50).
  | { estado: 'modo-offline'; usuarioId: number; actualizadoEn: string }
  | { estado: 'con-sesion'; usuario: UsuarioDelToken }

export interface Sesion {
  sesion: EstadoSesion
  /** Guarda el access token de un login o de un cambio de contraseña. */
  entrar: (accessToken: string) => void
  /** Logout en la API y borra el token, aunque la API falle. */
  salir: () => Promise<void>
  /** Reintenta recuperar la sesión con el servidor desde modo sin conexión. Devuelve el detalle del error si sigue sin red, o null si reconectó o cerró sesión. */
  reintentarConexion: () => Promise<string | null>
}

export const ContextoSesion = createContext<Sesion | null>(null)

export function useSesion(): Sesion {
  const sesion = useContext(ContextoSesion)
  if (sesion === null) {
    throw new Error('useSesion necesita un ProveedorSesion')
  }
  return sesion
}
