import { Alert, Button, Container, Group, Loader, Stack, Title } from '@mantine/core'
import { BookOpen, Calendar, RotateCw, Users } from 'lucide-react'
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
    <Container size="lg" py="md">
      <Stack gap="xl">
        <Stack gap="xs" align="flex-start">
          {error !== null ? (
            <Alert color="red" role="alert">
              {error}
            </Alert>
          ) : yo === null ? (
            <Loader aria-label="Cargando" />
          ) : (
            <Title order={1}>Hola, {yo.nombre}</Title>
          )}
          {error !== null && (
            <Button leftSection={<RotateCw size={16} aria-hidden="true" />} onClick={reintentar}>
              Reintentar
            </Button>
          )}
        </Stack>
        <ProximoEntrenamiento />
        <UltimosRealizados />
        <Stack component="section" aria-labelledby={idAccesos} w="100%">
          <Title order={2} size="h3" id={idAccesos}>
            Accesos rápidos
          </Title>
          <Group>
            <Button
              component={Link}
              to="/calendario"
              variant="default"
              leftSection={<Calendar size={16} aria-hidden="true" />}
            >
              Calendario
            </Button>
            <Button
              component={Link}
              to="/ejercicios"
              variant="default"
              leftSection={<BookOpen size={16} aria-hidden="true" />}
            >
              Biblioteca
            </Button>
            <Button
              component={Link}
              to="/equipos"
              variant="default"
              leftSection={<Users size={16} aria-hidden="true" />}
            >
              Equipos
            </Button>
          </Group>
        </Stack>
      </Stack>
    </Container>
  )
}
