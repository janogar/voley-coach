import { Alert, Anchor, Badge, Box, Button, Card, Container, Group, Loader, Stack, Switch, Text, Title } from '@mantine/core'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'

import { pedir } from '../api/cliente'
import { detalleDe, ErrorApi } from '../api/errores'
import {
  avanzarTiempoAnimacion,
  calcularFotograma,
  duracionDePaso,
  duracionTotalAnimacion,
  ESTILO_RECORRIDO,
  resolverPaso,
  tiempoDePaso,
  type TipoRecorrido,
  TIPOS_RECORRIDO,
  type VelocidadReproduccion,
} from '../editor/animacion'
import { BarraPasos } from '../editor/BarraPasos'
import { Cancha } from '../editor/Cancha'
import { CENTRO_CANCHA, type Punto } from '../editor/coordenadas'
import {
  crearHistorial,
  deshacer,
  type Historial,
  puedeDeshacer,
  puedeRehacer,
  registrarCambio,
  rehacer,
} from '../editor/historial'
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
  duplicarElemento,
  type EjercicioConDibujo,
  type EsquinaRectangulo,
  type ExtremoSegmento,
  type ItemPaleta,
  moverElemento,
  moverExtremoSegmento,
  moverPaso,
  normalizarDibujo,
  PASO_ROTACION_GRADOS,
  redimensionarRectanguloDesdeEsquina,
  repartirVarillas,
  rotarElemento,
  type TamanoTexto,
  type TrazoFlecha,
} from '../editor/modelo'
import { Paleta } from '../editor/Paleta'
import type { EjercicioResumen } from '../ejercicios/tipos'
import { BotonTema } from '../ui/BotonTema'
import { LogoVolley } from '../ui/LogoVolley'

const ESPERA_GUARDADO_MS = 2000

type EstadoGuardado = 'guardado' | 'pendiente' | 'guardando' | 'error' | 'conflicto'

const TEXTO_ESTADO: Record<EstadoGuardado, string> = {
  guardado: 'Saved',
  pendiente: 'Unsaved changes',
  guardando: 'Saving…',
  error: 'Could not save',
  conflicto: 'Could not save',
}

function NoEncontrado() {
  return (
    <Container size="sm" py="xl">
      <Stack align="flex-start">
        <Title order={1}>Drill not found</Title>
        <Anchor component={Link} to="/ejercicios">
          Back to Library
        </Anchor>
      </Stack>
    </Container>
  )
}

function esCampoDeTexto(destino: EventTarget | null): boolean {
  if (!(destino instanceof HTMLElement)) return false
  if (destino.isContentEditable) return true
  if (destino.tagName === 'TEXTAREA' || destino.tagName === 'SELECT') return true
  if (destino.tagName === 'INPUT') {
    const tipo = (destino as HTMLInputElement).type
    return (
      tipo !== 'checkbox' &&
      tipo !== 'radio' &&
      tipo !== 'button' &&
      tipo !== 'submit' &&
      tipo !== 'reset'
    )
  }
  return false
}

function EditorActivo({ id }: { id: number }) {
  const [ejercicio, setEjercicio] = useState<EjercicioResumen | null>(null)
  const [historial, setHistorial] = useState<Historial<Dibujo>>(() => crearHistorial(dibujoVacio()))
  const [grillaActiva, setGrillaActiva] = useState(false)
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
  const historialRef = useRef<Historial<Dibujo>>(historial)
  const pasoIndiceRef = useRef(0)
  const repetirRef = useRef(false)
  const velocidadRef = useRef<VelocidadReproduccion>(1)
  const tiempoAnimacionMsRef = useRef<number | null>(null)
  const conflictoRef = useRef(false)
  const guardandoRef = useRef(false)
  const sinGuardarRef = useRef(false)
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
        const historialInicial = crearHistorial(normalizado)
        ejercicioRef.current = cargado
        versionRef.current = cargado.version
        historialRef.current = historialInicial
        conflictoRef.current = false
        guardandoRef.current = false
        sinGuardarRef.current = false
        setEjercicio(cargado)
        setHistorial(historialInicial)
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
      const dibujoEnviado = historialRef.current.presente
      const versionEnviada = versionRef.current
      guardandoRef.current = true
      sinGuardarRef.current = false
      setEstadoGuardado('guardando')
      setErrorGuardado(null)

      try {
        const respuesta = await pedir<EjercicioConDibujo>(`/api/ejercicios/${ej.id}`, {
          metodo: 'PUT',
          cuerpo: cuerpoParaGuardar(ej, dibujoEnviado, versionEnviada),
        })
        guardandoRef.current = false
        versionRef.current = respuesta.version
        ejercicioRef.current = respuesta
        if (!vigenteRef.current) {
          // Se salió durante el guardado: lo que cambió después de enviarlo va ahora, sin esperar.
          if (historialRef.current.presente !== dibujoEnviado) await intentar()
          return
        }
        setEjercicio(respuesta)
        if (historialRef.current.presente !== dibujoEnviado && !conflictoRef.current) {
          setEstadoGuardado('pendiente')
          timerRef.current = setTimeout(() => {
            timerRef.current = null
            void intentar()
          }, ESPERA_GUARDADO_MS)
        } else {
          sinGuardarRef.current = false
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
          sinGuardarRef.current = true
          setEstadoGuardado('error')
          setErrorGuardado(detalleDe(e))
        }
      }
    }
    await intentar()
  }, [cancelarTimer])

  // Al salir de la pantalla no se espera el guardado automático: lo pendiente se manda en el momento.
  useEffect(
    () => () => {
      if (sinGuardarRef.current) void guardarAhora()
    },
    [guardarAhora],
  )

  const programarGuardado = useCallback(() => {
    if (conflictoRef.current) {
      return
    }
    sinGuardarRef.current = true
    setEstadoGuardado('pendiente')
    setErrorGuardado(null)
    cancelarTimer()
    if (!guardandoRef.current) {
      timerRef.current = setTimeout(() => {
        timerRef.current = null
        void guardarAhora()
      }, ESPERA_GUARDADO_MS)
    }
  }, [cancelarTimer, guardarAhora])

  const aplicarCambio = useCallback(
    (nuevoDibujo: Dibujo) => {
      const siguiente = registrarCambio(historialRef.current, nuevoDibujo)
      if (siguiente === historialRef.current) return
      historialRef.current = siguiente
      setHistorial(siguiente)
      programarGuardado()
    },
    [programarGuardado],
  )

  const deshacerCambio = useCallback(() => {
    if (reproduciendo || !puedeDeshacer(historialRef.current)) return
    salirDeAnimacion()
    const siguiente = deshacer(historialRef.current)
    historialRef.current = siguiente
    setHistorial(siguiente)
    if (pasoIndiceRef.current >= siguiente.presente.pasos.length) {
      actualizarPasoIndice(Math.max(0, siguiente.presente.pasos.length - 1))
    }
    setSeleccionadoId((actual) =>
      actual !== null && siguiente.presente.elementos.some((e) => e.id === actual) ? actual : null,
    )
    programarGuardado()
  }, [reproduciendo, salirDeAnimacion, actualizarPasoIndice, programarGuardado])

  const rehacerCambio = useCallback(() => {
    if (reproduciendo || !puedeRehacer(historialRef.current)) return
    salirDeAnimacion()
    const siguiente = rehacer(historialRef.current)
    historialRef.current = siguiente
    setHistorial(siguiente)
    if (pasoIndiceRef.current >= siguiente.presente.pasos.length) {
      actualizarPasoIndice(Math.max(0, siguiente.presente.pasos.length - 1))
    }
    setSeleccionadoId((actual) =>
      actual !== null && siguiente.presente.elementos.some((e) => e.id === actual) ? actual : null,
    )
    programarGuardado()
  }, [reproduciendo, salirDeAnimacion, actualizarPasoIndice, programarGuardado])

  const agregarEnPosicion = useCallback(
    (item: ItemPaleta, posicion: Punto) => {
      if (reproduciendo) return
      salirDeAnimacion()
      const { dibujo: siguiente, id: nuevoId } = agregarElemento(
        historialRef.current.presente,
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
        historialRef.current.presente,
        elementoId,
        posicion,
        pasoIndiceRef.current,
      )
      if (siguiente === historialRef.current.presente) return
      aplicarCambio(siguiente)
    },
    [reproduciendo, salirDeAnimacion, aplicarCambio],
  )

  const moverExtremo = useCallback(
    (elementoId: string, extremo: ExtremoSegmento, posicion: Punto) => {
      if (reproduciendo) return
      salirDeAnimacion()
      const siguiente = moverExtremoSegmento(
        historialRef.current.presente,
        elementoId,
        extremo,
        posicion,
        pasoIndiceRef.current,
      )
      if (siguiente === historialRef.current.presente) return
      aplicarCambio(siguiente)
    },
    [reproduciendo, salirDeAnimacion, aplicarCambio],
  )

  const redimensionarEsquina = useCallback(
    (elementoId: string, esquina: EsquinaRectangulo, posicion: Punto) => {
      if (reproduciendo) return
      salirDeAnimacion()
      const siguiente = redimensionarRectanguloDesdeEsquina(
        historialRef.current.presente,
        elementoId,
        esquina,
        posicion,
        pasoIndiceRef.current,
      )
      if (siguiente === historialRef.current.presente) return
      aplicarCambio(siguiente)
    },
    [reproduciendo, salirDeAnimacion, aplicarCambio],
  )

  const duplicarSeleccionado = useCallback(() => {
    if (reproduciendo || seleccionadoId === null) return
    salirDeAnimacion()
    const { dibujo: siguiente, id: nuevoId } = duplicarElemento(
      historialRef.current.presente,
      seleccionadoId,
    )
    if (nuevoId === null) return
    aplicarCambio(siguiente)
    setSeleccionadoId(nuevoId)
  }, [reproduciendo, seleccionadoId, salirDeAnimacion, aplicarCambio])

  const rotarSeleccionado = useCallback(
    (deltaGrados: number) => {
      if (reproduciendo || seleccionadoId === null) return
      salirDeAnimacion()
      const siguiente = rotarElemento(historialRef.current.presente, seleccionadoId, deltaGrados)
      if (siguiente === historialRef.current.presente) return
      aplicarCambio(siguiente)
    },
    [reproduciendo, seleccionadoId, salirDeAnimacion, aplicarCambio],
  )

  const borrarSeleccionado = useCallback(() => {
    if (reproduciendo || seleccionadoId === null) return
    salirDeAnimacion()
    aplicarCambio(borrarElemento(historialRef.current.presente, seleccionadoId))
    setSeleccionadoId(null)
  }, [reproduciendo, seleccionadoId, salirDeAnimacion, aplicarCambio])

  const cambiarColorSeleccionado = useCallback(
    (color: ColorMarca) => {
      if (reproduciendo || seleccionadoId === null) return
      salirDeAnimacion()
      const siguiente = cambiarColorElemento(historialRef.current.presente, seleccionadoId, color)
      if (siguiente === historialRef.current.presente) return
      aplicarCambio(siguiente)
    },
    [reproduciendo, seleccionadoId, salirDeAnimacion, aplicarCambio],
  )

  const cambiarTrazoSeleccionado = useCallback(
    (trazo: TrazoFlecha) => {
      if (reproduciendo || seleccionadoId === null) return
      salirDeAnimacion()
      const siguiente = cambiarTrazoFlecha(historialRef.current.presente, seleccionadoId, trazo)
      if (siguiente === historialRef.current.presente) return
      aplicarCambio(siguiente)
    },
    [reproduciendo, seleccionadoId, salirDeAnimacion, aplicarCambio],
  )

  const cambiarTamanoSeleccionado = useCallback(
    (cambio: { ancho?: number; alto?: number }) => {
      if (reproduciendo || seleccionadoId === null) return
      salirDeAnimacion()
      const siguiente = cambiarTamanoRectangulo(
        historialRef.current.presente,
        seleccionadoId,
        cambio,
        pasoIndiceRef.current,
      )
      if (siguiente === historialRef.current.presente) return
      aplicarCambio(siguiente)
    },
    [reproduciendo, seleccionadoId, salirDeAnimacion, aplicarCambio],
  )

  const cambiarTextoSeleccionado = useCallback(
    (texto: string) => {
      if (reproduciendo || seleccionadoId === null) return
      salirDeAnimacion()
      const siguiente = cambiarTextoElemento(historialRef.current.presente, seleccionadoId, texto)
      if (siguiente === historialRef.current.presente) return
      aplicarCambio(siguiente)
    },
    [reproduciendo, seleccionadoId, salirDeAnimacion, aplicarCambio],
  )

  const cambiarTamanoTextoSeleccionado = useCallback(
    (tamano: TamanoTexto) => {
      if (reproduciendo || seleccionadoId === null) return
      salirDeAnimacion()
      const siguiente = cambiarTamanoTexto(historialRef.current.presente, seleccionadoId, tamano)
      if (siguiente === historialRef.current.presente) return
      aplicarCambio(siguiente)
    },
    [reproduciendo, seleccionadoId, salirDeAnimacion, aplicarCambio],
  )

  const distribuirVarillas = useCallback(() => {
    if (reproduciendo) return
    salirDeAnimacion()
    const siguiente = repartirVarillas(historialRef.current.presente, pasoIndiceRef.current)
    if (siguiente === historialRef.current.presente) return
    aplicarCambio(siguiente)
  }, [reproduciendo, salirDeAnimacion, aplicarCambio])

  const alternarVisibilidadSeleccionado = useCallback(() => {
    if (reproduciendo || seleccionadoId === null) return
    salirDeAnimacion()
    const siguiente = alternarVisibilidadElemento(
      historialRef.current.presente,
      seleccionadoId,
      pasoIndiceRef.current,
    )
    if (siguiente === historialRef.current.presente) return
    aplicarCambio(siguiente)
  }, [reproduciendo, seleccionadoId, salirDeAnimacion, aplicarCambio])

  const cambiarRecorridoSeleccionado = useCallback(
    (recorrido: TipoRecorrido) => {
      if (reproduciendo || seleccionadoId === null) return
      salirDeAnimacion()
      const siguiente = cambiarRecorridoElemento(
        historialRef.current.presente,
        seleccionadoId,
        pasoIndiceRef.current,
        recorrido,
      )
      if (siguiente === historialRef.current.presente) return
      aplicarCambio(siguiente)
    },
    [reproduciendo, seleccionadoId, salirDeAnimacion, aplicarCambio],
  )

  const cambiarCurva = useCallback(
    (elementoId: string, curva: Punto) => {
      if (reproduciendo) return
      salirDeAnimacion()
      const siguiente = cambiarCurvaElemento(
        historialRef.current.presente,
        elementoId,
        pasoIndiceRef.current,
        curva,
      )
      if (siguiente === historialRef.current.presente) return
      aplicarCambio(siguiente)
    },
    [reproduciendo, salirDeAnimacion, aplicarCambio],
  )

  const quitarCurvaSeleccionado = useCallback(() => {
    if (reproduciendo || seleccionadoId === null) return
    salirDeAnimacion()
    const siguiente = cambiarCurvaElemento(
      historialRef.current.presente,
      seleccionadoId,
      pasoIndiceRef.current,
      null,
    )
    if (siguiente === historialRef.current.presente) return
    aplicarCambio(siguiente)
  }, [reproduciendo, seleccionadoId, salirDeAnimacion, aplicarCambio])

  const seleccionarPaso = useCallback(
    (indice: number) => {
      salirDeAnimacion()
      const limitado = Math.min(
        Math.max(0, indice),
        Math.max(0, historialRef.current.presente.pasos.length - 1),
      )
      actualizarPasoIndice(limitado)
    },
    [salirDeAnimacion, actualizarPasoIndice],
  )

  const manejarAgregarPaso = useCallback(() => {
    if (reproduciendo) return
    salirDeAnimacion()
    const { dibujo: siguiente, indice } = agregarPaso(
      historialRef.current.presente,
      pasoIndiceRef.current,
    )
    aplicarCambio(siguiente)
    actualizarPasoIndice(indice)
  }, [reproduciendo, salirDeAnimacion, aplicarCambio, actualizarPasoIndice])

  const manejarMoverPaso = useCallback(
    (desde: number, hacia: number) => {
      if (reproduciendo) return
      salirDeAnimacion()
      const siguiente = moverPaso(historialRef.current.presente, desde, hacia)
      if (siguiente === historialRef.current.presente) return
      aplicarCambio(siguiente)
      actualizarPasoIndice(hacia)
    },
    [reproduciendo, salirDeAnimacion, aplicarCambio, actualizarPasoIndice],
  )

  const manejarBorrarPaso = useCallback(
    (indice: number) => {
      if (reproduciendo) return
      salirDeAnimacion()
      const siguiente = borrarPaso(historialRef.current.presente, indice)
      if (siguiente === historialRef.current.presente) return
      aplicarCambio(siguiente)
      actualizarPasoIndice(Math.min(indice, siguiente.pasos.length - 1))
    },
    [reproduciendo, salirDeAnimacion, aplicarCambio, actualizarPasoIndice],
  )

  const manejarCambiarDuracionMs = useCallback(
    (ms: number) => {
      if (reproduciendo) return
      salirDeAnimacion()
      const siguiente = cambiarDuracionPaso(
        historialRef.current.presente,
        pasoIndiceRef.current,
        ms,
      )
      if (siguiente === historialRef.current.presente) return
      aplicarCambio(siguiente)
    },
    [reproduciendo, salirDeAnimacion, aplicarCambio],
  )

  const alternarReproduccion = useCallback(() => {
    if (historialRef.current.presente.pasos.length < 2) return
    if (reproduciendo) {
      setReproduciendo(false)
      return
    }
    const duracionTotal = duracionTotalAnimacion(historialRef.current.presente)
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
      Math.min(historialRef.current.presente.pasos.length - 1, pasoIndiceRef.current + 1),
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

      const dibujoActual = historialRef.current.presente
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

  const editorActivo = ejercicio !== null && !noEncontrado && errorCarga === null

  useEffect(() => {
    if (!editorActivo) return
    function manejarTecla(e: KeyboardEvent) {
      if (esCampoDeTexto(e.target)) return

      const tecla = e.key.toLowerCase()
      const conMod = e.ctrlKey || e.metaKey

      if (conMod && !e.altKey && !e.shiftKey && tecla === 'z') {
        e.preventDefault()
        if (!reproduciendo) deshacerCambio()
        return
      }

      if (
        (conMod && !e.altKey && e.shiftKey && tecla === 'z') ||
        (e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && tecla === 'y')
      ) {
        e.preventDefault()
        if (!reproduciendo) rehacerCambio()
        return
      }

      if (conMod && !e.altKey && !e.shiftKey && tecla === 'd') {
        e.preventDefault()
        if (!reproduciendo && seleccionadoId !== null) duplicarSeleccionado()
        return
      }

      if (!conMod && !e.altKey && (e.key === 'Delete' || e.key === 'Backspace')) {
        e.preventDefault()
        if (!reproduciendo && seleccionadoId !== null) borrarSeleccionado()
        return
      }

      if (!conMod && !e.altKey && tecla === 'r') {
        e.preventDefault()
        if (!reproduciendo && seleccionadoId !== null) {
          rotarSeleccionado(e.shiftKey ? -PASO_ROTACION_GRADOS : PASO_ROTACION_GRADOS)
        }
        return
      }

      if (!conMod && !e.altKey && !e.shiftKey && tecla === 'g') {
        e.preventDefault()
        setGrillaActiva((v) => !v)
        return
      }

      if (!conMod && !e.altKey && !e.shiftKey && e.key === ' ') {
        e.preventDefault()
        alternarReproduccion()
        return
      }

      if (!conMod && !e.altKey && !e.shiftKey && e.key === 'ArrowLeft') {
        e.preventDefault()
        pasoAnterior()
        return
      }

      if (!conMod && !e.altKey && !e.shiftKey && e.key === 'ArrowRight') {
        e.preventDefault()
        pasoSiguiente()
        return
      }

      if (e.key === 'Escape') {
        setSeleccionadoId(null)
      }
    }
    window.addEventListener('keydown', manejarTecla)
    return () => window.removeEventListener('keydown', manejarTecla)
  }, [
    editorActivo,
    reproduciendo,
    seleccionadoId,
    deshacerCambio,
    rehacerCambio,
    duplicarSeleccionado,
    borrarSeleccionado,
    rotarSeleccionado,
    alternarReproduccion,
    pasoAnterior,
    pasoSiguiente,
  ])

  async function cargarVersionGuardada() {
    cancelarTimer()
    setRecargando(true)
    try {
      const actual = await pedir<EjercicioConDibujo>(`/api/ejercicios/${id}`)
      if (!vigenteRef.current) return
      const normalizado = normalizarDibujo(actual.dibujo)
      const historialInicial = crearHistorial(normalizado)
      ejercicioRef.current = actual
      versionRef.current = actual.version
      historialRef.current = historialInicial
      conflictoRef.current = false
      sinGuardarRef.current = false
      setEjercicio(actual)
      setHistorial(historialInicial)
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
              Retry
            </Button>
            <Anchor component={Link} to="/ejercicios">
              Back to Library
            </Anchor>
          </Group>
        </Stack>
      </Container>
    )
  }

  if (ejercicio === null) {
    return (
      <Container size="sm" py="xl">
        <Loader aria-label="Loading" />
      </Container>
    )
  }

  const dibujo = historial.presente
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

  const tonoEstado =
    estadoGuardado === 'error' || estadoGuardado === 'conflicto'
      ? 'error'
      : estadoGuardado === 'pendiente'
        ? 'warn'
        : estadoGuardado === 'guardando'
          ? 'muted'
          : 'ok'

  return (
    <Stack gap={0} mih="100vh">
      <Box
        component="header"
        px="md"
        py="xs"
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 10,
          backgroundColor: 'var(--vc-superficie-vidrio)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderBottom: '1px solid var(--mantine-color-default-border)',
        }}
      >
        <Group justify="space-between" wrap="wrap" gap="sm">
          <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
            <Button component={Link} to="/ejercicios" variant="subtle" size="sm">
              ← Library
            </Button>
            <LogoVolley size={26} />
            <Title order={1} size="h4" style={{ overflowWrap: 'anywhere' }}>
              {ejercicio.nombre}
            </Title>
          </Group>
          <Group gap="xs" wrap="nowrap">
            <Text
              component="span"
              className="vc-pill-estado"
              data-tone={tonoEstado}
              role="status"
            >
              {TEXTO_ESTADO[estadoGuardado]}
            </Text>
            {estadoGuardado === 'error' && (
              <Button size="xs" variant="default" onClick={() => void guardarAhora()}>
                Retry
              </Button>
            )}
            <BotonTema />
          </Group>
        </Group>
      </Box>

      <Stack p="md" gap="md" style={{ flex: 1 }}>
        {estadoGuardado === 'conflicto' && (
          <Alert color="red" radius="lg" role="alert" title="Another device saved this drill">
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

        {estadoGuardado === 'error' && errorGuardado !== null && (
          <Alert color="red" radius="lg" role="alert">
            {errorGuardado}
          </Alert>
        )}

        {estadoGuardado === 'conflicto' && errorGuardado !== null && (
          <Alert color="red" radius="lg" role="alert">
            {errorGuardado}
          </Alert>
        )}

        <Group align="flex-start" gap="md" wrap="nowrap" style={{ width: '100%' }}>
          <Paleta
            alAgregar={agregarEnCentro}
            elementoSeleccionado={elementoSeleccionado}
            estadoSeleccionado={estadoSeleccionado}
            alDuplicarSeleccionado={duplicarSeleccionado}
            alRotarSeleccionado={rotarSeleccionado}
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
            <Card withBorder padding="xs">
              <Group justify="space-between" align="center" wrap="wrap" gap="sm" role="toolbar" aria-label="Editing tools">
                <Group gap="xs" wrap="wrap">
                  <Button
                    size="xs"
                    variant="default"
                    disabled={reproduciendo || !puedeDeshacer(historial)}
                    onClick={deshacerCambio}
                  >
                    Undo
                  </Button>
                  <Button
                    size="xs"
                    variant="default"
                    disabled={reproduciendo || !puedeRehacer(historial)}
                    onClick={rehacerCambio}
                  >
                    Redo
                  </Button>
                  <Switch
                    size="xs"
                    label="Snap to grid"
                    checked={grillaActiva}
                    onChange={(e) => setGrillaActiva(e.currentTarget.checked)}
                    ml="xs"
                  />
                </Group>
                <Group gap={6} wrap="wrap" aria-hidden="true">
                  {TIPOS_RECORRIDO.map((tipo) => {
                    const estilo = ESTILO_RECORRIDO[tipo]
                    return (
                      <Badge
                        key={tipo}
                        variant="default"
                        size="sm"
                        leftSection={
                          <span
                            className="vc-dot"
                            style={{ backgroundColor: estilo.color, width: 7, height: 7 }}
                          />
                        }
                      >
                        {estilo.nombre}
                      </Badge>
                    )
                  })}
                </Group>
              </Group>
            </Card>

            <Box className="vc-cancha-marco">
              <Cancha
                dibujo={dibujo}
                pasoIndice={indiceSeguro}
                estados={estadosCancha}
                modoReproduccion={modoReproduccion}
                grillaActiva={grillaActiva}
                seleccionadoId={seleccionadoId}
                alSeleccionar={setSeleccionadoId}
                alMover={mover}
                alMoverExtremo={moverExtremo}
                alRedimensionarEsquina={redimensionarEsquina}
                alCambiarCurva={cambiarCurva}
                alSoltarNuevo={agregarEnPosicion}
              />
            </Box>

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
