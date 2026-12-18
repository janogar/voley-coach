import { Button, Group, NumberInput, Paper, Stack, Text } from '@mantine/core'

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
  return `${String(v).replace('.', ',')}×`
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
    <Paper withBorder p="xs">
      <Stack gap="xs">
        <Group justify="space-between" align="flex-end" wrap="wrap" gap="xs">
          <Group gap="xs" wrap="wrap">
            <Group gap={4} role="group" aria-label="Pasos">
              {Array.from({ length: cantidadPasos }, (_, i) => {
                const activo = i === pasoIndice
                return (
                  <Button
                    key={i}
                    size="xs"
                    variant={activo ? 'filled' : 'default'}
                    aria-pressed={activo}
                    onClick={() => alSeleccionarPaso(i)}
                  >
                    Paso {i + 1}
                  </Button>
                )
              })}
            </Group>

            <Button size="xs" variant="default" disabled={reproduciendo} onClick={alAgregarPaso}>
              Agregar paso
            </Button>
            <Button
              size="xs"
              variant="default"
              aria-label="Mover paso a la izquierda"
              disabled={reproduciendo || pasoIndice === 0}
              onClick={() => alMoverPaso(pasoIndice, pasoIndice - 1)}
            >
              ←
            </Button>
            <Button
              size="xs"
              variant="default"
              aria-label="Mover paso a la derecha"
              disabled={reproduciendo || pasoIndice >= cantidadPasos - 1}
              onClick={() => alMoverPaso(pasoIndice, pasoIndice + 1)}
            >
              →
            </Button>
            <Button
              size="xs"
              variant="default"
              color="red"
              disabled={reproduciendo || cantidadPasos <= 1}
              onClick={() => alBorrarPaso(pasoIndice)}
            >
              Borrar paso
            </Button>
          </Group>

          <NumberInput
            size="xs"
            w={115}
            label="Duración (s)"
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

        <Group justify="space-between" wrap="wrap" gap="xs">
          <Group gap="xs" wrap="wrap">
            <Button
              size="xs"
              variant={reproduciendo ? 'filled' : 'default'}
              disabled={cantidadPasos < 2}
              onClick={alAlternarReproduccion}
            >
              {reproduciendo ? 'Pausar' : 'Reproducir'}
            </Button>
            <Button
              size="xs"
              variant="default"
              disabled={pasoIndice === 0}
              onClick={alPasoAnterior}
            >
              Paso anterior
            </Button>
            <Button
              size="xs"
              variant="default"
              disabled={pasoIndice >= cantidadPasos - 1}
              onClick={alPasoSiguiente}
            >
              Paso siguiente
            </Button>
            <Button
              size="xs"
              variant={repetir ? 'filled' : 'default'}
              aria-pressed={repetir}
              onClick={alAlternarRepetir}
            >
              Repetir
            </Button>
          </Group>

          <Group gap="xs" align="center">
            <Text size="xs" fw={600}>
              Velocidad
            </Text>
            <Group gap={4} role="group" aria-label="Velocidad">
              {VELOCIDADES_REPRODUCCION.map((v) => {
                const activo = v === velocidad
                return (
                  <Button
                    key={v}
                    size="compact-xs"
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
