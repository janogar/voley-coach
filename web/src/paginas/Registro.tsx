import {
  Alert,
  Anchor,
  Badge,
  Box,
  Button,
  Card,
  Container,
  Grid,
  Group,
  Loader,
  NumberInput,
  Stack,
  Switch,
  Text,
  Textarea,
  Title,
} from '@mantine/core'
import { Check, Lock, RotateCw, Undo2 } from 'lucide-react'
import { useCallback, useContext, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'

import { pedir } from '../api/cliente'
import { detalleDe, ErrorApi } from '../api/errores'
import { fechaLarga } from '../entrenamientos/fechas'
import { registrarGuardado, trasGuardar } from '../entrenamientos/guardadoPendiente'
import type {
  Asistencia,
  EstadoEntrenamiento,
  RegistroRequest,
  RegistroResponse,
  TipoBloque,
} from '../entrenamientos/tipos'
import { milisegundosAMinutosReales } from '../entrenamientos/useCronometroBloques'
import { NOMBRES_PUESTO } from '../equipos/textos'
import type { Puesto } from '../equipos/tipos'
import { estiloDePuesto } from '../ui/colores'
import {
  actualizarRegistroEnCopiaLocal,
  aplicarPendienteARegistro,
  confirmarEnvioRegistroPendiente,
  eliminarRegistroPendiente,
  guardarRegistroPendiente,
  leerRegistroLocal,
  leerRegistroPendiente,
  leerTiemposCronometro,
  marcarConflictoRegistroPendiente,
  marcarTiemposCronometroAplicados,
  type RegistroPendienteLocal,
  type TiemposCronometroLocal,
} from '../offline/copiaLocal'
import { suscribirSincronizacionRegistro } from '../offline/sincronizar'
import { ContextoSesion } from '../sesion/contexto'

const ESPERA_GUARDADO_MS = 2000
const MINUTOS_MAXIMOS = 600
const MINUTOS_INVALIDOS = 'invalido'
const NOTA_GENERAL_MAXIMA = 4000
const NOTA_JUGADORA_MAXIMA = 2000

const OPCIONES_ASISTENCIA: { valor: Asistencia; etiqueta: string; color: string }[] = [
  { valor: 'PRESENTE', etiqueta: 'Present', color: 'green' },
  { valor: 'AUSENTE', etiqueta: 'Absent', color: 'red' },
  { valor: 'TARDE', etiqueta: 'Late', color: 'yellow' },
]

type EstadoGuardado = 'guardado' | 'pendiente' | 'guardando' | 'local' | 'error' | 'conflicto' | 'invalido'

const TEXTO_ESTADO_GUARDADO: Record<EstadoGuardado, string> = {
  guardado: 'Saved',
  pendiente: 'Unsaved changes',
  guardando: 'Saving…',
  local: 'Saved on this device',
  error: 'Could not save',
  conflicto: 'Could not save',
  invalido: 'Fix invalid fields',
}

const BADGE_ESTADO: Record<EstadoEntrenamiento, { color: string; texto: string }> = {
  PLANIFICADO: { color: 'blue', texto: 'Planned' },
  REALIZADO: { color: 'green', texto: 'Completed' },
  CANCELADO: { color: 'gray', texto: 'Canceled' },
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

interface JugadoraBorrador {
  jugadoraId: number
  nombre: string
  numero: number | null
  puesto: Puesto | null
  activa: boolean
  asistencia: Asistencia | null
  nota: string
}

interface Borrador {
  notaGeneral: string
  bloques: BloqueBorrador[]
  jugadoras: JugadoraBorrador[]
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
  return leerMinutos(valor) === MINUTOS_INVALIDOS ? 'Must be a whole number from 0 to 600' : null
}

function errorDeNotaGeneral(nota: string): string | null {
  return nota.trim().length > NOTA_GENERAL_MAXIMA
    ? 'General note cannot exceed 4000 characters'
    : null
}

function errorDeNotaJugadora(nota: string): string | null {
  return nota.trim().length > NOTA_JUGADORA_MAXIMA
    ? 'Note cannot exceed 2000 characters'
    : null
}

function esValido(borrador: Borrador): boolean {
  return (
    errorDeNotaGeneral(borrador.notaGeneral) === null &&
    borrador.bloques.every((b) => errorDeMinutos(b.minutosReales) === null) &&
    borrador.jugadoras.every((j) => errorDeNotaJugadora(j.nota) === null)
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
    jugadoras: registro.jugadoras.map((j) => ({
      jugadoraId: j.jugadoraId,
      nombre: j.nombre,
      numero: j.numero,
      puesto: j.puesto,
      activa: j.activa,
      asistencia: j.asistencia,
      nota: j.nota ?? '',
    })),
  }
}

function aplicarTiemposAlBorrador(
  borrador: Borrador,
  tiempos: TiemposCronometroLocal | null,
): { borrador: Borrador; huboCambio: boolean; bloquesVistos: number[] } {
  if (tiempos === null) {
    return { borrador, huboCambio: false, bloquesVistos: [] }
  }
  let huboCambio = false
  const bloquesVistos: number[] = []
  const bloques = borrador.bloques.map((b) => {
    const ms = tiempos.bloquesMs[b.bloqueId]
    if (ms === undefined || tiempos.aplicados?.[b.bloqueId]) {
      return b
    }
    const minutos = milisegundosAMinutosReales(ms)
    if (minutos === null) {
      return b
    }
    bloquesVistos.push(b.bloqueId)
    if (b.minutosReales !== '') {
      return b
    }
    huboCambio = true
    return { ...b, minutosReales: minutos }
  })
  return {
    borrador: huboCambio ? { ...borrador, bloques } : borrador,
    huboCambio,
    bloquesVistos,
  }
}

function cuerpoDe(borrador: Borrador, realizado: boolean, version: number | null): RegistroRequest {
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
    jugadoras: borrador.jugadoras
      .map((j) => {
        const nota = j.nota.trim()
        return {
          jugadoraId: j.jugadoraId,
          asistencia: j.asistencia,
          nota: nota === '' ? null : nota,
        }
      })
      .filter((j) => j.asistencia !== null || j.nota !== null),
  }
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

function RegistroActivo({ id }: { id: number }) {
  const contextoSesion = useContext(ContextoSesion)
  const sesion = contextoSesion?.sesion
  const esModoOffline = sesion?.estado === 'modo-offline'
  const usuarioId =
    sesion?.estado === 'modo-offline'
      ? sesion.usuarioId
      : sesion?.estado === 'con-sesion'
        ? sesion.usuario.id
        : undefined

  const [cabecera, setCabecera] = useState<Cabecera | null>(null)
  const [borrador, setBorrador] = useState<Borrador | null>(null)
  const [noEncontrado, setNoEncontrado] = useState(false)
  const [errorCarga, setErrorCarga] = useState<string | null>(null)
  const [intento, setIntento] = useState(0)
  const [estadoGuardado, setEstadoGuardado] = useState<EstadoGuardado>('guardado')
  const [errorGuardado, setErrorGuardado] = useState<string | null>(null)
  const [resolviendo, setResolviendo] = useState<'local' | 'servidor' | null>(null)
  const [cambiandoEstado, setCambiandoEstado] = useState(false)
  const [notasAbiertas, setNotasAbiertas] = useState<Set<number>>(() => new Set())

  const esModoOfflineRef = useRef(esModoOffline)
  const usuarioIdRef = useRef(usuarioId)
  const cargadoRef = useRef(false)
  const registroBaseRef = useRef<RegistroResponse | null>(null)
  const revisionPendienteRef = useRef<number | null>(null)
  const estadoLocalActualizadoRef = useRef(false)
  const colaLocalRef = useRef<Promise<void>>(Promise.resolve())

  const borradorRef = useRef<Borrador | null>(null)
  const versionRef = useRef<number | null>(null)
  const estadoServidorRef = useRef<EstadoEntrenamiento>('PLANIFICADO')
  const realizadoObjetivoRef = useRef<boolean | null>(null)
  const guardandoRef = useRef(false)
  const sinGuardarRef = useRef(false)
  const conflictoRef = useRef(false)
  // Cola de escrituras: nunca hay dos PUT a la vez; cada uno espera al anterior.
  const colaRef = useRef<Promise<void>>(Promise.resolve())
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const vigenteRef = useRef(true)

  useEffect(() => {
    esModoOfflineRef.current = esModoOffline
    usuarioIdRef.current = usuarioId
  }, [esModoOffline, usuarioId])

  const cancelarTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const persistirLocalmente = useCallback(
    (borradorActual: Borrador, realizado: boolean): Promise<number | null> => {
      const uid = usuarioIdRef.current
      if (uid === undefined) {
        return Promise.resolve(null)
      }
      const cuerpo = cuerpoDe(borradorActual, realizado, versionRef.current)
      const registroBase = registroBaseRef.current ?? undefined
      let revisionGuardada: number | null = null
      const tarea = colaLocalRef.current
        .then(async () => {
          const guardado = await guardarRegistroPendiente(uid, id, cuerpo, { registroBase })
          if (guardado !== null) {
            revisionGuardada = guardado.revision
            revisionPendienteRef.current = guardado.revision
          }
        })
        .catch(() => {
          // Si IndexedDB falla en un entorno puntual, el guardado en memoria/API sigue su curso.
        })
      colaLocalRef.current = tarea
      registrarGuardado(tarea)
      return tarea.then(() => revisionGuardada)
    },
    [id],
  )

  const cargar = useCallback((cargado: RegistroResponse) => {
    const nuevo = borradorDe(cargado)
    registroBaseRef.current = cargado
    revisionPendienteRef.current = null
    estadoLocalActualizadoRef.current = false
    borradorRef.current = nuevo
    versionRef.current = cargado.version
    estadoServidorRef.current = cargado.estado
    realizadoObjetivoRef.current = null
    conflictoRef.current = false
    sinGuardarRef.current = false
    setNotasAbiertas(new Set())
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

  const cargarConPendiente = useCallback(
    (base: RegistroResponse, pendiente: RegistroPendienteLocal, forzarConflicto: boolean) => {
      const aplicado = aplicarPendienteARegistro(base, pendiente)
      const nuevo = borradorDe(aplicado)
      const hayConflicto = forzarConflicto || pendiente.conflicto
      registroBaseRef.current = base
      revisionPendienteRef.current = pendiente.revision
      estadoLocalActualizadoRef.current = true
      borradorRef.current = nuevo
      versionRef.current = pendiente.cuerpo.version
      estadoServidorRef.current = base.estado
      realizadoObjetivoRef.current = pendiente.cuerpo.realizado
      conflictoRef.current = hayConflicto
      sinGuardarRef.current = !hayConflicto
      setNotasAbiertas(new Set())
      setBorrador(nuevo)
      setCabecera({
        equipoNombre: aplicado.equipoNombre,
        fecha: aplicado.fecha,
        hora: aplicado.hora,
        objetivo: aplicado.objetivo,
        estado: aplicado.estado,
      })
      setErrorGuardado(null)
      setEstadoGuardado(hayConflicto ? 'conflicto' : 'local')
    },
    [],
  )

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
          estadoServidorRef.current === 'CANCELADO' ||
          esModoOfflineRef.current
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

        const uid = usuarioIdRef.current
        let revisionEnviada: number | null = revisionPendienteRef.current
        if (uid !== undefined) {
          if (revisionPendienteRef.current === null) {
            await persistirLocalmente(enviado, realizado)
          } else {
            await colaLocalRef.current
          }
          if (conflictoRef.current || esModoOfflineRef.current) {
            guardandoRef.current = false
            sinGuardarRef.current = true
            if (vigenteRef.current) setCambiandoEstado(false)
            return
          }
          revisionEnviada = revisionPendienteRef.current
        }

        setEstadoGuardado('guardando')
        setErrorGuardado(null)
        try {
          const respuesta = await pedir<RegistroResponse>(`/api/entrenamientos/${id}/registro`, {
            metodo: 'PUT',
            cuerpo: cuerpoDe(enviado, realizado, versionRef.current),
          })
          guardandoRef.current = false
          versionRef.current = respuesta.version
          estadoServidorRef.current = respuesta.estado
          registroBaseRef.current = respuesta
          estadoLocalActualizadoRef.current = false
          realizadoObjetivoRef.current = null

          if (uid !== undefined) {
            if (revisionEnviada !== null) {
              const eliminado = await confirmarEnvioRegistroPendiente(
                uid,
                id,
                revisionEnviada,
                respuesta,
              )
              if (eliminado && revisionPendienteRef.current === revisionEnviada) {
                revisionPendienteRef.current = null
              }
            } else {
              await actualizarRegistroEnCopiaLocal(uid, respuesta)
            }
          }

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
            realizadoObjetivoRef.current = realizado
            if (uid !== undefined) {
              void marcarConflictoRegistroPendiente(uid, id, revisionEnviada ?? undefined)
            }
            if (vigenteRef.current) {
              setEstadoGuardado('conflicto')
              setErrorGuardado(null)
            }
          } else if (e instanceof ErrorApi && e.status === 0 && uid !== undefined) {
            sinGuardarRef.current = true
            estadoLocalActualizadoRef.current = true
            if (vigenteRef.current) {
              setCabecera((prev) =>
                prev === null ? null : { ...prev, estado: realizado ? 'REALIZADO' : 'PLANIFICADO' },
              )
              setErrorGuardado(null)
              setEstadoGuardado('local')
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
  }, [id, cancelarTimer, persistirLocalmente, programarCon])

  const aplicarTiemposEnCarga = useCallback(
    (
      tiempos: TiemposCronometroLocal | null,
      realizado: boolean,
      modo: 'online-nuevo' | 'online-pendiente' | 'local',
    ): boolean => {
      const actual = borradorRef.current
      if (actual === null || estadoServidorRef.current === 'CANCELADO') {
        return false
      }
      const { borrador: siguiente, huboCambio, bloquesVistos } = aplicarTiemposAlBorrador(actual, tiempos)
      const uid = usuarioIdRef.current
      if (bloquesVistos.length > 0 && uid !== undefined) {
        const marca = marcarTiemposCronometroAplicados(uid, id, bloquesVistos).catch(() => {})
        registrarGuardado(marca)
      }
      if (!huboCambio) {
        return false
      }
      borradorRef.current = siguiente
      setBorrador(siguiente)
      sinGuardarRef.current = true
      void persistirLocalmente(siguiente, realizado)
      if (modo === 'local') {
        estadoLocalActualizadoRef.current = true
        setEstadoGuardado('local')
      } else if (modo === 'online-nuevo') {
        programarCon(guardar)
      }
      return true
    },
    [id, persistirLocalmente, programarCon, guardar],
  )

  useEffect(() => {
    if (cargadoRef.current) {
      return
    }
    let vigente = true

    const cargarDesdeLocal = async (errorOriginal?: unknown) => {
      if (!vigente) return
      if (usuarioId === undefined) {
        if (errorOriginal !== undefined) {
          setErrorCarga(detalleDe(errorOriginal))
        } else {
          setNoEncontrado(true)
          setErrorCarga(null)
        }
        return
      }
      try {
        const [copia, pendiente, tiempos] = await Promise.all([
          leerRegistroLocal(id, usuarioId),
          leerRegistroPendiente(id, usuarioId),
          leerTiemposCronometro(id, usuarioId).catch(() => null),
        ])
        if (!vigente) return
        const base = copia ?? pendiente?.registroBase ?? null
        if (base === null) {
          if (errorOriginal !== undefined) {
            setErrorCarga(detalleDe(errorOriginal))
          } else {
            setNoEncontrado(true)
            setErrorCarga(null)
          }
          return
        }
        cargadoRef.current = true
        if (pendiente !== null && base.estado !== 'CANCELADO') {
          cargarConPendiente(base, pendiente, false)
          if (!pendiente.conflicto) {
            aplicarTiemposEnCarga(tiempos, pendiente.cuerpo.realizado, 'local')
          }
        } else {
          cargar(base)
          if (base.estado !== 'CANCELADO') {
            aplicarTiemposEnCarga(tiempos, base.estado === 'REALIZADO', 'local')
          }
        }
        setNoEncontrado(false)
        setErrorCarga(null)
      } catch (e: unknown) {
        if (!vigente) return
        setErrorCarga(detalleDe(errorOriginal ?? e))
      }
    }

    if (esModoOffline) {
      void trasGuardar(() => cargarDesdeLocal())
      return () => {
        vigente = false
      }
    }

    trasGuardar(() => pedir<RegistroResponse>(`/api/entrenamientos/${id}/registro`)).then(
      async (cargado) => {
        if (!vigente) return
        let pendiente: RegistroPendienteLocal | null = null
        let tiempos: TiemposCronometroLocal | null = null
        if (usuarioId !== undefined) {
          void actualizarRegistroEnCopiaLocal(usuarioId, cargado)
          ;[pendiente, tiempos] = await Promise.all([
            leerRegistroPendiente(id, usuarioId),
            leerTiemposCronometro(id, usuarioId).catch(() => null),
          ])
          if (!vigente) return
        }
        cargadoRef.current = true
        if (pendiente !== null && cargado.estado !== 'CANCELADO') {
          const versionDesfasada = cargado.version !== pendiente.cuerpo.version
          if (versionDesfasada && !pendiente.conflicto && usuarioId !== undefined) {
            void marcarConflictoRegistroPendiente(usuarioId, id, pendiente.revision)
          }
          cargarConPendiente(cargado, pendiente, versionDesfasada)
          setNoEncontrado(false)
          setErrorCarga(null)
          if (!pendiente.conflicto && !versionDesfasada) {
            aplicarTiemposEnCarga(tiempos, pendiente.cuerpo.realizado, 'online-pendiente')
            void guardar()
          }
        } else {
          cargar(cargado)
          if (cargado.estado !== 'CANCELADO') {
            aplicarTiemposEnCarga(tiempos, cargado.estado === 'REALIZADO', 'online-nuevo')
          }
          setNoEncontrado(false)
          setErrorCarga(null)
        }
      },
      (e: unknown) => {
        if (!vigente) return
        if (e instanceof ErrorApi && e.status === 404) {
          setNoEncontrado(true)
          setErrorCarga(null)
        } else if (e instanceof ErrorApi && e.status === 0 && usuarioId !== undefined) {
          void cargarDesdeLocal(e)
        } else {
          setErrorCarga(detalleDe(e))
        }
      },
    )
    return () => {
      vigente = false
    }
  }, [id, intento, esModoOffline, usuarioId, cargar, cargarConPendiente, aplicarTiemposEnCarga, guardar])

  // Refleja en pantalla si el sincronizador en segundo plano envió o marcó 409 sobre este registro.
  useEffect(() => {
    return suscribirSincronizacionRegistro((evento) => {
      if (evento.entrenamientoId !== id) return
      if (evento.tipo === 'enviado') {
        versionRef.current = evento.respuesta.version
        estadoServidorRef.current = evento.respuesta.estado
        registroBaseRef.current = evento.respuesta
        if (revisionPendienteRef.current === evento.revision) {
          revisionPendienteRef.current = null
          sinGuardarRef.current = false
          estadoLocalActualizadoRef.current = false
          realizadoObjetivoRef.current = null
          setCabecera({
            equipoNombre: evento.respuesta.equipoNombre,
            fecha: evento.respuesta.fecha,
            hora: evento.respuesta.hora,
            objetivo: evento.respuesta.objetivo,
            estado: evento.respuesta.estado,
          })
          setCambiandoEstado(false)
          setErrorGuardado(null)
          setEstadoGuardado('guardado')
        }
      } else if (evento.tipo === 'conflicto') {
        if (revisionPendienteRef.current === evento.revision) {
          cancelarTimer()
          conflictoRef.current = true
          setCambiandoEstado(false)
          setErrorGuardado(null)
          setEstadoGuardado('conflicto')
        }
      }
    })
  }, [id, cancelarTimer])

  // Al salir de la página no se espera el guardado automático: lo pendiente válido se manda en el momento.
  useEffect(() => {
    vigenteRef.current = true
    return () => {
      vigenteRef.current = false
      cancelarTimer()
      if (
        !esModoOfflineRef.current &&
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
      if (!guardandoRef.current && !estadoLocalActualizadoRef.current && !esModoOfflineRef.current) {
        realizadoObjetivoRef.current = null
      }
      const siguiente = cambio(actual)
      borradorRef.current = siguiente
      setBorrador(siguiente)
      sinGuardarRef.current = true
      const valido = esValido(siguiente)
      if (!conflictoRef.current && valido) {
        const realizado = realizadoObjetivoRef.current ?? estadoServidorRef.current === 'REALIZADO'
        void persistirLocalmente(siguiente, realizado)
      }
      if (esModoOfflineRef.current) {
        cancelarTimer()
        setErrorGuardado(null)
        if (!conflictoRef.current) {
          setEstadoGuardado(valido ? 'local' : 'invalido')
        }
        return
      }
      programarCon(guardar)
    },
    [cancelarTimer, persistirLocalmente, programarCon, guardar],
  )

  const editarBloque = useCallback(
    (bloqueId: number, cambio: Partial<BloqueBorrador>) =>
      editar((b) => ({
        ...b,
        bloques: b.bloques.map((x) => (x.bloqueId === bloqueId ? { ...x, ...cambio } : x)),
      })),
    [editar],
  )

  const editarJugadora = useCallback(
    (jugadoraId: number, cambio: Partial<Pick<JugadoraBorrador, 'asistencia' | 'nota'>>) =>
      editar((b) => ({
        ...b,
        jugadoras: b.jugadoras.map((x) => (x.jugadoraId === jugadoraId ? { ...x, ...cambio } : x)),
      })),
    [editar],
  )

  function marcarTodasPresentes() {
    const actual = borradorRef.current
    if (actual === null || actual.jugadoras.length === 0) return
    if (actual.jugadoras.every((j) => j.asistencia === 'PRESENTE')) return
    editar((b) => ({
      ...b,
      jugadoras: b.jugadoras.map((j) => ({ ...j, asistencia: 'PRESENTE' })),
    }))
  }

  function alternarNota(jugadoraId: number) {
    setNotasAbiertas((actual) => {
      const siguiente = new Set(actual)
      if (siguiente.has(jugadoraId)) {
        siguiente.delete(jugadoraId)
      } else {
        siguiente.add(jugadoraId)
      }
      return siguiente
    })
  }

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
    void persistirLocalmente(borradorRef.current, realizado)
    if (esModoOfflineRef.current) {
      estadoLocalActualizadoRef.current = true
      setCabecera((prev) =>
        prev === null ? null : { ...prev, estado: realizado ? 'REALIZADO' : 'PLANIFICADO' },
      )
      setErrorGuardado(null)
      setEstadoGuardado('local')
      return
    }
    setCambiandoEstado(true)
    void guardar()
  }

  async function cargarVersionGuardada() {
    cancelarTimer()
    setResolviendo('servidor')
    setErrorGuardado(null)
    try {
      const actual = await pedir<RegistroResponse>(`/api/entrenamientos/${id}/registro`)
      if (!vigenteRef.current) return
      await colaLocalRef.current
      if (!vigenteRef.current) return
      const uid = usuarioIdRef.current
      if (uid !== undefined) {
        await eliminarRegistroPendiente(id, uid)
        await actualizarRegistroEnCopiaLocal(uid, actual)
      }
      cargar(actual)
    } catch (e) {
      if (!vigenteRef.current) return
      setErrorGuardado(detalleDe(e))
    } finally {
      if (vigenteRef.current) setResolviendo(null)
    }
  }

  async function conservarVersionLocal() {
    const borradorInicial = borradorRef.current
    if (borradorInicial === null || !esValido(borradorInicial)) return
    cancelarTimer()
    setResolviendo('local')
    setErrorGuardado(null)
    try {
      const actual = await pedir<RegistroResponse>(`/api/entrenamientos/${id}/registro`)
      if (!vigenteRef.current) return
      const uid = usuarioIdRef.current
      if (actual.estado === 'CANCELADO') {
        await colaLocalRef.current
        if (!vigenteRef.current) return
        if (uid !== undefined) {
          await eliminarRegistroPendiente(id, uid)
          await actualizarRegistroEnCopiaLocal(uid, actual)
        }
        cargar(actual)
        return
      }

      const borradorActual = borradorRef.current
      if (borradorActual === null || !esValido(borradorActual)) return
      const realizado = realizadoObjetivoRef.current ?? estadoServidorRef.current === 'REALIZADO'
      const cuerpo = cuerpoDe(borradorActual, realizado, actual.version)
      const promesaPut = pedir<RegistroResponse>(`/api/entrenamientos/${id}/registro`, {
        metodo: 'PUT',
        cuerpo,
      })
      registrarGuardado(promesaPut)
      const respuesta = await promesaPut
      if (!vigenteRef.current) return
      await colaLocalRef.current
      if (!vigenteRef.current) return
      if (uid !== undefined) {
        await eliminarRegistroPendiente(id, uid)
        await actualizarRegistroEnCopiaLocal(uid, respuesta)
      }
      cargar(respuesta)
    } catch (e) {
      if (!vigenteRef.current) return
      conflictoRef.current = true
      setEstadoGuardado('conflicto')
      setErrorGuardado(detalleDe(e))
    } finally {
      if (vigenteRef.current) setResolviendo(null)
    }
  }

  if (noEncontrado) {
    return <NoEncontrado esModoOffline={esModoOffline} />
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
            <Anchor component={Link} to={esModoOffline ? '/' : '/calendario'}>
              {esModoOffline ? 'Back to downloaded practices' : 'Back to Calendar'}
            </Anchor>
          </Group>
        </Stack>
      </Container>
    )
  }

  if (borrador === null || cabecera === null) {
    return (
      <Container size="sm" py="xl">
        <Loader aria-label="Loading" />
      </Container>
    )
  }

  const cancelado = cabecera.estado === 'CANCELADO'
  const borradorValido = esValido(borrador)
  const badge = BADGE_ESTADO[cabecera.estado]
  const sinAccionEstado = cambiandoEstado || estadoGuardado === 'invalido' || estadoGuardado === 'conflicto'
  const tonoEstado =
    estadoGuardado === 'error' || estadoGuardado === 'conflicto'
      ? 'error'
      : estadoGuardado === 'pendiente' || estadoGuardado === 'invalido' || estadoGuardado === 'local'
        ? 'warn'
        : estadoGuardado === 'guardando'
          ? 'muted'
          : 'ok'

  return (
    <Container size="xl" py="md">
      <Stack gap="lg">
        <Group gap="md">
          {esModoOffline ? (
            <>
              <Anchor component={Link} to="/" fw={600} size="sm">
                Back to downloaded practices
              </Anchor>
              <Anchor component={Link} to={`/entrenamientos/${id}/cancha`} fw={600} size="sm">
                Open Court Mode
              </Anchor>
            </>
          ) : (
            <>
              <Anchor component={Link} to={`/entrenamientos/${id}`} fw={600} size="sm">
                Back to practice plan
              </Anchor>
              <Anchor component={Link} to="/calendario" fw={600} size="sm">
                Back to Calendar
              </Anchor>
            </>
          )}
        </Group>

        <Card withBorder padding="lg">
          <Group justify="space-between" align="flex-start" wrap="wrap" gap="md">
            <Stack gap={4}>
              <Text className="vc-eyebrow">Practice log & attendance</Text>
              <Group gap="sm" wrap="wrap">
                <Title order={1} fz={{ base: 24, sm: 32 }}>
                  {`Session Log — ${cabecera.equipoNombre}`}
                </Title>
                <Badge color={badge.color} variant="light" size="lg">
                  {badge.texto}
                </Badge>
              </Group>
              <Text c="dimmed" fw={500}>
                {cabecera.hora !== null ? `${fechaLarga(cabecera.fecha)} · ${cabecera.hora}` : fechaLarga(cabecera.fecha)}
              </Text>
              {cabecera.objetivo !== null && <Text size="sm">{cabecera.objetivo}</Text>}
            </Stack>

            {!cancelado && (
              <Group gap="xs" wrap="wrap">
                <Text
                  component="span"
                  className="vc-pill-estado"
                  data-tone={tonoEstado}
                  role="status"
                >
                  {TEXTO_ESTADO_GUARDADO[estadoGuardado]}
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
                {cabecera.estado === 'PLANIFICADO' ? (
                  <Button
                    color="green"
                    size="sm"
                    leftSection={<Check size={16} aria-hidden="true" />}
                    loading={cambiandoEstado}
                    disabled={sinAccionEstado}
                    onClick={() => cambiarEstado(true)}
                  >
                    Mark as completed
                  </Button>
                ) : (
                  <Button
                    variant="default"
                    size="sm"
                    leftSection={<Undo2 size={16} aria-hidden="true" />}
                    loading={cambiandoEstado}
                    disabled={sinAccionEstado}
                    onClick={() => cambiarEstado(false)}
                  >
                    Reopen as planned
                  </Button>
                )}
              </Group>
            )}
          </Group>
        </Card>

        {cancelado && (
          <Alert color="gray" radius="lg" title="Canceled practice">
            This practice is canceled. The session log is read-only and cannot be modified.
          </Alert>
        )}

        {estadoGuardado === 'conflicto' && (
          <Alert color="red" radius="lg" role="alert" title="Another device saved this session log">
            <Stack gap="xs">
              <Text size="sm">
                Auto-save was paused to avoid overwriting changes. Choose which version to keep in full (they are
                not merged): the one on this device or the saved version.
                {esModoOffline ? ' An internet connection is required to resolve this conflict.' : ''}
              </Text>
              <Group gap="xs" wrap="wrap">
                <Button
                  color="red"
                  size="xs"
                  loading={resolviendo === 'local'}
                  disabled={resolviendo !== null || esModoOffline || !borradorValido}
                  onClick={() => void conservarVersionLocal()}
                >
                  Use this device's version
                </Button>
                <Button
                  color="red"
                  variant="outline"
                  size="xs"
                  loading={resolviendo === 'servidor'}
                  disabled={resolviendo !== null || esModoOffline}
                  onClick={() => void cargarVersionGuardada()}
                >
                  Load saved version
                </Button>
              </Group>
            </Stack>
          </Alert>
        )}

        {errorGuardado !== null && (
          <Alert color="red" radius="lg" role="alert">
            {errorGuardado}
          </Alert>
        )}

        <Grid gap="lg" align="flex-start">
          <Grid.Col span={{ base: 12, lg: 5 }}>
            <Stack gap="md">
              <Box className="vc-panel-suave" p="md">
                <Stack gap="sm">
                  <Group justify="space-between" align="center">
                    <Title order={2} size="h4">
                      Blocks
                    </Title>
                    <Text className="vc-section-label">Actual minutes</Text>
                  </Group>

                  {borrador.bloques.length === 0 && <Text c="dimmed">This practice has no blocks.</Text>}

                  {borrador.bloques.map((b, i) => (
                    <Card key={b.bloqueId} withBorder padding="sm" role="group" aria-label={`Block ${i + 1}: ${b.titulo}`}>
                      <Stack gap="xs">
                        <Group justify="space-between" align="center" wrap="wrap">
                          <Group gap="xs">
                            <Title order={3} size="h5" fw={700}>
                              {b.titulo}
                            </Title>
                            {b.tipo === 'LIBRE' ? (
                              <Badge variant="default" size="sm">
                                Free block
                              </Badge>
                            ) : (
                              <Badge variant="light" color="blue" size="sm">
                                Drill
                              </Badge>
                            )}
                          </Group>
                          <Text size="xs" c="dimmed" fw={500}>
                            {b.duracionMinutos !== null ? `Planned: ${b.duracionMinutos} min` : 'No planned duration'}
                          </Text>
                        </Group>

                        <Group align="flex-end" justify="space-between" gap="md" wrap="wrap">
                          <Switch
                            label="Done"
                            color="green"
                            checked={b.hecho}
                            disabled={cancelado}
                            onChange={(e) => {
                              const hecho = e.currentTarget.checked
                              editarBloque(b.bloqueId, { hecho })
                            }}
                          />
                          <NumberInput
                            label="Actual minutes"
                            min={0}
                            max={MINUTOS_MAXIMOS}
                            allowDecimal={false}
                            allowNegative={false}
                            clampBehavior="none"
                            w={130}
                            value={b.minutosReales}
                            error={errorDeMinutos(b.minutosReales)}
                            disabled={cancelado}
                            onChange={(v) => editarBloque(b.bloqueId, { minutosReales: v })}
                          />
                        </Group>
                      </Stack>
                    </Card>
                  ))}
                </Stack>
              </Box>

              <Box className="vc-panel-suave" p="md">
                <Textarea
                  label="General note"
                  placeholder="How did practice go? Focus points for next session…"
                  maxLength={NOTA_GENERAL_MAXIMA}
                  autosize
                  minRows={4}
                  disabled={cancelado}
                  value={borrador.notaGeneral}
                  error={errorDeNotaGeneral(borrador.notaGeneral)}
                  onChange={(e) => {
                    const notaGeneral = e.currentTarget.value
                    editar((b) => ({ ...b, notaGeneral }))
                  }}
                />
              </Box>
            </Stack>
          </Grid.Col>

          <Grid.Col span={{ base: 12, lg: 7 }}>
            <Box className="vc-panel-suave" p="md">
              <Stack gap="sm">
                <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                  <Group gap="xs" wrap="wrap">
                    <Title order={2} size="h4">
                      Attendance & notes
                    </Title>
                    <Badge
                      variant="light"
                      color="teal"
                      size="sm"
                      leftSection={<Lock size={11} aria-hidden="true" />}
                      style={{ border: '1px solid var(--vc-acento-borde)' }}
                    >
                      Private — hidden in Court Mode
                    </Badge>
                  </Group>
                  {borrador.jugadoras.length > 0 && (
                    <Button size="xs" variant="default" disabled={cancelado} onClick={marcarTodasPresentes}>
                      Mark all present
                    </Button>
                  )}
                </Group>

                {borrador.jugadoras.length === 0 ? (
                  <Text c="dimmed">No players in this session log.</Text>
                ) : (
                  <Stack gap="xs" role="list" aria-label="Players">
                    {borrador.jugadoras.map((j) => {
                      const detalle = [
                        j.numero !== null ? `#${j.numero}` : null,
                        j.puesto !== null ? NOMBRES_PUESTO[j.puesto] : null,
                      ]
                        .filter((x): x is string => x !== null)
                        .join(' · ')
                      const tieneNota = j.nota.trim() !== ''
                      const errorNota = errorDeNotaJugadora(j.nota)
                      const notaAbierta = notasAbiertas.has(j.jugadoraId)
                      const avatar = estiloDePuesto(j.puesto)

                      return (
                        <Card key={j.jugadoraId} withBorder padding="sm" role="listitem" aria-label={j.nombre}>
                          <Stack gap="xs">
                            <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                              <Group gap="sm" wrap="nowrap">
                                <Box
                                  aria-hidden="true"
                                  style={{
                                    width: 36,
                                    height: 36,
                                    borderRadius: '50%',
                                    backgroundColor: avatar.color,
                                    color: '#ffffff',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontWeight: 800,
                                    fontSize: avatar.inicial.length > 1 ? 11 : 13,
                                    flexShrink: 0,
                                  }}
                                >
                                  {avatar.inicial}
                                </Box>
                                <Stack gap={2}>
                                  <Group gap="xs">
                                    <Title order={3} size="h5" fw={700}>
                                      {j.nombre}
                                    </Title>
                                    {!j.activa && (
                                      <Badge color="gray" variant="light" size="xs">
                                        Inactive
                                      </Badge>
                                    )}
                                  </Group>
                                  {detalle !== '' && (
                                    <Text size="xs" c="dimmed" fw={500}>
                                      {detalle}
                                    </Text>
                                  )}
                                </Stack>
                              </Group>

                              <Group gap={6} wrap="wrap">
                                {OPCIONES_ASISTENCIA.map((opcion) => {
                                  const seleccionada = j.asistencia === opcion.valor
                                  return (
                                    <Button
                                      key={opcion.valor}
                                      size="xs"
                                      radius="xl"
                                      variant={seleccionada ? 'filled' : 'default'}
                                      color={seleccionada ? opcion.color : undefined}
                                      aria-pressed={seleccionada}
                                      disabled={cancelado}
                                      onClick={() =>
                                        editarJugadora(j.jugadoraId, {
                                          asistencia: seleccionada ? null : opcion.valor,
                                        })
                                      }
                                    >
                                      {opcion.etiqueta}
                                    </Button>
                                  )
                                })}
                                <Button
                                  size="xs"
                                  radius="xl"
                                  variant={tieneNota ? 'light' : 'default'}
                                  color={errorNota !== null ? 'red' : undefined}
                                  aria-expanded={notaAbierta}
                                  onClick={() => alternarNota(j.jugadoraId)}
                                >
                                  {tieneNota ? 'Has note' : 'Note'}
                                </Button>
                              </Group>
                            </Group>

                            {notaAbierta && (
                              <Textarea
                                label={`Note for ${j.nombre}`}
                                maxLength={NOTA_JUGADORA_MAXIMA}
                                autosize
                                minRows={2}
                                disabled={cancelado}
                                value={j.nota}
                                error={errorNota}
                                onChange={(e) => {
                                  const nota = e.currentTarget.value
                                  editarJugadora(j.jugadoraId, { nota })
                                }}
                              />
                            )}
                          </Stack>
                        </Card>
                      )
                    })}
                  </Stack>
                )}
              </Stack>
            </Box>
          </Grid.Col>
        </Grid>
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
