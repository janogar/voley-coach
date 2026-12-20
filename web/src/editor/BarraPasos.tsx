import { Button, Group, NumberInput, Paper, Stack, Text } from '@mantine/core'
import { Pause, Play } from 'lucide-react'

import {
  DURACION_PASO_MAX_MS,
  DURACION_PASO_MIN_MS,
  VELOCIDADES_REPRODUCCION,
  type VelocidadReproduccion,
} from './animacion'

interface Props {
  cantidadPasos: number
  pasoIndice: number
  duracionPasoMs: number
  reproduciendo: boolean
  repetir: boolean
  velocidad: VelocidadReproduccion
  alSeleccionarPaso: (indice: number) => void
  alAgregarPaso: () => void
  alMoverPaso: (desde: number, hacia: number) => void
  alBorrarPaso: (indice: number) => void
  alCambiarDuracionMs: (ms: number) => void
  alAlternarReproduccion: () => void
  alPasoAnterior: () => void
  alPasoSiguiente: () => void
  alAlternarRepetir: () => void
  alCambiarVelocidad: (velocidad: VelocidadReproduccion) => void
}

function etiquetaVelocidad(v: VelocidadReproduccion): string {
  return `${v}×`
}

export function BarraPasos({
  cantidadPasos,
  pasoIndice,
  duracionPasoMs,
  reproduciendo,
  repetir,
  velocidad,
  alSeleccionarPaso,
  alAgregarPaso,
  alMoverPaso,
  alBorrarPaso,
  alCambiarDuracionMs,
  alAlternarReproduccion,
  alPasoAnterior,
  alPasoSiguiente,
  alAlternarRepetir,
  alCambiarVelocidad,
}: Props) {
  const duracionSegundos = Math.round(duracionPasoMs / 100) / 10

  function manejarCambioDuracion(valor: string | number) {
    const numero = typeof valor === 'number' ? valor : Number(valor.replace(',', '.'))
    if (!Number.isFinite(numero) || numero < DURACION_PASO_MIN_MS / 1000) {
      return
    }
    alCambiarDuracionMs(Math.round(numero * 1000))
  }

  return (
    <Paper withBorder p="sm" style={{ boxShadow: 'var(--vc-sombra-tarjeta)' }}>
      <Stack gap="sm">
        <Group justify="space-between" align="flex-end" wrap="wrap" gap="xs">
          <Group gap="xs" wrap="wrap">
            <Group gap={6} role="group" aria-label="Steps">
              {Array.from({ length: cantidadPasos }, (_, i) => {
                const activo = i === pasoIndice
                return (
                  <Button
                    key={i}
                    size="xs"
                    radius="md"
                    variant={activo ? 'filled' : 'default'}
                    aria-pressed={activo}
                    onClick={() => alSeleccionarPaso(i)}
                  >
                    Step {i + 1}
                  </Button>
                )
              })}
            </Group>

            <Button size="xs" variant="light" disabled={reproduciendo} onClick={alAgregarPaso}>
              Add step
            </Button>
            <Button
              size="xs"
              variant="default"
              aria-label="Move step left"
              disabled={reproduciendo || pasoIndice === 0}
              onClick={() => alMoverPaso(pasoIndice, pasoIndice - 1)}
            >
              ←
            </Button>
            <Button
              size="xs"
              variant="default"
              aria-label="Move step right"
              disabled={reproduciendo || pasoIndice >= cantidadPasos - 1}
              onClick={() => alMoverPaso(pasoIndice, pasoIndice + 1)}
            >
              →
            </Button>
            <Button
              size="xs"
              variant="subtle"
              color="red"
              disabled={reproduciendo || cantidadPasos <= 1}
              onClick={() => alBorrarPaso(pasoIndice)}
            >
              Delete step
            </Button>
          </Group>

          <NumberInput
            size="xs"
            w={115}
            label="Duration (s)"
            min={DURACION_PASO_MIN_MS / 1000}
            max={DURACION_PASO_MAX_MS / 1000}
            step={0.1}
            decimalScale={1}
            allowNegative={false}
            clampBehavior="blur"
            disabled={reproduciendo}
            value={duracionSegundos}
            onChange={manejarCambioDuracion}
          />
        </Group>

        <Group
          justify="space-between"
          wrap="wrap"
          gap="xs"
          pt="xs"
          style={{ borderTop: '1px solid var(--mantine-color-default-border)' }}
        >
          <Group gap="xs" wrap="wrap">
            <Button
              size="sm"
              variant="filled"
              leftSection={
                reproduciendo ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />
              }
              disabled={cantidadPasos < 2}
              onClick={alAlternarReproduccion}
            >
              {reproduciendo ? 'Pause' : 'Play'}
            </Button>
            <Button
              size="xs"
              variant="default"
              disabled={pasoIndice === 0}
              onClick={alPasoAnterior}
            >
              Previous step
            </Button>
            <Button
              size="xs"
              variant="default"
              disabled={pasoIndice >= cantidadPasos - 1}
              onClick={alPasoSiguiente}
            >
              Next step
            </Button>
            <Button
              size="xs"
              variant={repetir ? 'light' : 'default'}
              aria-pressed={repetir}
              onClick={alAlternarRepetir}
              style={repetir ? { border: '1px solid var(--vc-acento-borde)' } : undefined}
            >
              Loop
            </Button>
          </Group>

          <Group gap="xs" align="center">
            <Text className="vc-section-label">Speed</Text>
            <Group gap={4} role="group" aria-label="Speed">
              {VELOCIDADES_REPRODUCCION.map((v) => {
                const activo = v === velocidad
                return (
                  <Button
                    key={v}
                    size="compact-xs"
                    radius="xl"
                    variant={activo ? 'filled' : 'default'}
                    aria-pressed={activo}
                    onClick={() => alCambiarVelocidad(v)}
                  >
                    {etiquetaVelocidad(v)}
                  </Button>
                )
              })}
            </Group>
          </Group>
        </Group>
      </Stack>
    </Paper>
  )
}
