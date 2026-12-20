import { Box, NativeSelect, SimpleGrid, Stack, Text } from '@mantine/core'

import type { Jugadora } from '../equipos/tipos'
import { type BloqueArmado, jugadorasDelDibujo, opcionesDeJugadora } from './armado'

interface Props {
  bloque: BloqueArmado
  /** null mientras el plantel no se cargó: los selectores quedan deshabilitados mostrando lo asignado. */
  plantel: Jugadora[] | null
  /** jugadora null = quitar el nombre de ese círculo. */
  alAsignar: (elementoId: string, jugadora: { id: number; nombre: string } | null) => void
}

/** Un selector de jugadora real por cada círculo del dibujo del bloque; el coach no lleva nombre. */
export function AsignarNombres({ bloque, plantel, alAsignar }: Props) {
  const elementos = jugadorasDelDibujo(bloque.ejercicio?.dibujo)
  if (elementos.length === 0) return null

  return (
    <Box
      p="sm"
      style={{
        borderRadius: 12,
        backgroundColor: 'var(--vc-acento-suave)',
        border: '1px solid var(--vc-acento-borde)',
      }}
    >
      <Stack gap="xs">
        <Text size="xs" fw={800} tt="uppercase" c="var(--vc-acento-texto)" style={{ letterSpacing: '0.06em' }}>
          Names on the court
        </Text>
        <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="xs">
          {elementos.map((el) => {
            const actual = bloque.asignaciones.find((a) => a.elementoId === el.id)
            const opciones =
              plantel === null
                ? actual === undefined
                  ? []
                  : [{ value: String(actual.jugadoraId), label: actual.jugadoraNombre }]
                : opcionesDeJugadora(bloque, el, plantel)
            return (
              <NativeSelect
                key={el.id}
                label={el.etiqueta}
                size="xs"
                disabled={plantel === null}
                value={actual === undefined ? '' : String(actual.jugadoraId)}
                data={[{ value: '', label: 'Unassigned' }, ...opciones]}
                onChange={(e) => {
                  const valor = e.currentTarget.value
                  if (valor === '') {
                    alAsignar(el.id, null)
                    return
                  }
                  const opcion = opciones.find((o) => o.value === valor)
                  const jugadora = plantel?.find((j) => String(j.id) === valor)
                  // La asignada que ya no está en el plantel no cambia al elegirla de nuevo.
                  const nombre = jugadora?.nombre ?? actual?.jugadoraNombre
                  if (opcion !== undefined && nombre !== undefined) alAsignar(el.id, { id: Number(valor), nombre })
                }}
              />
            )
          })}
        </SimpleGrid>
      </Stack>
    </Box>
  )
}
