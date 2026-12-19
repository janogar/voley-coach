import { Button, Group, Modal, Stack } from '@mantine/core'
import { useMemo } from 'react'

import { Cancha } from '../editor/Cancha'
import { normalizarDibujo } from '../editor/modelo'
import { jugadorasDelDibujo } from './armado'
import { useReproduccion } from './useReproduccion'

interface Props {
  titulo: string
  /** El dibujo de la copia del bloque, sin interpretar. */
  dibujo: unknown
  /** id del elemento -> nombre de la jugadora asignada. */
  nombres: Record<string, string>
  alCerrar: () => void
}

const sinAccion = () => {}

/** La animación del dibujo del bloque con los nombres asignados: velocidad 1, sin repetir. */
export function AnimacionBloque({ titulo, dibujo: crudo, nombres, alCerrar }: Props) {
  const dibujo = useMemo(() => normalizarDibujo(crudo), [crudo])
  // La misma numeración del selector de nombres: "P1" y "P2" si el puesto se repite.
  const iniciales = useMemo(
    () => Object.fromEntries(jugadorasDelDibujo(crudo).map((j) => [j.id, j.inicial])),
    [crudo],
  )
  const { fotograma, reproduciendo, alternar } = useReproduccion(dibujo)

  return (
    <Modal opened onClose={alCerrar} title={titulo} size="xl" transitionProps={{ duration: 0 }}>
      <Stack>
        <Cancha
          dibujo={dibujo}
          pasoIndice={fotograma.pasoIndice}
          estados={fotograma.estados}
          modoReproduccion
          seleccionadoId={null}
          alSeleccionar={sinAccion}
          alMover={sinAccion}
          alMoverExtremo={sinAccion}
          alRedimensionarEsquina={sinAccion}
          alCambiarCurva={sinAccion}
          alSoltarNuevo={sinAccion}
          nombres={nombres}
          iniciales={iniciales}
        />
        <Group>
          <Button onClick={alternar} disabled={dibujo.pasos.length < 2}>
            {reproduciendo ? 'Pausar' : 'Reproducir'}
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}
