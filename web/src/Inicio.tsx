import { Alert, Box, Button, Card, Container, Group, Loader, SimpleGrid, Stack, Text, Title } from '@mantine/core'
import { ArrowRight, BookOpen, Calendar, RotateCw, Users } from 'lucide-react'
import { useCallback, useEffect, useId, useState } from 'react'
import { Link } from 'react-router'

import { pedir } from './api/cliente'
import { detalleDe } from './api/errores'
import { ProximoEntrenamiento } from './entrenamientos/ProximoEntrenamiento'
import { UltimosRealizados } from './entrenamientos/UltimosRealizados'

interface Yo {
  nombre: string
}

const ACCESOS = [
  {
    ruta: '/calendario',
    titulo: 'Calendar',
    descripcion: 'Schedule practices across all your teams.',
    Icono: Calendar,
    barra: '#14b8a6',
    fondoIcono: 'rgba(20, 184, 166, 0.14)',
    colorIcono: '#0f766e',
  },
  {
    ruta: '/ejercicios',
    titulo: 'Library',
    descripcion: 'Draw, animate, and filter drills in seconds.',
    Icono: BookOpen,
    barra: '#2563eb',
    fondoIcono: 'rgba(37, 99, 235, 0.14)',
    colorIcono: '#2563eb',
  },
  {
    ruta: '/equipos',
    titulo: 'Teams',
    descripcion: 'Manage rosters, jersey numbers, and positions.',
    Icono: Users,
    barra: '#7c3aed',
    fondoIcono: 'rgba(124, 58, 237, 0.14)',
    colorIcono: '#7c3aed',
  },
]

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
        <Stack gap={6} align="flex-start">
          <Text className="vc-eyebrow">Coach workspace</Text>
          {error !== null ? (
            <Alert color="red" role="alert">
              {error}
            </Alert>
          ) : yo === null ? (
            <Loader aria-label="Loading" />
          ) : (
            <Title order={1} fz={{ base: 28, sm: 36 }}>
              Hi, {yo.nombre}
            </Title>
          )}
          {error !== null && (
            <Button leftSection={<RotateCw size={16} aria-hidden="true" />} onClick={reintentar}>
              Retry
            </Button>
          )}
        </Stack>

        <ProximoEntrenamiento />

        <UltimosRealizados />

        <Stack component="section" aria-labelledby={idAccesos} w="100%" gap="sm">
          <Title order={2} size="h3" id={idAccesos}>
            Quick links
          </Title>
          <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
            {ACCESOS.map(({ ruta, titulo, descripcion, Icono, barra, fondoIcono, colorIcono }) => (
              <Card
                key={ruta}
                component={Link}
                to={ruta}
                aria-label={titulo}
                withBorder
                p="lg"
                className="vc-card-interactiva"
                style={{ textDecoration: 'none', color: 'inherit', borderTop: `3px solid ${barra}` }}
              >
                <Stack gap="sm">
                  <Group justify="space-between" wrap="nowrap">
                    <Box
                      aria-hidden="true"
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 12,
                        backgroundColor: fondoIcono,
                        color: colorIcono,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Icono size={20} />
                    </Box>
                    <ArrowRight size={18} color="var(--mantine-color-dimmed)" aria-hidden="true" />
                  </Group>
                  <Stack gap={2}>
                    <Text fw={700} size="lg">
                      {titulo}
                    </Text>
                    <Text size="sm" c="dimmed">
                      {descripcion}
                    </Text>
                  </Stack>
                </Stack>
              </Card>
            ))}
          </SimpleGrid>
        </Stack>
      </Stack>
    </Container>
  )
}
