import { Alert, Button, Center, Container, Loader, Stack } from '@mantine/core'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Outlet, useNavigate } from 'react-router'

import { cerrarSesion, renovar } from '../api/cliente'
import { ErrorApi, detalleDe } from '../api/errores'
import { alTerminarSesion, borrarToken, guardarToken, obtenerToken } from '../api/sesion'
import {
  ContextoOffline,
  ESTADO_OFFLINE_INICIAL,
  type EstadoCopiaOffline,
  type ResumenRegistroConflicto,
} from '../offline/contexto'
import {
  borrarCopiaLocal,
  leerEstadoCopiaLocal,
  leerRegistrosPendientes,
  ocultarCopiaLocal,
  prepararUsuarioEnCopia,
  suscribirCambiosPendientes,
} from '../offline/copiaLocal'
import {
  completarLogoutPendiente,
  hayLogoutPendiente,
  limpiarLogoutPendiente,
  marcarLogoutPendiente,
} from '../offline/logoutPendiente'
import { invalidarSincronizacion, sincronizarCopiaLocal } from '../offline/sincronizar'
import { useAppGuardada } from '../offline/useAppGuardada'
import { ContextoSesion, type EstadoSesion, type Sesion } from './contexto'
import { leerToken } from './token'

/** El estado que corresponde al token en memoria. */
function estadoDelToken(): EstadoSesion {
  const token = obtenerToken()
  const usuario = token === null ? null : leerToken(token)
  if (usuario === null) {
    borrarToken()
    return { estado: 'sin-sesion' }
  }
  return { estado: 'con-sesion', usuario }
}

/**
 * Raíz de las rutas: guarda el estado de la sesión y la recupera con un
 * refresh al cargar la página, antes de mostrar nada.
 */
export function ProveedorSesion() {
  const navigate = useNavigate()
  const [sesion, setSesion] = useState<EstadoSesion>({ estado: 'cargando' })
  const [intento, setIntento] = useState(0)
  const appGuardada = useAppGuardada()
  const [copiaOffline, setCopiaOffline] = useState<{ usuarioId: number; estado: EstadoCopiaOffline } | null>(
    null,
  )
  const [resumenPendientes, setResumenPendientes] = useState<{
    usuarioId: number
    pendientes: number
    conflictos: number
    registrosEnConflicto: ResumenRegistroConflicto[]
  } | null>(null)

  useEffect(() => {
    // StrictMode monta dos veces: las dos llamadas esperan la misma promesa
    // de renovar() o completarLogoutPendiente(), así que sale un solo pedido.
    let vigente = true
    if (hayLogoutPendiente()) {
      void borrarCopiaLocal()
      void completarLogoutPendiente().then(() => {
        if (vigente) setSesion({ estado: 'sin-sesion', motivo: 'salio' })
      })
      return () => {
        vigente = false
      }
    }
    renovar().then(
      () => {
        if (vigente) setSesion(estadoDelToken())
      },
      (error: unknown) => {
        if (!vigente) return
        if (error instanceof ErrorApi && error.status === 401) {
          invalidarSincronizacion()
          void ocultarCopiaLocal()
          setSesion({ estado: 'sin-sesion' })
        } else if (error instanceof ErrorApi && error.status === 0 && !hayLogoutPendiente()) {
          void leerEstadoCopiaLocal().then((meta) => {
            if (!vigente) return
            if (meta !== null && !hayLogoutPendiente()) {
              setSesion({
                estado: 'modo-offline',
                usuarioId: meta.usuarioId,
                actualizadoEn: meta.actualizadoEn,
              })
            } else {
              setSesion({ estado: 'sin-conexion', detalle: detalleDe(error) })
            }
          })
        } else {
          setSesion({ estado: 'sin-conexion', detalle: detalleDe(error) })
        }
      },
    )
    return () => {
      vigente = false
    }
  }, [intento])

  // Un refresh que falla en medio de la sesión la termina: oculta la copia local y avisa en el login.
  useEffect(
    () =>
      alTerminarSesion(() => {
        invalidarSincronizacion()
        void ocultarCopiaLocal()
        setCopiaOffline(null)
        setResumenPendientes(null)
        setSesion((anterior) =>
          anterior.estado === 'con-sesion' ? { estado: 'sin-sesion', motivo: 'terminada' } : anterior,
        )
      }),
    [],
  )

  // Al recuperar la red, completa cualquier logout que haya quedado pendiente sin conexión.
  useEffect(() => {
    const alVolverLaRed = () => {
      if (hayLogoutPendiente()) {
        void completarLogoutPendiente()
      }
    }
    window.addEventListener('online', alVolverLaRed)
    return () => {
      window.removeEventListener('online', alVolverLaRed)
    }
  }, [])

  // Con sesión activa: prepara la copia del usuario (borra la de otro o muestra la propia oculta)
  // y mantiene los próximos 14 días sincronizados al abrir, volver a la app o recuperar la red.
  useEffect(() => {
    if (sesion.estado !== 'con-sesion') {
      return
    }
    const { id: usuarioId, debeCambiarPassword } = sesion.usuario
    let vigente = true

    if (debeCambiarPassword) {
      void prepararUsuarioEnCopia(usuarioId)
      return () => {
        vigente = false
      }
    }

    const dispararSincronizacion = () => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        return
      }
      void sincronizarCopiaLocal(usuarioId).then((meta) => {
        if (!vigente || meta === null) return
        setCopiaOffline({
          usuarioId,
          estado: {
            listo: true,
            sincronizando: false,
            actualizadoEn: meta.actualizadoEn,
            pendientes: 0,
            conflictos: 0,
            registrosEnConflicto: [],
          },
        })
      })
    }

    void prepararUsuarioEnCopia(usuarioId).then((metaExistente) => {
      if (!vigente) return
      if (metaExistente !== null) {
        setCopiaOffline({
          usuarioId,
          estado: {
            listo: true,
            sincronizando: false,
            actualizadoEn: metaExistente.actualizadoEn,
            pendientes: 0,
            conflictos: 0,
            registrosEnConflicto: [],
          },
        })
      }
      dispararSincronizacion()
    })

    const alCambiarVisibilidad = () => {
      if (document.visibilityState === 'visible') {
        dispararSincronizacion()
      }
    }

    document.addEventListener('visibilitychange', alCambiarVisibilidad)
    window.addEventListener('focus', dispararSincronizacion)
    window.addEventListener('online', dispararSincronizacion)

    return () => {
      vigente = false
      document.removeEventListener('visibilitychange', alCambiarVisibilidad)
      window.removeEventListener('focus', dispararSincronizacion)
      window.removeEventListener('online', dispararSincronizacion)
    }
  }, [sesion])

  // Mantiene actualizados los conteos de registros pendientes y conflictos para el usuario visible.
  useEffect(() => {
    const usuarioId =
      sesion.estado === 'con-sesion' && !sesion.usuario.debeCambiarPassword
        ? sesion.usuario.id
        : sesion.estado === 'modo-offline'
          ? sesion.usuarioId
          : null
    if (usuarioId === null) {
      return
    }
    let vigente = true
    const actualizar = () => {
      void leerRegistrosPendientes(usuarioId).then((lista) => {
        if (!vigente) return
        const enConflicto = lista.filter((p) => p.conflicto)
        setResumenPendientes({
          usuarioId,
          pendientes: lista.length,
          conflictos: enConflicto.length,
          registrosEnConflicto: enConflicto.map((p) => ({
            entrenamientoId: p.entrenamientoId,
            equipoNombre: p.registroBase?.equipoNombre ?? null,
            fecha: p.registroBase?.fecha ?? null,
          })),
        })
      })
    }
    actualizar()
    const desuscribir = suscribirCambiosPendientes(actualizar)
    return () => {
      vigente = false
      desuscribir()
    }
  }, [sesion])

  const entrar = useCallback((accessToken: string) => {
    limpiarLogoutPendiente()
    invalidarSincronizacion()
    guardarToken(accessToken)
    setSesion(estadoDelToken())
  }, [])

  const salir = useCallback(async () => {
    invalidarSincronizacion()
    setCopiaOffline(null)
    setResumenPendientes(null)
    marcarLogoutPendiente()
    await borrarCopiaLocal()
    try {
      await cerrarSesion()
      limpiarLogoutPendiente()
    } catch {
      // Si el logout falla (red, tiempo límite o 5xx), queda pendiente para completarlo al reconectar.
    }
    borrarToken()
    // Con motivo 'salio': el que entre después va a su inicio, no a la página del anterior.
    setSesion({ estado: 'sin-sesion', motivo: 'salio' })
    navigate('/login', { replace: true })
  }, [navigate])

  const reintentarConexion = useCallback(async (): Promise<string | null> => {
    if (hayLogoutPendiente()) {
      await borrarCopiaLocal()
      await completarLogoutPendiente()
      setSesion({ estado: 'sin-sesion', motivo: 'salio' })
      return null
    }
    try {
      await renovar()
      if (hayLogoutPendiente()) {
        return null
      }
      setSesion((anterior) => (anterior.estado === 'modo-offline' ? estadoDelToken() : anterior))
      return null
    } catch (error: unknown) {
      if (hayLogoutPendiente()) {
        return null
      }
      if (error instanceof ErrorApi && error.status === 401) {
        invalidarSincronizacion()
        await ocultarCopiaLocal()
        setSesion((anterior) =>
          anterior.estado === 'modo-offline' ? { estado: 'sin-sesion', motivo: 'terminada' } : anterior,
        )
        return null
      }
      return detalleDe(error)
    }
  }, [])

  // En modo sin conexión, al recuperar la red intenta renovar automáticamente la sesión.
  useEffect(() => {
    if (sesion.estado !== 'modo-offline') {
      return
    }
    const alVolverLaRed = () => {
      void reintentarConexion()
    }
    window.addEventListener('online', alVolverLaRed)
    return () => {
      window.removeEventListener('online', alVolverLaRed)
    }
  }, [sesion.estado, reintentarConexion])

  const valor = useMemo<Sesion>(
    () => ({ sesion, entrar, salir, reintentarConexion }),
    [sesion, entrar, salir, reintentarConexion],
  )
  const valorOffline = useMemo<EstadoCopiaOffline>(() => {
    if (sesion.estado === 'modo-offline') {
      const conteos =
        resumenPendientes?.usuarioId === sesion.usuarioId
          ? resumenPendientes
          : { pendientes: 0, conflictos: 0, registrosEnConflicto: [] }
      return {
        listo: false,
        sincronizando: false,
        actualizadoEn: sesion.actualizadoEn,
        pendientes: conteos.pendientes,
        conflictos: conteos.conflictos,
        registrosEnConflicto: conteos.registrosEnConflicto,
      }
    }
    if (sesion.estado !== 'con-sesion' || sesion.usuario.debeCambiarPassword) {
      return ESTADO_OFFLINE_INICIAL
    }
    const base = copiaOffline?.usuarioId === sesion.usuario.id ? copiaOffline.estado : ESTADO_OFFLINE_INICIAL
    const conteos =
      resumenPendientes?.usuarioId === sesion.usuario.id
        ? resumenPendientes
        : { pendientes: 0, conflictos: 0, registrosEnConflicto: [] }
    return {
      ...base,
      // Con los entrenamientos descargados no alcanza: la app también tiene que poder abrir sin red.
      listo: base.listo && appGuardada,
      pendientes: conteos.pendientes,
      conflictos: conteos.conflictos,
      registrosEnConflicto: conteos.registrosEnConflicto,
    }
  }, [sesion, copiaOffline, resumenPendientes, appGuardada])

  if (sesion.estado === 'sin-conexion') {
    return (
      <Container size="xs" py="xl">
        <Stack>
          <Alert color="red" role="alert">
            {sesion.detalle}
          </Alert>
          <Button
            onClick={() => {
              setSesion({ estado: 'cargando' })
              setIntento((n) => n + 1)
            }}
          >
            Reintentar
          </Button>
        </Stack>
      </Container>
    )
  }

  return (
    <ContextoSesion value={valor}>
      <ContextoOffline value={valorOffline}>
        {sesion.estado === 'cargando' ? (
          <Center h="100vh">
            <Loader aria-label="Cargando" />
          </Center>
        ) : (
          <Outlet />
        )}
      </ContextoOffline>
    </ContextoSesion>
  )
}
