import { Alert, Anchor, Button, Card, Loader, Stack, Text, Title, UnstyledButton } from '@mantine/core'
import { Play, RotateCw } from 'lucide-react'
import { useCallback, useEffect, useId, useState } from 'react'
import { Link } from 'react-router'

import { pedir } from '../api/cliente'
import { detalleDe } from '../api/errores'
import { trasGuardar } from './guardadoPendiente'
import { fechaLarga, hoy, sumarDias } from './fechas'
import type { EntrenamientoResumen } from './tipos'

export function ProximoEntrenamiento() {
  const id = useId()
  const [proximos, setProximos] = useState<EntrenamientoResumen[] | null>(null)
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
        setProximos(planificados.filter((e) => e.fecha === dia))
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
    <Stack component="section" aria-labelledby={id} w="100%">
      <Title order={2} size="h3" id={id}>
        Próximo entrenamiento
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
            Reintentar
          </Button>
        </>
      ) : proximos === null ? (
        <Loader aria-label="Cargando entrenamientos" />
      ) : proximos.length === 0 ? (
        <>
          <Text>No hay entrenamientos planificados.</Text>
          <Anchor component={Link} to="/calendario" style={{ alignSelf: 'flex-start' }}>
            Crear uno en el calendario
          </Anchor>
        </>
      ) : (
        proximos.map((e) => (
          <Card key={e.id} withBorder w="100%" style={{ minWidth: 0 }}>
            <Stack gap="xs">
              <UnstyledButton component={Link} to={`/entrenamientos/${e.id}`} w="100%">
                <Stack gap={2}>
                  <Text fw={600} style={{ overflowWrap: 'anywhere' }}>
                    {e.equipoNombre}
                  </Text>
                  <Text size="sm">{fechaLarga(e.fecha)}</Text>
                  {e.hora !== null && <Text size="sm">{e.hora}</Text>}
                  {e.objetivo !== null && (
                    <Text size="sm" c="dimmed" style={{ overflowWrap: 'anywhere' }}>
                      {e.objetivo}
                    </Text>
                  )}
                </Stack>
              </UnstyledButton>
              <Button
                component={Link}
                to={`/entrenamientos/${e.id}/cancha`}
                variant="light"
                size="sm"
                leftSection={<Play size={16} aria-hidden="true" />}
                style={{ alignSelf: 'flex-start' }}
              >
                Abrir en la cancha
              </Button>
            </Stack>
          </Card>
        ))
      )}
    </Stack>
  )
}
