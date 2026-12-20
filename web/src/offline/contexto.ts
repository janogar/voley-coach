import { createContext, useContext } from 'react'

export interface ResumenRegistroConflicto {
  entrenamientoId: number
  equipoNombre: string | null
  fecha: string | null
}

export interface EstadoCopiaOffline {
  /** true cuando el usuario actual tiene su copia local y la app puede abrir sin red (service worker activo). */
  listo: boolean
  /** true mientras hay una descarga en curso. */
  sincronizando: boolean
  /** ISO timestamp de la última sincronización exitosa. */
  actualizadoEn: string | null
  /** Cantidad de registros con cambios pendientes de envío. */
  pendientes: number
  /** Cantidad de registros pendientes marcados en conflicto (409). */
  conflictos: number
  /** Registros pendientes actualmente en conflicto para enlazarlos desde el marco. */
  registrosEnConflicto: ResumenRegistroConflicto[]
}

export const ESTADO_OFFLINE_INICIAL: EstadoCopiaOffline = {
  listo: false,
  sincronizando: false,
  actualizadoEn: null,
  pendientes: 0,
  conflictos: 0,
  registrosEnConflicto: [],
}

export const ContextoOffline = createContext<EstadoCopiaOffline>(ESTADO_OFFLINE_INICIAL)

export function useEstadoOffline(): EstadoCopiaOffline {
  return useContext(ContextoOffline)
}
