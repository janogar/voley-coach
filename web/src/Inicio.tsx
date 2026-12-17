import { Alert, Button, Container, Group, Loader, Stack, Title } from '@mantine/core'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'

import { pedir } from './api/cliente'
import { detalleDe } from './api/errores'
import { useSesion } from './sesion/contexto'

interface Yo {
  nombre: string
}

export function Inicio() {
  const { salir } = useSesion()
  const [yo, setYo] = useState<Yo | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [intento, setIntento] = useState(0)
  const [saliendo, setSaliendo] = useState(false)

  useEffect(() => {
    let vigente = true
    pedir<Yo>('/api/yo').then(
      (datos) => {
        if (vigente) setYo(datos)
      },
      (e: unknown) => {
        if (vigente) setError(detalleDe(e))
      },
    )
    return () => {
      vigente = false
    }
  }, [intento])

  const reintentar = useCallback(() => {
    setError(null)
    setIntento((n) => n + 1)
  }, [])

  async function cerrar() {
    setSaliendo(true)
    await salir()
  }

  return (
    <Container size="sm" py="xl">
      <Stack align="flex-start">
        {error !== null ? (
          <Alert color="red" role="alert">
            {error}
          </Alert>
        ) : yo === null ? (
          <Loader aria-label="Cargando" />
        ) : (
          <Title order={1}>Hola, {yo.nombre}</Title>
        )}
        {error !== null && <Button onClick={reintentar}>Reintentar</Button>}
        <Group>
          <Button component={Link} to="/cambiar-password" variant="default">
            Cambiar contraseña
          </Button>
          <Button variant="default" loading={saliendo} onClick={cerrar}>
            Cerrar sesión
          </Button>
        </Group>
      </Stack>
    </Container>
  )
}
