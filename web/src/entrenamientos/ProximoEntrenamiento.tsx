import {
  Alert,
  Anchor,
  Badge,
  Box,
  Button,
  Card,
  Group,
  Loader,
  SimpleGrid,
  Stack,
  Text,
  Title,
  UnstyledButton,
} from '@mantine/core'
import { Calendar, Clock, Play, RotateCw, Timer } from 'lucide-react'
import { useCallback, useEffect, useId, useState } from 'react'
import { Link } from 'react-router'

import { pedir } from '../api/cliente'
import { detalleDe } from '../api/errores'
import { MiniaturaCancha } from '../editor/MiniaturaCancha'
import { colorDeEquipo } from '../ui/colores'
import { fechaLarga, hoy, sumarDias } from './fechas'
import { trasGuardar } from './guardadoPendiente'
import type { Bloque, EntrenamientoCompleto, EntrenamientoResumen } from './tipos'

/** El tiempo total de todos los bloques, también los libres; null si ninguno tiene duración. */
function textoDuracion(bloques: Bloque[]): string | null {
  const duraciones = bloques.flatMap((b) => (b.duracionMinutos === null ? [] : [b.duracionMinutos]))
  if (duraciones.length === 0) return null
  const total = `Total time: ${duraciones.reduce((suma, d) => suma + d, 0)} min`
  const sinDuracion = bloques.length - duraciones.length
  if (sinDuracion === 0) return total
  return `${total} (${sinDuracion === 1 ? '1 block' : `${sinDuracion} blocks`} without duration)`
}

export function ProximoEntrenamiento() {
  const id = useId()
  const [proximos, setProximos] = useState<EntrenamientoResumen[] | null>(null)
  const [detalles, setDetalles] = useState<Record<number, Bloque[]>>({})
  const [error, setError] = useState<string | null>(null)
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    let vigente = true
    const desde = hoy()
    const hasta = sumarDias(desde, 365)
    trasGuardar(() =>
      pedir<EntrenamientoResumen[]>(`/api/entrenamientos?desde=${desde}&hasta=${hasta}`),
    ).then(
      (lista) => {
        if (!vigente) return
        const planificados = lista.filter((e) => e.estado === 'PLANIFICADO')
        const dia = planificados[0]?.fecha
        const delDia = planificados.filter((e) => e.fecha === dia)
        setProximos(delDia)
        setDetalles({})
        for (const e of delDia) {
          pedir<EntrenamientoCompleto>(`/api/entrenamientos/${e.id}`).then(
            (completo) => {
              if (!vigente) return
              setDetalles((actual) => ({ ...actual, [e.id]: completo.bloques }))
            },
            () => {
              // Si falla la carga del detalle, la tarjeta sigue mostrando los datos y accesos sin romper.
            },
          )
        }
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
    <Stack component="section" aria-labelledby={id} w="100%" gap="sm">
      <Title order={2} size="h3" id={id}>
        Next practice
      </Title>
      {error !== null ? (
        <>
          <Alert color="red" role="alert">
            {error}
          </Alert>
          <Button
            leftSection={<RotateCw size={16} aria-hidden="true" />}
            onClick={reintentar}
            style={{ alignSelf: 'flex-start' }}
          >
            Retry
          </Button>
        </>
      ) : proximos === null ? (
        <Loader aria-label="Loading practices" />
      ) : proximos.length === 0 ? (
        <Card withBorder padding="lg">
          <Stack gap="xs" align="flex-start">
            <Text c="dimmed">No planned practices yet.</Text>
            <Anchor component={Link} to="/calendario" fw={600}>
              Create one in the calendar
            </Anchor>
          </Stack>
        </Card>
      ) : (
        proximos.map((e) => {
          const bloques = detalles[e.id] ?? []
          const ejercicios = bloques.filter((b) => b.tipo === 'EJERCICIO')
          const duracion = textoDuracion(bloques)
          const acento = colorDeEquipo(e.equipoId)
          return (
            <Card
              key={e.id}
              withBorder
              padding="lg"
              w="100%"
              className="vc-card-interactiva"
              style={{ minWidth: 0, borderTop: '3px solid var(--mantine-primary-color-filled)' }}
            >
              <Stack gap="md">
                <Group justify="space-between" align="flex-start" gap="md" wrap="wrap">
                  <UnstyledButton
                    component={Link}
                    to={`/entrenamientos/${e.id}`}
                    style={{ flex: 1, minWidth: 0 }}
                  >
                    <Stack gap="xs">
                      <Group gap="xs" wrap="wrap">
                        <span className="vc-dot" style={{ backgroundColor: acento.hex }} aria-hidden="true" />
                        <Text fw={800} size="xl" style={{ overflowWrap: 'anywhere', letterSpacing: '-0.02em' }}>
                          {e.equipoNombre}
                        </Text>
                      </Group>
                      <Group gap="xs" wrap="wrap">
                        <Badge
                          variant="default"
                          size="md"
                          leftSection={<Calendar size={12} aria-hidden="true" />}
                        >
                          {fechaLarga(e.fecha)}
                        </Badge>
                        {e.hora !== null && (
                          <Badge
                            variant="default"
                            size="md"
                            leftSection={<Clock size={12} aria-hidden="true" />}
                          >
                            {e.hora}
                          </Badge>
                        )}
                        {duracion !== null && (
                          <Badge
                            variant="light"
                            color="teal"
                            size="md"
                            leftSection={<Timer size={12} aria-hidden="true" />}
                          >
                            {duracion}
                          </Badge>
                        )}
                      </Group>
                      {e.objetivo !== null && (
                        <Text size="sm" c="dimmed" style={{ overflowWrap: 'anywhere' }}>
                          {e.objetivo}
                        </Text>
                      )}
                    </Stack>
                  </UnstyledButton>
                  <Group gap="xs" wrap="wrap" align="center">
                    <Badge variant="light" color={acento.color} size="lg">
                      Planned
                    </Badge>
                    <Button
                      component={Link}
                      to={`/entrenamientos/${e.id}/cancha`}
                      variant="filled"
                      size="md"
                      leftSection={<Play size={16} aria-hidden="true" />}
                    >
                      Open Court Mode
                    </Button>
                  </Group>
                </Group>
                {ejercicios.length > 0 && (
                  <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="sm">
                    {ejercicios.map((b) => (
                      <Box key={b.id} className="vc-panel-suave" p="xs">
                        <Stack gap={6}>
                          <Box
                            style={{
                              borderRadius: 'var(--mantine-radius-sm)',
                              overflow: 'hidden',
                              border: '1px solid var(--mantine-color-default-border)',
                              lineHeight: 0,
                            }}
                          >
                            <MiniaturaCancha
                              dibujo={b.ejercicio?.dibujo ?? null}
                              etiqueta={`Court diagram for ${b.titulo}`}
                            />
                          </Box>
                          <Group justify="space-between" gap="xs" wrap="nowrap">
                            <Text size="sm" fw={600} style={{ overflowWrap: 'anywhere' }}>
                              {b.titulo}
                            </Text>
                            {b.duracionMinutos !== null && (
                              <Text size="xs" c="dimmed" fw={600} style={{ flexShrink: 0 }}>
                                {b.duracionMinutos} min
                              </Text>
                            )}
                          </Group>
                        </Stack>
                      </Box>
                    ))}
                  </SimpleGrid>
                )}
              </Stack>
            </Card>
          )
        })
      )}
    </Stack>
  )
}
