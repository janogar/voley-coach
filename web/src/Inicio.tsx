import { Alert, Button, Container, Group, Loader, Stack, Title } from '@mantine/core'
import { useCallback, useEffect, useId, useState } from 'react'
import { Link } from 'react-router'

import { pedir } from './api/cliente'
import { detalleDe } from './api/errores'
import { ProximoEntrenamiento } from './entrenamientos/ProximoEntrenamiento'
import { UltimosRealizados } from './entrenamientos/UltimosRealizados'

interface Yo {
  nombre: string
}

export function Inicio() {
  const idAccesos = useId()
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
        <ProximoEntrenamiento />
        <UltimosRealizados />
        <Stack component="section" aria-labelledby={idAccesos} w="100%">
          <Title order={2} size="h3" id={idAccesos}>
            Accesos rápidos
          </Title>
          <Group>
            <Button component={Link} to="/calendario" variant="default">
              Calendario
            </Button>
            <Button component={Link} to="/ejercicios" variant="default">
              Biblioteca
            </Button>
            <Button component={Link} to="/equipos" variant="default">
              Equipos
            </Button>
          </Group>
        </Stack>
      </Stack>
    </Container>
  )
}
