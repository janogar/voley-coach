import { Box, Button, Group, Stack, Text } from '@mantine/core'
import type { DragEvent } from 'react'

import {
  COLOR_POR_DEFECTO_ARO,
  COLOR_POR_DEFECTO_CONO,
  COLORES_MATERIAL,
  type ColorMaterial,
  ESTILO_COLOR_MATERIAL,
  ESTILO_PUESTO,
  type ItemPaleta,
  PUESTOS,
  TIPO_ARRASTRE,
} from './modelo'

interface Props {
  alAgregar: (item: ItemPaleta) => void
  haySeleccion: boolean
  alBorrarSeleccionado: () => void
  colorSeleccionado: ColorMaterial | null
  alCambiarColor: (color: ColorMaterial) => void
  arosBasquetLlenos: boolean
  hayVarillas: boolean
  alRepartirVarillas: () => void
}

function iniciarArrastre(e: DragEvent<HTMLButtonElement>, item: ItemPaleta) {
  e.dataTransfer.setData(TIPO_ARRASTRE, JSON.stringify(item))
  e.dataTransfer.effectAllowed = 'copy'
}

export function Paleta({
  alAgregar,
  haySeleccion,
  alBorrarSeleccionado,
  colorSeleccionado,
  alCambiarColor,
  arosBasquetLlenos,
  hayVarillas,
  alRepartirVarillas,
}: Props) {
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

        <Button
          variant="default"
          justify="flex-start"
          draggable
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
          Carrito
        </Button>

        <Button
          variant="default"
          justify="flex-start"
          draggable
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
          Cono
        </Button>

        <Button
          variant="default"
          justify="flex-start"
          draggable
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
          Aro
        </Button>

        <Button
          variant="default"
          justify="flex-start"
          disabled={arosBasquetLlenos}
          draggable={!arosBasquetLlenos}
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
          Aro de básquet
        </Button>

        <Button
          variant="default"
          justify="flex-start"
          draggable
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
          Varilla
        </Button>

        <Button
          variant="default"
          size="xs"
          disabled={!hayVarillas}
          onClick={alRepartirVarillas}
        >
          Repartir varillas
        </Button>
      </Stack>

      {colorSeleccionado !== null && (
        <Stack gap={6}>
          <Text size="xs" fw={600}>
            Color
          </Text>
          <Group gap={6} role="group" aria-label="Color">
            {COLORES_MATERIAL.map((color) => {
              const estilo = ESTILO_COLOR_MATERIAL[color]
              const activo = color === colorSeleccionado
              return (
                <button
                  key={color}
                  type="button"
                  aria-label={estilo.nombre}
                  aria-pressed={activo}
                  onClick={() => alCambiarColor(color)}
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    backgroundColor: estilo.hex,
                    border: activo ? '2px solid #0f172a' : '1px solid #cbd5e1',
                    outline: activo ? '2px solid #ffffff' : 'none',
                    outlineOffset: -4,
                    padding: 0,
                    cursor: 'pointer',
                  }}
                />
              )
            })}
          </Group>
        </Stack>
      )}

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
