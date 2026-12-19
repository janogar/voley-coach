import { Button, Group } from '@mantine/core'
import { type PointerEvent as ReactPointerEvent, useRef, useState } from 'react'

import {
  agregarPuntoSiDista,
  ALTO_CANCHA_LIBRE,
  ANCHO_CANCHA_LIBRE,
  caminoSvgDeTrazo,
  clienteAPuntoCancha,
  COLORES_TRAZO_LIBRE,
  type ColorTrazoLibre,
  configDeColorTrazo,
  GROSOR_TRAZO_LIBRE,
  type TrazoLibre,
} from './trazosLibres'

interface PropsCapaDibujoLibre {
  activo: boolean
  color: ColorTrazoLibre
  trazos: readonly TrazoLibre[]
  alAgregarTrazo: (trazo: TrazoLibre) => void
}

function liberarCaptura(elemento: SVGSVGElement, idPuntero: number) {
  try {
    if (elemento.hasPointerCapture?.(idPuntero)) {
      elemento.releasePointerCapture?.(idPuntero)
    }
  } catch {
    // Ignorar si el puntero no estaba capturado por este elemento.
  }
}

export function CapaDibujoLibre({
  activo,
  color,
  trazos,
  alAgregarTrazo,
}: PropsCapaDibujoLibre) {
  const [trazoEnCurso, setTrazoEnCurso] = useState<TrazoLibre | null>(null)
  const punteroActivoRef = useRef<number | null>(null)
  const trazoEnCursoRef = useRef<TrazoLibre | null>(null)
  const siguienteIdRef = useRef(1)

  const enCursoVisible = activo ? trazoEnCurso : null
  const visibles = enCursoVisible ? [...trazos, enCursoVisible] : trazos

  function alBajarPuntero(e: ReactPointerEvent<SVGSVGElement>) {
    if (!activo) return
    if (e.isPrimary === false) return
    if (e.pointerType === 'mouse' && e.button !== 0) return
    if (punteroActivoRef.current !== null) return

    const punto = clienteAPuntoCancha(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect())
    if (!punto) return

    e.preventDefault()
    const idPuntero = e.pointerId ?? 0
    punteroActivoRef.current = idPuntero
    try {
      e.currentTarget.setPointerCapture?.(idPuntero)
    } catch {
      // Ignorar en entornos sin soporte completo de pointer capture.
    }

    const nuevo: TrazoLibre = {
      id: siguienteIdRef.current++,
      color,
      puntos: [punto],
    }
    trazoEnCursoRef.current = nuevo
    setTrazoEnCurso(nuevo)
  }

  function alMoverPuntero(e: ReactPointerEvent<SVGSVGElement>) {
    const idPuntero = e.pointerId ?? 0
    if (!activo || punteroActivoRef.current !== idPuntero) return

    const actual = trazoEnCursoRef.current
    if (!actual) return

    const punto = clienteAPuntoCancha(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect())
    if (!punto) return

    e.preventDefault()
    const puntosActualizados = agregarPuntoSiDista(actual.puntos, punto)
    if (puntosActualizados === actual.puntos) return

    const siguiente: TrazoLibre = { ...actual, puntos: [...puntosActualizados] }
    trazoEnCursoRef.current = siguiente
    setTrazoEnCurso(siguiente)
  }

  function alSoltarPuntero(e: ReactPointerEvent<SVGSVGElement>) {
    const idPuntero = e.pointerId ?? 0
    if (punteroActivoRef.current !== idPuntero) return

    liberarCaptura(e.currentTarget, idPuntero)
    punteroActivoRef.current = null

    const actual = trazoEnCursoRef.current
    trazoEnCursoRef.current = null
    setTrazoEnCurso(null)

    if (!activo || !actual) return
    const puntoFinal = clienteAPuntoCancha(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect())
    const puntosFinales = puntoFinal ? agregarPuntoSiDista(actual.puntos, puntoFinal) : actual.puntos
    alAgregarTrazo({
      ...actual,
      puntos: [...puntosFinales],
    })
  }

  function alCancelarPuntero(e: ReactPointerEvent<SVGSVGElement>) {
    const idPuntero = e.pointerId ?? 0
    if (punteroActivoRef.current !== idPuntero) return

    liberarCaptura(e.currentTarget, idPuntero)
    punteroActivoRef.current = null
    trazoEnCursoRef.current = null
    setTrazoEnCurso(null)
  }

  return (
    <svg
      aria-label="Capa de dibujo sobre la cancha"
      data-testid="capa-dibujo-libre"
      data-activo={activo ? 'true' : 'false'}
      viewBox={`0 0 ${ANCHO_CANCHA_LIBRE} ${ALTO_CANCHA_LIBRE}`}
      preserveAspectRatio="none"
      onPointerDown={alBajarPuntero}
      onPointerMove={alMoverPuntero}
      onPointerUp={alSoltarPuntero}
      onPointerCancel={alCancelarPuntero}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        display: 'block',
        pointerEvents: activo ? 'auto' : 'none',
        touchAction: activo ? 'none' : 'auto',
        userSelect: 'none',
        cursor: activo ? 'crosshair' : 'default',
      }}
    >
      {visibles.map((trazo) => {
        const cfg = configDeColorTrazo(trazo.color)
        return (
          <path
            key={trazo.id}
            data-testid="trazo-libre"
            data-color={trazo.color}
            d={caminoSvgDeTrazo(trazo.puntos)}
            fill="none"
            stroke={cfg.hex}
            strokeWidth={GROSOR_TRAZO_LIBRE}
            strokeLinecap="round"
            strokeLinejoin="round"
            style={
              cfg.contrasteOscuro
                ? { filter: 'drop-shadow(0 0 1.5px rgba(15, 23, 42, 0.85))' }
                : undefined
            }
          />
        )
      })}
    </svg>
  )
}

interface PropsBarraDibujoLibre {
  color: ColorTrazoLibre
  cantidadTrazos: number
  alElegirColor: (color: ColorTrazoLibre) => void
  alDeshacer: () => void
  alBorrarTodo: () => void
}

export function BarraDibujoLibre({
  color,
  cantidadTrazos,
  alElegirColor,
  alDeshacer,
  alBorrarTodo,
}: PropsBarraDibujoLibre) {
  return (
    <Group gap="sm" align="center" justify="center" wrap="wrap" role="group" aria-label="Dibujo libre">
      <Group gap="xs" role="group" aria-label="Color del trazo">
        {COLORES_TRAZO_LIBRE.map((opcion) => {
          const activo = opcion.id === color
          return (
            <Button
              key={opcion.id}
              size="md"
              variant={activo ? 'light' : 'default'}
              aria-pressed={activo}
              onClick={() => alElegirColor(opcion.id)}
              style={
                activo
                  ? { borderColor: 'var(--mantine-color-anchor)', borderWidth: 2 }
                  : undefined
              }
            >
              <span
                aria-hidden="true"
                style={{
                  display: 'inline-block',
                  width: 16,
                  height: 16,
                  borderRadius: '50%',
                  backgroundColor: opcion.hex,
                  border: '1px solid rgba(15, 23, 42, 0.35)',
                  marginRight: 8,
                  verticalAlign: 'middle',
                }}
              />
              {opcion.nombre}
            </Button>
          )
        })}
      </Group>

      <Group gap="xs" wrap="nowrap">
        <Button size="md" variant="default" disabled={cantidadTrazos === 0} onClick={alDeshacer}>
          Deshacer
        </Button>
        <Button size="md" variant="default" disabled={cantidadTrazos === 0} onClick={alBorrarTodo}>
          Borrar todo
        </Button>
      </Group>
    </Group>
  )
}
