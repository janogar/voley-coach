import {
  Alert,
  AppShell,
  Badge,
  Button,
  Container,
  Group,
  Loader,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'

import { fechaLarga } from '../entrenamientos/fechas'
import type { EntrenamientoCompleto } from '../entrenamientos/tipos'
import { useSesion } from '../sesion/contexto'
import { leerEntrenamientosLocales } from './copiaLocal'

function textoBloques(cantidad: number): string {
  return cantidad === 1 ? '1 bloque' : `${cantidad} bloques`
}

export function VistaOffline() {
  const { sesion, salir, reintentarConexion } = useSesion()
  const usuarioId = sesion.estado === 'modo-offline' ? sesion.usuarioId : null
  const [cargados, setCargados] = useState<{ usuarioId: number; lista: EntrenamientoCompleto[] } | null>(null)
  const [reintentando, setReintentando] = useState(false)
  const [errorReintento, setErrorReintento] = useState<string | null>(null)
  const montadoRef = useRef(true)

  useEffect(() => {
    montadoRef.current = true
    return () => {
      montadoRef.current = false
    }
  }, [])

  useEffect(() => {
    if (usuarioId === null) {
      return
    }
    let vigente = true
    void leerEntrenamientosLocales(usuarioId).then((lista) => {
      if (vigente) {
        setCargados({ usuarioId, lista })
      }
    })
    return () => {
      vigente = false
    }
  }, [usuarioId])

  if (sesion.estado !== 'modo-offline') {
    return null
  }

  const entrenamientos = cargados?.usuarioId === sesion.usuarioId ? cargados.lista : null

  async function manejarReintento() {
    setErrorReintento(null)
    setReintentando(true)
    const detalle = await reintentarConexion()
    if (!montadoRef.current) {
      return
    }
    setReintentando(false)
    if (detalle !== null) {
      setErrorReintento(detalle)
    }
  }

  return (
    <AppShell header={{ height: 56 }} padding="md">
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between" wrap="nowrap">
          <Text fw={700}>Voley Coach</Text>
          <Group gap="sm" wrap="nowrap">
            <Badge variant="light" color="orange" role="status">
              Sin conexión
            </Badge>
            <Button variant="default" onClick={() => void salir()}>
              Cerrar sesión
            </Button>
          </Group>
        </Group>
      </AppShell.Header>
      <AppShell.Main>
        <Container size="md" py="sm">
          <Stack gap="md">
            <Alert color="orange" title="Estás sin conexión">
              <Stack gap="sm" align="flex-start">
                <Text size="sm">
                  Solo podés ver los entrenamientos descargados y abrirlos en modo cancha. Para crear o
                  editar ejercicios, equipos o planes necesitás conexión a internet.
                </Text>
                <Button variant="light" color="orange" loading={reintentando} onClick={() => void manejarReintento()}>
                  Reintentar conexión
                </Button>
              </Stack>
            </Alert>

            {errorReintento !== null && (
              <Alert color="red" role="alert">
                {errorReintento}
              </Alert>
            )}

            <Title order={1} size="h2">
              Entrenamientos descargados
            </Title>

            {entrenamientos === null ? (
              <Loader aria-label="Cargando entrenamientos" />
            ) : entrenamientos.length === 0 ? (
              <Text>No hay entrenamientos descargados para los próximos 14 días.</Text>
            ) : (
              <Stack gap="sm">
                {entrenamientos.map((e) => (
                  <Stack
                    key={e.id}
                    gap="xs"
                    w="100%"
                    p="md"
                    bd="1px solid var(--mantine-color-default-border)"
                    style={{ borderRadius: 'var(--mantine-radius-sm)', minWidth: 0 }}
                  >
                    <Group justify="space-between" align="flex-start" gap="sm" wrap="wrap">
                      <Stack gap={2} style={{ minWidth: 0 }}>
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
                        <Text size="xs" c="dimmed">
                          {textoBloques(e.bloques.length)}
                        </Text>
                      </Stack>
                      <Button component={Link} to={`/entrenamientos/${e.id}/cancha`} variant="light" size="sm">
                        Abrir en la cancha
                      </Button>
                    </Group>
                  </Stack>
                ))}
              </Stack>
            )}
          </Stack>
        </Container>
      </AppShell.Main>
    </AppShell>
  )
}
