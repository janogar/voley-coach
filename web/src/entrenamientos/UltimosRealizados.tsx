import { Alert, Badge, Button, Card, Group, Loader, Stack, Text, Title, UnstyledButton } from '@mantine/core'
import { Check, RotateCw } from 'lucide-react'
import { useCallback, useEffect, useId, useState } from 'react'
import { Link } from 'react-router'

import { pedir } from '../api/cliente'
import { detalleDe } from '../api/errores'
import { colorDeEquipo } from '../ui/colores'
import { fechaLarga, hoy, sumarDias } from './fechas'
import { trasGuardar } from './guardadoPendiente'
import type { EntrenamientoResumen } from './tipos'

const LIMITE = 5

function masRecientePrimero(a: EntrenamientoResumen, b: EntrenamientoResumen): number {
  if (a.fecha !== b.fecha) {
    return a.fecha < b.fecha ? 1 : -1
  }
  const horaA = a.hora ?? ''
  const horaB = b.hora ?? ''
  if (horaA !== horaB) {
    return horaA < horaB ? 1 : -1
  }
  return b.id - a.id
}

export function UltimosRealizados() {
  const id = useId()
  const [realizados, setRealizados] = useState<EntrenamientoResumen[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    let vigente = true
    const hasta = hoy()
    const desde = sumarDias(hasta, -365)
    trasGuardar(() =>
      pedir<EntrenamientoResumen[]>(`/api/entrenamientos?desde=${desde}&hasta=${hasta}`),
    ).then(
      (lista) => {
        if (!vigente) return
        setRealizados(
          lista
            .filter((e) => e.estado === 'REALIZADO')
            .sort(masRecientePrimero)
            .slice(0, LIMITE),
        )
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
        Recent completed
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
      ) : realizados === null ? (
        <Loader aria-label="Loading recent completed practices" />
      ) : realizados.length === 0 ? (
        <Card withBorder padding="lg">
          <Text c="dimmed">No completed practices yet.</Text>
        </Card>
      ) : (
        <Stack gap="xs">
          {realizados.map((e) => {
            const acento = colorDeEquipo(e.equipoId)
            return (
              <Card
                key={e.id}
                withBorder
                w="100%"
                p="md"
                className="vc-card-interactiva"
                style={{ minWidth: 0, borderLeft: `4px solid ${acento.hex}` }}
              >
                <Group justify="space-between" align="flex-start" gap="sm" wrap="wrap">
                  <UnstyledButton
                    component={Link}
                    to={`/entrenamientos/${e.id}/registro`}
                    style={{ flex: 1, minWidth: 0 }}
                  >
                    <Stack gap={2} style={{ minWidth: 0 }}>
                      <Text fw={700} style={{ overflowWrap: 'anywhere' }}>
                        {e.equipoNombre}
                      </Text>
                      <Text size="sm" c="dimmed">
                        {fechaLarga(e.fecha)}
                      </Text>
                      {e.objetivo !== null && (
                        <Text size="sm" c="dimmed" style={{ overflowWrap: 'anywhere' }}>
                          {e.objetivo}
                        </Text>
                      )}
                    </Stack>
                  </UnstyledButton>
                  <Badge
                    color="green"
                    variant="light"
                    leftSection={<Check size={12} aria-hidden="true" />}
                  >
                    Completed
                  </Badge>
                </Group>
              </Card>
            )
          })}
        </Stack>
      )}
    </Stack>
  )
}
