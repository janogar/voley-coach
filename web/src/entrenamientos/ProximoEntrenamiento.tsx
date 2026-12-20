import {
  Alert,
  Anchor,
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
import { Play, RotateCw } from 'lucide-react'
import { useCallback, useEffect, useId, useState } from 'react'
import { Link } from 'react-router'

import { pedir } from '../api/cliente'
import { detalleDe } from '../api/errores'
import { MiniaturaCancha } from '../editor/MiniaturaCancha'
import { trasGuardar } from './guardadoPendiente'
import { fechaLarga, hoy, sumarDias } from './fechas'
import type { Bloque, EntrenamientoCompleto, EntrenamientoResumen } from './tipos'

/** El tiempo total de todos los bloques, también los libres; null si ninguno tiene duración. */
function textoDuracion(bloques: Bloque[]): string | null {
  const duraciones = bloques.flatMap((b) => (b.duracionMinutos === null ? [] : [b.duracionMinutos]))
  if (duraciones.length === 0) return null
  const total = `Tiempo total: ${duraciones.reduce((suma, d) => suma + d, 0)} min`
  const sinDuracion = bloques.length - duraciones.length
  if (sinDuracion === 0) return total
  return `${total} (${sinDuracion === 1 ? '1 bloque' : `${sinDuracion} bloques`} sin duración)`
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
        proximos.map((e) => {
          const bloques = detalles[e.id] ?? []
          const ejercicios = bloques.filter((b) => b.tipo === 'EJERCICIO')
          const duracion = textoDuracion(bloques)
          return (
            <Card key={e.id} withBorder shadow="sm" padding="lg" w="100%" style={{ minWidth: 0 }}>
              <Stack gap="md">
                <Group justify="space-between" align="flex-start" gap="sm" wrap="wrap">
                  <UnstyledButton
                    component={Link}
                    to={`/entrenamientos/${e.id}`}
                    style={{ flex: 1, minWidth: 0 }}
                  >
                    <Stack gap={2}>
                      <Text fw={700} size="lg" style={{ overflowWrap: 'anywhere' }}>
                        {e.equipoNombre}
                      </Text>
                      <Text size="sm">{fechaLarga(e.fecha)}</Text>
                      {e.hora !== null && <Text size="sm">{e.hora}</Text>}
                      {duracion !== null && <Text size="sm">{duracion}</Text>}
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
                    variant="filled"
                    size="sm"
                    leftSection={<Play size={16} aria-hidden="true" />}
                  >
                    Abrir en la cancha
                  </Button>
                </Group>
                {ejercicios.length > 0 && (
                  <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="sm">
                    {ejercicios.map((b) => (
                      <Stack key={b.id} gap={4}>
                        <Box style={{ borderRadius: 'var(--mantine-radius-sm)', overflow: 'hidden' }}>
                          <MiniaturaCancha
                            dibujo={b.ejercicio?.dibujo ?? null}
                            etiqueta={`Cancha de ${b.titulo}`}
                          />
                        </Box>
                        <Text size="sm" fw={500} style={{ overflowWrap: 'anywhere' }}>
                          {b.titulo}
                        </Text>
                        {b.duracionMinutos !== null && (
                          <Text size="sm" c="dimmed">
                            {b.duracionMinutos} min
                          </Text>
                        )}
                      </Stack>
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
