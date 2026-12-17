import { Alert, Button, Center, Container, Loader, Stack } from '@mantine/core'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Outlet, useNavigate } from 'react-router'

import { cerrarSesion, renovar } from '../api/cliente'
import { ErrorApi, detalleDe } from '../api/errores'
import { alTerminarSesion, borrarToken, guardarToken, obtenerToken } from '../api/sesion'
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

  useEffect(() => {
    // StrictMode monta dos veces: las dos llamadas esperan la misma promesa
    // de renovar(), así que sale un solo refresh.
    let vigente = true
    renovar().then(
      () => {
        if (vigente) setSesion(estadoDelToken())
      },
      (error: unknown) => {
        if (!vigente) return
        if (error instanceof ErrorApi && error.status === 401) {
          setSesion({ estado: 'sin-sesion' })
        } else {
          setSesion({ estado: 'sin-conexion', detalle: detalleDe(error) })
        }
      },
    )
    return () => {
      vigente = false
    }
  }, [intento])

  // Un refresh que falla en medio de la sesión la termina: el login muestra el aviso.
  useEffect(
    () =>
      alTerminarSesion(() => {
        setSesion((anterior) =>
          anterior.estado === 'con-sesion' ? { estado: 'sin-sesion', motivo: 'terminada' } : anterior,
        )
      }),
    [],
  )

  const entrar = useCallback((accessToken: string) => {
    guardarToken(accessToken)
    setSesion(estadoDelToken())
  }, [])

  const salir = useCallback(async () => {
    try {
      await cerrarSesion()
    } catch {
      // Si el logout falla, la web sale igual.
    }
    borrarToken()
    // Con motivo 'salio': el que entre después va a su inicio, no a la página del anterior.
    setSesion({ estado: 'sin-sesion', motivo: 'salio' })
    navigate('/login', { replace: true })
  }, [navigate])

  const valor = useMemo<Sesion>(() => ({ sesion, entrar, salir }), [sesion, entrar, salir])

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
      {sesion.estado === 'cargando' ? (
        <Center h="100vh">
          <Loader aria-label="Cargando" />
        </Center>
      ) : (
        <Outlet />
      )}
    </ContextoSesion>
  )
}
