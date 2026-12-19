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
import type { EntrenamientoCompleto, EstadoEntrenamiento } from '../entrenamientos/tipos'
import { useSesion } from '../sesion/contexto'
import {
  leerEntrenamientosLocales,
  leerRegistrosPendientes,
  type RegistroPendienteLocal,
} from './copiaLocal'

function textoBloques(cantidad: number): string {
  return cantidad === 1 ? '1 bloque' : `${cantidad} bloques`
}

interface ItemOffline {
  id: number
  equipoNombre: string
  fecha: string
  hora: string | null
  objetivo: string | null
  estado: EstadoEntrenamiento
  cantidadBloques: number
  tieneCancha: boolean
}

function compararItems(a: ItemOffline, b: ItemOffline): number {
  if (a.fecha !== b.fecha) return a.fecha.localeCompare(b.fecha)
  if (a.hora !== b.hora) {
    if (a.hora === null) return 1
    if (b.hora === null) return -1
    return a.hora.localeCompare(b.hora)
  }
  return a.id - b.id
}

function armarItems(
  entrenamientos: EntrenamientoCompleto[],
  pendientes: RegistroPendienteLocal[],
): ItemOffline[] {
  const pendientesPorId = new Map(pendientes.map((p) => [p.entrenamientoId, p]))
  const idsEnLista = new Set<number>()
  const items: ItemOffline[] = entrenamientos.map((e) => {
    idsEnLista.add(e.id)
    const pendiente = pendientesPorId.get(e.id)
    const estado =
      pendiente !== undefined && e.estado !== 'CANCELADO'
        ? pendiente.cuerpo.realizado
          ? 'REALIZADO'
          : 'PLANIFICADO'
        : e.estado
    return {
      id: e.id,
      equipoNombre: e.equipoNombre,
      fecha: e.fecha,
      hora: e.hora,
      objetivo: e.objetivo,
      estado,
      cantidadBloques: e.bloques.length,
      tieneCancha: true,
    }
  })

  for (const pendiente of pendientes) {
    if (idsEnLista.has(pendiente.entrenamientoId) || pendiente.registroBase === undefined) {
      continue
    }
    const base = pendiente.registroBase
    items.push({
      id: base.entrenamientoId,
      equipoNombre: base.equipoNombre,
      fecha: base.fecha,
      hora: base.hora,
      objetivo: base.objetivo,
      estado: base.estado === 'CANCELADO' ? 'CANCELADO' : pendiente.cuerpo.realizado ? 'REALIZADO' : 'PLANIFICADO',
      cantidadBloques: base.bloques.length,
      tieneCancha: false,
    })
  }

  return items.sort(compararItems)
}

export function VistaOffline() {
  const { sesion, salir, reintentarConexion } = useSesion()
  const usuarioId = sesion.estado === 'modo-offline' ? sesion.usuarioId : null
  const [cargados, setCargados] = useState<{ usuarioId: number; lista: ItemOffline[] } | null>(null)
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
    void Promise.all([leerEntrenamientosLocales(usuarioId), leerRegistrosPendientes(usuarioId)]).then(
      ([entrenamientos, pendientes]) => {
        if (vigente) {
          setCargados({ usuarioId, lista: armarItems(entrenamientos, pendientes) })
        }
      },
    )
    return () => {
      vigente = false
    }
  }, [usuarioId])

  if (sesion.estado !== 'modo-offline') {
    return null
  }

  const items = cargados?.usuarioId === sesion.usuarioId ? cargados.lista : null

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
                  Solo podés ver los entrenamientos descargados, abrirlos en modo cancha y cargar su registro.
                  Para crear o editar ejercicios, equipos o planes necesitás conexión a internet.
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

            {items === null ? (
              <Loader aria-label="Cargando entrenamientos" />
            ) : items.length === 0 ? (
              <Text>No hay entrenamientos descargados para los próximos 14 días.</Text>
            ) : (
              <Stack gap="sm">
                {items.map((item) => (
                  <Stack
                    key={item.id}
                    gap="xs"
                    w="100%"
                    p="md"
                    bd="1px solid var(--mantine-color-default-border)"
                    style={{ borderRadius: 'var(--mantine-radius-sm)', minWidth: 0 }}
                  >
                    <Group justify="space-between" align="flex-start" gap="sm" wrap="wrap">
                      <Stack gap={2} style={{ minWidth: 0 }}>
                        <Group gap="xs" wrap="wrap">
                          <Text fw={600} style={{ overflowWrap: 'anywhere' }}>
                            {item.equipoNombre}
                          </Text>
                          {item.estado === 'REALIZADO' && (
                            <Badge color="green" variant="light">
                              Realizado
                            </Badge>
                          )}
                        </Group>
                        <Text size="sm">{fechaLarga(item.fecha)}</Text>
                        {item.hora !== null && <Text size="sm">{item.hora}</Text>}
                        {item.objetivo !== null && (
                          <Text size="sm" c="dimmed" style={{ overflowWrap: 'anywhere' }}>
                            {item.objetivo}
                          </Text>
                        )}
                        <Text size="xs" c="dimmed">
                          {textoBloques(item.cantidadBloques)}
                        </Text>
                      </Stack>
                      <Group gap="xs" wrap="wrap">
                        {item.tieneCancha && (
                          <Button component={Link} to={`/entrenamientos/${item.id}/cancha`} variant="light" size="sm">
                            Abrir en la cancha
                          </Button>
                        )}
                        <Button
                          component={Link}
                          to={`/entrenamientos/${item.id}/registro`}
                          variant="default"
                          size="sm"
                        >
                          Abrir registro
                        </Button>
                      </Group>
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
