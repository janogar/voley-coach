import {
  Alert,
  Anchor,
  Badge,
  Box,
  Button,
  Card,
  Container,
  Flex,
  Group,
  Loader,
  NumberInput,
  Stack,
  Text,
  Textarea,
  TextInput,
  Title,
} from '@mantine/core'
import { ClipboardCheck, Play, RotateCw } from 'lucide-react'
import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'

import { pedir } from '../api/cliente'
import { detalleDe, ErrorApi } from '../api/errores'
import { nombreDeMaterial } from '../ejercicios/textos'
import { MiniaturaCancha } from '../editor/MiniaturaCancha'
import type { Equipo, Jugadora } from '../equipos/tipos'
import type { EjercicioResumen } from '../ejercicios/tipos'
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
  guardado: 'Guardado',
  pendiente: 'Cambios sin guardar',
  guardando: 'Guardando…',
  error: 'No se pudo guardar',
  conflicto: 'No se pudo guardar',
  invalido: 'Hay datos para corregir',
}

interface Cabecera {
  equipoNombre: string
  estado: EstadoEntrenamiento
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
      setErrorLibre('El título es obligatorio')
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

  if (armado === null || cabecera === null) {
    return (
      <Container size="sm" py="xl">
        <Loader aria-label="Cargando" />
      </Container>
    )
  }

  const { minutos, sinDuracion } = tiempoTotal(armado.bloques)
  const materiales = materialesDe(armado.bloques)
  const bloqueAnimado = animando === null ? null : (armado.bloques.find((b) => b.clave === animando) ?? null)
  const sinActualizar = actualizando || estadoGuardado === 'invalido' || estadoGuardado === 'conflicto'

  return (
    <Container size="lg" py="md">
      <Stack>
        <Anchor component={Link} to="/calendario" style={{ alignSelf: 'flex-start' }}>
          Volver al calendario
        </Anchor>

        <Group justify="space-between">
          <Group>
            <Title order={1}>{cabecera.equipoNombre}</Title>
            {cabecera.estado === 'CANCELADO' && <Badge color="gray">Cancelado</Badge>}
            {soloLectura && <Badge color="green">Realizado</Badge>}
          </Group>
          <Group gap="xs">
            {!soloLectura && (
              <>
                <Text
                  size="sm"
                  c={estadoGuardado === 'error' || estadoGuardado === 'conflicto' ? 'red' : 'dimmed'}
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
                    Reintentar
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
              Abrir registro
            </Button>
            {cabecera.estado !== 'CANCELADO' && (
              <Button
                component={Link}
                to={`/entrenamientos/${id}/cancha`}
                variant={soloLectura ? 'default' : 'filled'}
                size="sm"
                leftSection={<Play size={16} aria-hidden="true" />}
              >
                Abrir en la cancha
              </Button>
            )}
          </Group>
        </Group>

        {soloLectura && (
          <Alert color="blue" title="Este entrenamiento está realizado">
            <Group justify="space-between" align="center" wrap="wrap">
              <Text size="sm">
                El plan quedó de solo lectura. Para editarlo, primero volvelo a planificado desde el registro.
              </Text>
              <Anchor component={Link} to={`/entrenamientos/${id}/registro`} size="sm">
                Ir al registro
              </Anchor>
            </Group>
          </Alert>
        )}

        {estadoGuardado === 'conflicto' && (
          <Alert color="red" role="alert" title="Otro dispositivo guardó este entrenamiento">
            <Group justify="space-between" align="center" wrap="wrap">
              <Text size="sm">
                Se detuvo el guardado automático para no pisar los cambios guardados. Podés cargar la versión
                guardada (se pierden los cambios de esta pantalla).
              </Text>
              <Button
                color="red"
                variant="outline"
                size="xs"
                loading={recargando}
                onClick={() => void cargarVersionGuardada()}
              >
                Cargar la versión guardada
              </Button>
            </Group>
          </Alert>
        )}

        {errorGuardado !== null && (
          <Alert color="red" role="alert">
            {errorGuardado}
          </Alert>
        )}

        {errorPlantel !== null && (
          <Alert color="red" role="alert" title="No se pudo cargar el plantel">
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
                Reintentar cargar el plantel
              </Button>
            </Group>
          </Alert>
        )}

        {errorActualizar !== null && (
          <Alert color="red" role="alert">
            {errorActualizar}
          </Alert>
        )}

        <Group align="flex-start" grow>
          <TextInput
            label="Fecha"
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
            label="Hora"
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
          label="Objetivo"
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

        <Stack gap={4}>
          <Text fw={600}>{`Tiempo total: ${minutos} min`}</Text>
          {sinDuracion > 0 && (
            <Text size="sm" c="orange">
              {sinDuracion === 1 ? '1 bloque sin duración' : `${sinDuracion} bloques sin duración`}
            </Text>
          )}
        </Stack>

        <Stack gap={4}>
          <Text fw={600}>Materiales</Text>
          {materiales.length === 0 ? (
            <Text size="sm">Sin materiales</Text>
          ) : (
            <Group gap="md">
              {materiales.map((m) => (
                <Text key={m.material} size="sm">{`${nombreDeMaterial(m.material)}: ${m.cantidad}`}</Text>
              ))}
            </Group>
          )}
          {hayBloquesSinCopia(armado.bloques) && (
            <Text size="xs" c="dimmed">
              Los de los ejercicios recién agregados se suman al guardar.
            </Text>
          )}
        </Stack>

        {armado.bloques.length === 0 && <Text>Este entrenamiento todavía no tiene bloques.</Text>}

        {armado.bloques.map((b, i) => {
          const contenido = (
            <Stack gap="xs" style={{ flex: 1, minWidth: 0, width: '100%' }}>
              {b.tipo === 'LIBRE' ? (
                <Group align="flex-start" wrap="nowrap">
                  <TextInput
                    label="Título"
                    maxLength={100}
                    disabled={soloLectura}
                    value={b.titulo}
                    error={errorDeTitulo(b)}
                    style={{ flex: 1 }}
                    onChange={(e) => editarBloque(b.clave, { titulo: e.currentTarget.value })}
                  />
                  <Badge variant="outline" mt={28}>
                    Libre
                  </Badge>
                </Group>
              ) : (
                <Title order={3} size="h4">
                  {b.titulo}
                </Title>
              )}
              <NumberInput
                label="Duración (minutos)"
                min={1}
                max={180}
                allowDecimal={false}
                allowNegative={false}
                clampBehavior="none"
                disabled={soloLectura}
                value={b.duracion}
                error={errorDeDuracion(b)}
                onChange={(v) => editarBloque(b.clave, { duracion: v })}
              />
              <Textarea
                label="Notas"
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
              <Group gap="xs">
                {!soloLectura && (
                  <>
                    <Button
                      variant="default"
                      size="xs"
                      aria-label={`Subir ${b.titulo}`}
                      disabled={i === 0}
                      onClick={() => mover(b.clave, -1)}
                    >
                      Subir
                    </Button>
                    <Button
                      variant="default"
                      size="xs"
                      aria-label={`Bajar ${b.titulo}`}
                      disabled={i === armado.bloques.length - 1}
                      onClick={() => mover(b.clave, 1)}
                    >
                      Bajar
                    </Button>
                    <Button
                      variant="default"
                      color="red"
                      size="xs"
                      aria-label={`Quitar ${b.titulo}`}
                      onClick={() => editar((a) => ({ ...a, bloques: a.bloques.filter((x) => x.clave !== b.clave) }))}
                    >
                      Quitar
                    </Button>
                  </>
                )}
                {b.ejercicio !== null && (
                  <Button
                    variant="default"
                    size="xs"
                    aria-label={`Ver animación de ${b.titulo}`}
                    onClick={() => setAnimando(b.clave)}
                  >
                    Ver animación
                  </Button>
                )}
                {!soloLectura && b.ejercicioId !== null && (
                  <Button
                    variant="default"
                    size="xs"
                    aria-label={`Actualizar ${b.titulo} desde la biblioteca`}
                    disabled={sinActualizar}
                    onClick={() => void actualizar(b.clave)}
                  >
                    Actualizar desde la biblioteca
                  </Button>
                )}
              </Group>
            </Stack>
          )
          return (
            <Card key={b.clave} withBorder role="group" aria-label={`Bloque ${i + 1}: ${b.titulo}`}>
              {b.tipo === 'EJERCICIO' ? (
                <Flex direction={{ base: 'column', sm: 'row' }} align="flex-start" gap="md">
                  <Box
                    w={{ base: '100%', sm: 220 }}
                    style={{ flexShrink: 0, borderRadius: 'var(--mantine-radius-sm)', overflow: 'hidden' }}
                  >
                    <MiniaturaCancha
                      dibujo={b.ejercicio !== null ? b.ejercicio.dibujo : b.miniatura}
                      etiqueta={`Cancha de ${b.titulo}`}
                      jugadorasGrandes
                    />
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
          <>
            <Group align="flex-start">
              <Button onClick={() => setEligiendo(true)}>Agregar de la biblioteca</Button>
            </Group>

            <form onSubmit={agregarLibre} noValidate>
              <Group align="flex-end">
                <TextInput
                  label="Título del bloque libre"
                  maxLength={100}
                  value={tituloLibre}
                  error={errorLibre}
                  onChange={(e) => {
                    setTituloLibre(e.currentTarget.value)
                    setErrorLibre(null)
                  }}
                />
                <Button type="submit" variant="default">
                  Agregar bloque libre
                </Button>
              </Group>
            </form>
          </>
        )}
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
