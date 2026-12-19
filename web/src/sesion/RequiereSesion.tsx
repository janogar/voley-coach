import { Navigate, Outlet, useLocation } from 'react-router'

import { VistaOffline } from '../offline/VistaOffline'
import { useSesion } from './contexto'

export const RUTA_CAMBIAR_PASSWORD = '/cambiar-password'
const RUTA_CANCHA = /^\/entrenamientos\/\d+\/cancha$/
const RUTA_REGISTRO = /^\/entrenamientos\/\d+\/registro$/

/** Lo que el login recibe en el state de la navegación. */
export interface DesdeRuta {
  desde?: string
}

/**
 * Guardia de las rutas con sesión:
 * - en modo sin conexión, solo permite la lista descargada en /, el modo cancha y el registro;
 * - sin sesión, va al login recordando la ruta pedida, salvo tras "Cerrar sesión";
 * - con debeCambiarPassword, toda ruta lleva a /cambiar-password.
 */
export function RequiereSesion() {
  const { sesion } = useSesion()
  const location = useLocation()

  if (sesion.estado === 'modo-offline') {
    if (RUTA_CANCHA.test(location.pathname) || RUTA_REGISTRO.test(location.pathname)) {
      return <Outlet />
    }
    if (location.pathname !== '/') {
      return <Navigate to="/" replace />
    }
    return <VistaOffline />
  }

  if (sesion.estado !== 'con-sesion') {
    const state: DesdeRuta | undefined =
      sesion.estado === 'sin-sesion' && sesion.motivo === 'salio'
        ? undefined
        : { desde: location.pathname + location.search }
    return <Navigate to="/login" replace state={state} />
  }
  if (sesion.usuario.debeCambiarPassword && location.pathname !== RUTA_CAMBIAR_PASSWORD) {
    return <Navigate to={RUTA_CAMBIAR_PASSWORD} replace />
  }
  return <Outlet />
}
