import { type DragEvent, useEffect, useRef, useState } from 'react'
import { Arrow, Circle, Group, Layer, Line, Rect, Stage, Text } from 'react-konva'

import {
  type EstadoElementoEnPaso,
  ESTILO_RECORRIDO,
  muestrearRecorrido,
  puntoMedio,
} from './animacion'
import {
  ajustarALaRedConGrilla,
  ajustarPuntoAGrilla,
  CANCHA_ANCHO,
  CANCHA_LARGO,
  dimensionesPantalla,
  limitarAlArea,
  LINEA_ATAQUE_1,
  LINEA_ATAQUE_2,
  metrosAPantalla,
  pantallaAMetros,
  PASO_GRILLA,
  type Punto,
  RED_Y,
  X_MAX,
  X_MIN,
  Y_MAX,
  Y_MIN,
} from './coordenadas'
import {
  colorDeElemento,
  type Dibujo,
  type ElementoDibujo,
  esElementoRotable,
  esItemPaleta,
  esPuesto,
  esRectanguloRedimensionable,
  esSegmento,
  type EsquinaRectangulo,
  ESTILO_COLOR,
  ESTILO_PUESTO,
  type ExtremoSegmento,
  type ItemPaleta,
  LARGO_POR_DEFECTO_SEGMENTO,
  limitarALaRed,
  limitarCentroRectangulo,
  limitarDesplazamientoSegmento,
  limitarEsquinaRectangulo,
  resolverPosicionAroBasquet,
  rotacionDeElemento,
  tamanoDeRectangulo,
  type TamanoTexto,
  tamanoTextoDeElemento,
  textoDeElemento,
  TIPO_ARRASTRE,
  trazoDeFlecha,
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
  'tape',
  'flecha',
  'zona',
  'texto',
])

const ESQUINAS_RECTANGULO: readonly EsquinaRectangulo[] = ['nw', 'ne', 'sw', 'se']

type VistaPrevia =
  | { tipo: 'segmento'; id: string; extremo: ExtremoSegmento; punto: Punto }
  | { tipo: 'esquina'; id: string; esquina: EsquinaRectangulo; punto: Punto }
  | { tipo: 'curva'; id: string; punto: Punto }
  | null

function capaDeOrden(el: ElementoDibujo): number {
  switch (el.tipo) {
    case 'zona':
      return 0
    case 'tape':
      return 1
    case 'flecha':
      return 3
    case 'texto':
      return 4
    default:
      return 2
  }
}

function hexARgba(hex: string, alfa: number): string {
  const limpio = hex.replace('#', '')
  const r = Number.parseInt(limpio.slice(0, 2), 16)
  const g = Number.parseInt(limpio.slice(2, 4), 16)
  const b = Number.parseInt(limpio.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alfa})`
}

function fontSizeTexto(tamano: TamanoTexto, escala: number): number {
  switch (tamano) {
    case 'chico':
      return Math.max(11, escala * 0.45)
    case 'grande':
      return Math.max(18, escala * 0.9)
    case 'mediano':
      return Math.max(14, escala * 0.65)
  }
}

function puntoEsquina(
  centro: Punto,
  ancho: number,
  alto: number,
  esquina: EsquinaRectangulo,
): Punto {
  const dx = esquina === 'nw' || esquina === 'ne' ? -alto / 2 : alto / 2
  const dy = esquina === 'nw' || esquina === 'sw' ? -ancho / 2 : ancho / 2
  return { x: centro.x + dx, y: centro.y + dy }
}

function dibujarElemento(
  el: ElementoDibujo,
  pos: Punto,
  escala: number,
  seleccionado: boolean,
  nombre?: string,
  inicial?: string,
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
    const textoInicial = inicial ?? estilo.inicial
    const factorFuente = textoInicial.length >= 3 ? 0.36 : textoInicial.length === 2 ? 0.44 : 0.55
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
          text={textoInicial}
          align="center"
          verticalAlign="middle"
          wrap="none"
          fill="#ffffff"
          fontStyle="bold"
          fontSize={Math.max(10, escala * factorFuente)}
          listening={false}
        />
        {nombre !== undefined && (
          <Text
            x={-escala * 1.5}
            y={radio + 4}
            width={escala * 3}
            text={nombre}
            align="center"
            wrap="none"
            ellipsis
            fill="#0f172a"
            fontStyle="bold"
            fontSize={Math.max(11, escala * 0.45)}
            listening={false}
          />
        )}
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
    const hex = ESTILO_COLOR[colorDeElemento(el)].hex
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
    const hex = ESTILO_COLOR[colorDeElemento(el)].hex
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

  if (el.tipo === 'texto') {
    const contenido = textoDeElemento(el)
    const tamano = tamanoTextoDeElemento(el)
    const fontSize = fontSizeTexto(tamano, escala)
    const hex = ESTILO_COLOR[colorDeElemento(el)].hex
    const anchoCaja = Math.max(escala * 1.5, contenido.length * fontSize * 0.62 + 12)
    const altoCaja = fontSize + 10
    return (
      <>
        <Rect
          x={-anchoCaja / 2}
          y={-altoCaja / 2}
          width={anchoCaja}
          height={altoCaja}
          cornerRadius={4}
          fill="rgba(255, 255, 255, 0.65)"
        />
        {seleccionado && (
          <Rect
            x={-anchoCaja / 2 - 3}
            y={-altoCaja / 2 - 3}
            width={anchoCaja + 6}
            height={altoCaja + 6}
            cornerRadius={5}
            stroke="#0f172a"
            strokeWidth={2}
            dash={[4, 3]}
            listening={false}
          />
        )}
        <Text
          x={-anchoCaja / 2}
          y={-altoCaja / 2}
          width={anchoCaja}
          height={altoCaja}
          text={contenido}
          align="center"
          verticalAlign="middle"
          fill={hex}
          fontStyle="bold"
          fontSize={fontSize}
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
  pasoIndice: number
  estados: Record<string, EstadoElementoEnPaso>
  modoReproduccion: boolean
  grillaActiva?: boolean
  seleccionadoId: string | null
  alSeleccionar: (id: string | null) => void
  alMover: (id: string, posicion: Punto) => void
  alMoverExtremo: (id: string, extremo: ExtremoSegmento, posicion: Punto) => void
  alRedimensionarEsquina: (id: string, esquina: EsquinaRectangulo, posicion: Punto) => void
  alCambiarCurva: (id: string, curva: Punto) => void
  alSoltarNuevo: (item: ItemPaleta, posicion: Punto) => void
  /** Nombre de cada jugadora (id del elemento -> nombre), que se ve debajo del círculo. */
  nombres?: Record<string, string>
  /** Texto del círculo de cada jugadora (id del elemento -> "P1"); sin él se ve la letra del puesto. */
  iniciales?: Record<string, string>
}

function dibujarMarcaSegmento(
  el: ElementoDibujo,
  dxPx: number,
  dyPx: number,
  escala: number,
  seleccionado: boolean,
) {
  const color = colorDeElemento(el)
  const hex = ESTILO_COLOR[color].hex
  if (el.tipo === 'flecha') {
    const trazo = trazoDeFlecha(el)
    return (
      <Arrow
        points={[0, 0, dxPx, dyPx]}
        stroke={hex}
        fill={hex}
        strokeWidth={Math.max(2.5, escala * 0.1)}
        pointerLength={Math.max(10, escala * 0.4)}
        pointerWidth={Math.max(8, escala * 0.32)}
        dash={trazo === 'punteada' ? [escala * 0.35, escala * 0.25] : undefined}
        hitStrokeWidth={Math.max(16, escala * 0.5)}
      />
    )
  }
  // tape línea
  const grosor = Math.max(4, escala * 0.16)
  return (
    <>
      {color === 'blanco' && (
        <Line
          points={[0, 0, dxPx, dyPx]}
          stroke="#475569"
          strokeWidth={grosor + 2}
          lineCap="round"
          listening={false}
        />
      )}
      <Line
        points={[0, 0, dxPx, dyPx]}
        stroke={hex}
        strokeWidth={grosor}
        lineCap="round"
        hitStrokeWidth={Math.max(16, escala * 0.5)}
      />
      {seleccionado && (
        <Line
          points={[0, 0, dxPx, dyPx]}
          stroke="#0f172a"
          strokeWidth={1.5}
          dash={[4, 3]}
          listening={false}
        />
      )}
    </>
  )
}

function dibujarMarcaRectangulo(
  el: ElementoDibujo,
  ancho: number,
  alto: number,
  escala: number,
  seleccionado: boolean,
) {
  const w = ancho * escala
  const h = alto * escala
  const color = colorDeElemento(el)
  const hex = ESTILO_COLOR[color].hex
  if (el.tipo === 'zona') {
    return (
      <>
        <Rect
          x={-w / 2}
          y={-h / 2}
          width={w}
          height={h}
          fill={hexARgba(hex, 0.25)}
          stroke={hex}
          strokeWidth={Math.max(1.5, escala * 0.06)}
        />
        {seleccionado && (
          <Rect
            x={-w / 2 - 4}
            y={-h / 2 - 4}
            width={w + 8}
            height={h + 8}
            stroke="#0f172a"
            strokeWidth={2}
            dash={[4, 3]}
            listening={false}
          />
        )}
      </>
    )
  }
  // tape zona
  const grosor = Math.max(4, escala * 0.16)
  return (
    <>
      {color === 'blanco' && (
        <Rect
          x={-w / 2}
          y={-h / 2}
          width={w}
          height={h}
          stroke="#475569"
          strokeWidth={grosor + 2}
          listening={false}
        />
      )}
      <Rect
        x={-w / 2}
        y={-h / 2}
        width={w}
        height={h}
        stroke={hex}
        strokeWidth={grosor}
        hitStrokeWidth={Math.max(16, escala * 0.5)}
      />
      {seleccionado && (
        <Rect
          x={-w / 2 - grosor / 2 - 3}
          y={-h / 2 - grosor / 2 - 3}
          width={w + grosor + 6}
          height={h + grosor + 6}
          stroke="#0f172a"
          strokeWidth={2}
          dash={[4, 3]}
          listening={false}
        />
      )}
    </>
  )
}

export function Cancha({
  dibujo,
  pasoIndice,
  estados,
  modoReproduccion,
  grillaActiva = false,
  seleccionadoId,
  alSeleccionar,
  alMover,
  alMoverExtremo,
  alRedimensionarEsquina,
  alCambiarCurva,
  alSoltarNuevo,
  nombres,
  iniciales,
}: Props) {
  const contenedorRef = useRef<HTMLDivElement | null>(null)
  const [anchoDisponible, setAnchoDisponible] = useState(ANCHO_POR_DEFECTO)
  const [vistaPrevia, setVistaPrevia] = useState<VistaPrevia>(null)

  function ajustarPunto(punto: Punto): Punto {
    return grillaActiva ? ajustarPuntoAGrilla(punto) : limitarAlArea(punto)
  }

  function ajustarPuntoVarilla(punto: Punto): Punto {
    return grillaActiva ? ajustarALaRedConGrilla(punto) : limitarALaRed(punto)
  }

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
    if (modoReproduccion) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'copy'
  }

  function manejarDrop(e: DragEvent<HTMLDivElement>) {
    if (modoReproduccion) return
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
    const metrosCrudos = pantallaAMetros({ x: px, y: py }, escala)
    const posicion =
      parsed.tipo === 'varilla' ? ajustarPuntoVarilla(metrosCrudos) : ajustarPunto(metrosCrudos)
    alSoltarNuevo(parsed, posicion)
  }

  const elementosOrdenados = [...dibujo.elementos].sort((a, b) => capaDeOrden(a) - capaDeOrden(b))
  const elementoSeleccionado =
    modoReproduccion || seleccionadoId === null
      ? null
      : (dibujo.elementos.find((e) => e.id === seleccionadoId) ?? null)

  function geometriaSegmento(elId: string) {
    const estado = estados[elId]
    if (!estado) return null
    const inicio: Punto = { x: estado.x, y: estado.y }
    const fin: Punto =
      typeof estado.x2 === 'number' && typeof estado.y2 === 'number'
        ? { x: estado.x2, y: estado.y2 }
        : limitarAlArea({ x: estado.x, y: estado.y + LARGO_POR_DEFECTO_SEGMENTO })
    const base = { inicio, fin }
    if (!modoReproduccion && vistaPrevia?.tipo === 'segmento' && vistaPrevia.id === elId) {
      const punto = grillaActiva ? ajustarPuntoAGrilla(vistaPrevia.punto) : limitarAlArea(vistaPrevia.punto)
      return vistaPrevia.extremo === 'inicio'
        ? { inicio: punto, fin: base.fin }
        : { inicio: base.inicio, fin: punto }
    }
    return base
  }

  function geometriaRectangulo(el: ElementoDibujo) {
    const estado = estados[el.id]
    if (!estado) return null
    const centroBase: Punto = { x: estado.x, y: estado.y }
    const { ancho: anchoBase, alto: altoBase } = tamanoDeRectangulo(el)
    if (!modoReproduccion && vistaPrevia?.tipo === 'esquina' && vistaPrevia.id === el.id) {
      const puntoEsquinaAjustado = grillaActiva
        ? ajustarPuntoAGrilla(vistaPrevia.punto)
        : vistaPrevia.punto
      const ajustado = limitarEsquinaRectangulo(
        centroBase,
        anchoBase,
        altoBase,
        vistaPrevia.esquina,
        puntoEsquinaAjustado,
      )
      return {
        centroBase,
        anchoBase,
        altoBase,
        centro: ajustado.centro,
        ancho: ajustado.ancho,
        alto: ajustado.alto,
      }
    }
    return {
      centroBase,
      anchoBase,
      altoBase,
      centro: centroBase,
      ancho: anchoBase,
      alto: altoBase,
    }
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
          if (!modoReproduccion && (e.target === e.target.getStage() || e.target.name() === 'fondo')) {
            alSeleccionar(null)
          }
        }}
        onTap={(e) => {
          if (!modoReproduccion && (e.target === e.target.getStage() || e.target.name() === 'fondo')) {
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
          {Array.from({ length: 9 }, (_, i) => {
            const altoCancha = canchaFin.y - canchaInicio.y
            const franja = altoCancha / 18
            return (
              <Rect
                key={`duela-${i}`}
                name="duela"
                x={canchaInicio.x + 1}
                y={canchaInicio.y + franja * (i * 2)}
                width={Math.max(0, canchaFin.x - canchaInicio.x - 2)}
                height={franja}
                fill="rgba(180, 120, 48, 0.05)"
                listening={false}
              />
            )
          })}
          {grillaActiva && (
            <Group name="grilla" listening={false}>
              {Array.from(
                { length: Math.round((Y_MAX - Y_MIN) / PASO_GRILLA) - 1 },
                (_, idx) => {
                  const yMetros = Y_MIN + (idx + 1) * PASO_GRILLA
                  const p1 = metrosAPantalla({ x: X_MIN, y: yMetros }, escala)
                  const p2 = metrosAPantalla({ x: X_MAX, y: yMetros }, escala)
                  return (
                    <Line
                      key={`grilla-v-${idx}`}
                      points={[p1.x, p1.y, p2.x, p2.y]}
                      stroke="rgba(15, 23, 42, 0.12)"
                      strokeWidth={1}
                      listening={false}
                    />
                  )
                },
              )}
              {Array.from(
                { length: Math.round((X_MAX - X_MIN) / PASO_GRILLA) - 1 },
                (_, idx) => {
                  const xMetros = X_MIN + (idx + 1) * PASO_GRILLA
                  const p1 = metrosAPantalla({ x: xMetros, y: Y_MIN }, escala)
                  const p2 = metrosAPantalla({ x: xMetros, y: Y_MAX }, escala)
                  return (
                    <Line
                      key={`grilla-h-${idx}`}
                      points={[p1.x, p1.y, p2.x, p2.y]}
                      stroke="rgba(15, 23, 42, 0.12)"
                      strokeWidth={1}
                      listening={false}
                    />
                  )
                },
              )}
            </Group>
          )}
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
          <Circle
            x={canchaInicio.x + 1}
            y={redInicio.y}
            radius={Math.max(2.4, escala * 0.13)}
            fill="#ef4444"
            stroke="#ffffff"
            strokeWidth={1.2}
            listening={false}
          />
          <Circle
            x={canchaFin.x - 1}
            y={redInicio.y}
            radius={Math.max(2.4, escala * 0.13)}
            fill="#ef4444"
            stroke="#ffffff"
            strokeWidth={1.2}
            listening={false}
          />
        </Layer>

        <Layer>
          {elementosOrdenados.map((el) => {
            if (!TIPOS_RENDERIZABLES.has(el.tipo)) return null
            const estado = estados[el.id]
            if (!estado || !estado.seMovio || !estado.origen) return null
            if (modoReproduccion && !estado.visible) return null
            const destino = estado.destino ?? { x: estado.x, y: estado.y }
            if (estado.origen.x === destino.x && estado.origen.y === destino.y) return null

            const curvaActiva =
              !modoReproduccion && vistaPrevia?.tipo === 'curva' && vistaPrevia.id === el.id
                ? ajustarPunto(vistaPrevia.punto)
                : estado.curva
            const estilo = ESTILO_RECORRIDO[estado.recorrido ?? 'desplazamiento']
            const puntosPx = muestrearRecorrido(estado.origen, destino, curvaActiva).flatMap((pt) => {
              const p = metrosAPantalla(pt, escala)
              return [p.x, p.y]
            })

            return (
              <Arrow
                key={`trayectoria-${el.id}`}
                name={`trayectoria-${el.id}`}
                points={puntosPx}
                stroke={estilo.color}
                fill={estilo.color}
                strokeWidth={Math.max(2.5, escala * 0.09)}
                pointerLength={Math.max(9, escala * 0.35)}
                pointerWidth={Math.max(7, escala * 0.28)}
                dash={estilo.punteada ? [escala * 0.3, escala * 0.22] : undefined}
                opacity={modoReproduccion ? 0.55 : estado.visible ? 0.9 : 0.3}
                hitStrokeWidth={modoReproduccion ? 0 : Math.max(14, escala * 0.45)}
                listening={!modoReproduccion}
                onClick={(e) => {
                  if (modoReproduccion) return
                  e.cancelBubble = true
                  alSeleccionar(el.id)
                }}
                onTap={(e) => {
                  if (modoReproduccion) return
                  e.cancelBubble = true
                  alSeleccionar(el.id)
                }}
              />
            )
          })}

          {elementosOrdenados.map((el) => {
            if (!TIPOS_RENDERIZABLES.has(el.tipo)) return null
            const estado = estados[el.id]
            if (!estado) return null
            if (modoReproduccion && !estado.visible) return null
            const seleccionado = !modoReproduccion && el.id === seleccionadoId
            const opacidad = estado.visible ? 1 : 0.3

            if (esSegmento(el)) {
              const seg = geometriaSegmento(el.id)
              if (!seg) return null
              const pInicio = metrosAPantalla(seg.inicio, escala)
              const pFin = metrosAPantalla(seg.fin, escala)
              const dxPx = pFin.x - pInicio.x
              const dyPx = pFin.y - pInicio.y
              return (
                <Group
                  key={el.id}
                  name={el.id}
                  x={pInicio.x}
                  y={pInicio.y}
                  opacity={opacidad}
                  listening={!modoReproduccion}
                  draggable={!modoReproduccion}
                  dragBoundFunc={(posAbs) => {
                    const metrosBase = pantallaAMetros(posAbs, escala)
                    const metros = grillaActiva ? ajustarPuntoAGrilla(metrosBase) : metrosBase
                    const ajustado = limitarDesplazamientoSegmento(seg.inicio, seg.fin, metros)
                    return metrosAPantalla(ajustado.inicio, escala)
                  }}
                  onClick={(e) => {
                    if (modoReproduccion) return
                    e.cancelBubble = true
                    alSeleccionar(el.id)
                  }}
                  onTap={(e) => {
                    if (modoReproduccion) return
                    e.cancelBubble = true
                    alSeleccionar(el.id)
                  }}
                  onDragStart={() => {
                    if (!modoReproduccion) alSeleccionar(el.id)
                  }}
                  onDragEnd={(e) => {
                    if (modoReproduccion) return
                    const metrosBase = pantallaAMetros({ x: e.target.x(), y: e.target.y() }, escala)
                    alMover(el.id, grillaActiva ? ajustarPuntoAGrilla(metrosBase) : metrosBase)
                  }}
                >
                  {dibujarMarcaSegmento(el, dxPx, dyPx, escala, seleccionado)}
                </Group>
              )
            }

            if (esRectanguloRedimensionable(el)) {
              const rect = geometriaRectangulo(el)
              if (!rect) return null
              const p = metrosAPantalla(rect.centro, escala)
              return (
                <Group
                  key={el.id}
                  name={el.id}
                  x={p.x}
                  y={p.y}
                  rotation={rotacionDeElemento(el)}
                  opacity={opacidad}
                  listening={!modoReproduccion}
                  draggable={!modoReproduccion}
                  dragBoundFunc={(posAbs) => {
                    const metrosBase = pantallaAMetros(posAbs, escala)
                    const metros = grillaActiva ? ajustarPuntoAGrilla(metrosBase) : metrosBase
                    return metrosAPantalla(
                      limitarCentroRectangulo(metros, rect.ancho, rect.alto),
                      escala,
                    )
                  }}
                  onClick={(e) => {
                    if (modoReproduccion) return
                    e.cancelBubble = true
                    alSeleccionar(el.id)
                  }}
                  onTap={(e) => {
                    if (modoReproduccion) return
                    e.cancelBubble = true
                    alSeleccionar(el.id)
                  }}
                  onDragStart={() => {
                    if (!modoReproduccion) alSeleccionar(el.id)
                  }}
                  onDragEnd={(e) => {
                    if (modoReproduccion) return
                    const metrosBase = pantallaAMetros({ x: e.target.x(), y: e.target.y() }, escala)
                    alMover(el.id, grillaActiva ? ajustarPuntoAGrilla(metrosBase) : metrosBase)
                  }}
                >
                  {dibujarMarcaRectangulo(el, rect.ancho, rect.alto, escala, seleccionado)}
                </Group>
              )
            }

            const pos: Punto = { x: estado.x, y: estado.y }
            const p = metrosAPantalla(pos, escala)

            return (
              <Group
                key={el.id}
                name={el.id}
                x={p.x}
                y={p.y}
                rotation={esElementoRotable(el) ? rotacionDeElemento(el) : undefined}
                opacity={opacidad}
                listening={!modoReproduccion}
                draggable={!modoReproduccion}
                dragBoundFunc={(posAbs) => {
                  const metros = pantallaAMetros(posAbs, escala)
                  if (el.tipo === 'varilla') {
                    return metrosAPantalla(ajustarPuntoVarilla(metros), escala)
                  }
                  if (el.tipo === 'aroBasquet') {
                    return metrosAPantalla(
                      resolverPosicionAroBasquet(dibujo, metros, el.id, pasoIndice) ?? pos,
                      escala,
                    )
                  }
                  return metrosAPantalla(ajustarPunto(metros), escala)
                }}
                onClick={(e) => {
                  if (modoReproduccion) return
                  e.cancelBubble = true
                  alSeleccionar(el.id)
                }}
                onTap={(e) => {
                  if (modoReproduccion) return
                  e.cancelBubble = true
                  alSeleccionar(el.id)
                }}
                onDragStart={() => {
                  if (!modoReproduccion) alSeleccionar(el.id)
                }}
                onDragEnd={(e) => {
                  if (modoReproduccion) return
                  const metros = pantallaAMetros({ x: e.target.x(), y: e.target.y() }, escala)
                  if (el.tipo === 'varilla') {
                    alMover(el.id, ajustarPuntoVarilla(metros))
                    return
                  }
                  if (el.tipo === 'aroBasquet') {
                    alMover(el.id, metros)
                    return
                  }
                  alMover(el.id, ajustarPunto(metros))
                }}
              >
                {dibujarElemento(el, pos, escala, seleccionado, nombres?.[el.id], iniciales?.[el.id])}
              </Group>
            )
          })}

          {!modoReproduccion &&
            elementoSeleccionado &&
            esSegmento(elementoSeleccionado) &&
            (() => {
              const seg = geometriaSegmento(elementoSeleccionado.id)
              if (!seg) return null
              const extremos: readonly { clave: ExtremoSegmento; punto: Punto }[] = [
                { clave: 'inicio', punto: seg.inicio },
                { clave: 'fin', punto: seg.fin },
              ]
              return extremos.map(({ clave, punto }) => {
                const p = metrosAPantalla(punto, escala)
                return (
                  <Circle
                    key={`manejador-${elementoSeleccionado.id}-${clave}`}
                    name={`manejador-${elementoSeleccionado.id}-${clave}`}
                    x={p.x}
                    y={p.y}
                    radius={6}
                    fill="#ffffff"
                    stroke="#0f172a"
                    strokeWidth={2}
                    hitStrokeWidth={12}
                    draggable
                    dragBoundFunc={(posAbs) =>
                      metrosAPantalla(ajustarPunto(pantallaAMetros(posAbs, escala)), escala)
                    }
                    onClick={(e) => {
                      e.cancelBubble = true
                    }}
                    onTap={(e) => {
                      e.cancelBubble = true
                    }}
                    onDragMove={(e) => {
                      setVistaPrevia({
                        tipo: 'segmento',
                        id: elementoSeleccionado.id,
                        extremo: clave,
                        punto: ajustarPunto(
                          pantallaAMetros({ x: e.target.x(), y: e.target.y() }, escala),
                        ),
                      })
                    }}
                    onDragEnd={(e) => {
                      setVistaPrevia(null)
                      alMoverExtremo(
                        elementoSeleccionado.id,
                        clave,
                        ajustarPunto(pantallaAMetros({ x: e.target.x(), y: e.target.y() }, escala)),
                      )
                    }}
                  />
                )
              })
            })()}

          {!modoReproduccion &&
            elementoSeleccionado &&
            esRectanguloRedimensionable(elementoSeleccionado) &&
            (() => {
              const rect = geometriaRectangulo(elementoSeleccionado)
              if (!rect) return null
              return ESQUINAS_RECTANGULO.map((esquina) => {
                const p = metrosAPantalla(
                  puntoEsquina(rect.centro, rect.ancho, rect.alto, esquina),
                  escala,
                )
                return (
                  <Circle
                    key={`manejador-${elementoSeleccionado.id}-${esquina}`}
                    name={`manejador-${elementoSeleccionado.id}-${esquina}`}
                    x={p.x}
                    y={p.y}
                    radius={6}
                    fill="#ffffff"
                    stroke="#0f172a"
                    strokeWidth={2}
                    hitStrokeWidth={12}
                    draggable
                    dragBoundFunc={(posAbs) => {
                      const metros = ajustarPunto(pantallaAMetros(posAbs, escala))
                      const ajustado = limitarEsquinaRectangulo(
                        rect.centroBase,
                        rect.anchoBase,
                        rect.altoBase,
                        esquina,
                        metros,
                      )
                      return metrosAPantalla(
                        puntoEsquina(ajustado.centro, ajustado.ancho, ajustado.alto, esquina),
                        escala,
                      )
                    }}
                    onClick={(e) => {
                      e.cancelBubble = true
                    }}
                    onTap={(e) => {
                      e.cancelBubble = true
                    }}
                    onDragMove={(e) => {
                      setVistaPrevia({
                        tipo: 'esquina',
                        id: elementoSeleccionado.id,
                        esquina,
                        punto: ajustarPunto(
                          pantallaAMetros({ x: e.target.x(), y: e.target.y() }, escala),
                        ),
                      })
                    }}
                    onDragEnd={(e) => {
                      setVistaPrevia(null)
                      alRedimensionarEsquina(
                        elementoSeleccionado.id,
                        esquina,
                        ajustarPunto(pantallaAMetros({ x: e.target.x(), y: e.target.y() }, escala)),
                      )
                    }}
                  />
                )
              })
            })()}

          {!modoReproduccion &&
            elementosOrdenados.map((el) => {
              if (!TIPOS_RENDERIZABLES.has(el.tipo)) return null
              const estado = estados[el.id]
              if (!estado || !estado.seMovio || !estado.origen) return null
              const destino = estado.destino ?? { x: estado.x, y: estado.y }
              if (estado.origen.x === destino.x && estado.origen.y === destino.y) return null

              const estilo = ESTILO_RECORRIDO[estado.recorrido ?? 'desplazamiento']
              const puntoControl =
                vistaPrevia?.tipo === 'curva' && vistaPrevia.id === el.id
                  ? ajustarPunto(vistaPrevia.punto)
                  : (estado.curva ?? puntoMedio(estado.origen, destino))
              const p = metrosAPantalla(puntoControl, escala)

              return (
                <Circle
                  key={`manejador-curva-${el.id}`}
                  name={`manejador-curva-${el.id}`}
                  x={p.x}
                  y={p.y}
                  radius={el.id === seleccionadoId ? 6 : 5}
                  fill="#ffffff"
                  stroke={estilo.color}
                  strokeWidth={2}
                  hitStrokeWidth={12}
                  draggable
                  dragBoundFunc={(posAbs) =>
                    metrosAPantalla(ajustarPunto(pantallaAMetros(posAbs, escala)), escala)
                  }
                  onClick={(e) => {
                    e.cancelBubble = true
                    alSeleccionar(el.id)
                  }}
                  onTap={(e) => {
                    e.cancelBubble = true
                    alSeleccionar(el.id)
                  }}
                  onDragStart={() => alSeleccionar(el.id)}
                  onDragMove={(e) => {
                    setVistaPrevia({
                      tipo: 'curva',
                      id: el.id,
                      punto: ajustarPunto(
                        pantallaAMetros({ x: e.target.x(), y: e.target.y() }, escala),
                      ),
                    })
                  }}
                  onDragEnd={(e) => {
                    setVistaPrevia(null)
                    alCambiarCurva(
                      el.id,
                      ajustarPunto(pantallaAMetros({ x: e.target.x(), y: e.target.y() }, escala)),
                    )
                  }}
                />
              )
            })}
        </Layer>
      </Stage>
    </div>
  )
}
