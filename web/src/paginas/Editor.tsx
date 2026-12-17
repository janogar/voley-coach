import { Alert, Anchor, Box, Button, Container, Group, Loader, Stack, Text, Title } from '@mantine/core'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'

import { pedir } from '../api/cliente'
import { detalleDe, ErrorApi } from '../api/errores'
import { Cancha } from '../editor/Cancha'
import { CENTRO_CANCHA, type Punto } from '../editor/coordenadas'
import {
  agregarElemento,
  borrarElemento,
  cambiarColorElemento,
  colorDeElemento,
  type ColorMaterial,
  cuerpoParaGuardar,
  type Dibujo,
  dibujoVacio,
  type EjercicioConDibujo,
  esElementoConColor,
  type ItemPaleta,
  moverElemento,
  normalizarDibujo,
  repartirVarillas,
} from '../editor/modelo'
import { Paleta } from '../editor/Paleta'
import type { EjercicioResumen } from '../ejercicios/tipos'

const ESPERA_GUARDADO_MS = 2000

type EstadoGuardado = 'guardado' | 'pendiente' | 'guardando' | 'error' | 'conflicto'

const TEXTO_ESTADO: Record<EstadoGuardado, string> = {
  guardado: 'Guardado',
  pendiente: 'Cambios sin guardar',
  guardando: 'Guardando…',
  error: 'No se pudo guardar',
  conflicto: 'No se pudo guardar',
}

function NoEncontrado() {
  return (
    <Container size="sm" py="xl">
      <Stack align="flex-start">
        <Title order={1}>Ejercicio no encontrado</Title>
        <Anchor component={Link} to="/ejercicios">
          Volver a la biblioteca
        </Anchor>
      </Stack>
    </Container>
  )
}

function EditorActivo({ id }: { id: number }) {
  const [ejercicio, setEjercicio] = useState<EjercicioResumen | null>(null)
  const [dibujo, setDibujo] = useState<Dibujo>(() => dibujoVacio())
  const [seleccionadoId, setSeleccionadoId] = useState<string | null>(null)
  const [noEncontrado, setNoEncontrado] = useState(false)
  const [errorCarga, setErrorCarga] = useState<string | null>(null)
  const [intento, setIntento] = useState(0)
  const [estadoGuardado, setEstadoGuardado] = useState<EstadoGuardado>('guardado')
  const [errorGuardado, setErrorGuardado] = useState<string | null>(null)
  const [recargando, setRecargando] = useState(false)

  const ejercicioRef = useRef<EjercicioResumen | null>(null)
  const versionRef = useRef(0)
  const dibujoRef = useRef<Dibujo>(dibujo)
  const conflictoRef = useRef(false)
  const guardandoRef = useRef(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const vigenteRef = useRef(true)

  const cancelarTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  useEffect(() => {
    vigenteRef.current = true
    pedir<EjercicioConDibujo>(`/api/ejercicios/${id}`).then(
      (cargado) => {
        if (!vigenteRef.current) return
        const normalizado = normalizarDibujo(cargado.dibujo)
        ejercicioRef.current = cargado
        versionRef.current = cargado.version
        dibujoRef.current = normalizado
        conflictoRef.current = false
        guardandoRef.current = false
        setEjercicio(cargado)
        setDibujo(normalizado)
        setNoEncontrado(false)
        setErrorCarga(null)
        setEstadoGuardado('guardado')
        setErrorGuardado(null)
      },
      (e: unknown) => {
        if (!vigenteRef.current) return
        if (e instanceof ErrorApi && e.status === 404) {
          setNoEncontrado(true)
          setErrorCarga(null)
        } else {
          setErrorCarga(detalleDe(e))
        }
      },
    )
    return () => {
      vigenteRef.current = false
      cancelarTimer()
    }
  }, [id, intento, cancelarTimer])

  const guardarAhora = useCallback(async () => {
    async function intentar() {
      cancelarTimer()
      const ej = ejercicioRef.current
      if (ej === null || guardandoRef.current || conflictoRef.current) {
        return
      }
      const dibujoEnviado = dibujoRef.current
      const versionEnviada = versionRef.current
      guardandoRef.current = true
      setEstadoGuardado('guardando')
      setErrorGuardado(null)

      try {
        const respuesta = await pedir<EjercicioConDibujo>(`/api/ejercicios/${ej.id}`, {
          metodo: 'PUT',
          cuerpo: cuerpoParaGuardar(ej, dibujoEnviado, versionEnviada),
        })
        if (!vigenteRef.current) return
        guardandoRef.current = false
        versionRef.current = respuesta.version
        ejercicioRef.current = respuesta
        setEjercicio(respuesta)
        if (dibujoRef.current !== dibujoEnviado && !conflictoRef.current) {
          setEstadoGuardado('pendiente')
          timerRef.current = setTimeout(() => {
            timerRef.current = null
            void intentar()
          }, ESPERA_GUARDADO_MS)
        } else {
          setEstadoGuardado('guardado')
        }
      } catch (e) {
        if (!vigenteRef.current) return
        guardandoRef.current = false
        if (e instanceof ErrorApi && e.status === 409) {
          cancelarTimer()
          conflictoRef.current = true
          setEstadoGuardado('conflicto')
          setErrorGuardado(null)
        } else {
          setEstadoGuardado('error')
          setErrorGuardado(detalleDe(e))
        }
      }
    }
    await intentar()
  }, [cancelarTimer])

  const aplicarCambio = useCallback(
    (nuevoDibujo: Dibujo) => {
      dibujoRef.current = nuevoDibujo
      setDibujo(nuevoDibujo)
      if (conflictoRef.current) {
        return
      }
      setEstadoGuardado('pendiente')
      setErrorGuardado(null)
      cancelarTimer()
      if (!guardandoRef.current) {
        timerRef.current = setTimeout(() => {
          timerRef.current = null
          void guardarAhora()
        }, ESPERA_GUARDADO_MS)
      }
    },
    [cancelarTimer, guardarAhora],
  )

  const agregarEnPosicion = useCallback(
    (item: ItemPaleta, posicion: Punto) => {
      const { dibujo: siguiente, id: nuevoId } = agregarElemento(dibujoRef.current, item, posicion)
      if (nuevoId === null) return
      aplicarCambio(siguiente)
      setSeleccionadoId(nuevoId)
    },
    [aplicarCambio],
  )

  const agregarEnCentro = useCallback(
    (item: ItemPaleta) => {
      agregarEnPosicion(item, CENTRO_CANCHA)
    },
    [agregarEnPosicion],
  )

  const mover = useCallback(
    (elementoId: string, posicion: Punto) => {
      const siguiente = moverElemento(dibujoRef.current, elementoId, posicion)
      if (siguiente === dibujoRef.current) return
      aplicarCambio(siguiente)
    },
    [aplicarCambio],
  )

  const borrarSeleccionado = useCallback(() => {
    if (seleccionadoId === null) return
    aplicarCambio(borrarElemento(dibujoRef.current, seleccionadoId))
    setSeleccionadoId(null)
  }, [seleccionadoId, aplicarCambio])

  const cambiarColorSeleccionado = useCallback(
    (color: ColorMaterial) => {
      if (seleccionadoId === null) return
      const siguiente = cambiarColorElemento(dibujoRef.current, seleccionadoId, color)
      if (siguiente === dibujoRef.current) return
      aplicarCambio(siguiente)
    },
    [seleccionadoId, aplicarCambio],
  )

  const distribuirVarillas = useCallback(() => {
    const siguiente = repartirVarillas(dibujoRef.current)
    if (siguiente === dibujoRef.current) return
    aplicarCambio(siguiente)
  }, [aplicarCambio])

  useEffect(() => {
    if (seleccionadoId === null) return
    function manejarTecla(e: KeyboardEvent) {
      if (e.key !== 'Delete' && e.key !== 'Backspace') return
      const destino = e.target as HTMLElement | null
      if (
        destino !== null &&
        (destino.tagName === 'INPUT' || destino.tagName === 'TEXTAREA' || destino.isContentEditable)
      ) {
        return
      }
      e.preventDefault()
      borrarSeleccionado()
    }
    window.addEventListener('keydown', manejarTecla)
    return () => window.removeEventListener('keydown', manejarTecla)
  }, [seleccionadoId, borrarSeleccionado])

  async function cargarVersionGuardada() {
    cancelarTimer()
    setRecargando(true)
    try {
      const actual = await pedir<EjercicioConDibujo>(`/api/ejercicios/${id}`)
      if (!vigenteRef.current) return
      const normalizado = normalizarDibujo(actual.dibujo)
      ejercicioRef.current = actual
      versionRef.current = actual.version
      dibujoRef.current = normalizado
      conflictoRef.current = false
      setEjercicio(actual)
      setDibujo(normalizado)
      setSeleccionadoId(null)
      setEstadoGuardado('guardado')
      setErrorGuardado(null)
    } catch (e) {
      if (!vigenteRef.current) return
      setErrorGuardado(detalleDe(e))
    } finally {
      if (vigenteRef.current) {
        setRecargando(false)
      }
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
            <Anchor component={Link} to="/ejercicios">
              Volver a la biblioteca
            </Anchor>
          </Group>
        </Stack>
      </Container>
    )
  }

  if (ejercicio === null) {
    return (
      <Container size="sm" py="xl">
        <Loader aria-label="Cargando" />
      </Container>
    )
  }

  const elementoSeleccionado =
    seleccionadoId === null ? null : (dibujo.elementos.find((e) => e.id === seleccionadoId) ?? null)
  const colorSeleccionado =
    elementoSeleccionado && esElementoConColor(elementoSeleccionado)
      ? colorDeElemento(elementoSeleccionado)
      : null
  const arosBasquetLlenos =
    dibujo.elementos.filter((e) => e.tipo === 'aroBasquet').length >= 2
  const hayVarillas = dibujo.elementos.some((e) => e.tipo === 'varilla')

  return (
    <Stack gap={0} mih="100vh">
      <Box
        component="header"
        px="md"
        py="xs"
        style={{ borderBottom: '1px solid var(--mantine-color-default-border)' }}
      >
        <Group justify="space-between" wrap="wrap">
          <Group gap="sm">
            <Button component={Link} to="/ejercicios" variant="subtle" size="sm">
              ← Biblioteca
            </Button>
            <Title order={1} size="h4">
              {ejercicio.nombre}
            </Title>
          </Group>
          <Group gap="xs">
            <Text
              size="sm"
              c={estadoGuardado === 'error' || estadoGuardado === 'conflicto' ? 'red' : 'dimmed'}
              role="status"
            >
              {TEXTO_ESTADO[estadoGuardado]}
            </Text>
            {estadoGuardado === 'error' && (
              <Button size="xs" variant="default" onClick={() => void guardarAhora()}>
                Reintentar
              </Button>
            )}
          </Group>
        </Group>
      </Box>

      <Stack p="md" gap="md" style={{ flex: 1 }}>
        {estadoGuardado === 'conflicto' && (
          <Alert color="red" role="alert" title="Otro dispositivo guardó este ejercicio">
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

        {estadoGuardado === 'error' && errorGuardado !== null && (
          <Alert color="red" role="alert">
            {errorGuardado}
          </Alert>
        )}

        {estadoGuardado === 'conflicto' && errorGuardado !== null && (
          <Alert color="red" role="alert">
            {errorGuardado}
          </Alert>
        )}

        <Group align="flex-start" gap="md" wrap="nowrap" style={{ width: '100%' }}>
          <Paleta
            alAgregar={agregarEnCentro}
            haySeleccion={seleccionadoId !== null}
            alBorrarSeleccionado={borrarSeleccionado}
            colorSeleccionado={colorSeleccionado}
            alCambiarColor={cambiarColorSeleccionado}
            arosBasquetLlenos={arosBasquetLlenos}
            hayVarillas={hayVarillas}
            alRepartirVarillas={distribuirVarillas}
          />
          <Cancha
            dibujo={dibujo}
            seleccionadoId={seleccionadoId}
            alSeleccionar={setSeleccionadoId}
            alMover={mover}
            alSoltarNuevo={agregarEnPosicion}
          />
        </Group>
      </Stack>
    </Stack>
  )
}

export function Editor() {
  const { id } = useParams()
  if (id === undefined || !/^\d+$/.test(id)) {
    return <NoEncontrado />
  }
  return <EditorActivo key={id} id={Number(id)} />
}
