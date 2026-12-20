import { Alert, Badge, Button, Card, Checkbox, Container, Group, Loader, Modal, SimpleGrid, Stack, Text, Title } from '@mantine/core'
import { Archive, ArchiveRestore, ArrowRight, Pencil, Plus, RotateCw, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'

import { pedir } from '../api/cliente'
import { detalleDe } from '../api/errores'
import { FormularioEquipo } from '../equipos/FormularioEquipo'
import type { EquipoResumen } from '../equipos/tipos'

type Formulario = { equipo: EquipoResumen | null } | null

export function Equipos() {
  const [equipos, setEquipos] = useState<EquipoResumen[] | null>(null)
  const [errorCarga, setErrorCarga] = useState<string | null>(null)
  const [errorAccion, setErrorAccion] = useState<string | null>(null)
  const [intento, setIntento] = useState(0)
  const [verArchivados, setVerArchivados] = useState(false)
  const [formulario, setFormulario] = useState<Formulario>(null)
  const [aBorrar, setABorrar] = useState<EquipoResumen | null>(null)
  const [trabajando, setTrabajando] = useState(false)

  useEffect(() => {
    let vigente = true
    pedir<EquipoResumen[]>('/api/equipos').then(
      (lista) => {
        if (vigente) {
          setEquipos(lista)
          setErrorCarga(null)
        }
      },
      (e: unknown) => {
        if (vigente) setErrorCarga(detalleDe(e))
      },
    )
    return () => {
      vigente = false
    }
  }, [intento])

  // Recargar no vacía la lista: la vieja queda hasta que llega la nueva.
  const recargar = useCallback(() => setIntento((n) => n + 1), [])

  // Si una acción falla se recarga igual: el equipo pudo cambiar o desaparecer en otro dispositivo.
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

  const visibles = equipos === null ? [] : equipos.filter((e) => verArchivados || !e.archivado)

  return (
    <Container size="lg" py="md">
      <Stack>
        <Group justify="space-between">
          <Title order={1}>Equipos</Title>
          <Button
            leftSection={<Plus size={16} aria-hidden="true" />}
            onClick={() => setFormulario({ equipo: null })}
          >
            Nuevo equipo
          </Button>
        </Group>

        <Checkbox
          label="Mostrar archivados"
          checked={verArchivados}
          onChange={(e) => setVerArchivados(e.currentTarget.checked)}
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

        {equipos === null && errorCarga === null && <Loader aria-label="Cargando" />}

        {equipos !== null && equipos.length === 0 && <Text>Todavía no tenés equipos.</Text>}
        {equipos !== null && equipos.length > 0 && visibles.length === 0 && (
          <Text>Todos tus equipos están archivados.</Text>
        )}

        {visibles.length > 0 && (
          <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }}>
            {visibles.map((e) => (
              <Card key={e.id} withBorder>
                <Stack gap="xs">
                  <Title order={3} size="h4">
                    {e.nombre}
                  </Title>
                  {e.archivado && (
                    <Group gap="xs">
                      <Badge color="gray">Archivado</Badge>
                    </Group>
                  )}
                  {e.categoria !== null && <Text size="sm">{e.categoria}</Text>}
                  {e.temporada !== null && <Text size="sm">{e.temporada}</Text>}
                  <Text size="sm">
                    {e.jugadorasActivas === 1 ? '1 jugadora activa' : `${e.jugadorasActivas} jugadoras activas`}
                  </Text>
                  <Group gap="xs">
                    <Button
                      component={Link}
                      to={`/equipos/${e.id}`}
                      size="xs"
                      leftSection={<ArrowRight size={14} aria-hidden="true" />}
                      aria-label={`Abrir ${e.nombre}`}
                    >
                      Abrir
                    </Button>
                    <Button
                      variant="default"
                      size="xs"
                      leftSection={<Pencil size={14} aria-hidden="true" />}
                      aria-label={`Editar ${e.nombre}`}
                      onClick={() => setFormulario({ equipo: e })}
                    >
                      Editar
                    </Button>
                    <Button
                      variant="default"
                      size="xs"
                      leftSection={
                        e.archivado ? (
                          <ArchiveRestore size={14} aria-hidden="true" />
                        ) : (
                          <Archive size={14} aria-hidden="true" />
                        )
                      }
                      aria-label={`${e.archivado ? 'Desarchivar' : 'Archivar'} ${e.nombre}`}
                      disabled={trabajando}
                      onClick={() =>
                        accion(() =>
                          pedir(`/api/equipos/${e.id}/${e.archivado ? 'desarchivar' : 'archivar'}`, {
                            metodo: 'POST',
                          }),
                        )
                      }
                    >
                      {e.archivado ? 'Desarchivar' : 'Archivar'}
                    </Button>
                    <Button
                      variant="default"
                      color="red"
                      size="xs"
                      leftSection={<Trash2 size={14} aria-hidden="true" />}
                      aria-label={`Borrar ${e.nombre}`}
                      onClick={() => setABorrar(e)}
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
        <FormularioEquipo
          equipo={formulario.equipo}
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
        title="Borrar equipo"
        transitionProps={{ duration: 0 }}
      >
        <Stack>
          <Text>¿Borrar «{aBorrar?.nombre}»? El borrado es definitivo y se borran también sus jugadoras.</Text>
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
                  () => pedir(`/api/equipos/${aBorrar.id}`, { metodo: 'DELETE' }),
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
