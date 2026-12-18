import { Alert, Anchor, Box, Button, Container, Group, Loader, Stack, Text, Title } from '@mantine/core'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'

import { pedir } from '../api/cliente'
import { detalleDe, ErrorApi } from '../api/errores'
import {
  avanzarTiempoAnimacion,
  calcularFotograma,
  duracionDePaso,
  duracionTotalAnimacion,
  resolverPaso,
  tiempoDePaso,
  type TipoRecorrido,
  type VelocidadReproduccion,
} from '../editor/animacion'
import { BarraPasos } from '../editor/BarraPasos'
import { Cancha } from '../editor/Cancha'
import { CENTRO_CANCHA, type Punto } from '../editor/coordenadas'
import {
  agregarElemento,
  agregarPaso,
  alternarVisibilidadElemento,
  borrarElemento,
  borrarPaso,
  cambiarColorElemento,
  cambiarCurvaElemento,
  cambiarDuracionPaso,
  cambiarRecorridoElemento,
  cambiarTamanoRectangulo,
  cambiarTamanoTexto,
  cambiarTextoElemento,
  cambiarTrazoFlecha,
  type ColorMarca,
  cuerpoParaGuardar,
  type Dibujo,
  dibujoVacio,
  type EjercicioConDibujo,
  type EsquinaRectangulo,
  type ExtremoSegmento,
  type ItemPaleta,
  moverElemento,
  moverExtremoSegmento,
  moverPaso,
  normalizarDibujo,
  redimensionarRectanguloDesdeEsquina,
  repartirVarillas,
  type TamanoTexto,
  type TrazoFlecha,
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
  const [pasoIndice, setPasoIndice] = useState(0)
  const [seleccionadoId, setSeleccionadoId] = useState<string | null>(null)
  const [reproduciendo, setReproduciendo] = useState(false)
  const [repetir, setRepetir] = useState(false)
  const [velocidad, setVelocidad] = useState<VelocidadReproduccion>(1)
  const [tiempoAnimacionMs, setTiempoAnimacionMs] = useState<number | null>(null)
  const [noEncontrado, setNoEncontrado] = useState(false)
  const [errorCarga, setErrorCarga] = useState<string | null>(null)
  const [intento, setIntento] = useState(0)
  const [estadoGuardado, setEstadoGuardado] = useState<EstadoGuardado>('guardado')
  const [errorGuardado, setErrorGuardado] = useState<string | null>(null)
  const [recargando, setRecargando] = useState(false)

  const ejercicioRef = useRef<EjercicioResumen | null>(null)
  const versionRef = useRef(0)
  const dibujoRef = useRef<Dibujo>(dibujo)
  const pasoIndiceRef = useRef(0)
  const repetirRef = useRef(false)
  const velocidadRef = useRef<VelocidadReproduccion>(1)
  const tiempoAnimacionMsRef = useRef<number | null>(null)
  const conflictoRef = useRef(false)
  const guardandoRef = useRef(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const vigenteRef = useRef(true)

  const actualizarPasoIndice = useCallback((indice: number) => {
    pasoIndiceRef.current = indice
    setPasoIndice(indice)
  }, [])

  const salirDeAnimacion = useCallback(() => {
    setReproduciendo(false)
    tiempoAnimacionMsRef.current = null
    setTiempoAnimacionMs(null)
  }, [])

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
        actualizarPasoIndice(0)
        salirDeAnimacion()
        setSeleccionadoId(null)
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
  }, [id, intento, cancelarTimer, actualizarPasoIndice, salirDeAnimacion])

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
      if (reproduciendo) return
      salirDeAnimacion()
      const { dibujo: siguiente, id: nuevoId } = agregarElemento(
        dibujoRef.current,
        item,
        posicion,
        pasoIndiceRef.current,
      )
      if (nuevoId === null) return
      aplicarCambio(siguiente)
      setSeleccionadoId(nuevoId)
    },
    [reproduciendo, salirDeAnimacion, aplicarCambio],
  )

  const agregarEnCentro = useCallback(
    (item: ItemPaleta) => {
      agregarEnPosicion(item, CENTRO_CANCHA)
    },
    [agregarEnPosicion],
  )

  const mover = useCallback(
    (elementoId: string, posicion: Punto) => {
      if (reproduciendo) return
      salirDeAnimacion()
      const siguiente = moverElemento(
        dibujoRef.current,
        elementoId,
        posicion,
        pasoIndiceRef.current,
      )
      if (siguiente === dibujoRef.current) return
      aplicarCambio(siguiente)
    },
    [reproduciendo, salirDeAnimacion, aplicarCambio],
  )

  const moverExtremo = useCallback(
    (elementoId: string, extremo: ExtremoSegmento, posicion: Punto) => {
      if (reproduciendo) return
      salirDeAnimacion()
      const siguiente = moverExtremoSegmento(
        dibujoRef.current,
        elementoId,
        extremo,
        posicion,
        pasoIndiceRef.current,
      )
      if (siguiente === dibujoRef.current) return
      aplicarCambio(siguiente)
    },
    [reproduciendo, salirDeAnimacion, aplicarCambio],
  )

  const redimensionarEsquina = useCallback(
    (elementoId: string, esquina: EsquinaRectangulo, posicion: Punto) => {
      if (reproduciendo) return
      salirDeAnimacion()
      const siguiente = redimensionarRectanguloDesdeEsquina(
        dibujoRef.current,
        elementoId,
        esquina,
        posicion,
        pasoIndiceRef.current,
      )
      if (siguiente === dibujoRef.current) return
      aplicarCambio(siguiente)
    },
    [reproduciendo, salirDeAnimacion, aplicarCambio],
  )

  const borrarSeleccionado = useCallback(() => {
    if (reproduciendo || seleccionadoId === null) return
    salirDeAnimacion()
    aplicarCambio(borrarElemento(dibujoRef.current, seleccionadoId))
    setSeleccionadoId(null)
  }, [reproduciendo, seleccionadoId, salirDeAnimacion, aplicarCambio])

  const cambiarColorSeleccionado = useCallback(
    (color: ColorMarca) => {
      if (reproduciendo || seleccionadoId === null) return
      salirDeAnimacion()
      const siguiente = cambiarColorElemento(dibujoRef.current, seleccionadoId, color)
      if (siguiente === dibujoRef.current) return
      aplicarCambio(siguiente)
    },
    [reproduciendo, seleccionadoId, salirDeAnimacion, aplicarCambio],
  )

  const cambiarTrazoSeleccionado = useCallback(
    (trazo: TrazoFlecha) => {
      if (reproduciendo || seleccionadoId === null) return
      salirDeAnimacion()
      const siguiente = cambiarTrazoFlecha(dibujoRef.current, seleccionadoId, trazo)
      if (siguiente === dibujoRef.current) return
      aplicarCambio(siguiente)
    },
    [reproduciendo, seleccionadoId, salirDeAnimacion, aplicarCambio],
  )

  const cambiarTamanoSeleccionado = useCallback(
    (cambio: { ancho?: number; alto?: number }) => {
      if (reproduciendo || seleccionadoId === null) return
      salirDeAnimacion()
      const siguiente = cambiarTamanoRectangulo(
        dibujoRef.current,
        seleccionadoId,
        cambio,
        pasoIndiceRef.current,
      )
      if (siguiente === dibujoRef.current) return
      aplicarCambio(siguiente)
    },
    [reproduciendo, seleccionadoId, salirDeAnimacion, aplicarCambio],
  )

  const cambiarTextoSeleccionado = useCallback(
    (texto: string) => {
      if (reproduciendo || seleccionadoId === null) return
      salirDeAnimacion()
      const siguiente = cambiarTextoElemento(dibujoRef.current, seleccionadoId, texto)
      if (siguiente === dibujoRef.current) return
      aplicarCambio(siguiente)
    },
    [reproduciendo, seleccionadoId, salirDeAnimacion, aplicarCambio],
  )

  const cambiarTamanoTextoSeleccionado = useCallback(
    (tamano: TamanoTexto) => {
      if (reproduciendo || seleccionadoId === null) return
      salirDeAnimacion()
      const siguiente = cambiarTamanoTexto(dibujoRef.current, seleccionadoId, tamano)
      if (siguiente === dibujoRef.current) return
      aplicarCambio(siguiente)
    },
    [reproduciendo, seleccionadoId, salirDeAnimacion, aplicarCambio],
  )

  const distribuirVarillas = useCallback(() => {
    if (reproduciendo) return
    salirDeAnimacion()
    const siguiente = repartirVarillas(dibujoRef.current, pasoIndiceRef.current)
    if (siguiente === dibujoRef.current) return
    aplicarCambio(siguiente)
  }, [reproduciendo, salirDeAnimacion, aplicarCambio])

  const alternarVisibilidadSeleccionado = useCallback(() => {
    if (reproduciendo || seleccionadoId === null) return
    salirDeAnimacion()
    const siguiente = alternarVisibilidadElemento(
      dibujoRef.current,
      seleccionadoId,
      pasoIndiceRef.current,
    )
    if (siguiente === dibujoRef.current) return
    aplicarCambio(siguiente)
  }, [reproduciendo, seleccionadoId, salirDeAnimacion, aplicarCambio])

  const cambiarRecorridoSeleccionado = useCallback(
    (recorrido: TipoRecorrido) => {
      if (reproduciendo || seleccionadoId === null) return
      salirDeAnimacion()
      const siguiente = cambiarRecorridoElemento(
        dibujoRef.current,
        seleccionadoId,
        pasoIndiceRef.current,
        recorrido,
      )
      if (siguiente === dibujoRef.current) return
      aplicarCambio(siguiente)
    },
    [reproduciendo, seleccionadoId, salirDeAnimacion, aplicarCambio],
  )

  const cambiarCurva = useCallback(
    (elementoId: string, curva: Punto) => {
      if (reproduciendo) return
      salirDeAnimacion()
      const siguiente = cambiarCurvaElemento(
        dibujoRef.current,
        elementoId,
        pasoIndiceRef.current,
        curva,
      )
      if (siguiente === dibujoRef.current) return
      aplicarCambio(siguiente)
    },
    [reproduciendo, salirDeAnimacion, aplicarCambio],
  )

  const quitarCurvaSeleccionado = useCallback(() => {
    if (reproduciendo || seleccionadoId === null) return
    salirDeAnimacion()
    const siguiente = cambiarCurvaElemento(
      dibujoRef.current,
      seleccionadoId,
      pasoIndiceRef.current,
      null,
    )
    if (siguiente === dibujoRef.current) return
    aplicarCambio(siguiente)
  }, [reproduciendo, seleccionadoId, salirDeAnimacion, aplicarCambio])

  const seleccionarPaso = useCallback(
    (indice: number) => {
      salirDeAnimacion()
      const limitado = Math.min(Math.max(0, indice), Math.max(0, dibujoRef.current.pasos.length - 1))
      actualizarPasoIndice(limitado)
    },
    [salirDeAnimacion, actualizarPasoIndice],
  )

  const manejarAgregarPaso = useCallback(() => {
    if (reproduciendo) return
    salirDeAnimacion()
    const { dibujo: siguiente, indice } = agregarPaso(dibujoRef.current, pasoIndiceRef.current)
    aplicarCambio(siguiente)
    actualizarPasoIndice(indice)
  }, [reproduciendo, salirDeAnimacion, aplicarCambio, actualizarPasoIndice])

  const manejarMoverPaso = useCallback(
    (desde: number, hacia: number) => {
      if (reproduciendo) return
      salirDeAnimacion()
      const siguiente = moverPaso(dibujoRef.current, desde, hacia)
      if (siguiente === dibujoRef.current) return
      aplicarCambio(siguiente)
      actualizarPasoIndice(hacia)
    },
    [reproduciendo, salirDeAnimacion, aplicarCambio, actualizarPasoIndice],
  )

  const manejarBorrarPaso = useCallback(
    (indice: number) => {
      if (reproduciendo) return
      salirDeAnimacion()
      const siguiente = borrarPaso(dibujoRef.current, indice)
      if (siguiente === dibujoRef.current) return
      aplicarCambio(siguiente)
      actualizarPasoIndice(Math.min(indice, siguiente.pasos.length - 1))
    },
    [reproduciendo, salirDeAnimacion, aplicarCambio, actualizarPasoIndice],
  )

  const manejarCambiarDuracionMs = useCallback(
    (ms: number) => {
      if (reproduciendo) return
      salirDeAnimacion()
      const siguiente = cambiarDuracionPaso(dibujoRef.current, pasoIndiceRef.current, ms)
      if (siguiente === dibujoRef.current) return
      aplicarCambio(siguiente)
    },
    [reproduciendo, salirDeAnimacion, aplicarCambio],
  )

  const alternarReproduccion = useCallback(() => {
    if (dibujoRef.current.pasos.length < 2) return
    if (reproduciendo) {
      setReproduciendo(false)
      return
    }
    const duracionTotal = duracionTotalAnimacion(dibujoRef.current)
    if (tiempoAnimacionMsRef.current === null || tiempoAnimacionMsRef.current >= duracionTotal) {
      tiempoAnimacionMsRef.current = 0
      setTiempoAnimacionMs(0)
      actualizarPasoIndice(0)
    }
    setReproduciendo(true)
  }, [reproduciendo, actualizarPasoIndice])

  const pasoAnterior = useCallback(() => {
    salirDeAnimacion()
    actualizarPasoIndice(Math.max(0, pasoIndiceRef.current - 1))
  }, [salirDeAnimacion, actualizarPasoIndice])

  const pasoSiguiente = useCallback(() => {
    salirDeAnimacion()
    actualizarPasoIndice(
      Math.min(dibujoRef.current.pasos.length - 1, pasoIndiceRef.current + 1),
    )
  }, [salirDeAnimacion, actualizarPasoIndice])

  const alternarRepetir = useCallback(() => {
    const siguiente = !repetirRef.current
    repetirRef.current = siguiente
    setRepetir(siguiente)
  }, [])

  const cambiarVelocidad = useCallback((nueva: VelocidadReproduccion) => {
    velocidadRef.current = nueva
    setVelocidad(nueva)
  }, [])

  useEffect(() => {
    if (!reproduciendo) return
    let rafId = 0
    let ultimoMs: number | null = null

    const tick = (ahoraMs: number) => {
      if (ultimoMs === null) {
        ultimoMs = ahoraMs
      }
      const deltaRealMs = Math.max(0, ahoraMs - ultimoMs)
      ultimoMs = ahoraMs

      const dibujoActual = dibujoRef.current
      const duracionTotal = duracionTotalAnimacion(dibujoActual)
      const actualMs = tiempoAnimacionMsRef.current ?? 0
      const avance = avanzarTiempoAnimacion(
        actualMs,
        deltaRealMs,
        velocidadRef.current,
        duracionTotal,
        repetirRef.current,
      )

      if (avance.terminado) {
        setReproduciendo(false)
        tiempoAnimacionMsRef.current = null
        setTiempoAnimacionMs(null)
        const ultimoIndice = Math.max(0, dibujoActual.pasos.length - 1)
        if (pasoIndiceRef.current !== ultimoIndice) {
          actualizarPasoIndice(ultimoIndice)
        }
        return
      }

      tiempoAnimacionMsRef.current = avance.tiempoMs
      setTiempoAnimacionMs(avance.tiempoMs)
      const fotograma = calcularFotograma(dibujoActual, avance.tiempoMs)
      if (fotograma.pasoIndice !== pasoIndiceRef.current) {
        actualizarPasoIndice(fotograma.pasoIndice)
      }

      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)
    return () => {
      window.cancelAnimationFrame(rafId)
    }
  }, [reproduciendo, actualizarPasoIndice])

  useEffect(() => {
    if (seleccionadoId === null || reproduciendo) return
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
  }, [seleccionadoId, reproduciendo, borrarSeleccionado])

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
      actualizarPasoIndice(0)
      salirDeAnimacion()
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

  const indiceSeguro = Math.min(pasoIndice, Math.max(0, dibujo.pasos.length - 1))
  const modoReproduccion = reproduciendo || tiempoAnimacionMs !== null
  const estadosCancha = modoReproduccion
    ? calcularFotograma(dibujo, tiempoAnimacionMs ?? tiempoDePaso(dibujo, indiceSeguro)).estados
    : resolverPaso(dibujo, indiceSeguro)
  const elementoSeleccionado =
    modoReproduccion || seleccionadoId === null
      ? null
      : (dibujo.elementos.find((e) => e.id === seleccionadoId) ?? null)
  const estadoSeleccionado =
    elementoSeleccionado !== null ? (estadosCancha[elementoSeleccionado.id] ?? null) : null
  const duracionPasoMs = duracionDePaso(dibujo.pasos[indiceSeguro])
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
            elementoSeleccionado={elementoSeleccionado}
            estadoSeleccionado={estadoSeleccionado}
            alBorrarSeleccionado={borrarSeleccionado}
            alCambiarColor={cambiarColorSeleccionado}
            alCambiarTrazo={cambiarTrazoSeleccionado}
            alCambiarTamano={cambiarTamanoSeleccionado}
            alCambiarTexto={cambiarTextoSeleccionado}
            alCambiarTamanoTexto={cambiarTamanoTextoSeleccionado}
            alAlternarVisibilidad={alternarVisibilidadSeleccionado}
            alCambiarRecorrido={cambiarRecorridoSeleccionado}
            alQuitarCurva={quitarCurvaSeleccionado}
            arosBasquetLlenos={arosBasquetLlenos}
            hayVarillas={hayVarillas}
            alRepartirVarillas={distribuirVarillas}
            deshabilitado={reproduciendo}
          />
          <Stack gap="sm" style={{ flex: 1, minWidth: 0 }}>
            <Cancha
              dibujo={dibujo}
              pasoIndice={indiceSeguro}
              estados={estadosCancha}
              modoReproduccion={modoReproduccion}
              seleccionadoId={seleccionadoId}
              alSeleccionar={setSeleccionadoId}
              alMover={mover}
              alMoverExtremo={moverExtremo}
              alRedimensionarEsquina={redimensionarEsquina}
              alCambiarCurva={cambiarCurva}
              alSoltarNuevo={agregarEnPosicion}
            />
            <BarraPasos
              cantidadPasos={dibujo.pasos.length}
              pasoIndice={indiceSeguro}
              duracionPasoMs={duracionPasoMs}
              reproduciendo={reproduciendo}
              repetir={repetir}
              velocidad={velocidad}
              alSeleccionarPaso={seleccionarPaso}
              alAgregarPaso={manejarAgregarPaso}
              alMoverPaso={manejarMoverPaso}
              alBorrarPaso={manejarBorrarPaso}
              alCambiarDuracionMs={manejarCambiarDuracionMs}
              alAlternarReproduccion={alternarReproduccion}
              alPasoAnterior={pasoAnterior}
              alPasoSiguiente={pasoSiguiente}
              alAlternarRepetir={alternarRepetir}
              alCambiarVelocidad={cambiarVelocidad}
            />
          </Stack>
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
