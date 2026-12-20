import { type CSSProperties, useMemo } from 'react'

import {
  type EstadoElementoEnPaso,
  ESTILO_RECORRIDO,
  muestrearRecorrido,
  resolverEstadosDePasos,
} from './animacion'
import {
  AREA_ANCHO,
  AREA_LARGO,
  CANCHA_ANCHO,
  CANCHA_LARGO,
  limitarAlArea,
  LINEA_ATAQUE_1,
  LINEA_ATAQUE_2,
  metrosAPantalla,
  type Punto,
  RED_Y,
} from './coordenadas'
import {
  colorDeElemento,
  type ElementoDibujo,
  esElementoRotable,
  esPuesto,
  esRectanguloRedimensionable,
  esSegmento,
  ESTILO_COLOR,
  ESTILO_PUESTO,
  LARGO_POR_DEFECTO_SEGMENTO,
  normalizarDibujo,
  rotacionDeElemento,
  tamanoDeRectangulo,
  type TamanoTexto,
  tamanoTextoDeElemento,
  textoDeElemento,
  trazoDeFlecha,
} from './modelo'

const ESCALA = 10
const ANCHO_SVG = AREA_LARGO * ESCALA
const ALTO_SVG = AREA_ANCHO * ESCALA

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

const CANCHA_INICIO = metrosAPantalla({ x: 0, y: 0 }, ESCALA)
const CANCHA_FIN = metrosAPantalla({ x: CANCHA_ANCHO, y: CANCHA_LARGO }, ESCALA)
const ATAQUE_1_INICIO = metrosAPantalla({ x: 0, y: LINEA_ATAQUE_1 }, ESCALA)
const ATAQUE_1_FIN = metrosAPantalla({ x: CANCHA_ANCHO, y: LINEA_ATAQUE_1 }, ESCALA)
const ATAQUE_2_INICIO = metrosAPantalla({ x: 0, y: LINEA_ATAQUE_2 }, ESCALA)
const ATAQUE_2_FIN = metrosAPantalla({ x: CANCHA_ANCHO, y: LINEA_ATAQUE_2 }, ESCALA)
const RED_INICIO = metrosAPantalla({ x: -0.4, y: RED_Y }, ESCALA)
const RED_FIN = metrosAPantalla({ x: CANCHA_ANCHO + 0.4, y: RED_Y }, ESCALA)

const PROPORCION = ANCHO_SVG / ALTO_SVG
/** Franja de zona libre que siempre queda alrededor de la cancha. */
const MARGEN_CANCHA = ESCALA
/** Aire entre lo dibujado y el borde del recorte. */
const AIRE = ESCALA * 0.3
const AUMENTO_JUGADORAS_GRANDES = 1.45

export interface PropsMiniaturaCancha {
  /** Miniatura devuelta por la API o dibujo completo del ejercicio. */
  dibujo: unknown
  /** Etiqueta accesible opcional; si no se pasa, la miniatura es decorativa (aria-hidden). */
  etiqueta?: string
  /** Agranda los círculos y las letras, para que se lean en miniaturas chicas. */
  jugadorasGrandes?: boolean
  className?: string
  style?: CSSProperties
}

interface Caja {
  x1: number
  y1: number
  x2: number
  y2: number
}

function cajaAlrededor(centro: Punto, medioAncho: number, medioAlto: number): Caja {
  return {
    x1: centro.x - medioAncho,
    y1: centro.y - medioAlto,
    x2: centro.x + medioAncho,
    y2: centro.y + medioAlto,
  }
}

function anchoCajaTexto(contenido: string, fontSize: number): number {
  return Math.max(ESCALA * 1.5, contenido.length * fontSize * 0.62 + 4)
}

/** Lo que ocupa un elemento en la miniatura, en unidades del SVG. */
function cajaDeElemento(el: ElementoDibujo, estado: EstadoElementoEnPaso, aumento: number): Caja {
  const p = metrosAPantalla({ x: estado.x, y: estado.y }, ESCALA)
  if (esSegmento(el)) {
    const fin = metrosAPantalla(puntoFinalSegmento(estado), ESCALA)
    return {
      x1: Math.min(p.x, fin.x),
      y1: Math.min(p.y, fin.y),
      x2: Math.max(p.x, fin.x),
      y2: Math.max(p.y, fin.y),
    }
  }

  let ancho = ESCALA * 1.8
  let alto = ESCALA * 1.8
  if (esRectanguloRedimensionable(el)) {
    const tamano = tamanoDeRectangulo(el)
    ancho = tamano.ancho * ESCALA
    alto = tamano.alto * ESCALA
  } else if (el.tipo === 'texto') {
    const fontSize = fontSizeTexto(tamanoTextoDeElemento(el))
    ancho = anchoCajaTexto(textoDeElemento(el), fontSize)
    alto = fontSize + 3.5
  } else if (el.tipo === 'jugadora') {
    ancho = ESCALA * 1.26 * aumento
    alto = ancho
  }

  const angulo = ((esElementoRotable(el) ? rotacionDeElemento(el) : 0) * Math.PI) / 180
  const cos = Math.abs(Math.cos(angulo))
  const sen = Math.abs(Math.sin(angulo))
  return cajaAlrededor(p, (ancho * cos + alto * sen) / 2, (ancho * sen + alto * cos) / 2)
}

/**
 * Recorta la zona libre vacía: deja siempre la cancha entera (decisión 8) y todo lo dibujado,
 * con la proporción del área para que todas las miniaturas midan lo mismo.
 */
function calcularRecorte(cajas: Caja[]): { x: number; y: number; ancho: number; alto: number } {
  let x1 = CANCHA_INICIO.x - MARGEN_CANCHA
  let y1 = CANCHA_INICIO.y - MARGEN_CANCHA
  let x2 = CANCHA_FIN.x + MARGEN_CANCHA
  let y2 = CANCHA_FIN.y + MARGEN_CANCHA
  for (const c of cajas) {
    x1 = Math.min(x1, c.x1 - AIRE)
    y1 = Math.min(y1, c.y1 - AIRE)
    x2 = Math.max(x2, c.x2 + AIRE)
    y2 = Math.max(y2, c.y2 + AIRE)
  }
  x1 = Math.max(0, x1)
  y1 = Math.max(0, y1)
  x2 = Math.min(ANCHO_SVG, x2)
  y2 = Math.min(ALTO_SVG, y2)

  const ancho = Math.min(ANCHO_SVG, Math.max(x2 - x1, (y2 - y1) * PROPORCION))
  const alto = ancho / PROPORCION
  const ubicar = (centro: number, medida: number, total: number) =>
    Math.min(total - medida, Math.max(0, centro - medida / 2))
  return {
    x: ubicar((x1 + x2) / 2, ancho, ANCHO_SVG),
    y: ubicar((y1 + y2) / 2, alto, ALTO_SVG),
    ancho,
    alto,
  }
}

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

function fontSizeTexto(tamano: TamanoTexto): number {
  switch (tamano) {
    case 'chico':
      return Math.max(4.5, ESCALA * 0.45)
    case 'grande':
      return Math.max(9, ESCALA * 0.9)
    case 'mediano':
      return Math.max(6.5, ESCALA * 0.65)
  }
}

function calcularPuntaFlecha(
  desde: Punto,
  hasta: Punto,
  largo: number,
  ancho: number,
): { puntos: string; finalLinea: Punto } | null {
  const dx = hasta.x - desde.x
  const dy = hasta.y - desde.y
  const distancia = Math.hypot(dx, dy)
  if (distancia === 0) return null

  const ux = dx / distancia
  const uy = dy / distancia
  const largoEfectivo = Math.min(largo, distancia)
  const baseX = hasta.x - ux * largoEfectivo
  const baseY = hasta.y - uy * largoEfectivo
  const px = -uy * (ancho / 2)
  const py = ux * (ancho / 2)

  return {
    puntos: `${hasta.x},${hasta.y} ${baseX + px},${baseY + py} ${baseX - px},${baseY - py}`,
    finalLinea: { x: baseX, y: baseY },
  }
}

function puntoFinalSegmento(estado: EstadoElementoEnPaso): Punto {
  if (typeof estado.x2 === 'number' && typeof estado.y2 === 'number') {
    return { x: estado.x2, y: estado.y2 }
  }
  return limitarAlArea({ x: estado.x, y: estado.y + LARGO_POR_DEFECTO_SEGMENTO })
}

function renderizarElemento(el: ElementoDibujo, estado: EstadoElementoEnPaso, aumento: number) {
  if (esSegmento(el)) {
    const pInicio = metrosAPantalla({ x: estado.x, y: estado.y }, ESCALA)
    const pFin = metrosAPantalla(puntoFinalSegmento(estado), ESCALA)
    const dx = pFin.x - pInicio.x
    const dy = pFin.y - pInicio.y
    const color = colorDeElemento(el)
    const hex = ESTILO_COLOR[color].hex

    if (el.tipo === 'flecha') {
      const trazo = trazoDeFlecha(el)
      const punta = calcularPuntaFlecha({ x: 0, y: 0 }, { x: dx, y: dy }, ESCALA * 0.45, ESCALA * 0.36)
      const fin = punta?.finalLinea ?? { x: dx, y: dy }
      return (
        <g key={el.id} data-elemento={el.id} transform={`translate(${pInicio.x}, ${pInicio.y})`}>
          <line
            x1={0}
            y1={0}
            x2={fin.x}
            y2={fin.y}
            stroke={hex}
            strokeWidth={Math.max(1.8, ESCALA * 0.14)}
            strokeDasharray={trazo === 'punteada' ? `${ESCALA * 0.35} ${ESCALA * 0.25}` : undefined}
            strokeLinecap="round"
          />
          {punta && <polygon points={punta.puntos} fill={hex} />}
        </g>
      )
    }

    const grosor = Math.max(2, ESCALA * 0.18)
    return (
      <g key={el.id} data-elemento={el.id} transform={`translate(${pInicio.x}, ${pInicio.y})`}>
        {color === 'blanco' && (
          <line
            x1={0}
            y1={0}
            x2={dx}
            y2={dy}
            stroke="#475569"
            strokeWidth={grosor + 1.2}
            strokeLinecap="round"
          />
        )}
        <line x1={0} y1={0} x2={dx} y2={dy} stroke={hex} strokeWidth={grosor} strokeLinecap="round" />
      </g>
    )
  }

  const p = metrosAPantalla({ x: estado.x, y: estado.y }, ESCALA)
  const rotacion = esElementoRotable(el) ? rotacionDeElemento(el) : 0
  const transform =
    rotacion !== 0
      ? `translate(${p.x}, ${p.y}) rotate(${rotacion})`
      : `translate(${p.x}, ${p.y})`

  if (esRectanguloRedimensionable(el)) {
    const { ancho, alto } = tamanoDeRectangulo(el)
    const w = ancho * ESCALA
    const h = alto * ESCALA
    const color = colorDeElemento(el)
    const hex = ESTILO_COLOR[color].hex

    if (el.tipo === 'zona') {
      return (
        <g key={el.id} data-elemento={el.id} transform={transform}>
          <rect
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h}
            fill={hex}
            fillOpacity={0.25}
            stroke={hex}
            strokeWidth={1.2}
          />
        </g>
      )
    }

    const grosor = Math.max(2, ESCALA * 0.18)
    return (
      <g key={el.id} data-elemento={el.id} transform={transform}>
        {color === 'blanco' && (
          <rect
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h}
            fill="none"
            stroke="#475569"
            strokeWidth={grosor + 1.2}
          />
        )}
        <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="none" stroke={hex} strokeWidth={grosor} />
      </g>
    )
  }

  if (el.tipo === 'jugadora') {
    const puesto = esPuesto(el.puesto) ? el.puesto : 'armadora'
    const estilo = ESTILO_PUESTO[puesto]
    if (estilo.forma === 'cuadrado') {
      const lado = ESCALA * aumento
      return (
        <g key={el.id} data-elemento={el.id} transform={transform}>
          <rect
            x={-lado / 2}
            y={-lado / 2}
            width={lado}
            height={lado}
            rx={ESCALA * 0.12}
            ry={ESCALA * 0.12}
            fill={estilo.color}
            stroke="#ffffff"
            strokeWidth={1}
          />
          <text
            x={0}
            y={0.4}
            textAnchor="middle"
            dominantBaseline="central"
            fill="#ffffff"
            fontWeight="bold"
            fontSize={ESCALA * 0.56 * aumento}
            aria-hidden="true"
          >
            {estilo.inicial}
          </text>
        </g>
      )
    }

    const radio = ESCALA * 0.58 * aumento
    const factorFuente = estilo.inicial.length >= 2 ? 0.44 : 0.58
    return (
      <g key={el.id} data-elemento={el.id} transform={transform}>
        <circle r={radio} fill={estilo.color} stroke="#ffffff" strokeWidth={1} />
        <text
          x={0}
          y={0.4}
          textAnchor="middle"
          dominantBaseline="central"
          fill="#ffffff"
          fontWeight="bold"
          fontSize={ESCALA * factorFuente * aumento}
          aria-hidden="true"
        >
          {estilo.inicial}
        </text>
      </g>
    )
  }

  if (el.tipo === 'pelota') {
    const radio = ESCALA * 0.36
    return (
      <g key={el.id} data-elemento={el.id} transform={transform}>
        <circle r={radio} fill="#facc15" stroke="#1e293b" strokeWidth={0.9} />
        <polyline
          points={`${-radio * 0.7},${-radio * 0.25} 0,${radio * 0.1} ${radio * 0.7},${-radio * 0.25}`}
          fill="none"
          stroke="#1d4ed8"
          strokeWidth={0.8}
        />
        <polyline
          points={`${-radio * 0.55},${radio * 0.45} 0,${radio * 0.1} ${radio * 0.55},${radio * 0.45}`}
          fill="none"
          stroke="#1d4ed8"
          strokeWidth={0.8}
        />
      </g>
    )
  }

  if (el.tipo === 'carrito') {
    const ancho = ESCALA * 1.3
    const alto = ESCALA * 0.9
    const radioBola = ESCALA * 0.14
    const cols = [-ancho * 0.26, 0, ancho * 0.26]
    const filas = [-alto * 0.18, alto * 0.18]
    return (
      <g key={el.id} data-elemento={el.id} transform={transform}>
        <rect
          x={-ancho / 2}
          y={-alto / 2}
          width={ancho}
          height={alto}
          rx={ESCALA * 0.18}
          ry={ESCALA * 0.18}
          fill="#334155"
          stroke="#0f172a"
          strokeWidth={0.9}
        />
        {filas.flatMap((cy, f) =>
          cols.map((cx, c) => (
            <circle
              key={`${f}-${c}`}
              cx={cx}
              cy={cy}
              r={radioBola}
              fill="#facc15"
              stroke="#1e293b"
              strokeWidth={0.4}
            />
          )),
        )}
      </g>
    )
  }

  if (el.tipo === 'cono') {
    const r = ESCALA * 0.45
    const hex = ESTILO_COLOR[colorDeElemento(el)].hex
    return (
      <g key={el.id} data-elemento={el.id} transform={transform}>
        <polygon
          points={`0,${-r} ${r * 0.9},${r * 0.75} ${-r * 0.9},${r * 0.75}`}
          fill={hex}
          stroke="#1e293b"
          strokeWidth={0.9}
        />
      </g>
    )
  }

  if (el.tipo === 'aro') {
    const radio = ESCALA * 0.55
    const hex = ESTILO_COLOR[colorDeElemento(el)].hex
    return (
      <g key={el.id} data-elemento={el.id} transform={transform}>
        <circle r={radio} fill="none" stroke={hex} strokeWidth={Math.max(1.5, ESCALA * 0.14)} />
      </g>
    )
  }

  if (el.tipo === 'aroBasquet') {
    const dir = estado.y <= RED_Y ? 1 : -1
    const anchoTablero = ESCALA * 1.8
    const grosorTablero = ESCALA * 0.18
    const separacionSoporte = ESCALA * 0.18
    const radioAro = ESCALA * 0.35
    const centroAroX = dir * (grosorTablero + separacionSoporte + radioAro)
    return (
      <g key={el.id} data-elemento={el.id} transform={transform}>
        <rect
          x={dir === 1 ? 0 : -grosorTablero}
          y={-anchoTablero / 2}
          width={grosorTablero}
          height={anchoTablero}
          fill="#ffffff"
          stroke="#1e293b"
          strokeWidth={0.8}
        />
        <line
          x1={dir * grosorTablero}
          y1={0}
          x2={dir * (grosorTablero + separacionSoporte)}
          y2={0}
          stroke="#1e293b"
          strokeWidth={1}
        />
        <circle cx={centroAroX} cy={0} r={radioAro} fill="none" stroke="#f97316" strokeWidth={1.2} />
      </g>
    )
  }

  if (el.tipo === 'texto') {
    const contenido = textoDeElemento(el)
    const tamano = tamanoTextoDeElemento(el)
    const fontSize = fontSizeTexto(tamano)
    const hex = ESTILO_COLOR[colorDeElemento(el)].hex
    const anchoCaja = anchoCajaTexto(contenido, fontSize)
    const altoCaja = fontSize + 3.5
    return (
      <g key={el.id} data-elemento={el.id} transform={transform}>
        <rect
          x={-anchoCaja / 2}
          y={-altoCaja / 2}
          width={anchoCaja}
          height={altoCaja}
          rx={1.5}
          ry={1.5}
          fill="#ffffff"
          fillOpacity={0.65}
        />
        <text
          x={0}
          y={0.2}
          textAnchor="middle"
          dominantBaseline="central"
          fill={hex}
          fontWeight="bold"
          fontSize={fontSize}
          aria-hidden="true"
        >
          {contenido}
        </text>
      </g>
    )
  }

  // varilla
  const largo = ESCALA * 0.9
  const grosor = ESCALA * 0.28
  const tercio = largo / 3
  return (
    <g key={el.id} data-elemento={el.id} transform={transform}>
      <rect x={-largo / 2} y={-grosor / 2} width={tercio} height={grosor} fill="#dc2626" />
      <rect x={-largo / 2 + tercio} y={-grosor / 2} width={tercio} height={grosor} fill="#ffffff" />
      <rect x={-largo / 2 + tercio * 2} y={-grosor / 2} width={tercio} height={grosor} fill="#dc2626" />
      <rect
        x={-largo / 2}
        y={-grosor / 2}
        width={largo}
        height={grosor}
        rx={1}
        ry={1}
        fill="none"
        stroke="#0f172a"
        strokeWidth={0.7}
      />
    </g>
  )
}

export function MiniaturaCancha({
  dibujo,
  etiqueta,
  jugadorasGrandes = false,
  className,
  style,
}: PropsMiniaturaCancha) {
  const aumento = jugadorasGrandes ? AUMENTO_JUGADORAS_GRANDES : 1
  const { fondoElementos, trayectorias, frenteElementos, recorte } = useMemo(() => {
    const normalizado = normalizarDibujo(dibujo)
    const estadosPorPaso = resolverEstadosDePasos(normalizado)
    const iniciales = estadosPorPaso[0] ?? {}
    const primerMovimiento = estadosPorPaso[1] ?? {}

    const renderizables = normalizado.elementos
      .filter((el) => TIPOS_RENDERIZABLES.has(el.tipo))
      .sort((a, b) => capaDeOrden(a) - capaDeOrden(b))

    const fondo: Array<{ el: ElementoDibujo; estado: EstadoElementoEnPaso }> = []
    const frente: Array<{ el: ElementoDibujo; estado: EstadoElementoEnPaso }> = []
    const movimientos: Array<{
      id: string
      recorrido: NonNullable<EstadoElementoEnPaso['recorrido']>
      puntos: Punto[]
    }> = []

    for (const el of renderizables) {
      const estado0 = iniciales[el.id]
      if (!estado0 || !estado0.visible) continue

      if (capaDeOrden(el) <= 1) {
        fondo.push({ el, estado: estado0 })
      } else {
        frente.push({ el, estado: estado0 })
      }

      const estado1 = primerMovimiento[el.id]
      if (!estado1 || !estado1.visible || !estado1.seMovio || !estado1.origen) continue
      const destino = estado1.destino ?? { x: estado1.x, y: estado1.y }
      if (estado1.origen.x === destino.x && estado1.origen.y === destino.y) continue

      movimientos.push({
        id: el.id,
        recorrido: estado1.recorrido ?? 'desplazamiento',
        puntos: muestrearRecorrido(estado1.origen, destino, estado1.curva).map((pt) =>
          metrosAPantalla(pt, ESCALA),
        ),
      })
    }

    return {
      fondoElementos: fondo,
      trayectorias: movimientos,
      frenteElementos: frente,
      recorte: calcularRecorte([
        ...[...fondo, ...frente].map(({ el, estado }) => cajaDeElemento(el, estado, aumento)),
        ...movimientos.flatMap((m) => m.puntos.map((pt) => cajaAlrededor(pt, 0, 0))),
      ]),
    }
  }, [dibujo, aumento])

  return (
    <svg
      viewBox={`${recorte.x} ${recorte.y} ${recorte.ancho} ${recorte.alto}`}
      role={etiqueta ? 'img' : undefined}
      aria-label={etiqueta}
      aria-hidden={etiqueta ? undefined : true}
      className={className}
      style={{ display: 'block', width: '100%', height: 'auto', ...style }}
    >
      <rect
        x={recorte.x}
        y={recorte.y}
        width={recorte.ancho}
        height={recorte.alto}
        fill="#d9e6dc"
        stroke="#9eb5a4"
        strokeWidth={1}
      />
      <rect
        x={CANCHA_INICIO.x}
        y={CANCHA_INICIO.y}
        width={CANCHA_FIN.x - CANCHA_INICIO.x}
        height={CANCHA_FIN.y - CANCHA_INICIO.y}
        fill="#f3d2a2"
        stroke="#ffffff"
        strokeWidth={2}
      />
      <line
        x1={ATAQUE_1_INICIO.x}
        y1={ATAQUE_1_INICIO.y}
        x2={ATAQUE_1_FIN.x}
        y2={ATAQUE_1_FIN.y}
        stroke="#ffffff"
        strokeWidth={1.8}
      />
      <line
        x1={ATAQUE_2_INICIO.x}
        y1={ATAQUE_2_INICIO.y}
        x2={ATAQUE_2_FIN.x}
        y2={ATAQUE_2_FIN.y}
        stroke="#ffffff"
        strokeWidth={1.8}
      />
      <line
        x1={RED_INICIO.x}
        y1={RED_INICIO.y}
        x2={RED_FIN.x}
        y2={RED_FIN.y}
        stroke="#1e293b"
        strokeWidth={2.6}
      />
      <circle cx={RED_INICIO.x} cy={RED_INICIO.y} r={2.2} fill="#1e293b" />
      <circle cx={RED_FIN.x} cy={RED_FIN.y} r={2.2} fill="#1e293b" />

      {fondoElementos.map(({ el, estado }) => renderizarElemento(el, estado, aumento))}

      {trayectorias.map(({ id, recorrido, puntos }) => {
        const estilo = ESTILO_RECORRIDO[recorrido]
        const ultimo = puntos[puntos.length - 1]
        const penultimo = puntos[puntos.length - 2]
        const punta =
          ultimo && penultimo ? calcularPuntaFlecha(penultimo, ultimo, 6.5, 5) : null
        const puntosLinea = punta ? [...puntos.slice(0, -1), punta.finalLinea] : puntos
        const pointsAttr = puntosLinea.map((pt) => `${pt.x},${pt.y}`).join(' ')

        return (
          <g key={`trayectoria-${id}`} data-trayectoria={id} data-recorrido={recorrido}>
            <polyline
              points={pointsAttr}
              fill="none"
              stroke={estilo.color}
              strokeWidth={2}
              strokeDasharray={estilo.punteada ? '4 3' : undefined}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.9}
            />
            {punta && <polygon points={punta.puntos} fill={estilo.color} opacity={0.9} />}
          </g>
        )
      })}

      {frenteElementos.map(({ el, estado }) => renderizarElemento(el, estado, aumento))}
    </svg>
  )
}
