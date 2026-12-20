import {
  Alert,
  Anchor,
  Badge,
  Box,
  Button,
  Card,
  Checkbox,
  Container,
  Group,
  Loader,
  Modal,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import { Pencil, RotateCw, Trash2, UserCheck, UserMinus, UserPlus } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'

import { pedir } from '../api/cliente'
import { detalleDe, ErrorApi } from '../api/errores'
import { FormularioJugadora } from '../equipos/FormularioJugadora'
import { NOMBRES_PUESTO } from '../equipos/textos'
import type { Equipo as EquipoCompleto, Jugadora } from '../equipos/tipos'
import { colorDeEquipo, estiloDePuesto } from '../ui/colores'

type Formulario = { jugadora: Jugadora | null } | null

function NoEncontrado() {
  return (
    <Container size="sm" py="xl">
      <Stack align="flex-start">
        <Title order={1}>Team not found</Title>
        <Anchor component={Link} to="/equipos">
          Back to Teams
        </Anchor>
      </Stack>
    </Container>
  )
}

function EquipoActivo({ id }: { id: number }) {
  const [equipo, setEquipo] = useState<EquipoCompleto | null>(null)
  const [noEncontrado, setNoEncontrado] = useState(false)
  const [errorCarga, setErrorCarga] = useState<string | null>(null)
  const [errorAccion, setErrorAccion] = useState<string | null>(null)
  const [intento, setIntento] = useState(0)
  const [verBajas, setVerBajas] = useState(false)
  const [formulario, setFormulario] = useState<Formulario>(null)
  const [aBorrar, setABorrar] = useState<Jugadora | null>(null)
  const [trabajando, setTrabajando] = useState(false)

  useEffect(() => {
    let vigente = true
    pedir<EquipoCompleto>(`/api/equipos/${id}`).then(
      (cargado) => {
        if (vigente) {
          setEquipo(cargado)
          setNoEncontrado(false)
          setErrorCarga(null)
        }
      },
      (e: unknown) => {
        if (!vigente) return
        if (e instanceof ErrorApi && e.status === 404) {
          setNoEncontrado(true)
          setErrorCarga(null)
        } else {
          setErrorCarga(detalleDe(e))
        }
      },
    )
    return () => {
      vigente = false
    }
  }, [id, intento])

  // Recargar no vacía el plantel: el viejo queda hasta que llega el nuevo.
  const recargar = useCallback(() => setIntento((n) => n + 1), [])

  // Si una acción falla se recarga igual: el plantel pudo cambiar en otro dispositivo.
  // El error queda visible porque solo se limpia al empezar otra acción.
  async function accion(hacer: () => Promise<unknown>, alTerminar?: () => void) {
    setErrorAccion(null)
    setTrabajando(true)
    try {
      await hacer()
      alTerminar?.()
    } catch (e) {
      alTerminar?.()
      setErrorAccion(detalleDe(e))
    }
    recargar()
    setTrabajando(false)
  }

  if (noEncontrado) {
    return <NoEncontrado />
  }

  const visibles = equipo === null ? [] : equipo.jugadoras.filter((j) => verBajas || j.activa)

  const acentoEquipo = colorDeEquipo(id)

  return (
    <Container size="lg" py="md">
      <Stack gap="lg">
        <Anchor component={Link} to="/equipos" style={{ alignSelf: 'flex-start' }} fw={600} size="sm">
          Back to Teams
        </Anchor>

        {equipo !== null && (
          <Card withBorder padding="lg" style={{ borderLeft: `4px solid ${acentoEquipo.hex}` }}>
            <Group justify="space-between" align="center" wrap="wrap" gap="md">
              <Stack gap={4}>
                <Text className="vc-eyebrow">Team roster</Text>
                <Group gap="sm" wrap="wrap">
                  <Title order={1} fz={{ base: 26, sm: 34 }}>
                    {equipo.nombre}
                  </Title>
                  {equipo.archivado && (
                    <Badge color="gray" variant="light">
                      Archived
                    </Badge>
                  )}
                </Group>
                {(equipo.categoria !== null || equipo.temporada !== null) && (
                  <Group gap={6} wrap="wrap">
                    {equipo.categoria !== null && (
                      <Text size="sm" c="dimmed">
                        {equipo.categoria}
                      </Text>
                    )}
                    {equipo.categoria !== null && equipo.temporada !== null && (
                      <Text size="sm" c="dimmed" aria-hidden="true">
                        ·
                      </Text>
                    )}
                    {equipo.temporada !== null && (
                      <Text size="sm" c="dimmed">
                        {equipo.temporada}
                      </Text>
                    )}
                  </Group>
                )}
              </Stack>
              <Button
                size="md"
                leftSection={<UserPlus size={16} aria-hidden="true" />}
                onClick={() => setFormulario({ jugadora: null })}
              >
                Add player
              </Button>
            </Group>
          </Card>
        )}

        <Checkbox
          label="Show inactive"
          checked={verBajas}
          onChange={(e) => setVerBajas(e.currentTarget.checked)}
        />

        {errorAccion !== null && (
          <Alert color="red" radius="lg" role="alert">
            {errorAccion}
          </Alert>
        )}

        {errorCarga !== null && (
          <>
            <Alert color="red" radius="lg" role="alert">
              {errorCarga}
            </Alert>
            <Button
              leftSection={<RotateCw size={16} aria-hidden="true" />}
              onClick={() => {
                setErrorCarga(null)
                recargar()
              }}
              style={{ alignSelf: 'flex-start' }}
            >
              Retry
            </Button>
          </>
        )}

        {equipo === null && errorCarga === null && <Loader aria-label="Loading" />}

        {equipo !== null && equipo.jugadoras.length === 0 && (
          <Card withBorder padding="xl">
            <Text c="dimmed">This team does not have any players yet.</Text>
          </Card>
        )}
        {equipo !== null && equipo.jugadoras.length > 0 && visibles.length === 0 && (
          <Card withBorder padding="xl">
            <Text c="dimmed">All players are inactive.</Text>
          </Card>
        )}

        {visibles.length > 0 && (
          <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
            {visibles.map((j) => {
              const avatar = estiloDePuesto(j.puesto)
              return (
                <Card key={j.id} withBorder padding="md" className="vc-card-interactiva">
                  <Stack gap="sm" h="100%">
                    <Group gap="sm" wrap="nowrap" style={{ flex: 1 }}>
                      <Box
                        aria-hidden="true"
                        style={{
                          width: 42,
                          height: 42,
                          borderRadius: '50%',
                          backgroundColor: j.activa ? avatar.color : 'var(--mantine-color-gray-5)',
                          color: '#ffffff',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 800,
                          fontSize: avatar.inicial.length > 1 ? 12 : 14,
                          flexShrink: 0,
                        }}
                      >
                        {avatar.inicial}
                      </Box>
                      <Stack gap={4} style={{ minWidth: 0 }}>
                        <Group gap="xs" wrap="wrap">
                          <Title order={3} size="h4" style={{ overflowWrap: 'anywhere' }}>
                            {j.nombre}
                          </Title>
                          {!j.activa && (
                            <Badge color="gray" variant="light" size="xs">
                              Inactive
                            </Badge>
                          )}
                        </Group>
                        <Group gap={6} wrap="wrap">
                          {j.numero !== null && (
                            <Badge variant="default" size="sm">
                              #{j.numero}
                            </Badge>
                          )}
                          {j.puesto !== null && (
                            <Badge variant="light" size="sm">
                              {NOMBRES_PUESTO[j.puesto]}
                            </Badge>
                          )}
                        </Group>
                      </Stack>
                    </Group>
                    <Group
                      gap="xs"
                      pt="xs"
                      style={{ borderTop: '1px solid var(--mantine-color-default-border)' }}
                    >
                      <Button
                        variant="default"
                        size="xs"
                        leftSection={<Pencil size={14} aria-hidden="true" />}
                        aria-label={`Edit ${j.nombre}`}
                        onClick={() => setFormulario({ jugadora: j })}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="default"
                        size="xs"
                        leftSection={
                          j.activa ? (
                            <UserMinus size={14} aria-hidden="true" />
                          ) : (
                            <UserCheck size={14} aria-hidden="true" />
                          )
                        }
                        aria-label={`${j.activa ? 'Deactivate' : 'Reactivate'} ${j.nombre}`}
                        disabled={trabajando}
                        onClick={() =>
                          accion(() =>
                            pedir(`/api/equipos/${id}/jugadoras/${j.id}/${j.activa ? 'baja' : 'alta'}`, {
                              metodo: 'POST',
                            }),
                          )
                        }
                      >
                        {j.activa ? 'Deactivate' : 'Reactivate'}
                      </Button>
                      <Button
                        variant="subtle"
                        color="red"
                        size="xs"
                        leftSection={<Trash2 size={14} aria-hidden="true" />}
                        aria-label={`Delete ${j.nombre}`}
                        onClick={() => setABorrar(j)}
                      >
                        Delete
                      </Button>
                    </Group>
                  </Stack>
                </Card>
              )
            })}
          </SimpleGrid>
        )}
      </Stack>

      {formulario !== null && (
        <FormularioJugadora
          equipoId={id}
          jugadora={formulario.jugadora}
          alCerrar={() => setFormulario(null)}
          alGuardar={() => {
            setErrorAccion(null)
            recargar()
          }}
          alFallar={recargar}
        />
      )}

      <Modal
        opened={aBorrar !== null}
        onClose={() => setABorrar(null)}
        title="Delete player"
        transitionProps={{ duration: 0 }}
      >
        <Stack>
          <Text>Delete “{aBorrar?.nombre}”? This action cannot be undone.</Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setABorrar(null)}>
              Cancel
            </Button>
            <Button
              color="red"
              loading={trabajando}
              onClick={() =>
                aBorrar !== null &&
                accion(
                  () => pedir(`/api/equipos/${id}/jugadoras/${aBorrar.id}`, { metodo: 'DELETE' }),
                  () => setABorrar(null),
                )
              }
            >
              Delete
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Container>
  )
}

export function Equipo() {
  const { id } = useParams()
  if (id === undefined || !/^\d+$/.test(id)) {
    return <NoEncontrado />
  }
  return <EquipoActivo key={id} id={Number(id)} />
}
