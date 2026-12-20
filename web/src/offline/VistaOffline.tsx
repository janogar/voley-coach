import {
  Alert,
  AppShell,
  Badge,
  Button,
  Card,
  Container,
  Group,
  Loader,
  Modal,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import { ClipboardCheck, LogOut, Play, RefreshCw, Volleyball, WifiOff } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'

import { fechaLarga } from '../entrenamientos/fechas'
import type { EntrenamientoCompleto, EstadoEntrenamiento } from '../entrenamientos/tipos'
import { useSesion } from '../sesion/contexto'
import { useEstadoOffline } from './contexto'
import {
  leerEntrenamientosLocales,
  leerRegistrosPendientes,
  suscribirCambiosPendientes,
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
  tienePendiente: boolean
  enConflicto: boolean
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
      tienePendiente: pendiente !== undefined,
      enConflicto: pendiente?.conflicto ?? false,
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
      tienePendiente: true,
      enConflicto: pendiente.conflicto,
    })
  }

  return items.sort(compararItems)
}

export function VistaOffline() {
  const { sesion, salir, reintentarConexion } = useSesion()
  const { pendientes: pendientesContexto, conflictos: conflictosContexto } = useEstadoOffline()
  const usuarioId = sesion.estado === 'modo-offline' ? sesion.usuarioId : null
  const [cargados, setCargados] = useState<{
    usuarioId: number
    lista: ItemOffline[]
    pendientes: number
    conflictos: number
  } | null>(null)
  const [reintentando, setReintentando] = useState(false)
  const [errorReintento, setErrorReintento] = useState<string | null>(null)
  const [confirmarSalida, setConfirmarSalida] = useState(false)
  const [saliendo, setSaliendo] = useState(false)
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
    const cargar = () => {
      void Promise.all([leerEntrenamientosLocales(usuarioId), leerRegistrosPendientes(usuarioId)]).then(
        ([entrenamientos, pendientes]) => {
          if (vigente) {
            setCargados({
              usuarioId,
              lista: armarItems(entrenamientos, pendientes),
              pendientes: pendientes.length,
              conflictos: pendientes.filter((p) => p.conflicto).length,
            })
          }
        },
      )
    }
    cargar()
    const desuscribir = suscribirCambiosPendientes(cargar)
    return () => {
      vigente = false
      desuscribir()
    }
  }, [usuarioId])

  if (sesion.estado !== 'modo-offline') {
    return null
  }

  const items = cargados?.usuarioId === sesion.usuarioId ? cargados.lista : null
  const cantidadPendientes = Math.max(
    pendientesContexto,
    cargados?.usuarioId === sesion.usuarioId ? cargados.pendientes : 0,
  )
  const cantidadConflictos = Math.max(
    conflictosContexto,
    cargados?.usuarioId === sesion.usuarioId ? cargados.conflictos : 0,
  )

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

  async function manejarCerrarSesion() {
    if (cantidadPendientes > 0) {
      setConfirmarSalida(true)
      return
    }
    if (usuarioId !== null) {
      const lista = await leerRegistrosPendientes(usuarioId)
      if (!montadoRef.current) {
        return
      }
      if (lista.length > 0) {
        setConfirmarSalida(true)
        return
      }
    }
    await salir()
  }

  async function confirmarYCerrarSesion() {
    setSaliendo(true)
    try {
      await salir()
    } finally {
      if (montadoRef.current) {
        setSaliendo(false)
        setConfirmarSalida(false)
      }
    }
  }

  return (
    <AppShell header={{ height: 56 }} padding="md">
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between" wrap="nowrap">
          <Group gap="xs" wrap="nowrap">
            <Volleyball size={20} color="var(--mantine-primary-color-filled)" aria-hidden="true" />
            <Text fw={700}>Voley Coach</Text>
          </Group>
          <Group gap="sm" wrap="nowrap">
            {cantidadPendientes > 0 && (
              <Badge variant="light" color={cantidadConflictos > 0 ? 'red' : 'yellow'} role="status">
                Cambios sin enviar
              </Badge>
            )}
            <Badge
              variant="light"
              color="orange"
              leftSection={<WifiOff size={14} aria-hidden="true" />}
              role="status"
            >
              Sin conexión
            </Badge>
            <Button
              variant="default"
              leftSection={<LogOut size={16} aria-hidden="true" />}
              onClick={() => void manejarCerrarSesion()}
            >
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
                <Button
                  variant="light"
                  color="orange"
                  leftSection={<RefreshCw size={16} aria-hidden="true" />}
                  loading={reintentando}
                  onClick={() => void manejarReintento()}
                >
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
                  <Card key={item.id} withBorder w="100%" style={{ minWidth: 0 }}>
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
                          {item.enConflicto ? (
                            <Badge color="red" variant="light">
                              En conflicto
                            </Badge>
                          ) : item.tienePendiente ? (
                            <Badge color="yellow" variant="light">
                              Pendiente de envío
                            </Badge>
                          ) : null}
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
                          <Button
                            component={Link}
                            to={`/entrenamientos/${item.id}/cancha`}
                            variant="light"
                            size="sm"
                            leftSection={<Play size={16} aria-hidden="true" />}
                          >
                            Abrir en la cancha
                          </Button>
                        )}
                        <Button
                          component={Link}
                          to={`/entrenamientos/${item.id}/registro`}
                          variant="default"
                          size="sm"
                          leftSection={<ClipboardCheck size={16} aria-hidden="true" />}
                        >
                          Abrir registro
                        </Button>
                      </Group>
                    </Group>
                  </Card>
                ))}
              </Stack>
            )}
          </Stack>
        </Container>
      </AppShell.Main>

      <Modal
        opened={confirmarSalida}
        onClose={() => {
          if (!saliendo) setConfirmarSalida(false)
        }}
        title="Cerrar sesión con cambios sin enviar"
        transitionProps={{ duration: 0 }}
      >
        <Stack>
          <Text>Tenés cambios sin enviar en este dispositivo. Si cerrás sesión ahora, esos cambios se van a perder.</Text>
          <Group justify="flex-end">
            <Button variant="default" disabled={saliendo} onClick={() => setConfirmarSalida(false)}>
              Cancelar
            </Button>
            <Button color="red" loading={saliendo} onClick={() => void confirmarYCerrarSesion()}>
              Cerrar sesión igual
            </Button>
          </Group>
        </Stack>
      </Modal>
    </AppShell>
  )
}
