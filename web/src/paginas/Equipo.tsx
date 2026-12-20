import {
  Alert,
  Anchor,
  Badge,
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

type Formulario = { jugadora: Jugadora | null } | null

function NoEncontrado() {
  return (
    <Container size="sm" py="xl">
      <Stack align="flex-start">
        <Title order={1}>Equipo no encontrado</Title>
        <Anchor component={Link} to="/equipos">
          Volver a equipos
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

  return (
    <Container size="lg" py="md">
      <Stack>
        <Anchor component={Link} to="/equipos" style={{ alignSelf: 'flex-start' }}>
          Volver a equipos
        </Anchor>

        {equipo !== null && (
          <Stack gap="xs">
            <Group justify="space-between">
              <Group>
                <Title order={1}>{equipo.nombre}</Title>
                {equipo.archivado && <Badge color="gray">Archivado</Badge>}
              </Group>
              <Button
                leftSection={<UserPlus size={16} aria-hidden="true" />}
                onClick={() => setFormulario({ jugadora: null })}
              >
                Agregar jugadora
              </Button>
            </Group>
            {equipo.categoria !== null && <Text size="sm">{equipo.categoria}</Text>}
            {equipo.temporada !== null && <Text size="sm">{equipo.temporada}</Text>}
          </Stack>
        )}

        <Checkbox
          label="Mostrar dadas de baja"
          checked={verBajas}
          onChange={(e) => setVerBajas(e.currentTarget.checked)}
        />

        {errorAccion !== null && (
          <Alert color="red" role="alert">
            {errorAccion}
          </Alert>
        )}

        {errorCarga !== null && (
          <>
            <Alert color="red" role="alert">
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
              Reintentar
            </Button>
          </>
        )}

        {equipo === null && errorCarga === null && <Loader aria-label="Cargando" />}

        {equipo !== null && equipo.jugadoras.length === 0 && <Text>Este equipo todavía no tiene jugadoras.</Text>}
        {equipo !== null && equipo.jugadoras.length > 0 && visibles.length === 0 && (
          <Text>Todas las jugadoras están dadas de baja.</Text>
        )}

        {visibles.length > 0 && (
          <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }}>
            {visibles.map((j) => (
              <Card key={j.id} withBorder>
                <Stack gap="xs">
                  <Title order={3} size="h4">
                    {j.nombre}
                  </Title>
                  {!j.activa && (
                    <Group gap="xs">
                      <Badge color="gray">De baja</Badge>
                    </Group>
                  )}
                  {j.numero !== null && <Text size="sm">N.º {j.numero}</Text>}
                  {j.puesto !== null && <Text size="sm">{NOMBRES_PUESTO[j.puesto]}</Text>}
                  <Group gap="xs">
                    <Button
                      variant="default"
                      size="xs"
                      leftSection={<Pencil size={14} aria-hidden="true" />}
                      aria-label={`Editar ${j.nombre}`}
                      onClick={() => setFormulario({ jugadora: j })}
                    >
                      Editar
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
                      aria-label={`${j.activa ? 'Dar de baja' : 'Dar de alta'} ${j.nombre}`}
                      disabled={trabajando}
                      onClick={() =>
                        accion(() =>
                          pedir(`/api/equipos/${id}/jugadoras/${j.id}/${j.activa ? 'baja' : 'alta'}`, {
                            metodo: 'POST',
                          }),
                        )
                      }
                    >
                      {j.activa ? 'Dar de baja' : 'Dar de alta'}
                    </Button>
                    <Button
                      variant="default"
                      color="red"
                      size="xs"
                      leftSection={<Trash2 size={14} aria-hidden="true" />}
                      aria-label={`Borrar ${j.nombre}`}
                      onClick={() => setABorrar(j)}
                    >
                      Borrar
                    </Button>
                  </Group>
                </Stack>
              </Card>
            ))}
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
        title="Borrar jugadora"
        transitionProps={{ duration: 0 }}
      >
        <Stack>
          <Text>¿Borrar «{aBorrar?.nombre}»? El borrado es definitivo.</Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setABorrar(null)}>
              Cancelar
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
              Borrar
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
