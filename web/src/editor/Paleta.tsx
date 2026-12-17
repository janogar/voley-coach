import { Box, Button, Stack, Text } from '@mantine/core'
import type { DragEvent } from 'react'

import { ESTILO_PUESTO, type ItemPaleta, PUESTOS, TIPO_ARRASTRE } from './modelo'

interface Props {
  alAgregar: (item: ItemPaleta) => void
  haySeleccion: boolean
  alBorrarSeleccionado: () => void
}

function iniciarArrastre(e: DragEvent<HTMLButtonElement>, item: ItemPaleta) {
  e.dataTransfer.setData(TIPO_ARRASTRE, JSON.stringify(item))
  e.dataTransfer.effectAllowed = 'copy'
}

export function Paleta({ alAgregar, haySeleccion, alBorrarSeleccionado }: Props) {
  return (
    <Stack w={190} gap="md" style={{ flexShrink: 0 }}>
      <Stack gap="xs">
        <Text size="sm" fw={600}>
          Jugadoras
        </Text>
        {PUESTOS.map((puesto) => {
          const estilo = ESTILO_PUESTO[puesto]
          const item: ItemPaleta = { tipo: 'jugadora', puesto }
          return (
            <Button
              key={puesto}
              variant="default"
              justify="flex-start"
              draggable
              onClick={() => alAgregar(item)}
              onDragStart={(e) => iniciarArrastre(e, item)}
              leftSection={
                <Box
                  aria-hidden="true"
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: estilo.forma === 'circulo' ? '50%' : 4,
                    backgroundColor: estilo.color,
                    color: '#ffffff',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 12,
                    fontWeight: 700,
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
      </Stack>

      <Stack gap="xs">
        <Text size="sm" fw={600}>
          Materiales
        </Text>
        <Button
          variant="default"
          justify="flex-start"
          draggable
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
          Pelota
        </Button>
      </Stack>

      <Button
        variant="default"
        color="red"
        disabled={!haySeleccion}
        onClick={alBorrarSeleccionado}
      >
        Borrar seleccionado
      </Button>
    </Stack>
  )
}
