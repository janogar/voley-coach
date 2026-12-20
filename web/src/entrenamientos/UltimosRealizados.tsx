import { Alert, Button, Card, Loader, Stack, Text, Title, UnstyledButton } from '@mantine/core'
import { RotateCw } from 'lucide-react'
import { useCallback, useEffect, useId, useState } from 'react'
import { Link } from 'react-router'

import { pedir } from '../api/cliente'
import { detalleDe } from '../api/errores'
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
    <Stack component="section" aria-labelledby={id} w="100%">
      <Title order={2} size="h3" id={id}>
        Últimos realizados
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
      ) : realizados === null ? (
        <Loader aria-label="Cargando últimos realizados" />
      ) : realizados.length === 0 ? (
        <Text>Todavía no hay entrenamientos realizados.</Text>
      ) : (
        realizados.map((e) => (
          <Card key={e.id} withBorder w="100%" p={0} style={{ minWidth: 0 }}>
            <UnstyledButton
              component={Link}
              to={`/entrenamientos/${e.id}/registro`}
              w="100%"
              p="md"
            >
              <Stack gap={2}>
                <Text fw={600} style={{ overflowWrap: 'anywhere' }}>
                  {e.equipoNombre}
                </Text>
                <Text size="sm">{fechaLarga(e.fecha)}</Text>
                {e.objetivo !== null && (
                  <Text size="sm" c="dimmed" style={{ overflowWrap: 'anywhere' }}>
                    {e.objetivo}
                  </Text>
                )}
              </Stack>
            </UnstyledButton>
          </Card>
        ))
      )}
    </Stack>
  )
}
