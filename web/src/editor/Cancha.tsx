import { type DragEvent, useEffect, useRef, useState } from 'react'
import { Circle, Group, Layer, Line, Rect, Stage, Text } from 'react-konva'

import {
  CANCHA_ANCHO,
  CANCHA_LARGO,
  dimensionesPantalla,
  limitarAlArea,
  LINEA_ATAQUE_1,
  LINEA_ATAQUE_2,
  metrosAPantalla,
  pantallaAMetros,
  type Punto,
  RED_Y,
} from './coordenadas'
import {
  type Dibujo,
  esItemPaleta,
  esPuesto,
  ESTILO_PUESTO,
  type ItemPaleta,
  posicionEnPasoInicial,
  TIPO_ARRASTRE,
} from './modelo'

const ANCHO_POR_DEFECTO = 840

interface Props {
  dibujo: Dibujo
  seleccionadoId: string | null
  alSeleccionar: (id: string | null) => void
  alMover: (id: string, posicion: Punto) => void
  alSoltarNuevo: (item: ItemPaleta, posicion: Punto) => void
}

export function Cancha({ dibujo, seleccionadoId, alSeleccionar, alMover, alSoltarNuevo }: Props) {
  const contenedorRef = useRef<HTMLDivElement | null>(null)
  const [anchoDisponible, setAnchoDisponible] = useState(ANCHO_POR_DEFECTO)

  useEffect(() => {
    const nodo = contenedorRef.current
    if (!nodo) return

    const actualizar = () => {
      if (nodo.clientWidth > 0) {
        setAnchoDisponible(nodo.clientWidth)
      }
    }

    if (typeof ResizeObserver !== 'undefined') {
      const observador = new ResizeObserver(actualizar)
      observador.observe(nodo)
      return () => observador.disconnect()
    }

    window.addEventListener('resize', actualizar)
    return () => window.removeEventListener('resize', actualizar)
  }, [])

  const { ancho, alto, escala } = dimensionesPantalla(anchoDisponible)

  const canchaInicio = metrosAPantalla({ x: 0, y: 0 }, escala)
  const canchaFin = metrosAPantalla({ x: CANCHA_ANCHO, y: CANCHA_LARGO }, escala)
  const ataque1Inicio = metrosAPantalla({ x: 0, y: LINEA_ATAQUE_1 }, escala)
  const ataque1Fin = metrosAPantalla({ x: CANCHA_ANCHO, y: LINEA_ATAQUE_1 }, escala)
  const ataque2Inicio = metrosAPantalla({ x: 0, y: LINEA_ATAQUE_2 }, escala)
  const ataque2Fin = metrosAPantalla({ x: CANCHA_ANCHO, y: LINEA_ATAQUE_2 }, escala)
  const redInicio = metrosAPantalla({ x: -0.4, y: RED_Y }, escala)
  const redFin = metrosAPantalla({ x: CANCHA_ANCHO + 0.4, y: RED_Y }, escala)

  function manejarDragOver(e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'copy'
  }

  function manejarDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    const crudo = e.dataTransfer.getData(TIPO_ARRASTRE)
    if (!crudo) return
    let parsed: unknown
    try {
      parsed = JSON.parse(crudo)
    } catch {
      return
    }
    if (!esItemPaleta(parsed)) return

    const rect = contenedorRef.current?.getBoundingClientRect()
    const px = rect ? e.clientX - rect.left : e.clientX
    const py = rect ? e.clientY - rect.top : e.clientY
    if (!Number.isFinite(px) || !Number.isFinite(py)) return
    const posicion = limitarAlArea(pantallaAMetros({ x: px, y: py }, escala))
    alSoltarNuevo(parsed, posicion)
  }

  return (
    <div
      ref={contenedorRef}
      data-testid="cancha-contenedor"
      onDragOver={manejarDragOver}
      onDrop={manejarDrop}
      style={{ width: '100%', minWidth: 0, flex: 1 }}
    >
      <Stage
        width={ancho}
        height={alto}
        onClick={(e) => {
          if (e.target === e.target.getStage() || e.target.name() === 'fondo') {
            alSeleccionar(null)
          }
        }}
        onTap={(e) => {
          if (e.target === e.target.getStage() || e.target.name() === 'fondo') {
            alSeleccionar(null)
          }
        }}
      >
        <Layer>
          <Rect
            name="fondo"
            x={0}
            y={0}
            width={ancho}
            height={alto}
            fill="#d9e6dc"
            stroke="#9eb5a4"
            strokeWidth={1}
          />
          <Rect
            name="fondo"
            x={canchaInicio.x}
            y={canchaInicio.y}
            width={canchaFin.x - canchaInicio.x}
            height={canchaFin.y - canchaInicio.y}
            fill="#f3d2a2"
            stroke="#ffffff"
            strokeWidth={2}
          />
          <Line
            points={[ataque1Inicio.x, ataque1Inicio.y, ataque1Fin.x, ataque1Fin.y]}
            stroke="#ffffff"
            strokeWidth={2}
            listening={false}
          />
          <Line
            points={[ataque2Inicio.x, ataque2Inicio.y, ataque2Fin.x, ataque2Fin.y]}
            stroke="#ffffff"
            strokeWidth={2}
            listening={false}
          />
          <Line
            points={[redInicio.x, redInicio.y, redFin.x, redFin.y]}
            stroke="#1e293b"
            strokeWidth={Math.max(3, escala * 0.14)}
            listening={false}
          />
          <Circle
            x={redInicio.x}
            y={redInicio.y}
            radius={Math.max(3, escala * 0.12)}
            fill="#1e293b"
            listening={false}
          />
          <Circle
            x={redFin.x}
            y={redFin.y}
            radius={Math.max(3, escala * 0.12)}
            fill="#1e293b"
            listening={false}
          />
        </Layer>

        <Layer>
          {dibujo.elementos.map((el) => {
            const pos = posicionEnPasoInicial(dibujo, el.id)
            if (!pos) return null
            if (el.tipo !== 'jugadora' && el.tipo !== 'pelota') return null

            const p = metrosAPantalla(pos, escala)
            const seleccionado = el.id === seleccionadoId

            return (
              <Group
                key={el.id}
                name={el.id}
                x={p.x}
                y={p.y}
                draggable
                dragBoundFunc={(posAbs) => metrosAPantalla(limitarAlArea(pantallaAMetros(posAbs, escala)), escala)}
                onClick={(e) => {
                  e.cancelBubble = true
                  alSeleccionar(el.id)
                }}
                onTap={(e) => {
                  e.cancelBubble = true
                  alSeleccionar(el.id)
                }}
                onDragStart={() => alSeleccionar(el.id)}
                onDragEnd={(e) => {
                  const nueva = limitarAlArea(pantallaAMetros({ x: e.target.x(), y: e.target.y() }, escala))
                  alMover(el.id, nueva)
                }}
              >
                {el.tipo === 'jugadora' ? (
                  (() => {
                    const puesto = esPuesto(el.puesto) ? el.puesto : 'armadora'
                    const estilo = ESTILO_PUESTO[puesto]
                    if (estilo.forma === 'cuadrado') {
                      const lado = escala * 1.0
                      return (
                        <>
                          {seleccionado && (
                            <Rect
                              x={-lado / 2 - 4}
                              y={-lado / 2 - 4}
                              width={lado + 8}
                              height={lado + 8}
                              cornerRadius={escala * 0.16}
                              stroke="#0f172a"
                              strokeWidth={2}
                              dash={[4, 3]}
                              listening={false}
                            />
                          )}
                          <Rect
                            x={-lado / 2}
                            y={-lado / 2}
                            width={lado}
                            height={lado}
                            cornerRadius={escala * 0.12}
                            fill={estilo.color}
                            stroke="#ffffff"
                            strokeWidth={Math.max(1.5, escala * 0.06)}
                          />
                          <Text
                            x={-lado / 2}
                            y={-lado / 2}
                            width={lado}
                            height={lado}
                            text={estilo.inicial}
                            align="center"
                            verticalAlign="middle"
                            fill="#ffffff"
                            fontStyle="bold"
                            fontSize={Math.max(11, escala * 0.52)}
                            listening={false}
                          />
                        </>
                      )
                    }
                    const radio = escala * 0.55
                    return (
                      <>
                        {seleccionado && (
                          <Circle
                            radius={radio + 4}
                            stroke="#0f172a"
                            strokeWidth={2}
                            dash={[4, 3]}
                            listening={false}
                          />
                        )}
                        <Circle
                          radius={radio}
                          fill={estilo.color}
                          stroke="#ffffff"
                          strokeWidth={Math.max(1.5, escala * 0.06)}
                        />
                        <Text
                          x={-radio}
                          y={-radio}
                          width={radio * 2}
                          height={radio * 2}
                          text={estilo.inicial}
                          align="center"
                          verticalAlign="middle"
                          fill="#ffffff"
                          fontStyle="bold"
                          fontSize={Math.max(11, escala * 0.55)}
                          listening={false}
                        />
                      </>
                    )
                  })()
                ) : (
                  (() => {
                    const radio = escala * 0.32
                    return (
                      <>
                        {seleccionado && (
                          <Circle
                            radius={radio + 4}
                            stroke="#0f172a"
                            strokeWidth={2}
                            dash={[4, 3]}
                            listening={false}
                          />
                        )}
                        <Circle
                          radius={radio}
                          fill="#facc15"
                          stroke="#1e293b"
                          strokeWidth={Math.max(1.5, escala * 0.06)}
                        />
                        <Line
                          points={[-radio * 0.7, -radio * 0.25, 0, radio * 0.1, radio * 0.7, -radio * 0.25]}
                          stroke="#1d4ed8"
                          strokeWidth={Math.max(1.2, escala * 0.05)}
                          listening={false}
                        />
                        <Line
                          points={[-radio * 0.55, radio * 0.45, 0, radio * 0.1, radio * 0.55, radio * 0.45]}
                          stroke="#1d4ed8"
                          strokeWidth={Math.max(1.2, escala * 0.05)}
                          listening={false}
                        />
                      </>
                    )
                  })()
                )}
              </Group>
            )
          })}
        </Layer>
      </Stage>
    </div>
  )
}
