import { Alert, Button, Container, Loader, Stack, Title } from '@mantine/core'
import { useCallback, useEffect, useState } from 'react'

import { pedir } from './api/cliente'
import { detalleDe } from './api/errores'

interface Yo {
  nombre: string
}

export function Inicio() {
  const [yo, setYo] = useState<Yo | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [intento, setIntento] = useState(0)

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
      </Stack>
    </Container>
  )
}
