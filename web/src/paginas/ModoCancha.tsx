import {
  Alert,
  Anchor,
  Badge,
  Box,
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
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'

import { pedir } from '../api/cliente'
import { detalleDe, ErrorApi } from '../api/errores'
import { VELOCIDADES_REPRODUCCION, type VelocidadReproduccion } from '../editor/animacion'
import { Cancha } from '../editor/Cancha'
import { normalizarDibujo } from '../editor/modelo'
import { jugadorasDelDibujo } from '../entrenamientos/armado'
import { BarraDibujoLibre, CapaDibujoLibre } from '../entrenamientos/CapaDibujoLibre'
import { registrarGuardado, trasGuardar } from '../entrenamientos/guardadoPendiente'
import type { EntrenamientoCompleto } from '../entrenamientos/tipos'
import {
  COLOR_TRAZO_POR_DEFECTO,
  type ColorTrazoLibre,
  type TrazoLibre,
} from '../entrenamientos/trazosLibres'
import { useCronometroBloques } from '../entrenamientos/useCronometroBloques'
import { useReproduccion } from '../entrenamientos/useReproduccion'
import {
  guardarTiemposCronometro,
  leerEntrenamientoLocal,
  leerTiemposCronometro,
} from '../offline/copiaLocal'
import { ContextoSesion } from '../sesion/contexto'
import { BotonTema } from '../ui/BotonTema'

const DIBUJO_VACIO = normalizarDibujo(null)
const sinAccion = () => {}

function soportaPantallaCompleta(): boolean {
  return (
    typeof document !== 'undefined' &&
    Boolean(document.fullscreenEnabled) &&
    typeof document.documentElement?.requestFullscreen === 'function'
  )
}

function etiquetaVelocidad(v: VelocidadReproduccion): string {
  return `${v}×`
}

function NoEncontrado({ esModoOffline = false }: { esModoOffline?: boolean }) {
  return (
    <Container size="sm" py="xl">
      <Stack align="flex-start">
        <Title order={1}>
          {esModoOffline ? 'Practice not available offline' : 'Practice not found'}
        </Title>
        <Anchor component={Link} to={esModoOffline ? '/' : '/calendario'}>
          {esModoOffline ? 'Back to downloaded practices' : 'Back to Calendar'}
        </Anchor>
      </Stack>
    </Container>
  )
}

function VistaBloques({
  id,
  entrenamiento,
  esModoOffline,
  usuarioId,
  tiemposIniciales,
}: {
  id: number
  entrenamiento: EntrenamientoCompleto
  esModoOffline: boolean
  usuarioId?: number
  tiemposIniciales: Record<number, number>
}) {
  const contenedorRef = useRef<HTMLDivElement>(null)
  const colaTiemposRef = useRef<Promise<void>>(Promise.resolve())
  const [indice, setIndice] = useState(0)
  const [notasAbiertas, setNotasAbiertas] = useState(false)
  const [dibujoActivo, setDibujoActivo] = useState(false)
  const [colorTrazo, setColorTrazo] = useState<ColorTrazoLibre>(COLOR_TRAZO_POR_DEFECTO)
  const [trazos, setTrazos] = useState<TrazoLibre[]>([])
  const puedePantallaCompleta = soportaPantallaCompleta()
  const [enPantallaCompleta, setEnPantallaCompleta] = useState(
    () => typeof document !== 'undefined' && Boolean(document.fullscreenElement),
  )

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

  const guardarTiempos = useCallback(
    (transcurridosMs: Record<number, number>) => {
      if (usuarioId === undefined) return
      const tarea = colaTiemposRef.current
        .then(() => guardarTiemposCronometro(usuarioId, id, transcurridosMs))
        .catch(() => {})
      colaTiemposRef.current = tarea
      registrarGuardado(tarea)
    },
    [id, usuarioId],
  )

  const reproduccion = useReproduccion(dibujo)
  const cronometro = useCronometroBloques(bloque.id, bloque.duracionMinutos, {
    tiemposIniciales,
    alCambiarTiempos: guardarTiempos,
  })
  const unSoloPaso = reproduccion.cantidadPasos < 2

  useEffect(() => {
    if (!puedePantallaCompleta) return
    const sincronizar = () => setEnPantallaCompleta(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', sincronizar)
    return () => document.removeEventListener('fullscreenchange', sincronizar)
  }, [puedePantallaCompleta])

  useEffect(() => {
    const contenedor = contenedorRef.current
    return () => {
      if (contenedor && document.fullscreenElement === contenedor) {
        try {
          void Promise.resolve(document.exitFullscreen?.()).catch(() => {})
        } catch {
          // Ignorar errores al salir de pantalla completa durante el desmontaje.
        }
      }
    }
  }, [])

  useEffect(() => {
    const wakeLock = typeof navigator !== 'undefined' ? navigator.wakeLock : undefined
    if (!wakeLock || typeof wakeLock.request !== 'function') return

    let activo = true
    let bloqueo: WakeLockSentinel | null = null

    const liberar = () => {
      const actual = bloqueo
      bloqueo = null
      if (actual && !actual.released) {
        try {
          void Promise.resolve(actual.release()).catch(() => {})
        } catch {
          // Ignorar silenciosamente si falla la liberación.
        }
      }
    }

    const pedir = async () => {
      if (!activo || document.visibilityState !== 'visible') return
      if (bloqueo && !bloqueo.released) return
      try {
        const obtenido = await wakeLock.request('screen')
        if (!activo) {
          void Promise.resolve(obtenido.release()).catch(() => {})
          return
        }
        bloqueo = obtenido
        obtenido.addEventListener?.('release', () => {
          if (bloqueo === obtenido) bloqueo = null
        })
      } catch {
        // Degradar silenciosamente si el navegador o dispositivo rechaza Wake Lock.
      }
    }

    const alCambiarVisibilidad = () => {
      if (document.visibilityState === 'visible') {
        void pedir()
      } else {
        bloqueo = null
      }
    }

    void pedir()
    document.addEventListener('visibilitychange', alCambiarVisibilidad)

    return () => {
      activo = false
      document.removeEventListener('visibilitychange', alCambiarVisibilidad)
      liberar()
    }
  }, [])

  async function alternarPantallaCompleta() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen?.()
      } else {
        await contenedorRef.current?.requestFullscreen?.()
      }
    } catch {
      // Degradar silenciosamente si el navegador o dispositivo rechaza el pedido.
    }
  }

  function irABloque(nuevo: number) {
    cronometro.pausar()
    setIndice(nuevo)
    setNotasAbiertas(false)
    setDibujoActivo(false)
    setTrazos([])
    reproduccion.reiniciar()
  }

  return (
    <Box
      ref={contenedorRef}
      style={{
        height: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        background: 'var(--vc-fondo-pagina, var(--mantine-color-body))',
      }}
    >
      <Box
        component="header"
        px="md"
        py="xs"
        style={{
          flexShrink: 0,
          backgroundColor: 'var(--vc-superficie)',
          borderBottom: '1px solid var(--mantine-color-default-border)',
        }}
      >
        <Group justify="space-between" align="center" gap="sm" wrap="wrap">
          <Group gap="sm" align="center" wrap="wrap" style={{ minWidth: 0 }}>
            <Button
              component={Link}
              to={esModoOffline ? '/' : `/entrenamientos/${id}`}
              variant="default"
              size="md"
            >
              Exit
            </Button>
            <Badge variant="default" size="lg">
              {`Block ${indice + 1} of ${bloques.length}`}
            </Badge>
            {esEjercicio && (
              <Title order={1} size="h3" style={{ overflowWrap: 'anywhere' }}>
                {bloque.titulo}
              </Title>
            )}
            {bloque.duracionMinutos !== null && (
              <Badge variant="light" color="teal" size="lg">
                {`${bloque.duracionMinutos} min`}
              </Badge>
            )}
          </Group>

          <Group gap="xs" wrap="wrap">
            <Button component={Link} to={`/entrenamientos/${id}/registro`} variant="default" size="md">
              Open Log
            </Button>
            <BotonTema />
            {puedePantallaCompleta && (
              <Button variant="default" size="md" onClick={() => void alternarPantallaCompleta()}>
                {enPantallaCompleta ? 'Exit fullscreen' : 'Fullscreen'}
              </Button>
            )}
            <Button
              variant="default"
              size="md"
              disabled={indice === 0}
              onClick={() => irABloque(indice - 1)}
            >
              Previous
            </Button>
            <Button
              variant="filled"
              size="md"
              disabled={indice >= bloques.length - 1}
              onClick={() => irABloque(indice + 1)}
            >
              Next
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
            <Box
              className="vc-cancha-marco"
              style={{
                position: 'relative',
                width: 'min(100cqw, calc(100cqh * 28 / 15))',
                maxWidth: '100%',
              }}
            >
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
              <CapaDibujoLibre
                key={`${bloque.id}-${indice}`}
                activo={dibujoActivo}
                color={colorTrazo}
                trazos={trazos}
                alAgregarTrazo={(trazo) => setTrazos((prev) => [...prev, trazo])}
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
              <Card
                withBorder
                padding="xl"
                style={{ borderTop: '4px solid var(--mantine-primary-color-filled)' }}
              >
                <Stack gap="lg">
                  <Text className="vc-eyebrow">Free block</Text>
                  <Title order={1} fz={{ base: 32, sm: 44 }} style={{ overflowWrap: 'anywhere' }}>
                    {bloque.titulo}
                  </Title>
                  {tieneNotas && (
                    <Text fz={{ base: 22, sm: 28 }} style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                      {bloque.notas}
                    </Text>
                  )}
                </Stack>
              </Card>
            </Container>
          </Box>
        )}
      </Box>

      <Box
        component="footer"
        px="md"
        py="xs"
        style={{
          flexShrink: 0,
          backgroundColor: 'var(--vc-superficie)',
          borderTop: '1px solid var(--mantine-color-default-border)',
        }}
      >
        <Stack gap="xs">
          {esEjercicio && dibujoActivo && (
            <Box
              pb="xs"
              style={{ borderBottom: '1px solid var(--mantine-color-default-border)' }}
            >
              <BarraDibujoLibre
                color={colorTrazo}
                cantidadTrazos={trazos.length}
                alElegirColor={setColorTrazo}
                alDeshacer={() => setTrazos((prev) => prev.slice(0, -1))}
                alBorrarTodo={() => setTrazos([])}
              />
            </Box>
          )}
          <Group justify={esEjercicio ? 'space-between' : 'center'} align="center" gap="sm" wrap="wrap">
          {esEjercicio && (
            <Group gap="xs" wrap="wrap">
              <Button
                size="md"
                variant={reproduccion.reproduciendo ? 'filled' : 'default'}
                disabled={unSoloPaso}
                onClick={reproduccion.alternar}
              >
                {reproduccion.reproduciendo ? 'Pause' : 'Play'}
              </Button>
              <Button
                size="md"
                variant="default"
                disabled={unSoloPaso || reproduccion.fotograma.pasoIndice === 0}
                onClick={reproduccion.pasoAnterior}
              >
                Previous step
              </Button>
              <Button
                size="md"
                variant="default"
                disabled={unSoloPaso || reproduccion.fotograma.pasoIndice >= reproduccion.cantidadPasos - 1}
                onClick={reproduccion.pasoSiguiente}
              >
                Next step
              </Button>
              <Button
                size="md"
                variant={reproduccion.repetir ? 'light' : 'default'}
                aria-pressed={reproduccion.repetir}
                disabled={unSoloPaso}
                onClick={reproduccion.alternarRepetir}
                style={reproduccion.repetir ? { border: '1px solid var(--vc-acento-borde)' } : undefined}
              >
                Loop
              </Button>
            </Group>
          )}

          <Group gap="xs" align="center" wrap="nowrap" role="group" aria-label="Timer">
            <Box
              role="timer"
              aria-label="Block timer"
              data-excedido={cronometro.excedido ? 'true' : 'false'}
              className="vc-reloj-cancha"
            >
              <Text component="span" fw={800} fz="xl" style={{ fontVariantNumeric: 'tabular-nums' }}>
                {cronometro.texto}
              </Text>
            </Box>
            <Button
              size="md"
              variant={cronometro.corriendo ? 'filled' : 'default'}
              onClick={cronometro.alternar}
            >
              {cronometro.corriendo ? 'Pause' : 'Start'}
            </Button>
            <Button
              size="md"
              variant="default"
              disabled={!cronometro.corriendo && cronometro.transcurridoMs === 0}
              onClick={cronometro.reiniciar}
            >
              Reset
            </Button>
          </Group>

          {esEjercicio && (
            <Group gap="sm" align="center" wrap="wrap">
              <Group gap="xs" align="center" wrap="wrap">
                <Text className="vc-section-label">Speed</Text>
                <Group gap={4} role="group" aria-label="Speed">
                  {VELOCIDADES_REPRODUCCION.map((v) => {
                    const activo = v === reproduccion.velocidad
                    return (
                      <Button
                        key={v}
                        size="md"
                        radius="xl"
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

              <Button
                size="md"
                variant={dibujoActivo ? 'filled' : 'default'}
                aria-pressed={dibujoActivo}
                onClick={() => setDibujoActivo((prev) => !prev)}
                style={
                  dibujoActivo
                    ? { boxShadow: '0 0 0 2px var(--vc-acento-borde)' }
                    : undefined
                }
              >
                Draw
              </Button>

              {tieneNotas && (
                <Button size="md" variant="light" onClick={() => setNotasAbiertas(true)}>
                  Notes
                </Button>
              )}
            </Group>
          )}
          </Group>
        </Stack>
      </Box>

      {esEjercicio && tieneNotas && notasAbiertas && (
        <Modal
          opened
          withinPortal={false}
          onClose={() => setNotasAbiertas(false)}
          title={`Notes — ${bloque.titulo}`}
          transitionProps={{ duration: 0 }}
        >
          <Text style={{ whiteSpace: 'pre-wrap' }}>{bloque.notas}</Text>
        </Modal>
      )}
    </Box>
  )
}

function ModoCanchaActivo({ id }: { id: number }) {
  const contextoSesion = useContext(ContextoSesion)
  const sesion = contextoSesion?.sesion
  const esModoOffline = sesion?.estado === 'modo-offline'
  const usuarioId =
    sesion?.estado === 'modo-offline'
      ? sesion.usuarioId
      : sesion?.estado === 'con-sesion'
        ? sesion.usuario.id
        : undefined

  const [entrenamiento, setEntrenamiento] = useState<EntrenamientoCompleto | null>(null)
  const [tiemposIniciales, setTiemposIniciales] = useState<Record<number, number>>({})
  const [noEncontrado, setNoEncontrado] = useState(false)
  const [errorCarga, setErrorCarga] = useState<string | null>(null)
  const [intento, setIntento] = useState(0)
  const cargadoRef = useRef(false)

  useEffect(() => {
    if (cargadoRef.current) {
      return
    }
    let vigente = true
    const leerTiempos = () =>
      usuarioId === undefined
        ? Promise.resolve<Record<number, number>>({})
        : leerTiemposCronometro(id, usuarioId).then(
            (guardados) => guardados?.bloquesMs ?? {},
            () => ({}),
          )

    if (esModoOffline) {
      void trasGuardar(() => Promise.all([leerEntrenamientoLocal(id, usuarioId), leerTiempos()])).then(
        ([local, tiempos]) => {
          if (!vigente) return
          if (local !== null) {
            cargadoRef.current = true
            setEntrenamiento(local)
            setTiemposIniciales(tiempos)
            setNoEncontrado(false)
            setErrorCarga(null)
          } else {
            setNoEncontrado(true)
            setErrorCarga(null)
          }
        },
        (e: unknown) => {
          if (!vigente) return
          setErrorCarga(detalleDe(e))
        },
      )
      return () => {
        vigente = false
      }
    }

    trasGuardar(() =>
      pedir<EntrenamientoCompleto>(`/api/entrenamientos/${id}`).then(async (cargado) => ({
        cargado,
        tiempos: await leerTiempos(),
      })),
    ).then(
      ({ cargado, tiempos }) => {
        if (!vigente) return
        cargadoRef.current = true
        setEntrenamiento(cargado)
        setTiemposIniciales(tiempos)
        setNoEncontrado(false)
        setErrorCarga(null)
      },
      (e: unknown) => {
        if (!vigente) return
        if (e instanceof ErrorApi && e.status === 404) {
          setNoEncontrado(true)
          setErrorCarga(null)
        } else if (e instanceof ErrorApi && e.status === 0) {
          void Promise.all([leerEntrenamientoLocal(id, usuarioId), leerTiempos()]).then(
            ([local, tiempos]) => {
              if (!vigente) return
              if (local !== null) {
                cargadoRef.current = true
                setEntrenamiento(local)
                setTiemposIniciales(tiempos)
                setNoEncontrado(false)
                setErrorCarga(null)
              } else {
                setErrorCarga(detalleDe(e))
              }
            },
            () => {
              if (!vigente) return
              setErrorCarga(detalleDe(e))
            },
          )
        } else {
          setErrorCarga(detalleDe(e))
        }
      },
    )
    return () => {
      vigente = false
    }
  }, [id, intento, esModoOffline, usuarioId])

  if (noEncontrado) {
    return <NoEncontrado esModoOffline={esModoOffline} />
  }

  const rutaVolver = esModoOffline ? '/' : `/entrenamientos/${id}`
  const textoVolver = esModoOffline ? 'Back to downloaded practices' : 'Back to practice plan'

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
              Retry
            </Button>
            <Anchor component={Link} to={esModoOffline ? '/' : '/calendario'}>
              {esModoOffline ? 'Back to downloaded practices' : 'Back to Calendar'}
            </Anchor>
          </Group>
        </Stack>
      </Container>
    )
  }

  if (entrenamiento === null) {
    return (
      <Container size="sm" py="xl">
        <Loader aria-label="Loading" />
      </Container>
    )
  }

  if (entrenamiento.estado === 'CANCELADO') {
    return (
      <Container size="sm" py="xl">
        <Stack align="flex-start">
          <Title order={1}>{entrenamiento.equipoNombre}</Title>
          <Alert color="gray" role="alert">
            This practice is canceled.
          </Alert>
          <Anchor component={Link} to={rutaVolver}>
            {textoVolver}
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
          <Text>This practice has no blocks.</Text>
          <Group gap="md">
            <Anchor component={Link} to={`/entrenamientos/${id}/registro`}>
              Open Log
            </Anchor>
            <Anchor component={Link} to={rutaVolver}>
              {textoVolver}
            </Anchor>
          </Group>
        </Stack>
      </Container>
    )
  }

  return (
    <VistaBloques
      id={id}
      entrenamiento={entrenamiento}
      esModoOffline={esModoOffline}
      usuarioId={usuarioId}
      tiemposIniciales={tiemposIniciales}
    />
  )
}

export function ModoCancha() {
  const { id } = useParams()
  if (id === undefined || !/^\d+$/.test(id)) {
    return <NoEncontrado />
  }
  return <ModoCanchaActivo key={id} id={Number(id)} />
}
