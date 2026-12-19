import { createContext, useContext } from 'react'

export interface EstadoCopiaOffline {
  /** true cuando hay una copia local sincronizada para el usuario actual. */
  listo: boolean
  /** true mientras hay una descarga en curso. */
  sincronizando: boolean
  /** ISO timestamp de la última sincronización exitosa. */
  actualizadoEn: string | null
}

export const ESTADO_OFFLINE_INICIAL: EstadoCopiaOffline = {
  listo: false,
  sincronizando: false,
  actualizadoEn: null,
}

export const ContextoOffline = createContext<EstadoCopiaOffline>(ESTADO_OFFLINE_INICIAL)

export function useEstadoOffline(): EstadoCopiaOffline {
  return useContext(ContextoOffline)
}
