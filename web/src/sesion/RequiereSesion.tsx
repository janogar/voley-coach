import { Navigate, Outlet, useLocation } from 'react-router'

import { useSesion } from './contexto'

export const RUTA_CAMBIAR_PASSWORD = '/cambiar-password'

/** Lo que el login recibe en el state de la navegación. */
export interface DesdeRuta {
  desde?: string
}

/**
 * Guardia de las rutas con sesión:
 * - sin sesión, va al login recordando la ruta pedida, salvo tras "Cerrar sesión";
 * - con debeCambiarPassword, toda ruta lleva a /cambiar-password.
 */
export function RequiereSesion() {
  const { sesion } = useSesion()
  const location = useLocation()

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
