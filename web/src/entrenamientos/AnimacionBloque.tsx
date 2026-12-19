import { Button, Group, Modal, Stack } from '@mantine/core'
import { useEffect, useMemo, useState } from 'react'

import { avanzarTiempoAnimacion, calcularFotograma, duracionTotalAnimacion } from '../editor/animacion'
import { Cancha } from '../editor/Cancha'
import { normalizarDibujo } from '../editor/modelo'
import { jugadorasDelDibujo } from './armado'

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
  const duracionTotal = useMemo(() => duracionTotalAnimacion(dibujo), [dibujo])
  const [tiempoMs, setTiempoMs] = useState(0)
  const [reproduciendo, setReproduciendo] = useState(false)

  useEffect(() => {
    if (!reproduciendo) return
    let rafId = 0
    let ultimoMs: number | null = null
    // Un tiempo local: el estado solo se lee al arrancar y la reproducción sigue desde ahí.
    let actualMs = tiempoMs >= duracionTotal ? 0 : tiempoMs

    const tick = (ahoraMs: number) => {
      const deltaRealMs = ultimoMs === null ? 0 : Math.max(0, ahoraMs - ultimoMs)
      ultimoMs = ahoraMs
      const avance = avanzarTiempoAnimacion(actualMs, deltaRealMs, 1, duracionTotal, false)
      actualMs = avance.tiempoMs
      setTiempoMs(avance.tiempoMs)
      if (avance.terminado) {
        setReproduciendo(false)
        return
      }
      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
    // Se reanuda con el tiempo del momento en que se aprieta "Reproducir", no en cada fotograma.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reproduciendo, duracionTotal])

  function alternar() {
    if (reproduciendo) {
      setReproduciendo(false)
      return
    }
    if (tiempoMs >= duracionTotal) setTiempoMs(0)
    setReproduciendo(true)
  }

  const fotograma = calcularFotograma(dibujo, tiempoMs)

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
