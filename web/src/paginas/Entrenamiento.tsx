import {
  Alert,
  Anchor,
  Badge,
  Box,
  Button,
  Card,
  Container,
  Flex,
  Grid,
  Group,
  Loader,
  NumberInput,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  TextInput,
  Title,
} from '@mantine/core'
import { ArrowDown, ArrowUp, ClipboardCheck, Play, Plus, RotateCw } from 'lucide-react'
import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'

import { pedir } from '../api/cliente'
import { detalleDe, ErrorApi } from '../api/errores'
import { nombreDeMaterial } from '../ejercicios/textos'
import { MiniaturaCancha } from '../editor/MiniaturaCancha'
import type { Equipo, Jugadora } from '../equipos/tipos'
import type { EjercicioResumen } from '../ejercicios/tipos'
import { colorDeMaterial } from '../ui/colores'
import {
  type Armado,
  armadoDe,
  asignar,
  type BloqueArmado,
  conBiblioteca,
  cuerpoDe,
  errorDeDuracion,
  errorDeFecha,
  errorDeTitulo,
  esValido,
  fusionar,
  hayBloquesSinCopia,
  jugadorasDelDibujo,
  materialesDe,
  tiempoTotal,
} from '../entrenamientos/armado'
import { AnimacionBloque } from '../entrenamientos/AnimacionBloque'
import { AsignarNombres } from '../entrenamientos/AsignarNombres'
import { ElegirEjercicio } from '../entrenamientos/ElegirEjercicio'
import { registrarGuardado, trasGuardar } from '../entrenamientos/guardadoPendiente'
import type { EntrenamientoCompleto, EstadoEntrenamiento } from '../entrenamientos/tipos'

const ESPERA_GUARDADO_MS = 2000

type EstadoGuardado = 'guardado' | 'pendiente' | 'guardando' | 'error' | 'conflicto' | 'invalido'

const TEXTO_ESTADO: Record<EstadoGuardado, string> = {
  guardado: 'Saved',
  pendiente: 'Unsaved changes',
  guardando: 'Saving…',
  error: 'Could not save',
  conflicto: 'Could not save',
  invalido: 'Fix invalid fields',
}

interface Cabecera {
  equipoNombre: string
  estado: EstadoEntrenamiento
}

function NoEncontrado() {
  return (
    <Container size="sm" py="xl">
      <Stack align="flex-start">
        <Title order={1}>Practice not found</Title>
        <Anchor component={Link} to="/calendario">
          Back to Calendar
        </Anchor>
      </Stack>
    </Container>
  )
}

function EntrenamientoActivo({ id }: { id: number }) {
  const [cabecera, setCabecera] = useState<Cabecera | null>(null)
  const [armado, setArmado] = useState<Armado | null>(null)
  const [noEncontrado, setNoEncontrado] = useState(false)
  const [errorCarga, setErrorCarga] = useState<string | null>(null)
  const [intento, setIntento] = useState(0)
  const [estadoGuardado, setEstadoGuardado] = useState<EstadoGuardado>('guardado')
  const [errorGuardado, setErrorGuardado] = useState<string | null>(null)
  const [errorActualizar, setErrorActualizar] = useState<string | null>(null)
  const [recargando, setRecargando] = useState(false)
  const [actualizando, setActualizando] = useState(false)
  const [eligiendo, setEligiendo] = useState(false)
  const [tituloLibre, setTituloLibre] = useState('')
  const [errorLibre, setErrorLibre] = useState<string | null>(null)
  const [equipoId, setEquipoId] = useState<number | null>(null)
  const [plantel, setPlantel] = useState<Jugadora[] | null>(null)
  const [errorPlantel, setErrorPlantel] = useState<string | null>(null)
  const [intentoPlantel, setIntentoPlantel] = useState(0)
  const [animando, setAnimando] = useState<string | null>(null)

  const armadoRef = useRef<Armado | null>(null)
  const versionRef = useRef(0)
  const estadoRef = useRef<EstadoGuardado>('guardado')
  // Hay un pedido de escritura (PUT o POST de actualizar) en curso.
  const guardandoRef = useRef(false)
  const sinGuardarRef = useRef(false)
  const conflictoRef = useRef(false)
  const actualizandoRef = useRef(false)
  const soloLecturaRef = useRef(false)
  // Cola de escrituras: nunca hay dos pedidos a la vez; cada uno espera al anterior.
  const colaRef = useRef<Promise<void>>(Promise.resolve())
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const vigenteRef = useRef(true)
  const contadorRef = useRef(0)

  const poner = useCallback((estado: EstadoGuardado) => {
    estadoRef.current = estado
    setEstadoGuardado(estado)
  }, [])

  const cancelarTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const cargar = useCallback((cargado: EntrenamientoCompleto) => {
    const nuevo = armadoDe(cargado)
    armadoRef.current = nuevo
    versionRef.current = cargado.version
    conflictoRef.current = false
    sinGuardarRef.current = false
    soloLecturaRef.current = cargado.estado === 'REALIZADO'
    setArmado(nuevo)
    setCabecera({ equipoNombre: cargado.equipoNombre, estado: cargado.estado })
    setEquipoId(cargado.equipoId)
    setErrorGuardado(null)
    estadoRef.current = 'guardado'
    setEstadoGuardado('guardado')
  }, [])

  useEffect(() => {
    let vigente = true
    trasGuardar(() => pedir<EntrenamientoCompleto>(`/api/entrenamientos/${id}`)).then(
      (cargado) => {
        if (!vigente) return
        cargar(cargado)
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
  }, [id, intento, cargar])

  // El plantel se pide una vez para toda la pantalla, y solo si algún bloque tiene jugadoras en su dibujo.
  const soloLectura = cabecera?.estado === 'REALIZADO'
  const hayJugadoras = armado?.bloques.some((b) => jugadorasDelDibujo(b.ejercicio?.dibujo).length > 0) ?? false
  const necesitaPlantel = hayJugadoras && equipoId !== null && !soloLectura
  useEffect(() => {
    if (!necesitaPlantel || equipoId === null) return
    let vigente = true
    pedir<Equipo>(`/api/equipos/${equipoId}`).then(
      (equipo) => {
        if (!vigente) return
        setPlantel(equipo.jugadoras)
        setErrorPlantel(null)
      },
      (e: unknown) => {
        if (vigente) setErrorPlantel(detalleDe(e))
      },
    )
    return () => {
      vigente = false
    }
  }, [necesitaPlantel, equipoId, intentoPlantel])

  // Programa el guardado a los 2 s con la función que guarda. Con datos inválidos no programa nada.
  const programarCon = useCallback(
    (guardarAhora: () => Promise<void>) => {
      if (conflictoRef.current || armadoRef.current === null) return
      cancelarTimer()
      setErrorGuardado(null)
      if (!esValido(armadoRef.current)) {
        poner('invalido')
        return
      }
      poner('pendiente')
      // Con un pedido en curso, al volver la respuesta se reprograma.
      if (!guardandoRef.current) {
        timerRef.current = setTimeout(() => {
          timerRef.current = null
          void guardarAhora()
        }, ESPERA_GUARDADO_MS)
      }
    },
    [cancelarTimer, poner],
  )

  const guardar = useCallback((): Promise<void> => {
    function encolar(): Promise<void> {
      const tarea = async () => {
        cancelarTimer()
        const enviado = armadoRef.current
        if (enviado === null || conflictoRef.current || !sinGuardarRef.current) return
        if (!esValido(enviado)) {
          poner('invalido')
          return
        }
        guardandoRef.current = true
        sinGuardarRef.current = false
        poner('guardando')
        setErrorGuardado(null)
        try {
          const respuesta = await pedir<EntrenamientoCompleto>(`/api/entrenamientos/${id}`, {
            metodo: 'PUT',
            cuerpo: cuerpoDe(enviado, versionRef.current),
          })
          guardandoRef.current = false
          versionRef.current = respuesta.version
          // Se fusiona siempre, aunque ya se haya salido de la página: lo que se editó mientras tanto no se pierde.
          const fusionado = fusionar(armadoRef.current ?? enviado, enviado, respuesta)
          armadoRef.current = fusionado
          setArmado(fusionado)
          setCabecera({ equipoNombre: respuesta.equipoNombre, estado: respuesta.estado })
          if (!sinGuardarRef.current) {
            poner('guardado')
          } else if (vigenteRef.current) {
            programarCon(encolar)
          } else {
            void encolar()
          }
        } catch (e) {
          guardandoRef.current = false
          if (e instanceof ErrorApi && e.status === 409) {
            cancelarTimer()
            conflictoRef.current = true
            poner('conflicto')
            setErrorGuardado(null)
          } else {
            sinGuardarRef.current = true
            poner('error')
            setErrorGuardado(detalleDe(e))
          }
        }
      }
      const siguiente = colaRef.current.then(tarea)
      colaRef.current = siguiente
      registrarGuardado(siguiente)
      return siguiente
    }
    return encolar()
  }, [id, cancelarTimer, poner, programarCon])

  // Al salir de la página no se espera el guardado automático: lo pendiente válido se manda en el momento.
  useEffect(() => {
    vigenteRef.current = true
    return () => {
      vigenteRef.current = false
      cancelarTimer()
      if (
        sinGuardarRef.current &&
        !conflictoRef.current &&
        armadoRef.current !== null &&
        esValido(armadoRef.current)
      ) {
        void guardar()
      }
    }
  }, [guardar, cancelarTimer])

  // Toda edición pasa por acá: actualiza el armado y programa el guardado.
  const editar = useCallback(
    (cambio: (actual: Armado) => Armado) => {
      const actual = armadoRef.current
      if (actual === null || soloLecturaRef.current) return
      const siguiente = cambio(actual)
      armadoRef.current = siguiente
      setArmado(siguiente)
      sinGuardarRef.current = true
      programarCon(guardar)
    },
    [programarCon, guardar],
  )

  const editarBloque = useCallback(
    (clave: string, cambio: Partial<BloqueArmado>) =>
      editar((a) => ({ ...a, bloques: a.bloques.map((b) => (b.clave === clave ? { ...b, ...cambio } : b)) })),
    [editar],
  )

  function mover(clave: string, desplazamiento: -1 | 1) {
    editar((a) => {
      const i = a.bloques.findIndex((b) => b.clave === clave)
      const j = i + desplazamiento
      if (i === -1 || j < 0 || j >= a.bloques.length) return a
      const bloques = [...a.bloques]
      ;[bloques[i], bloques[j]] = [bloques[j], bloques[i]]
      return { ...a, bloques }
    })
  }

  function agregar(bloque: Omit<BloqueArmado, 'clave'>) {
    contadorRef.current += 1
    const clave = `nuevo${contadorRef.current}`
    editar((a) => ({ ...a, bloques: [...a.bloques, { clave, ...bloque }] }))
  }

  function agregarDeBiblioteca(ejercicio: EjercicioResumen) {
    agregar({
      id: null,
      tipo: 'EJERCICIO',
      titulo: ejercicio.nombre,
      duracion: ejercicio.duracionMinutos ?? '',
      notas: '',
      ejercicioId: ejercicio.id,
      ejercicio: null,
      miniatura: ejercicio.miniatura,
      asignaciones: [],
    })
    setEligiendo(false)
  }

  function agregarLibre(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (tituloLibre.trim() === '') {
      setErrorLibre('Title is required')
      return
    }
    agregar({
      id: null,
      tipo: 'LIBRE',
      titulo: tituloLibre,
      duracion: '',
      notas: '',
      ejercicioId: null,
      ejercicio: null,
      asignaciones: [],
    })
    setTituloLibre('')
    setErrorLibre(null)
  }

  // Primero guarda lo pendiente (el bloque nuevo recién ahí tiene id) y después pide la actualización.
  const actualizar = useCallback(
    async (clave: string) => {
      if (actualizandoRef.current || soloLecturaRef.current) return
      actualizandoRef.current = true
      setActualizando(true)
      setErrorActualizar(null)
      try {
        for (;;) {
          await colaRef.current
          if (!vigenteRef.current || conflictoRef.current || armadoRef.current === null) return
          if (!sinGuardarRef.current) break
          if (!esValido(armadoRef.current)) {
            cancelarTimer()
            poner('invalido')
            return
          }
          await guardar()
          const estado = estadoRef.current
          if (estado === 'error' || estado === 'conflicto' || estado === 'invalido') return
        }
        const tarea = async () => {
          cancelarTimer()
          const bloque = armadoRef.current?.bloques.find((b) => b.clave === clave)
          if (!vigenteRef.current || conflictoRef.current || bloque === undefined || bloque.id === null) return
          const bloqueId = bloque.id
          guardandoRef.current = true
          poner('guardando')
          setErrorGuardado(null)
          try {
            const respuesta = await pedir<EntrenamientoCompleto>(
              `/api/entrenamientos/${id}/bloques/${bloqueId}/actualizar`,
              { metodo: 'POST', cuerpo: { version: versionRef.current } },
            )
            guardandoRef.current = false
            versionRef.current = respuesta.version
            const recibido = respuesta.bloques.find((b) => b.id === bloqueId)
            const actual = armadoRef.current
            if (recibido !== undefined && actual !== null) {
              // Solo cambia lo que trae la biblioteca; lo editado mientras tanto queda como está.
              const nuevo: Armado = {
                ...actual,
                bloques: actual.bloques.map((b) => (b.clave === clave ? conBiblioteca(b, recibido) : b)),
              }
              armadoRef.current = nuevo
              setArmado(nuevo)
            }
            terminarSinPut()
          } catch (e) {
            guardandoRef.current = false
            if (e instanceof ErrorApi && e.status === 409) {
              cancelarTimer()
              conflictoRef.current = true
              poner('conflicto')
            } else {
              setErrorActualizar(detalleDe(e))
              terminarSinPut()
            }
          }
        }
        // Si quedó algo sin guardar se reprograma; si no, vuelve a "Guardado".
        function terminarSinPut() {
          if (!sinGuardarRef.current) {
            poner('guardado')
          } else if (vigenteRef.current) {
            programarCon(guardar)
          } else {
            void guardar()
          }
        }
        const siguiente = colaRef.current.then(tarea)
        colaRef.current = siguiente
        await siguiente
      } finally {
        actualizandoRef.current = false
        setActualizando(false)
      }
    },
    [id, cancelarTimer, poner, guardar, programarCon],
  )

  async function cargarVersionGuardada() {
    cancelarTimer()
    setRecargando(true)
    try {
      const actual = await pedir<EntrenamientoCompleto>(`/api/entrenamientos/${id}`)
      if (!vigenteRef.current) return
      cargar(actual)
    } catch (e) {
      if (!vigenteRef.current) return
      setErrorGuardado(detalleDe(e))
    } finally {
      if (vigenteRef.current) setRecargando(false)
    }
  }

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
              leftSection={<RotateCw size={16} aria-hidden="true" />}
              onClick={() => {
                setErrorCarga(null)
                setIntento((n) => n + 1)
              }}
            >
              Retry
            </Button>
            <Anchor component={Link} to="/calendario">
              Back to Calendar
            </Anchor>
          </Group>
        </Stack>
      </Container>
    )
  }

  if (armado === null || cabecera === null) {
    return (
      <Container size="sm" py="xl">
        <Loader aria-label="Loading" />
      </Container>
    )
  }

  const { minutos, sinDuracion } = tiempoTotal(armado.bloques)
  const materiales = materialesDe(armado.bloques)
  const bloqueAnimado = animando === null ? null : (armado.bloques.find((b) => b.clave === animando) ?? null)
  const sinActualizar = actualizando || estadoGuardado === 'invalido' || estadoGuardado === 'conflicto'
  const tonoEstado =
    estadoGuardado === 'error' || estadoGuardado === 'conflicto'
      ? 'error'
      : estadoGuardado === 'pendiente' || estadoGuardado === 'invalido'
        ? 'warn'
        : estadoGuardado === 'guardando'
          ? 'muted'
          : 'ok'

  return (
    <Container size="xl" py="md">
      <Stack gap="lg">
        <Anchor component={Link} to="/calendario" style={{ alignSelf: 'flex-start' }} fw={600} size="sm">
          Back to Calendar
        </Anchor>

        <Card withBorder padding="lg">
          <Group justify="space-between" align="center" gap="md" wrap="wrap">
            <Stack gap={4}>
              <Text className="vc-eyebrow">Practice plan</Text>
              <Group gap="sm" wrap="wrap">
                <Title order={1} fz={{ base: 26, sm: 32 }}>
                  {cabecera.equipoNombre}
                </Title>
                {cabecera.estado === 'CANCELADO' && (
                  <Badge color="gray" variant="light">
                    Canceled
                  </Badge>
                )}
                {soloLectura && (
                  <Badge color="green" variant="light">
                    Completed
                  </Badge>
                )}
              </Group>
            </Stack>
            <Group gap="xs" wrap="wrap">
              {!soloLectura && (
                <>
                  <Text
                    component="span"
                    className="vc-pill-estado"
                    data-tone={tonoEstado}
                    role="status"
                  >
                    {TEXTO_ESTADO[estadoGuardado]}
                  </Text>
                  {estadoGuardado === 'error' && (
                    <Button
                      size="xs"
                      variant="default"
                      leftSection={<RotateCw size={14} aria-hidden="true" />}
                      onClick={() => void guardar()}
                    >
                      Retry
                    </Button>
                  )}
                </>
              )}
              <Button
                component={Link}
                to={`/entrenamientos/${id}/registro`}
                variant={soloLectura ? 'filled' : 'default'}
                size="sm"
                leftSection={<ClipboardCheck size={16} aria-hidden="true" />}
              >
                Open Log
              </Button>
              {cabecera.estado !== 'CANCELADO' && (
                <Button
                  component={Link}
                  to={`/entrenamientos/${id}/cancha`}
                  variant={soloLectura ? 'default' : 'filled'}
                  size="sm"
                  leftSection={<Play size={16} aria-hidden="true" />}
                >
                  Open Court Mode
                </Button>
              )}
            </Group>
          </Group>
        </Card>

        {soloLectura && (
          <Alert color="blue" radius="lg" title="This practice is completed">
            <Group justify="space-between" align="center" wrap="wrap">
              <Text size="sm">
                This plan is read-only. To edit it, reopen it as planned from the session log first.
              </Text>
              <Anchor component={Link} to={`/entrenamientos/${id}/registro`} size="sm" fw={600}>
                Go to Session Log
              </Anchor>
            </Group>
          </Alert>
        )}

        {estadoGuardado === 'conflicto' && (
          <Alert color="red" radius="lg" role="alert" title="Another device saved this practice">
            <Group justify="space-between" align="center" wrap="wrap">
              <Text size="sm">
                Auto-save was paused to avoid overwriting saved changes. You can load the saved version
                (unsaved changes on this screen will be lost).
              </Text>
              <Button
                color="red"
                variant="outline"
                size="xs"
                loading={recargando}
                onClick={() => void cargarVersionGuardada()}
              >
                Load saved version
              </Button>
            </Group>
          </Alert>
        )}

        {errorGuardado !== null && (
          <Alert color="red" radius="lg" role="alert">
            {errorGuardado}
          </Alert>
        )}

        {errorPlantel !== null && (
          <Alert color="red" radius="lg" role="alert" title="Could not load roster">
            <Group justify="space-between" align="center" wrap="wrap">
              <Text size="sm">{errorPlantel}</Text>
              <Button
                color="red"
                variant="outline"
                size="xs"
                onClick={() => {
                  setErrorPlantel(null)
                  setIntentoPlantel((n) => n + 1)
                }}
              >
                Retry loading roster
              </Button>
            </Group>
          </Alert>
        )}

        {errorActualizar !== null && (
          <Alert color="red" radius="lg" role="alert">
            {errorActualizar}
          </Alert>
        )}

        <Grid gap="lg" align="flex-start">
          <Grid.Col span={{ base: 12, lg: 8 }}>
            <Stack gap="md">
              <Card withBorder padding="md">
                <Stack gap="sm">
                  <Text className="vc-section-label">Session details</Text>
                  <Group align="flex-start" grow>
                    <TextInput
                      label="Date"
                      type="date"
                      required
                      max="9999-12-31"
                      disabled={soloLectura}
                      value={armado.fecha}
                      error={errorDeFecha(armado.fecha)}
                      onChange={(e) => {
                        const fecha = e.currentTarget.value
                        editar((a) => ({ ...a, fecha }))
                      }}
                    />
                    <TextInput
                      label="Time"
                      type="time"
                      disabled={soloLectura}
                      value={armado.hora}
                      onChange={(e) => {
                        const hora = e.currentTarget.value
                        editar((a) => ({ ...a, hora }))
                      }}
                    />
                  </Group>
                  <Textarea
                    label="Goal"
                    maxLength={500}
                    autosize
                    minRows={2}
                    disabled={soloLectura}
                    value={armado.objetivo}
                    onChange={(e) => {
                      const objetivo = e.currentTarget.value
                      editar((a) => ({ ...a, objetivo }))
                    }}
                  />
                </Stack>
              </Card>

              <Text className="vc-section-label" px={4}>
                Ordered practice blocks
              </Text>

              {armado.bloques.length === 0 && (
                <Card withBorder padding="lg">
                  <Text c="dimmed">This practice does not have any blocks yet.</Text>
                </Card>
              )}

              {armado.bloques.map((b, i) => {
                const contenido = (
                  <Stack gap="xs" style={{ flex: 1, minWidth: 0, width: '100%' }}>
                    {b.tipo === 'LIBRE' ? (
                      <Group align="flex-start" wrap="nowrap">
                        <TextInput
                          label="Title"
                          maxLength={100}
                          disabled={soloLectura}
                          value={b.titulo}
                          error={errorDeTitulo(b)}
                          style={{ flex: 1 }}
                          onChange={(e) => editarBloque(b.clave, { titulo: e.currentTarget.value })}
                        />
                        <Badge variant="default" mt={28}>
                          Free block
                        </Badge>
                      </Group>
                    ) : (
                      <Group gap="xs" wrap="wrap" align="center">
                        <Badge variant="light" color="teal" size="sm">
                          {i + 1}
                        </Badge>
                        <Title order={3} size="h4" style={{ overflowWrap: 'anywhere' }}>
                          {b.titulo}
                        </Title>
                      </Group>
                    )}
                    <NumberInput
                      label="Duration (minutes)"
                      min={1}
                      max={180}
                      allowDecimal={false}
                      allowNegative={false}
                      clampBehavior="none"
                      disabled={soloLectura}
                      w={180}
                      value={b.duracion}
                      error={errorDeDuracion(b)}
                      onChange={(v) => editarBloque(b.clave, { duracion: v })}
                    />
                    <Textarea
                      label="Notes"
                      maxLength={4000}
                      autosize
                      minRows={2}
                      disabled={soloLectura}
                      value={b.notas}
                      onChange={(e) => editarBloque(b.clave, { notas: e.currentTarget.value })}
                    />
                    {b.ejercicio !== null && (
                      <AsignarNombres
                        bloque={b}
                        plantel={soloLectura ? null : plantel}
                        alAsignar={(elementoId, jugadora) =>
                          editar((a) => ({
                            ...a,
                            bloques: a.bloques.map((x) => (x.clave === b.clave ? asignar(x, elementoId, jugadora) : x)),
                          }))
                        }
                      />
                    )}
                    <Group
                      gap="xs"
                      pt="xs"
                      style={{ borderTop: '1px solid var(--mantine-color-default-border)' }}
                    >
                      {!soloLectura && (
                        <>
                          <Button
                            variant="default"
                            size="xs"
                            leftSection={<ArrowUp size={13} aria-hidden="true" />}
                            aria-label={`Move up ${b.titulo}`}
                            disabled={i === 0}
                            onClick={() => mover(b.clave, -1)}
                          >
                            Move up
                          </Button>
                          <Button
                            variant="default"
                            size="xs"
                            leftSection={<ArrowDown size={13} aria-hidden="true" />}
                            aria-label={`Move down ${b.titulo}`}
                            disabled={i === armado.bloques.length - 1}
                            onClick={() => mover(b.clave, 1)}
                          >
                            Move down
                          </Button>
                          <Button
                            variant="subtle"
                            color="red"
                            size="xs"
                            aria-label={`Remove ${b.titulo}`}
                            onClick={() =>
                              editar((a) => ({ ...a, bloques: a.bloques.filter((x) => x.clave !== b.clave) }))
                            }
                          >
                            Remove
                          </Button>
                        </>
                      )}
                      {b.ejercicio !== null && (
                        <Button
                          variant="light"
                          size="xs"
                          leftSection={<Play size={13} aria-hidden="true" />}
                          aria-label={`View animation for ${b.titulo}`}
                          onClick={() => setAnimando(b.clave)}
                        >
                          View animation
                        </Button>
                      )}
                      {!soloLectura && b.ejercicioId !== null && (
                        <Button
                          variant="default"
                          size="xs"
                          aria-label={`Update ${b.titulo} from library`}
                          disabled={sinActualizar}
                          onClick={() => void actualizar(b.clave)}
                        >
                          Update from library
                        </Button>
                      )}
                    </Group>
                  </Stack>
                )
                return (
                  <Card
                    key={b.clave}
                    withBorder
                    padding="md"
                    role="group"
                    aria-label={`Block ${i + 1}: ${b.titulo}`}
                    style={
                      b.tipo === 'EJERCICIO'
                        ? { borderLeft: '4px solid var(--mantine-primary-color-filled)' }
                        : undefined
                    }
                  >
                    {b.tipo === 'EJERCICIO' ? (
                      <Flex direction={{ base: 'column', sm: 'row' }} align="flex-start" gap="md">
                        <Box
                          w={{ base: '100%', sm: 220 }}
                          p={6}
                          className="vc-panel-suave"
                          style={{ flexShrink: 0 }}
                        >
                          <Box style={{ borderRadius: 8, overflow: 'hidden', lineHeight: 0 }}>
                            <MiniaturaCancha
                              dibujo={b.ejercicio !== null ? b.ejercicio.dibujo : b.miniatura}
                              etiqueta={`Court diagram for ${b.titulo}`}
                              jugadorasGrandes
                            />
                          </Box>
                        </Box>
                        {contenido}
                      </Flex>
                    ) : (
                      contenido
                    )}
                  </Card>
                )
              })}

              {!soloLectura && (
                <Card withBorder padding="md">
                  <Stack gap="md">
                    <Text className="vc-section-label">Add blocks</Text>
                    <Group align="flex-start">
                      <Button leftSection={<Plus size={16} aria-hidden="true" />} onClick={() => setEligiendo(true)}>
                        Add from library
                      </Button>
                    </Group>

                    <form onSubmit={agregarLibre} noValidate>
                      <Group align="flex-end" wrap="wrap">
                        <TextInput
                          label="Free block title"
                          maxLength={100}
                          value={tituloLibre}
                          error={errorLibre}
                          style={{ flex: '1 1 220px' }}
                          onChange={(e) => {
                            setTituloLibre(e.currentTarget.value)
                            setErrorLibre(null)
                          }}
                        />
                        <Button type="submit" variant="default">
                          Add free block
                        </Button>
                      </Group>
                    </form>
                  </Stack>
                </Card>
              )}
            </Stack>
          </Grid.Col>

          <Grid.Col span={{ base: 12, lg: 4 }}>
            <Stack gap="md" style={{ position: 'sticky', top: 76 }}>
              <Card withBorder padding="lg" style={{ borderTop: '3px solid var(--mantine-primary-color-filled)' }}>
                <Stack gap="md">
                  <Stack gap={4}>
                    <Text className="vc-eyebrow">Session summary</Text>
                    <Text fw={800} size="xl">
                      {`Total time: ${minutos} min`}
                    </Text>
                    {sinDuracion > 0 && (
                      <Text size="sm" c="orange" fw={600}>
                        {sinDuracion === 1 ? '1 block without duration' : `${sinDuracion} blocks without duration`}
                      </Text>
                    )}
                  </Stack>

                  <Stack gap="xs" pt="sm" style={{ borderTop: '1px solid var(--mantine-color-default-border)' }}>
                    <Text className="vc-section-label">Auto equipment list</Text>
                    <Text size="xs" c="dimmed">
                      Max needed across any single block
                    </Text>
                    {materiales.length === 0 ? (
                      <Text size="sm" c="dimmed">
                        No equipment
                      </Text>
                    ) : (
                      <SimpleGrid cols={2} spacing="xs">
                        {materiales.map((m) => (
                          <Box key={m.material} className="vc-panel-suave" px="sm" py="xs">
                            <Group gap="xs" wrap="nowrap">
                              <span
                                className="vc-dot"
                                style={{ backgroundColor: colorDeMaterial(m.material) }}
                                aria-hidden="true"
                              />
                              <Text size="sm" fw={700}>{`${nombreDeMaterial(m.material)}: ${m.cantidad}`}</Text>
                            </Group>
                          </Box>
                        ))}
                      </SimpleGrid>
                    )}
                    {hayBloquesSinCopia(armado.bloques) && (
                      <Text size="xs" c="dimmed">
                        Equipment from newly added drills will be included after saving.
                      </Text>
                    )}
                  </Stack>
                </Stack>
              </Card>
            </Stack>
          </Grid.Col>
        </Grid>
      </Stack>

      {bloqueAnimado?.ejercicio != null && (
        <AnimacionBloque
          titulo={bloqueAnimado.titulo}
          dibujo={bloqueAnimado.ejercicio.dibujo}
          nombres={Object.fromEntries(bloqueAnimado.asignaciones.map((a) => [a.elementoId, a.jugadoraNombre]))}
          alCerrar={() => setAnimando(null)}
        />
      )}
      {eligiendo && <ElegirEjercicio alElegir={agregarDeBiblioteca} alCerrar={() => setEligiendo(false)} />}
    </Container>
  )
}

export function Entrenamiento() {
  const { id } = useParams()
  if (id === undefined || !/^\d+$/.test(id)) {
    return <NoEncontrado />
  }
  return <EntrenamientoActivo key={id} id={Number(id)} />
}
