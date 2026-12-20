import { Box, Button, Card, Group, NumberInput, SimpleGrid, Stack, Text, TextInput } from '@mantine/core'
import type { DragEvent } from 'react'

import {
  type EstadoElementoEnPaso,
  ESTILO_RECORRIDO,
  type TipoRecorrido,
  TIPOS_RECORRIDO,
} from './animacion'
import { AREA_ANCHO, AREA_LARGO } from './coordenadas'
import {
  COLOR_POR_DEFECTO_ARO,
  COLOR_POR_DEFECTO_CONO,
  COLOR_POR_DEFECTO_FLECHA,
  COLOR_POR_DEFECTO_ZONA,
  colorDeElemento,
  coloresDisponiblesPara,
  type ColorMarca,
  type ElementoDibujo,
  esElementoRotable,
  esRectanguloRedimensionable,
  ESTILO_COLOR,
  ESTILO_COLOR_MATERIAL,
  ESTILO_PUESTO,
  type ItemPaleta,
  PASO_ROTACION_GRADOS,
  PUESTOS,
  rotacionDeElemento,
  TAMANO_MIN_ZONA,
  tamanoDeRectangulo,
  TAMANOS_TEXTO,
  type TamanoTexto,
  tamanoTextoDeElemento,
  textoDeElemento,
  TIPO_ARRASTRE,
  trazoDeFlecha,
  TRAZOS_FLECHA,
  type TrazoFlecha,
} from './modelo'

const ETIQUETA_TRAZO: Record<TrazoFlecha, string> = {
  continua: 'Solid',
  punteada: 'Dashed',
}

const ETIQUETA_TAMANO_TEXTO: Record<TamanoTexto, string> = {
  chico: 'Small',
  mediano: 'Medium',
  grande: 'Large',
}

interface Props {
  alAgregar: (item: ItemPaleta) => void
  elementoSeleccionado: ElementoDibujo | null
  estadoSeleccionado: EstadoElementoEnPaso | null
  alDuplicarSeleccionado: () => void
  alRotarSeleccionado: (deltaGrados: number) => void
  alBorrarSeleccionado: () => void
  alCambiarColor: (color: ColorMarca) => void
  alCambiarTrazo: (trazo: TrazoFlecha) => void
  alCambiarTamano: (cambio: { ancho?: number; alto?: number }) => void
  alCambiarTexto: (texto: string) => void
  alCambiarTamanoTexto: (tamano: TamanoTexto) => void
  alAlternarVisibilidad: () => void
  alCambiarRecorrido: (recorrido: TipoRecorrido) => void
  alQuitarCurva: () => void
  arosBasquetLlenos: boolean
  hayVarillas: boolean
  alRepartirVarillas: () => void
  deshabilitado?: boolean
}

function iniciarArrastre(e: DragEvent<HTMLButtonElement>, item: ItemPaleta) {
  e.dataTransfer.setData(TIPO_ARRASTRE, JSON.stringify(item))
  e.dataTransfer.effectAllowed = 'copy'
}

export function Paleta({
  alAgregar,
  elementoSeleccionado,
  estadoSeleccionado,
  alDuplicarSeleccionado,
  alRotarSeleccionado,
  alBorrarSeleccionado,
  alCambiarColor,
  alCambiarTrazo,
  alCambiarTamano,
  alCambiarTexto,
  alCambiarTamanoTexto,
  alAlternarVisibilidad,
  alCambiarRecorrido,
  alQuitarCurva,
  arosBasquetLlenos,
  hayVarillas,
  alRepartirVarillas,
  deshabilitado = false,
}: Props) {
  const coloresDisponibles = elementoSeleccionado ? coloresDisponiblesPara(elementoSeleccionado) : null
  const colorActual = elementoSeleccionado && coloresDisponibles ? colorDeElemento(elementoSeleccionado) : null
  const tamanoRect =
    elementoSeleccionado && esRectanguloRedimensionable(elementoSeleccionado)
      ? tamanoDeRectangulo(elementoSeleccionado)
      : null
  const trazoActual = elementoSeleccionado?.tipo === 'flecha' ? trazoDeFlecha(elementoSeleccionado) : null
  const esTexto = elementoSeleccionado?.tipo === 'texto'
  const esRotable = elementoSeleccionado !== null && esElementoRotable(elementoSeleccionado)
  const rotacionActual =
    elementoSeleccionado !== null && esRotable ? rotacionDeElemento(elementoSeleccionado) : null

  function manejarCambioMedida(clave: 'ancho' | 'alto', valor: string | number) {
    const numero = typeof valor === 'number' ? valor : Number(valor)
    if (!Number.isFinite(numero) || numero < TAMANO_MIN_ZONA) return
    alCambiarTamano(clave === 'ancho' ? { ancho: numero } : { alto: numero })
  }
  const hayInspector =
    (coloresDisponibles !== null && colorActual !== null) ||
    trazoActual !== null ||
    tamanoRect !== null ||
    esTexto ||
    (esRotable && rotacionActual !== null) ||
    (elementoSeleccionado !== null && estadoSeleccionado !== null)

  return (
    <Card withBorder padding="sm" w={248} style={{ flexShrink: 0 }}>
      <Stack gap="md">
        <Stack gap="xs">
          <Text className="vc-section-label">Players</Text>
          <SimpleGrid cols={2} spacing={6}>
            {PUESTOS.map((puesto) => {
              const estilo = ESTILO_PUESTO[puesto]
              const item: ItemPaleta = { tipo: 'jugadora', puesto }
              return (
                <Button
                  key={puesto}
                  variant="default"
                  size="xs"
                  px={6}
                  justify="flex-start"
                  disabled={deshabilitado}
                  draggable={!deshabilitado}
                  onClick={() => alAgregar(item)}
                  onDragStart={(e) => iniciarArrastre(e, item)}
                  leftSection={
                    <Box
                      aria-hidden="true"
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: estilo.forma === 'circulo' ? '50%' : 5,
                        backgroundColor: estilo.color,
                        color: '#ffffff',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: estilo.inicial.length >= 2 ? 9 : 11,
                        fontWeight: 800,
                      }}
                    >
                      {estilo.inicial}
                    </Box>
                  }
                >
                  {estilo.nombre}
                </Button>
              )
            })}
          </SimpleGrid>
        </Stack>

        <Stack gap={6}>
          <Text className="vc-section-label">Equipment</Text>
        <Button
          variant="default"
          justify="flex-start"
          disabled={deshabilitado}
          draggable={!deshabilitado}
          onClick={() => alAgregar({ tipo: 'pelota' })}
          onDragStart={(e) => iniciarArrastre(e, { tipo: 'pelota' })}
          leftSection={
            <Box
              aria-hidden="true"
              style={{
                width: 20,
                height: 20,
                borderRadius: '50%',
                backgroundColor: '#facc15',
                border: '2px solid #1e293b',
              }}
            />
          }
        >
          Ball
        </Button>

        <Button
          variant="default"
          justify="flex-start"
          disabled={deshabilitado}
          draggable={!deshabilitado}
          onClick={() => alAgregar({ tipo: 'carrito' })}
          onDragStart={(e) => iniciarArrastre(e, { tipo: 'carrito' })}
          leftSection={
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
              <rect x="2" y="4" width="16" height="12" rx="3" fill="#334155" stroke="#0f172a" strokeWidth="1.5" />
              <circle cx="6.5" cy="8.2" r="1.7" fill="#facc15" />
              <circle cx="10" cy="8.2" r="1.7" fill="#facc15" />
              <circle cx="13.5" cy="8.2" r="1.7" fill="#facc15" />
              <circle cx="6.5" cy="11.8" r="1.7" fill="#facc15" />
              <circle cx="10" cy="11.8" r="1.7" fill="#facc15" />
              <circle cx="13.5" cy="11.8" r="1.7" fill="#facc15" />
            </svg>
          }
        >
          Ball cart
        </Button>

        <Button
          variant="default"
          justify="flex-start"
          disabled={deshabilitado}
          draggable={!deshabilitado}
          onClick={() => alAgregar({ tipo: 'cono' })}
          onDragStart={(e) => iniciarArrastre(e, { tipo: 'cono' })}
          leftSection={
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
              <polygon
                points="10,3 17,17 3,17"
                fill={ESTILO_COLOR_MATERIAL[COLOR_POR_DEFECTO_CONO].hex}
                stroke="#1e293b"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
          }
        >
          Cone
        </Button>

        <Button
          variant="default"
          justify="flex-start"
          disabled={deshabilitado}
          draggable={!deshabilitado}
          onClick={() => alAgregar({ tipo: 'aro' })}
          onDragStart={(e) => iniciarArrastre(e, { tipo: 'aro' })}
          leftSection={
            <Box
              aria-hidden="true"
              style={{
                width: 20,
                height: 20,
                borderRadius: '50%',
                border: `3px solid ${ESTILO_COLOR_MATERIAL[COLOR_POR_DEFECTO_ARO].hex}`,
              }}
            />
          }
        >
          Hoop
        </Button>

        <Button
          variant="default"
          justify="flex-start"
          disabled={deshabilitado || arosBasquetLlenos}
          draggable={!deshabilitado && !arosBasquetLlenos}
          onClick={() => alAgregar({ tipo: 'aroBasquet' })}
          onDragStart={(e) => iniciarArrastre(e, { tipo: 'aroBasquet' })}
          leftSection={
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
              <rect x="2" y="3" width="4" height="14" rx="1" fill="#ffffff" stroke="#1e293b" strokeWidth="1.5" />
              <line x1="6" y1="10" x2="8.5" y2="10" stroke="#1e293b" strokeWidth="1.5" />
              <circle cx="13" cy="10" r="4.5" fill="none" stroke="#f97316" strokeWidth="2.2" />
            </svg>
          }
        >
          Basketball hoop
        </Button>

        <Button
          variant="default"
          justify="flex-start"
          disabled={deshabilitado}
          draggable={!deshabilitado}
          onClick={() => alAgregar({ tipo: 'varilla' })}
          onDragStart={(e) => iniciarArrastre(e, { tipo: 'varilla' })}
          leftSection={
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
              <rect x="2" y="7" width="16" height="6" rx="2" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />
              <rect x="2" y="7" width="5.3" height="6" fill="#dc2626" />
              <rect x="12.7" y="7" width="5.3" height="6" fill="#dc2626" />
              <rect x="2" y="7" width="16" height="6" rx="2" fill="none" stroke="#0f172a" strokeWidth="1.2" />
            </svg>
          }
        >
          Antenna
        </Button>

        <Button
          variant="default"
          size="xs"
          disabled={deshabilitado || !hayVarillas}
          onClick={alRepartirVarillas}
        >
          Space antennas evenly
        </Button>
      </Stack>

      <Stack gap={6}>
        <Text className="vc-section-label">Markings</Text>
        <Button
          variant="default"
          justify="flex-start"
          disabled={deshabilitado}
          draggable={!deshabilitado}
          onClick={() => alAgregar({ tipo: 'tape', forma: 'linea' })}
          onDragStart={(e) => iniciarArrastre(e, { tipo: 'tape', forma: 'linea' })}
          leftSection={
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
              <rect x="2" y="8" width="16" height="4" rx="1" fill="#ffffff" stroke="#475569" strokeWidth="1.2" />
            </svg>
          }
        >
          Tape line
        </Button>

        <Button
          variant="default"
          justify="flex-start"
          disabled={deshabilitado}
          draggable={!deshabilitado}
          onClick={() => alAgregar({ tipo: 'tape', forma: 'zona' })}
          onDragStart={(e) => iniciarArrastre(e, { tipo: 'tape', forma: 'zona' })}
          leftSection={
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
              <rect x="3" y="4" width="14" height="12" fill="none" stroke="#475569" strokeWidth="3.5" />
              <rect x="3" y="4" width="14" height="12" fill="none" stroke="#ffffff" strokeWidth="1.8" />
            </svg>
          }
        >
          Tape box
        </Button>

        <Button
          variant="default"
          justify="flex-start"
          disabled={deshabilitado}
          draggable={!deshabilitado}
          onClick={() => alAgregar({ tipo: 'flecha' })}
          onDragStart={(e) => iniciarArrastre(e, { tipo: 'flecha' })}
          leftSection={
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
              <line
                x1="3"
                y1="10"
                x2="14"
                y2="10"
                stroke={ESTILO_COLOR[COLOR_POR_DEFECTO_FLECHA].hex}
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <polygon points="12,5.5 18,10 12,14.5" fill={ESTILO_COLOR[COLOR_POR_DEFECTO_FLECHA].hex} />
            </svg>
          }
        >
          Arrow
        </Button>

        <Button
          variant="default"
          justify="flex-start"
          disabled={deshabilitado}
          draggable={!deshabilitado}
          onClick={() => alAgregar({ tipo: 'zona' })}
          onDragStart={(e) => iniciarArrastre(e, { tipo: 'zona' })}
          leftSection={
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
              <rect
                x="3"
                y="4"
                width="14"
                height="12"
                rx="1.5"
                fill={ESTILO_COLOR[COLOR_POR_DEFECTO_ZONA].hex}
                fillOpacity="0.28"
                stroke={ESTILO_COLOR[COLOR_POR_DEFECTO_ZONA].hex}
                strokeWidth="1.8"
              />
            </svg>
          }
        >
          Zone
        </Button>

        <Button
          variant="default"
          justify="flex-start"
          disabled={deshabilitado}
          draggable={!deshabilitado}
          onClick={() => alAgregar({ tipo: 'texto' })}
          onDragStart={(e) => iniciarArrastre(e, { tipo: 'texto' })}
          leftSection={
            <Box
              aria-hidden="true"
              style={{
                width: 20,
                height: 20,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: 15,
                color: '#0f172a',
              }}
            >
              T
            </Box>
          }
        >
          Text
        </Button>
      </Stack>

      <Box
        p={hayInspector ? 'xs' : 0}
        style={
          hayInspector
            ? {
                borderRadius: 12,
                backgroundColor: 'var(--vc-acento-suave)',
                border: '1px solid var(--vc-acento-borde)',
              }
            : undefined
        }
      >
        <Stack gap="xs">
          {coloresDisponibles !== null && colorActual !== null && (
        <Stack gap={6}>
          <Text size="xs" fw={600}>
            Color
          </Text>
          <Group gap={6} role="group" aria-label="Color">
            {coloresDisponibles.map((color) => {
              const estilo = ESTILO_COLOR[color]
              const activo = color === colorActual
              const esBlanco = color === 'blanco'
              return (
                <button
                  key={color}
                  type="button"
                  aria-label={estilo.nombre}
                  aria-pressed={activo}
                  disabled={deshabilitado}
                  onClick={() => alCambiarColor(color)}
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    backgroundColor: estilo.hex,
                    border: activo ? '2px solid #0f172a' : esBlanco ? '1px solid #94a3b8' : '1px solid #cbd5e1',
                    outline: activo ? (esBlanco ? '2px solid #cbd5e1' : '2px solid #ffffff') : 'none',
                    outlineOffset: -4,
                    padding: 0,
                    cursor: deshabilitado ? 'not-allowed' : 'pointer',
                  }}
                />
              )
            })}
          </Group>
        </Stack>
      )}

      {trazoActual !== null && (
        <Stack gap={6}>
          <Text size="xs" fw={600}>
            Line style
          </Text>
          <Group gap={4} role="group" aria-label="Line style">
            {TRAZOS_FLECHA.map((trazo) => {
              const activo = trazo === trazoActual
              return (
                <Button
                  key={trazo}
                  size="compact-xs"
                  variant={activo ? 'filled' : 'default'}
                  aria-pressed={activo}
                  disabled={deshabilitado}
                  onClick={() => alCambiarTrazo(trazo)}
                >
                  {ETIQUETA_TRAZO[trazo]}
                </Button>
              )
            })}
          </Group>
        </Stack>
      )}

      {tamanoRect !== null && (
        <Stack gap={6}>
          <NumberInput
            size="xs"
            label="Width (m)"
            min={TAMANO_MIN_ZONA}
            max={AREA_LARGO}
            step={0.5}
            decimalScale={2}
            allowNegative={false}
            clampBehavior="blur"
            disabled={deshabilitado}
            value={tamanoRect.ancho}
            onChange={(valor) => manejarCambioMedida('ancho', valor)}
          />
          <NumberInput
            size="xs"
            label="Height (m)"
            min={TAMANO_MIN_ZONA}
            max={AREA_ANCHO}
            step={0.5}
            decimalScale={2}
            allowNegative={false}
            clampBehavior="blur"
            disabled={deshabilitado}
            value={tamanoRect.alto}
            onChange={(valor) => manejarCambioMedida('alto', valor)}
          />
        </Stack>
      )}

      {esTexto && elementoSeleccionado && (
        <Stack gap={6}>
          <TextInput
            size="xs"
            label="Text"
            maxLength={120}
            disabled={deshabilitado}
            value={textoDeElemento(elementoSeleccionado)}
            onChange={(e) => alCambiarTexto(e.currentTarget.value)}
          />
          <Text size="xs" fw={600}>
            Size
          </Text>
          <Group gap={4} role="group" aria-label="Size">
            {TAMANOS_TEXTO.map((tamano) => {
              const activo = tamano === tamanoTextoDeElemento(elementoSeleccionado)
              return (
                <Button
                  key={tamano}
                  size="compact-xs"
                  variant={activo ? 'filled' : 'default'}
                  aria-pressed={activo}
                  disabled={deshabilitado}
                  onClick={() => alCambiarTamanoTexto(tamano)}
                >
                  {ETIQUETA_TAMANO_TEXTO[tamano]}
                </Button>
              )
            })}
          </Group>
        </Stack>
      )}

      {esRotable && rotacionActual !== null && (
        <Stack gap={6}>
          <Group justify="space-between" align="center">
            <Text size="xs" fw={600}>
              Rotation
            </Text>
            <Text size="xs" c="dimmed" data-testid="indicador-rotacion">
              {rotacionActual}°
            </Text>
          </Group>
          <Group gap={4} role="group" aria-label="Rotation">
            <Button
              size="compact-xs"
              variant="default"
              disabled={deshabilitado}
              onClick={() => alRotarSeleccionado(-PASO_ROTACION_GRADOS)}
            >
              {'\u221215°'}
            </Button>
            <Button
              size="compact-xs"
              variant="default"
              disabled={deshabilitado}
              onClick={() => alRotarSeleccionado(PASO_ROTACION_GRADOS)}
            >
              +15°
            </Button>
          </Group>
        </Stack>
      )}

      {elementoSeleccionado !== null && estadoSeleccionado !== null && (
        <Stack gap="xs">
          <Button
            size="xs"
            variant="default"
            disabled={deshabilitado}
            onClick={alAlternarVisibilidad}
          >
            {estadoSeleccionado.visible ? 'Hide in this step' : 'Show in this step'}
          </Button>

          {estadoSeleccionado.seMovio && (
            <Stack gap={6}>
              <Text size="xs" fw={600}>
                Path
              </Text>
              <Group gap={4} role="group" aria-label="Path">
                {TIPOS_RECORRIDO.map((tipo) => {
                  const estilo = ESTILO_RECORRIDO[tipo]
                  const activo = tipo === estadoSeleccionado.recorrido
                  return (
                    <Button
                      key={tipo}
                      size="compact-xs"
                      variant={activo ? 'filled' : 'default'}
                      aria-pressed={activo}
                      disabled={deshabilitado}
                      onClick={() => alCambiarRecorrido(tipo)}
                      leftSection={
                        <Box
                          aria-hidden="true"
                          style={{
                            width: 10,
                            height: 10,
                            borderRadius: '50%',
                            backgroundColor: estilo.color,
                            border: activo ? '1px solid #ffffff' : 'none',
                          }}
                        />
                      }
                    >
                      {estilo.nombre}
                    </Button>
                  )
                })}
              </Group>
              <Button
                size="xs"
                variant="default"
                disabled={deshabilitado || !estadoSeleccionado.curva}
                onClick={alQuitarCurva}
              >
                Straight
              </Button>
            </Stack>
          )}
        </Stack>
      )}

      <Button
        variant="default"
        size="xs"
        disabled={
          deshabilitado ||
          elementoSeleccionado === null ||
          (elementoSeleccionado.tipo === 'aroBasquet' && arosBasquetLlenos)
        }
        onClick={alDuplicarSeleccionado}
      >
        Duplicate
      </Button>

      <Button
        variant="subtle"
        size="xs"
        color="red"
        disabled={deshabilitado || elementoSeleccionado === null}
        onClick={alBorrarSeleccionado}
      >
        Delete selected
      </Button>
      </Stack>
      </Box>
      </Stack>
    </Card>
  )
}
