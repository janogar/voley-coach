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
  colorDeElemento,
  type Dibujo,
  type ElementoDibujo,
  esItemPaleta,
  esPuesto,
  ESTILO_COLOR_MATERIAL,
  ESTILO_PUESTO,
  type ItemPaleta,
  limitarALaRed,
  posicionEnPasoInicial,
  resolverPosicionAroBasquet,
  TIPO_ARRASTRE,
} from './modelo'

const ANCHO_POR_DEFECTO = 840

const TIPOS_RENDERIZABLES = new Set([
  'jugadora',
  'pelota',
  'carrito',
  'cono',
  'aro',
  'aroBasquet',
  'varilla',
])

function dibujarElemento(
  el: ElementoDibujo,
  pos: Punto,
  escala: number,
  seleccionado: boolean,
) {
  if (el.tipo === 'jugadora') {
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
  }

  if (el.tipo === 'pelota') {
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
  }

  if (el.tipo === 'carrito') {
    const ancho = escala * 1.3
    const alto = escala * 0.9
    const radioBola = Math.max(2, escala * 0.14)
    const cols = [-ancho * 0.26, 0, ancho * 0.26]
    const filas = [-alto * 0.18, alto * 0.18]
    return (
      <>
        {seleccionado && (
          <Rect
            x={-ancho / 2 - 4}
            y={-alto / 2 - 4}
            width={ancho + 8}
            height={alto + 8}
            cornerRadius={escala * 0.22}
            stroke="#0f172a"
            strokeWidth={2}
            dash={[4, 3]}
            listening={false}
          />
        )}
        <Rect
          x={-ancho / 2}
          y={-alto / 2}
          width={ancho}
          height={alto}
          cornerRadius={escala * 0.18}
          fill="#334155"
          stroke="#0f172a"
          strokeWidth={Math.max(1.5, escala * 0.06)}
        />
        {filas.flatMap((cy, f) =>
          cols.map((cx, c) => (
            <Circle
              key={`${f}-${c}`}
              x={cx}
              y={cy}
              radius={radioBola}
              fill="#facc15"
              stroke="#1e293b"
              strokeWidth={Math.max(1, escala * 0.03)}
              listening={false}
            />
          )),
        )}
      </>
    )
  }

  if (el.tipo === 'cono') {
    const r = escala * 0.45
    const hex = ESTILO_COLOR_MATERIAL[colorDeElemento(el as { tipo: 'cono'; color?: unknown })].hex
    return (
      <>
        {seleccionado && (
          <Circle
            radius={r * 1.25 + 3}
            stroke="#0f172a"
            strokeWidth={2}
            dash={[4, 3]}
            listening={false}
          />
        )}
        <Line
          closed
          points={[0, -r, r * 0.9, r * 0.75, -r * 0.9, r * 0.75]}
          fill={hex}
          stroke="#1e293b"
          strokeWidth={Math.max(1.5, escala * 0.06)}
        />
      </>
    )
  }

  if (el.tipo === 'aro') {
    const radio = escala * 0.55
    const hex = ESTILO_COLOR_MATERIAL[colorDeElemento(el as { tipo: 'aro'; color?: unknown })].hex
    const grosor = Math.max(3, escala * 0.14)
    return (
      <>
        {seleccionado && (
          <Circle
            radius={radio + grosor / 2 + 3}
            stroke="#0f172a"
            strokeWidth={2}
            dash={[4, 3]}
            listening={false}
          />
        )}
        <Circle
          radius={radio}
          stroke={hex}
          strokeWidth={grosor}
          hitStrokeWidth={Math.max(14, escala * 0.45)}
        />
      </>
    )
  }

  if (el.tipo === 'aroBasquet') {
    const dir = pos.y <= RED_Y ? 1 : -1
    const anchoTablero = escala * 1.8
    const grosorTablero = Math.max(4, escala * 0.16)
    const separacionSoporte = escala * 0.18
    const radioAro = escala * 0.35
    const anchoTotal = grosorTablero + separacionSoporte + radioAro * 2 + 4
    const centroAroX = dir * (grosorTablero + separacionSoporte + radioAro)
    return (
      <>
        <Rect
          x={dir === 1 ? 0 : -anchoTotal}
          y={-anchoTablero / 2 - 4}
          width={anchoTotal}
          height={anchoTablero + 8}
          fill="rgba(0,0,0,0)"
        />
        {seleccionado && (
          <Rect
            x={dir === 1 ? 1 : -(anchoTotal + 1)}
            y={-anchoTablero / 2 - 3}
            width={anchoTotal}
            height={anchoTablero + 6}
            stroke="#0f172a"
            strokeWidth={2}
            dash={[4, 3]}
            listening={false}
          />
        )}
        <Rect
          x={dir === 1 ? 0 : -grosorTablero}
          y={-anchoTablero / 2}
          width={grosorTablero}
          height={anchoTablero}
          fill="#ffffff"
          stroke="#1e293b"
          strokeWidth={Math.max(1.5, escala * 0.05)}
          listening={false}
        />
        <Line
          points={[dir * grosorTablero, 0, dir * (grosorTablero + separacionSoporte), 0]}
          stroke="#1e293b"
          strokeWidth={Math.max(2, escala * 0.07)}
          listening={false}
        />
        <Circle
          x={centroAroX}
          y={0}
          radius={radioAro}
          stroke="#f97316"
          strokeWidth={Math.max(2, escala * 0.09)}
          listening={false}
        />
      </>
    )
  }

  // varilla
  const largo = escala * 0.9
  const grosor = Math.max(8, escala * 0.28)
  const tercio = largo / 3
  return (
    <>
      <Rect
        x={-(largo + 8) / 2}
        y={-(grosor + 10) / 2}
        width={largo + 8}
        height={grosor + 10}
        fill="rgba(0,0,0,0)"
      />
      {seleccionado && (
        <Rect
          x={-largo / 2 - 3}
          y={-grosor / 2 - 3}
          width={largo + 6}
          height={grosor + 6}
          cornerRadius={3}
          stroke="#0f172a"
          strokeWidth={2}
          dash={[4, 3]}
          listening={false}
        />
      )}
      <Rect
        x={-largo / 2}
        y={-grosor / 2}
        width={tercio}
        height={grosor}
        fill="#dc2626"
        listening={false}
      />
      <Rect
        x={-largo / 2 + tercio}
        y={-grosor / 2}
        width={tercio}
        height={grosor}
        fill="#ffffff"
        listening={false}
      />
      <Rect
        x={-largo / 2 + tercio * 2}
        y={-grosor / 2}
        width={tercio}
        height={grosor}
        fill="#dc2626"
        listening={false}
      />
      <Rect
        x={-largo / 2}
        y={-grosor / 2}
        width={largo}
        height={grosor}
        cornerRadius={2}
        stroke="#0f172a"
        strokeWidth={1.5}
        listening={false}
      />
    </>
  )
}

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
            if (!TIPOS_RENDERIZABLES.has(el.tipo)) return null

            const p = metrosAPantalla(pos, escala)
            const seleccionado = el.id === seleccionadoId

            return (
              <Group
                key={el.id}
                name={el.id}
                x={p.x}
                y={p.y}
                draggable
                dragBoundFunc={(posAbs) => {
                  const metros = pantallaAMetros(posAbs, escala)
                  if (el.tipo === 'varilla') {
                    return metrosAPantalla(limitarALaRed(metros), escala)
                  }
                  if (el.tipo === 'aroBasquet') {
                    return metrosAPantalla(
                      resolverPosicionAroBasquet(dibujo, metros, el.id) ?? pos,
                      escala,
                    )
                  }
                  return metrosAPantalla(limitarAlArea(metros), escala)
                }}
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
                  alMover(el.id, pantallaAMetros({ x: e.target.x(), y: e.target.y() }, escala))
                }}
              >
                {dibujarElemento(el, pos, escala, seleccionado)}
              </Group>
            )
          })}
        </Layer>
      </Stage>
    </div>
  )
}
