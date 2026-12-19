import {
  Alert,
  Anchor,
  Badge,
  Button,
  Card,
  Container,
  Group,
  Loader,
  NumberInput,
  Stack,
  Switch,
  Text,
  Textarea,
  Title,
} from '@mantine/core'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'

import { pedir } from '../api/cliente'
import { detalleDe, ErrorApi } from '../api/errores'
import { fechaLarga } from '../entrenamientos/fechas'
import { registrarGuardado, trasGuardar } from '../entrenamientos/guardadoPendiente'
import type {
  EstadoEntrenamiento,
  RegistroJugadoraResponse,
  RegistroRequest,
  RegistroResponse,
  TipoBloque,
} from '../entrenamientos/tipos'

const ESPERA_GUARDADO_MS = 2000
const MINUTOS_MAXIMOS = 600
const MINUTOS_INVALIDOS = 'invalido'
const NOTA_GENERAL_MAXIMA = 4000

type EstadoGuardado = 'guardado' | 'pendiente' | 'guardando' | 'error' | 'conflicto' | 'invalido'

const TEXTO_ESTADO_GUARDADO: Record<EstadoGuardado, string> = {
  guardado: 'Guardado',
  pendiente: 'Cambios sin guardar',
  guardando: 'Guardando…',
  error: 'No se pudo guardar',
  conflicto: 'No se pudo guardar',
  invalido: 'Hay datos para corregir',
}

const BADGE_ESTADO: Record<EstadoEntrenamiento, { color: string; texto: string }> = {
  PLANIFICADO: { color: 'blue', texto: 'Planificado' },
  REALIZADO: { color: 'green', texto: 'Realizado' },
  CANCELADO: { color: 'gray', texto: 'Cancelado' },
}

interface Cabecera {
  equipoNombre: string
  fecha: string
  hora: string | null
  objetivo: string | null
  estado: EstadoEntrenamiento
}

interface BloqueBorrador {
  bloqueId: number
  tipo: TipoBloque
  titulo: string
  duracionMinutos: number | null
  hecho: boolean
  /** '' = sin minutos reales; es el valor que maneja el NumberInput. */
  minutosReales: number | string
}

interface Borrador {
  notaGeneral: string
  bloques: BloqueBorrador[]
}

function leerMinutos(valor: number | string): number | null | typeof MINUTOS_INVALIDOS {
  let numero: number
  if (typeof valor === 'number') {
    numero = valor
  } else {
    const texto = valor.trim()
    if (texto === '') return null
    if (!/^\d+$/.test(texto)) return MINUTOS_INVALIDOS
    numero = Number(texto)
  }
  return Number.isInteger(numero) && numero >= 0 && numero <= MINUTOS_MAXIMOS ? numero : MINUTOS_INVALIDOS
}

function errorDeMinutos(valor: number | string): string | null {
  return leerMinutos(valor) === MINUTOS_INVALIDOS ? 'Tiene que ser un número entero de 0 a 600' : null
}

function errorDeNotaGeneral(nota: string): string | null {
  return nota.trim().length > NOTA_GENERAL_MAXIMA
    ? 'La nota general no puede superar los 4000 caracteres'
    : null
}

function esValido(borrador: Borrador): boolean {
  return (
    errorDeNotaGeneral(borrador.notaGeneral) === null &&
    borrador.bloques.every((b) => errorDeMinutos(b.minutosReales) === null)
  )
}

function borradorDe(registro: RegistroResponse): Borrador {
  return {
    notaGeneral: registro.notaGeneral ?? '',
    bloques: registro.bloques.map((b) => ({
      bloqueId: b.bloqueId,
      tipo: b.tipo,
      titulo: b.titulo,
      duracionMinutos: b.duracionMinutos,
      hecho: b.hecho,
      minutosReales: b.minutosReales ?? '',
    })),
  }
}

function cuerpoDe(
  borrador: Borrador,
  realizado: boolean,
  version: number | null,
  jugadoras: RegistroJugadoraResponse[],
): RegistroRequest {
  const notaRecortada = borrador.notaGeneral.trim()
  return {
    notaGeneral: notaRecortada === '' ? null : notaRecortada,
    realizado,
    version,
    bloques: borrador.bloques.map((b) => {
      const minutos = leerMinutos(b.minutosReales)
      return {
        bloqueId: b.bloqueId,
        hecho: b.hecho,
        minutosReales: minutos === MINUTOS_INVALIDOS ? null : minutos,
      }
    }),
    jugadoras: jugadoras
      .filter((j) => j.asistencia !== null || (j.nota !== null && j.nota.trim() !== ''))
      .map((j) => ({
        jugadoraId: j.jugadoraId,
        asistencia: j.asistencia,
        nota: j.nota === null || j.nota.trim() === '' ? null : j.nota.trim(),
      })),
  }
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

function RegistroActivo({ id }: { id: number }) {
  const [cabecera, setCabecera] = useState<Cabecera | null>(null)
  const [borrador, setBorrador] = useState<Borrador | null>(null)
  const [noEncontrado, setNoEncontrado] = useState(false)
  const [errorCarga, setErrorCarga] = useState<string | null>(null)
  const [intento, setIntento] = useState(0)
  const [estadoGuardado, setEstadoGuardado] = useState<EstadoGuardado>('guardado')
  const [errorGuardado, setErrorGuardado] = useState<string | null>(null)
  const [recargando, setRecargando] = useState(false)
  const [cambiandoEstado, setCambiandoEstado] = useState(false)

  const borradorRef = useRef<Borrador | null>(null)
  const versionRef = useRef<number | null>(null)
  const estadoServidorRef = useRef<EstadoEntrenamiento>('PLANIFICADO')
  const jugadorasRef = useRef<RegistroJugadoraResponse[]>([])
  const realizadoObjetivoRef = useRef<boolean | null>(null)
  const guardandoRef = useRef(false)
  const sinGuardarRef = useRef(false)
  const conflictoRef = useRef(false)
  // Cola de escrituras: nunca hay dos PUT a la vez; cada uno espera al anterior.
  const colaRef = useRef<Promise<void>>(Promise.resolve())
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const vigenteRef = useRef(true)

  const cancelarTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const cargar = useCallback((cargado: RegistroResponse) => {
    const nuevo = borradorDe(cargado)
    borradorRef.current = nuevo
    versionRef.current = cargado.version
    estadoServidorRef.current = cargado.estado
    jugadorasRef.current = cargado.jugadoras
    realizadoObjetivoRef.current = null
    conflictoRef.current = false
    sinGuardarRef.current = false
    setBorrador(nuevo)
    setCabecera({
      equipoNombre: cargado.equipoNombre,
      fecha: cargado.fecha,
      hora: cargado.hora,
      objetivo: cargado.objetivo,
      estado: cargado.estado,
    })
    setErrorGuardado(null)
    setEstadoGuardado('guardado')
  }, [])

  useEffect(() => {
    let vigente = true
    trasGuardar(() => pedir<RegistroResponse>(`/api/entrenamientos/${id}/registro`)).then(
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

  // Programa el guardado a los 2 s con la función que guarda. Con datos inválidos no programa nada.
  const programarCon = useCallback(
    (guardarAhora: () => Promise<void>) => {
      if (conflictoRef.current || borradorRef.current === null || estadoServidorRef.current === 'CANCELADO') return
      cancelarTimer()
      setErrorGuardado(null)
      if (!esValido(borradorRef.current)) {
        setEstadoGuardado('invalido')
        return
      }
      setEstadoGuardado('pendiente')
      // Con un pedido en curso, al volver la respuesta se reprograma.
      if (!guardandoRef.current) {
        timerRef.current = setTimeout(() => {
          timerRef.current = null
          void guardarAhora()
        }, ESPERA_GUARDADO_MS)
      }
    },
    [cancelarTimer],
  )

  const guardar = useCallback((): Promise<void> => {
    function encolar(): Promise<void> {
      const tarea = async () => {
        cancelarTimer()
        const enviado = borradorRef.current
        if (
          enviado === null ||
          conflictoRef.current ||
          !sinGuardarRef.current ||
          estadoServidorRef.current === 'CANCELADO'
        ) {
          return
        }
        if (!esValido(enviado)) {
          setEstadoGuardado('invalido')
          setCambiandoEstado(false)
          return
        }
        const realizado = realizadoObjetivoRef.current ?? estadoServidorRef.current === 'REALIZADO'
        guardandoRef.current = true
        sinGuardarRef.current = false
        setEstadoGuardado('guardando')
        setErrorGuardado(null)
        try {
          const respuesta = await pedir<RegistroResponse>(`/api/entrenamientos/${id}/registro`, {
            metodo: 'PUT',
            cuerpo: cuerpoDe(enviado, realizado, versionRef.current, jugadorasRef.current),
          })
          guardandoRef.current = false
          versionRef.current = respuesta.version
          estadoServidorRef.current = respuesta.estado
          jugadorasRef.current = respuesta.jugadoras
          realizadoObjetivoRef.current = null
          if (vigenteRef.current) {
            setCabecera({
              equipoNombre: respuesta.equipoNombre,
              fecha: respuesta.fecha,
              hora: respuesta.hora,
              objetivo: respuesta.objetivo,
              estado: respuesta.estado,
            })
            setCambiandoEstado(false)
          }
          if (!sinGuardarRef.current) {
            if (vigenteRef.current) setEstadoGuardado('guardado')
          } else if (vigenteRef.current) {
            programarCon(encolar)
          } else {
            void encolar()
          }
        } catch (e) {
          guardandoRef.current = false
          if (vigenteRef.current) setCambiandoEstado(false)
          if (e instanceof ErrorApi && e.status === 409) {
            cancelarTimer()
            conflictoRef.current = true
            realizadoObjetivoRef.current = null
            if (vigenteRef.current) {
              setEstadoGuardado('conflicto')
              setErrorGuardado(null)
            }
          } else {
            sinGuardarRef.current = true
            if (vigenteRef.current) {
              setEstadoGuardado('error')
              setErrorGuardado(detalleDe(e))
            }
          }
        }
      }
      const siguiente = colaRef.current.then(tarea)
      colaRef.current = siguiente
      registrarGuardado(siguiente)
      return siguiente
    }
    return encolar()
  }, [id, cancelarTimer, programarCon])

  // Al salir de la página no se espera el guardado automático: lo pendiente válido se manda en el momento.
  useEffect(() => {
    vigenteRef.current = true
    return () => {
      vigenteRef.current = false
      cancelarTimer()
      if (
        sinGuardarRef.current &&
        !conflictoRef.current &&
        estadoServidorRef.current !== 'CANCELADO' &&
        borradorRef.current !== null &&
        esValido(borradorRef.current)
      ) {
        void guardar()
      }
    }
  }, [guardar, cancelarTimer])

  const editar = useCallback(
    (cambio: (actual: Borrador) => Borrador) => {
      const actual = borradorRef.current
      if (actual === null || estadoServidorRef.current === 'CANCELADO') return
      if (!guardandoRef.current) realizadoObjetivoRef.current = null
      const siguiente = cambio(actual)
      borradorRef.current = siguiente
      setBorrador(siguiente)
      sinGuardarRef.current = true
      programarCon(guardar)
    },
    [programarCon, guardar],
  )

  const editarBloque = useCallback(
    (bloqueId: number, cambio: Partial<BloqueBorrador>) =>
      editar((b) => ({
        ...b,
        bloques: b.bloques.map((x) => (x.bloqueId === bloqueId ? { ...x, ...cambio } : x)),
      })),
    [editar],
  )

  function cambiarEstado(realizado: boolean) {
    if (
      borradorRef.current === null ||
      conflictoRef.current ||
      estadoServidorRef.current === 'CANCELADO' ||
      !esValido(borradorRef.current)
    ) {
      return
    }
    cancelarTimer()
    realizadoObjetivoRef.current = realizado
    sinGuardarRef.current = true
    setCambiandoEstado(true)
    void guardar()
  }

  async function cargarVersionGuardada() {
    cancelarTimer()
    setRecargando(true)
    try {
      const actual = await pedir<RegistroResponse>(`/api/entrenamientos/${id}/registro`)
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

  if (borrador === null || cabecera === null) {
    return (
      <Container size="sm" py="xl">
        <Loader aria-label="Cargando" />
      </Container>
    )
  }

  const cancelado = cabecera.estado === 'CANCELADO'
  const badge = BADGE_ESTADO[cabecera.estado]
  const sinAccionEstado = cambiandoEstado || estadoGuardado === 'invalido' || estadoGuardado === 'conflicto'

  return (
    <Container size="lg" py="md">
      <Stack>
        <Group gap="md">
          <Anchor component={Link} to={`/entrenamientos/${id}`}>
            Volver al armado
          </Anchor>
          <Anchor component={Link} to="/calendario">
            Volver al calendario
          </Anchor>
        </Group>

        <Group justify="space-between" align="flex-start" wrap="wrap">
          <Stack gap={4}>
            <Group gap="sm">
              <Title order={1}>{`Registro — ${cabecera.equipoNombre}`}</Title>
              <Badge color={badge.color}>{badge.texto}</Badge>
            </Group>
            <Text c="dimmed">
              {cabecera.hora !== null ? `${fechaLarga(cabecera.fecha)} · ${cabecera.hora}` : fechaLarga(cabecera.fecha)}
            </Text>
            {cabecera.objetivo !== null && <Text>{cabecera.objetivo}</Text>}
          </Stack>

          {!cancelado && (
            <Group gap="xs">
              <Text
                size="sm"
                c={estadoGuardado === 'error' || estadoGuardado === 'conflicto' ? 'red' : 'dimmed'}
                role="status"
              >
                {TEXTO_ESTADO_GUARDADO[estadoGuardado]}
              </Text>
              {estadoGuardado === 'error' && (
                <Button size="xs" variant="default" onClick={() => void guardar()}>
                  Reintentar
                </Button>
              )}
              {cabecera.estado === 'PLANIFICADO' ? (
                <Button
                  color="green"
                  size="sm"
                  loading={cambiandoEstado}
                  disabled={sinAccionEstado}
                  onClick={() => cambiarEstado(true)}
                >
                  Marcar como realizado
                </Button>
              ) : (
                <Button
                  variant="default"
                  size="sm"
                  loading={cambiandoEstado}
                  disabled={sinAccionEstado}
                  onClick={() => cambiarEstado(false)}
                >
                  Volver a planificado
                </Button>
              )}
            </Group>
          )}
        </Group>

        {cancelado && (
          <Alert color="gray" title="Entrenamiento cancelado">
            Este entrenamiento está cancelado. El registro queda de solo lectura y no se puede modificar.
          </Alert>
        )}

        {estadoGuardado === 'conflicto' && (
          <Alert color="red" role="alert" title="Otro dispositivo guardó este registro">
            <Group justify="space-between" align="center" wrap="wrap">
              <Text size="sm">
                Se detuvo el guardado automático para no pisar los cambios guardados. Podés cargar la versión guardada
                (se pierden los cambios de esta pantalla).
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

        <Title order={2} size="h3">
          Bloques
        </Title>

        {borrador.bloques.length === 0 && <Text>Este entrenamiento no tiene bloques.</Text>}

        {borrador.bloques.map((b, i) => (
          <Card key={b.bloqueId} withBorder role="group" aria-label={`Bloque ${i + 1}: ${b.titulo}`}>
            <Stack gap="xs">
              <Group justify="space-between" align="center" wrap="wrap">
                <Group gap="xs">
                  <Title order={3} size="h4">
                    {b.titulo}
                  </Title>
                  {b.tipo === 'LIBRE' ? (
                    <Badge variant="outline">Libre</Badge>
                  ) : (
                    <Badge variant="light">Ejercicio</Badge>
                  )}
                </Group>
                <Text size="sm" c="dimmed">
                  {b.duracionMinutos !== null ? `Previsto: ${b.duracionMinutos} min` : 'Sin duración prevista'}
                </Text>
              </Group>

              <Group align="flex-end" gap="lg" wrap="wrap">
                <Switch
                  label="Hecho"
                  checked={b.hecho}
                  disabled={cancelado}
                  onChange={(e) => {
                    const hecho = e.currentTarget.checked
                    editarBloque(b.bloqueId, { hecho })
                  }}
                />
                <NumberInput
                  label="Minutos reales"
                  min={0}
                  max={MINUTOS_MAXIMOS}
                  allowDecimal={false}
                  allowNegative={false}
                  clampBehavior="none"
                  value={b.minutosReales}
                  error={errorDeMinutos(b.minutosReales)}
                  disabled={cancelado}
                  onChange={(v) => editarBloque(b.bloqueId, { minutosReales: v })}
                />
              </Group>
            </Stack>
          </Card>
        ))}

        <Textarea
          label="Nota general"
          maxLength={NOTA_GENERAL_MAXIMA}
          autosize
          minRows={3}
          disabled={cancelado}
          value={borrador.notaGeneral}
          error={errorDeNotaGeneral(borrador.notaGeneral)}
          onChange={(e) => {
            const notaGeneral = e.currentTarget.value
            editar((b) => ({ ...b, notaGeneral }))
          }}
        />
      </Stack>
    </Container>
  )
}

export function Registro() {
  const { id } = useParams()
  if (id === undefined || !/^\d+$/.test(id)) {
    return <NoEncontrado />
  }
  return <RegistroActivo key={id} id={Number(id)} />
}
