import {
  ActionIcon,
  Alert,
  Badge,
  Box,
  Button,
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
      p={{ base: recortar ? 4 : 'xs', md: 6 }}
      bd={esHoy ? '2px solid var(--mantine-primary-color-filled)' : '1px solid var(--mantine-color-default-border)'}
      style={{ borderRadius: 'var(--mantine-radius-sm)', opacity: atenuado ? 0.55 : 1, minWidth: 0 }}
    >
      <Stack gap="xs">
        <Group justify="space-between" wrap="nowrap" gap={recortar ? 4 : undefined}>
          <Text size="sm" fw={esHoy ? 700 : 500}>
            {conNombre ? `${diaCorto(dia)} ${numeroDeDia(dia)}` : numeroDeDia(dia)}
          </Text>
          <ActionIcon
            variant="subtle"
            size="sm"
            aria-label={`Nuevo entrenamiento el ${largo}`}
            disabled={!puedeCrear}
            onClick={alCrear}
          >
            +
          </ActionIcon>
        </Group>
        {entrenamientos.map((e) => {
          const cancelado = e.estado === 'CANCELADO'
          const realizado = e.estado === 'REALIZADO'
          return (
            <Menu key={e.id} position="bottom-start">
              <Menu.Target>
                <UnstyledButton
                  w="100%"
                  p={{ base: recortar ? 2 : 'xs', md: 6 }}
                  bd="1px solid var(--mantine-color-default-border)"
                  style={{ borderRadius: 'var(--mantine-radius-sm)', opacity: cancelado ? 0.6 : 1, minWidth: 0 }}
                >
                  <Stack gap={2}>
                    {e.hora !== null && (
                      <Text size="xs" fw={600}>
                        {e.hora}
                      </Text>
                    )}
                    <Text size="sm" fz={recortar ? { base: 11, md: 'sm' } : undefined} style={{ overflowWrap: 'anywhere' }}>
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
                        Cancelado
                      </Text>
                    )}
                    {cancelado && !recortar && (
                      <Group gap="xs">
                        <Badge color="gray" size="xs" px={4} tt="none">
                          Cancelado
                        </Badge>
                      </Group>
                    )}
                    {realizado && recortar && (
                      <Text fz={{ base: 9, md: 'xs' }} c="green">
                        Realizado
                      </Text>
                    )}
                    {realizado && !recortar && (
                      <Group gap="xs">
                        <Badge color="green" size="xs" px={4} tt="none">
                          Realizado
                        </Badge>
                      </Group>
                    )}
                  </Stack>
                </UnstyledButton>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Item component={Link} to={`/entrenamientos/${e.id}`}>
                  Abrir
                </Menu.Item>
                <Menu.Item component={Link} to={`/entrenamientos/${e.id}/registro`}>
                  Registro
                </Menu.Item>
                <Menu.Item onClick={() => alDuplicar(e)}>Duplicar</Menu.Item>
                {!realizado && (
                  <Menu.Item disabled={trabajando} onClick={() => alCambiarEstado(e)}>
                    {cancelado ? 'Reactivar' : 'Cancelar entrenamiento'}
                  </Menu.Item>
                )}
                <Menu.Item color="red" onClick={() => alBorrar(e)}>
                  Borrar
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

  const nombreVista = vista === 'semana' ? 'Semana' : 'Mes'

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
      <Stack>
        <Group justify="space-between">
          <Title order={1}>Calendario</Title>
          <Button
            leftSection={<Plus size={16} aria-hidden="true" />}
            disabled={!puedeCrear}
            onClick={() => setFormulario({ original: null, fechaInicial: proponerFecha(), equipoInicial: equipoFiltrado })}
          >
            Nuevo entrenamiento
          </Button>
        </Group>

        <Group justify="space-between" align="flex-end">
          <Group>
            <SegmentedControl
              value={vista}
              onChange={(v) => setVista(v as Vista)}
              data={[
                { label: 'Semana', value: 'semana' },
                { label: 'Mes', value: 'mes' },
              ]}
            />
            <Group gap="xs">
              <Button
                variant="default"
                leftSection={<ChevronLeft size={16} aria-hidden="true" />}
                aria-label={`${nombreVista} anterior`}
                onClick={() => mover(-1)}
              >
                Anterior
              </Button>
              <Button variant="default" aria-label="Hoy" onClick={() => setFecha(hoyTexto)}>
                Hoy
              </Button>
              <Button
                variant="default"
                rightSection={<ChevronRight size={16} aria-hidden="true" />}
                aria-label={`${nombreVista} siguiente`}
                onClick={() => mover(1)}
              >
                Siguiente
              </Button>
            </Group>
          </Group>
          <NativeSelect
            label="Equipo"
            value={equipoFiltrado === null ? '' : String(equipoFiltrado)}
            onChange={(e) => setFiltro(e.currentTarget.value === '' ? null : Number(e.currentTarget.value))}
            data={[
              { value: '', label: 'Todos los equipos' },
              ...(equipos ?? []).map((e) => ({
                value: String(e.id),
                label: e.archivado ? `${e.nombre} (archivado)` : e.nombre,
              })),
            ]}
          />
        </Group>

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
              Reintentar
            </Button>
          </>
        )}

        {lista === null && errorCarga === null && <Loader aria-label="Cargando" />}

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
        title="Borrar entrenamiento"
        transitionProps={{ duration: 0 }}
      >
        <Stack>
          <Text>
            {aBorrar !== null &&
              `¿Borrar el entrenamiento de ${aBorrar.equipoNombre} del ${fechaLarga(aBorrar.fecha)}? El borrado es definitivo y se borran también sus bloques.`}
          </Text>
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
                  () => pedir(`/api/entrenamientos/${aBorrar.id}`, { metodo: 'DELETE' }),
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
