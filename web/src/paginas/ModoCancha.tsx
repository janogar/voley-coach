import {
  Alert,
  Anchor,
  Badge,
  Box,
  Button,
  Container,
  Group,
  Loader,
  Modal,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'

import { pedir } from '../api/cliente'
import { detalleDe, ErrorApi } from '../api/errores'
import { VELOCIDADES_REPRODUCCION, type VelocidadReproduccion } from '../editor/animacion'
import { Cancha } from '../editor/Cancha'
import { normalizarDibujo } from '../editor/modelo'
import { jugadorasDelDibujo } from '../entrenamientos/armado'
import { trasGuardar } from '../entrenamientos/guardadoPendiente'
import type { EntrenamientoCompleto } from '../entrenamientos/tipos'
import { useReproduccion } from '../entrenamientos/useReproduccion'

const DIBUJO_VACIO = normalizarDibujo(null)
const sinAccion = () => {}

function etiquetaVelocidad(v: VelocidadReproduccion): string {
  return `${String(v).replace('.', ',')}×`
}

function NoEncontrado() {
  return (
    <Container size="sm" py="xl">
      <Stack align="flex-start">
        <Title order={1}>Entrenamiento no encontrado</Title>
        <Anchor component={Link} to="/calendario">
          Volver al calendario
        </Anchor>
      </Stack>
    </Container>
  )
}

function VistaBloques({ id, entrenamiento }: { id: number; entrenamiento: EntrenamientoCompleto }) {
  const [indice, setIndice] = useState(0)
  const [notasAbiertas, setNotasAbiertas] = useState(false)

  const bloques = entrenamiento.bloques
  const bloque = bloques[indice]
  const esEjercicio = bloque.tipo === 'EJERCICIO' && bloque.ejercicio !== null

  const dibujo = useMemo(
    () => (esEjercicio && bloque.ejercicio ? normalizarDibujo(bloque.ejercicio.dibujo) : DIBUJO_VACIO),
    [esEjercicio, bloque],
  )
  const iniciales = useMemo(
    () =>
      esEjercicio && bloque.ejercicio
        ? Object.fromEntries(jugadorasDelDibujo(bloque.ejercicio.dibujo).map((j) => [j.id, j.inicial]))
        : {},
    [esEjercicio, bloque],
  )
  const nombres = useMemo(
    () => Object.fromEntries(bloque.asignaciones.map((a) => [a.elementoId, a.jugadoraNombre])),
    [bloque],
  )
  const tieneNotas = bloque.notas !== null && bloque.notas.trim() !== ''

  const reproduccion = useReproduccion(dibujo)
  const unSoloPaso = reproduccion.cantidadPasos < 2

  function irABloque(nuevo: number) {
    setIndice(nuevo)
    setNotasAbiertas(false)
    reproduccion.reiniciar()
  }

  return (
    <Box
      style={{
        height: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      <Box
        component="header"
        px="md"
        py="xs"
        style={{
          flexShrink: 0,
          borderBottom: '1px solid var(--mantine-color-default-border)',
        }}
      >
        <Group justify="space-between" align="center" gap="sm" wrap="wrap">
          <Group gap="sm" align="center" wrap="wrap" style={{ minWidth: 0 }}>
            <Button component={Link} to={`/entrenamientos/${id}`} variant="default" size="md">
              Salir
            </Button>
            <Text size="sm" c="dimmed" fw={500}>
              {`Bloque ${indice + 1} de ${bloques.length}`}
            </Text>
            {esEjercicio && (
              <Title order={1} size="h3" style={{ overflowWrap: 'anywhere' }}>
                {bloque.titulo}
              </Title>
            )}
            {bloque.duracionMinutos !== null && (
              <Badge variant="light" size="lg">
                {`${bloque.duracionMinutos} min`}
              </Badge>
            )}
          </Group>

          <Group gap="xs" wrap="nowrap">
            <Button
              variant="default"
              size="md"
              disabled={indice === 0}
              onClick={() => irABloque(indice - 1)}
            >
              Anterior
            </Button>
            <Button
              variant="default"
              size="md"
              disabled={indice >= bloques.length - 1}
              onClick={() => irABloque(indice + 1)}
            >
              Siguiente
            </Button>
          </Group>
        </Group>
      </Box>

      <Box
        component="main"
        p="sm"
        style={{
          flex: 1,
          minHeight: 0,
          minWidth: 0,
          display: 'flex',
        }}
      >
        {esEjercicio ? (
          <Box
            style={{
              containerType: 'size',
              flex: 1,
              minWidth: 0,
              minHeight: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
            }}
          >
            <Box style={{ width: 'min(100cqw, calc(100cqh * 28 / 15))', maxWidth: '100%', lineHeight: 0 }}>
              <Cancha
                dibujo={dibujo}
                pasoIndice={reproduccion.fotograma.pasoIndice}
                estados={reproduccion.fotograma.estados}
                modoReproduccion
                seleccionadoId={null}
                alSeleccionar={sinAccion}
                alMover={sinAccion}
                alMoverExtremo={sinAccion}
                alRedimensionarEsquina={sinAccion}
                alCambiarCurva={sinAccion}
                alSoltarNuevo={sinAccion}
                nombres={nombres}
                iniciales={iniciales}
              />
            </Box>
          </Box>
        ) : (
          <Box
            style={{
              flex: 1,
              overflowY: 'auto',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Container size="md" py="xl" w="100%">
              <Stack gap="lg">
                <Title order={1} fz={{ base: 32, sm: 44 }} style={{ overflowWrap: 'anywhere' }}>
                  {bloque.titulo}
                </Title>
                {tieneNotas && (
                  <Text fz={{ base: 22, sm: 28 }} style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                    {bloque.notas}
                  </Text>
                )}
              </Stack>
            </Container>
          </Box>
        )}
      </Box>

      {esEjercicio && (
        <Box
          component="footer"
          px="md"
          py="xs"
          style={{
            flexShrink: 0,
            borderTop: '1px solid var(--mantine-color-default-border)',
          }}
        >
          <Group justify="space-between" align="center" gap="sm" wrap="wrap">
            <Group gap="xs" wrap="wrap">
              <Button
                size="md"
                variant={reproduccion.reproduciendo ? 'filled' : 'default'}
                disabled={unSoloPaso}
                onClick={reproduccion.alternar}
              >
                {reproduccion.reproduciendo ? 'Pausar' : 'Reproducir'}
              </Button>
              <Button
                size="md"
                variant="default"
                disabled={unSoloPaso || reproduccion.fotograma.pasoIndice === 0}
                onClick={reproduccion.pasoAnterior}
              >
                Paso anterior
              </Button>
              <Button
                size="md"
                variant="default"
                disabled={unSoloPaso || reproduccion.fotograma.pasoIndice >= reproduccion.cantidadPasos - 1}
                onClick={reproduccion.pasoSiguiente}
              >
                Paso siguiente
              </Button>
              <Button
                size="md"
                variant={reproduccion.repetir ? 'filled' : 'default'}
                aria-pressed={reproduccion.repetir}
                disabled={unSoloPaso}
                onClick={reproduccion.alternarRepetir}
              >
                Repetir
              </Button>
            </Group>

            <Group gap="sm" align="center" wrap="wrap">
              <Group gap="xs" align="center" wrap="wrap">
                <Text size="sm" fw={600}>
                  Velocidad
                </Text>
                <Group gap={4} role="group" aria-label="Velocidad">
                  {VELOCIDADES_REPRODUCCION.map((v) => {
                    const activo = v === reproduccion.velocidad
                    return (
                      <Button
                        key={v}
                        size="md"
                        variant={activo ? 'filled' : 'default'}
                        aria-pressed={activo}
                        disabled={unSoloPaso}
                        onClick={() => reproduccion.cambiarVelocidad(v)}
                      >
                        {etiquetaVelocidad(v)}
                      </Button>
                    )
                  })}
                </Group>
              </Group>

              {tieneNotas && (
                <Button size="md" variant="light" onClick={() => setNotasAbiertas(true)}>
                  Notas
                </Button>
              )}
            </Group>
          </Group>
        </Box>
      )}

      {esEjercicio && tieneNotas && notasAbiertas && (
        <Modal
          opened
          onClose={() => setNotasAbiertas(false)}
          title={`Notas — ${bloque.titulo}`}
          transitionProps={{ duration: 0 }}
        >
          <Text style={{ whiteSpace: 'pre-wrap' }}>{bloque.notas}</Text>
        </Modal>
      )}
    </Box>
  )
}

function ModoCanchaActivo({ id }: { id: number }) {
  const [entrenamiento, setEntrenamiento] = useState<EntrenamientoCompleto | null>(null)
  const [noEncontrado, setNoEncontrado] = useState(false)
  const [errorCarga, setErrorCarga] = useState<string | null>(null)
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    let vigente = true
    trasGuardar(() => pedir<EntrenamientoCompleto>(`/api/entrenamientos/${id}`)).then(
      (cargado) => {
        if (!vigente) return
        setEntrenamiento(cargado)
        setNoEncontrado(false)
        setErrorCarga(null)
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

  if (noEncontrado) {
    return <NoEncontrado />
  }

  if (errorCarga !== null) {
    return (
      <Container size="sm" py="xl">
        <Stack align="flex-start">
          <Alert color="red" role="alert">
            {errorCarga}
          </Alert>
          <Group>
            <Button
              onClick={() => {
                setErrorCarga(null)
                setIntento((n) => n + 1)
              }}
            >
              Reintentar
            </Button>
            <Anchor component={Link} to="/calendario">
              Volver al calendario
            </Anchor>
          </Group>
        </Stack>
      </Container>
    )
  }

  if (entrenamiento === null) {
    return (
      <Container size="sm" py="xl">
        <Loader aria-label="Cargando" />
      </Container>
    )
  }

  if (entrenamiento.estado === 'CANCELADO') {
    return (
      <Container size="sm" py="xl">
        <Stack align="flex-start">
          <Title order={1}>{entrenamiento.equipoNombre}</Title>
          <Alert color="gray" role="alert">
            Este entrenamiento está cancelado.
          </Alert>
          <Anchor component={Link} to={`/entrenamientos/${id}`}>
            Volver al armado
          </Anchor>
        </Stack>
      </Container>
    )
  }

  if (entrenamiento.bloques.length === 0) {
    return (
      <Container size="sm" py="xl">
        <Stack align="flex-start">
          <Title order={1}>{entrenamiento.equipoNombre}</Title>
          <Text>Este entrenamiento no tiene bloques.</Text>
          <Anchor component={Link} to={`/entrenamientos/${id}`}>
            Volver al armado
          </Anchor>
        </Stack>
      </Container>
    )
  }

  return <VistaBloques id={id} entrenamiento={entrenamiento} />
}

export function ModoCancha() {
  const { id } = useParams()
  if (id === undefined || !/^\d+$/.test(id)) {
    return <NoEncontrado />
  }
  return <ModoCanchaActivo key={id} id={Number(id)} />
}
