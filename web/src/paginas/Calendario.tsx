import {
  ActionIcon,
  Alert,
  Badge,
  Box,
  Button,
  Card,
  Container,
  Group,
  Loader,
  Menu,
  Modal,
  NativeSelect,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Text,
  Title,
  UnstyledButton,
} from '@mantine/core'
import { ChevronLeft, ChevronRight, Plus, RotateCw } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'

import { pedir } from '../api/cliente'
import { detalleDe } from '../api/errores'
import type { EquipoResumen } from '../equipos/tipos'
import { colorDeEquipo } from '../ui/colores'
import {
  diaCorto,
  diasDeLaSemana,
  diasDelMes,
  ENCABEZADOS_SEMANA,
  fechaLarga,
  hoy,
  mismoMes,
  numeroDeDia,
  primerDiaDelMes,
  sumarDias,
  tituloMes,
  tituloSemana,
} from '../entrenamientos/fechas'
import { FormularioEntrenamiento } from '../entrenamientos/FormularioEntrenamiento'
import { trasGuardar } from '../entrenamientos/guardadoPendiente'
import type { EntrenamientoResumen } from '../entrenamientos/tipos'

type Vista = 'semana' | 'mes'

interface Formulario {
  original: EntrenamientoResumen | null
  fechaInicial: string
  equipoInicial: number | null
}

/** Lo que llegó de la API, con el rango al que corresponde. */
interface Carga {
  desde: string
  hasta: string
  lista: EntrenamientoResumen[] | null
  error: string | null
}

interface PropsDia {
  dia: string
  conNombre: boolean
  atenuado: boolean
  esHoy: boolean
  entrenamientos: EntrenamientoResumen[]
  recortar: boolean
  puedeCrear: boolean
  trabajando: boolean
  alCrear: () => void
  alDuplicar: (e: EntrenamientoResumen) => void
  alCambiarEstado: (e: EntrenamientoResumen) => void
  alBorrar: (e: EntrenamientoResumen) => void
}

function Dia({
  dia,
  conNombre,
  atenuado,
  esHoy,
  entrenamientos,
  recortar,
  puedeCrear,
  trabajando,
  alCrear,
  alDuplicar,
  alCambiarEstado,
  alBorrar,
}: PropsDia) {
  const largo = fechaLarga(dia)
  return (
    <Box
      role="group"
      aria-label={largo}
      aria-current={esHoy ? 'date' : undefined}
      p={{ base: recortar ? 4 : 'xs', md: 8 }}
      style={{
        borderRadius: 14,
        backgroundColor: esHoy ? 'var(--vc-acento-suave)' : 'var(--vc-superficie-suave)',
        border: esHoy
          ? '2px solid var(--mantine-primary-color-filled)'
          : '1px solid var(--mantine-color-default-border)',
        opacity: atenuado ? 0.55 : 1,
        minWidth: 0,
      }}
    >
      <Stack gap="xs">
        <Group
          justify="space-between"
          wrap="nowrap"
          gap={recortar ? 4 : 'xs'}
          pb={6}
          style={{ borderBottom: '1px solid var(--mantine-color-default-border)' }}
        >
          <Group gap={6} wrap="nowrap" style={{ minWidth: 0 }}>
            <Text size="sm" fw={esHoy ? 800 : 700} c={esHoy ? 'var(--vc-acento-texto)' : undefined}>
              {conNombre ? `${diaCorto(dia)} ${numeroDeDia(dia)}` : numeroDeDia(dia)}
            </Text>
          </Group>
          <ActionIcon
            variant="subtle"
            size="sm"
            radius="md"
            aria-label={`New practice on ${largo}`}
            disabled={!puedeCrear}
            onClick={alCrear}
          >
            +
          </ActionIcon>
        </Group>
        {entrenamientos.map((e) => {
          const cancelado = e.estado === 'CANCELADO'
          const realizado = e.estado === 'REALIZADO'
          const acento = colorDeEquipo(e.equipoId)
          return (
            <Menu key={e.id} position="bottom-start">
              <Menu.Target>
                <UnstyledButton
                  w="100%"
                  p={{ base: recortar ? 4 : 'xs', md: 8 }}
                  className="vc-card-interactiva"
                  style={{
                    borderRadius: 10,
                    backgroundColor: 'var(--vc-superficie)',
                    border: '1px solid var(--mantine-color-default-border)',
                    borderLeft: `4px solid ${cancelado ? 'var(--mantine-color-gray-5)' : acento.hex}`,
                    boxShadow: 'var(--vc-sombra-tarjeta)',
                    opacity: cancelado ? 0.62 : 1,
                    minWidth: 0,
                  }}
                >
                  <Stack gap={4}>
                    {e.hora !== null && (
                      <Text size="xs" fw={700}>
                        {e.hora}
                      </Text>
                    )}
                    <Text
                      size="sm"
                      fw={600}
                      fz={recortar ? { base: 11, md: 'sm' } : undefined}
                      style={{ overflowWrap: 'anywhere' }}
                    >
                      {e.equipoNombre}
                    </Text>
                    {e.objetivo !== null && (
                      <Text
                        size="xs"
                        c="dimmed"
                        lineClamp={recortar ? 2 : undefined}
                        visibleFrom={recortar ? 'md' : undefined}
                        style={{ overflowWrap: 'anywhere' }}
                      >
                        {e.objetivo}
                      </Text>
                    )}
                    {cancelado && recortar && (
                      <Text fz={{ base: 9, md: 'xs' }} c="dimmed">
                        Canceled
                      </Text>
                    )}
                    {cancelado && !recortar && (
                      <Group gap="xs">
                        <Badge color="gray" variant="light" size="xs" px={6}>
                          Canceled
                        </Badge>
                      </Group>
                    )}
                    {realizado && recortar && (
                      <Text fz={{ base: 9, md: 'xs' }} c="green">
                        Completed
                      </Text>
                    )}
                    {realizado && !recortar && (
                      <Group gap="xs">
                        <Badge color="green" variant="light" size="xs" px={6}>
                          Completed
                        </Badge>
                      </Group>
                    )}
                  </Stack>
                </UnstyledButton>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Item component={Link} to={`/entrenamientos/${e.id}`}>
                  Open
                </Menu.Item>
                <Menu.Item component={Link} to={`/entrenamientos/${e.id}/registro`}>
                  Session Log
                </Menu.Item>
                <Menu.Item onClick={() => alDuplicar(e)}>Duplicate</Menu.Item>
                {!realizado && (
                  <Menu.Item disabled={trabajando} onClick={() => alCambiarEstado(e)}>
                    {cancelado ? 'Reactivate' : 'Cancel practice'}
                  </Menu.Item>
                )}
                <Menu.Item color="red" onClick={() => alBorrar(e)}>
                  Delete
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          )
        })}
      </Stack>
    </Box>
  )
}

export function Calendario() {
  const [vista, setVista] = useState<Vista>('semana')
  const [fecha, setFecha] = useState(hoy)
  const [filtro, setFiltro] = useState<number | null>(null)
  const [carga, setCarga] = useState<Carga | null>(null)
  const [equipos, setEquipos] = useState<EquipoResumen[] | null>(null)
  const [intento, setIntento] = useState(0)
  const [formulario, setFormulario] = useState<Formulario | null>(null)
  const [aBorrar, setABorrar] = useState<EntrenamientoResumen | null>(null)
  const [errorAccion, setErrorAccion] = useState<string | null>(null)
  const [trabajando, setTrabajando] = useState(false)

  const dias = vista === 'semana' ? diasDeLaSemana(fecha) : diasDelMes(fecha)
  const desde = dias[0]
  const hasta = dias[dias.length - 1]

  useEffect(() => {
    let vigente = true
    trasGuardar(() =>
      Promise.all([
        pedir<EntrenamientoResumen[]>(`/api/entrenamientos?desde=${desde}&hasta=${hasta}`),
        pedir<EquipoResumen[]>('/api/equipos'),
      ]),
    ).then(
      ([lista, todos]) => {
        if (vigente) {
          setCarga({ desde, hasta, lista, error: null })
          setEquipos(todos)
        }
      },
      (e: unknown) => {
        if (vigente) {
          // Recargar el mismo rango conserva la lista que ya se veía.
          setCarga((previa) => ({
            desde,
            hasta,
            lista: previa !== null && previa.desde === desde && previa.hasta === hasta ? previa.lista : null,
            error: detalleDe(e),
          }))
        }
      },
    )
    return () => {
      vigente = false
    }
  }, [desde, hasta, intento])

  const recargar = useCallback(() => setIntento((n) => n + 1), [])

  // Si una acción falla se recarga igual: el entrenamiento pudo cambiar o desaparecer en otro dispositivo.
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

  // Los datos de otro rango no se usan: al cambiar de semana no se ve nada viejo.
  const delRango = carga !== null && carga.desde === desde && carga.hasta === hasta ? carga : null
  const lista = delRango?.lista ?? null
  const errorCarga = delRango?.error ?? null
  const equipoFiltrado = filtro !== null && equipos?.some((e) => e.id === filtro) ? filtro : null
  const hoyTexto = hoy()
  const puedeCrear = equipos !== null

  const visibles = lista === null ? [] : lista.filter((e) => equipoFiltrado === null || e.equipoId === equipoFiltrado)

  function proponerFecha(): string {
    const hoyVisible = dias.includes(hoyTexto) && (vista === 'semana' || mismoMes(hoyTexto, fecha))
    if (hoyVisible) return hoyTexto
    return vista === 'semana' ? dias[0] : primerDiaDelMes(fecha)
  }

  function mover(sentido: -1 | 1) {
    setFecha(vista === 'semana' ? sumarDias(fecha, 7 * sentido) : primerDiaDelMes(fecha, sentido))
  }

  function alGuardar(fechaGuardada: string, equipoGuardado: number) {
    setErrorAccion(null)
    if (!dias.includes(fechaGuardada)) setFecha(fechaGuardada)
    if (equipoFiltrado !== null && equipoGuardado !== equipoFiltrado) setFiltro(null)
    recargar()
  }

  const nombreVista = vista === 'semana' ? 'week' : 'month'

  function dibujarDia(dia: string, conNombre: boolean) {
    return (
      <Dia
        key={dia}
        dia={dia}
        conNombre={conNombre}
        atenuado={vista === 'mes' && !mismoMes(dia, fecha)}
        esHoy={dia === hoyTexto}
        entrenamientos={visibles.filter((e) => e.fecha === dia)}
        recortar={vista === 'mes'}
        puedeCrear={puedeCrear}
        trabajando={trabajando}
        alCrear={() => setFormulario({ original: null, fechaInicial: dia, equipoInicial: equipoFiltrado })}
        alDuplicar={(e) => setFormulario({ original: e, fechaInicial: '', equipoInicial: e.equipoId })}
        alCambiarEstado={(e) =>
          accion(() =>
            pedir(`/api/entrenamientos/${e.id}/${e.estado === 'CANCELADO' ? 'reactivar' : 'cancelar'}`, {
              metodo: 'POST',
            }),
          )
        }
        alBorrar={setABorrar}
      />
    )
  }

  return (
    <Container size="xl" py="md">
      <Stack gap="lg">
        <Group justify="space-between" align="flex-end" wrap="wrap" gap="sm">
          <Stack gap={4}>
            <Text className="vc-eyebrow">Weekly schedule</Text>
            <Title order={1} fz={{ base: 28, sm: 34 }}>
              Calendar
            </Title>
          </Stack>
          <Button
            size="md"
            leftSection={<Plus size={16} aria-hidden="true" />}
            disabled={!puedeCrear}
            onClick={() => setFormulario({ original: null, fechaInicial: proponerFecha(), equipoInicial: equipoFiltrado })}
          >
            New practice
          </Button>
        </Group>

        <Card withBorder padding="md">
          <Group justify="space-between" align="flex-end" wrap="wrap" gap="sm">
            <Group wrap="wrap" gap="sm">
              <SegmentedControl
                value={vista}
                onChange={(v) => setVista(v as Vista)}
                data={[
                  { label: 'Week', value: 'semana' },
                  { label: 'Month', value: 'mes' },
                ]}
              />
              <Group gap="xs">
                <Button
                  variant="default"
                  leftSection={<ChevronLeft size={16} aria-hidden="true" />}
                  aria-label={`Previous ${nombreVista}`}
                  onClick={() => mover(-1)}
                >
                  Previous
                </Button>
                <Button variant="default" aria-label="Today" onClick={() => setFecha(hoyTexto)}>
                  Today
                </Button>
                <Button
                  variant="default"
                  rightSection={<ChevronRight size={16} aria-hidden="true" />}
                  aria-label={`Next ${nombreVista}`}
                  onClick={() => mover(1)}
                >
                  Next
                </Button>
              </Group>
            </Group>
            <NativeSelect
              label="Team"
              value={equipoFiltrado === null ? '' : String(equipoFiltrado)}
              onChange={(e) => setFiltro(e.currentTarget.value === '' ? null : Number(e.currentTarget.value))}
              data={[
                { value: '', label: 'All teams' },
                ...(equipos ?? []).map((e) => ({
                  value: String(e.id),
                  label: e.archivado ? `${e.nombre} (archived)` : e.nombre,
                })),
              ]}
            />
          </Group>
        </Card>

        <Title order={2} size="h3">
          {vista === 'semana' ? tituloSemana(fecha) : tituloMes(fecha)}
        </Title>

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
                setCarga((previa) => (previa === null ? null : { ...previa, error: null }))
                recargar()
              }}
              style={{ alignSelf: 'flex-start' }}
            >
              Retry
            </Button>
          </>
        )}

        {lista === null && errorCarga === null && <Loader aria-label="Loading" />}

        {vista === 'semana' ? (
          <SimpleGrid cols={{ base: 1, md: 7 }} spacing="xs">
            {dias.map((dia) => dibujarDia(dia, true))}
          </SimpleGrid>
        ) : (
          <Box style={{ overflowX: 'auto' }}>
            <Stack gap="xs" miw={480}>
              <SimpleGrid cols={7} spacing={{ base: 4, md: 'xs' }}>
                {ENCABEZADOS_SEMANA.map((nombre) => (
                  <Text key={nombre} size="sm" fw={600} ta="center">
                    {nombre}
                  </Text>
                ))}
              </SimpleGrid>
              <SimpleGrid cols={7} spacing={{ base: 4, md: 'xs' }}>
                {dias.map((dia) => dibujarDia(dia, false))}
              </SimpleGrid>
            </Stack>
          </Box>
        )}
      </Stack>

      {formulario !== null && equipos !== null && (
        <FormularioEntrenamiento
          original={formulario.original}
          fechaInicial={formulario.fechaInicial}
          equipoInicial={formulario.equipoInicial}
          equipos={equipos}
          alCerrar={() => setFormulario(null)}
          alGuardar={alGuardar}
          alFallar={recargar}
        />
      )}

      <Modal
        opened={aBorrar !== null}
        onClose={() => setABorrar(null)}
        title="Delete practice"
        transitionProps={{ duration: 0 }}
      >
        <Stack>
          <Text>
            {aBorrar !== null &&
              `Delete ${aBorrar.equipoNombre}'s practice on ${fechaLarga(aBorrar.fecha)}? This action cannot be undone and will also delete its blocks.`}
          </Text>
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
                  () => pedir(`/api/entrenamientos/${aBorrar.id}`, { metodo: 'DELETE' }),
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
