import { Alert, Badge, Box, Button, Card, Chip, Group, Loader, Modal, NativeSelect, NumberInput, Stack, Text, TextInput, Title } from '@mantine/core'
import { useEffect, useMemo, useState } from 'react'

import { pedir } from '../api/cliente'
import { detalleDe } from '../api/errores'
import { MiniaturaCancha } from '../editor/MiniaturaCancha'
import { type Filtros, filtrar, SIN_FILTROS } from '../ejercicios/filtrar'
import {
  MATERIALES,
  NIVELES,
  NOMBRES_NIVEL,
  NOMBRES_OBJETIVO,
  nombreDeMaterial,
  OBJETIVOS,
} from '../ejercicios/textos'
import type { EjercicioResumen, Nivel, Objetivo } from '../ejercicios/tipos'

interface Props {
  alElegir: (ejercicio: EjercicioResumen) => void
  alCerrar: () => void
}

export function ElegirEjercicio({ alElegir, alCerrar }: Props) {
  const [ejercicios, setEjercicios] = useState<EjercicioResumen[] | null>(null)
  const [errorCarga, setErrorCarga] = useState<string | null>(null)
  const [intento, setIntento] = useState(0)
  const [filtros, setFiltros] = useState<Filtros>(SIN_FILTROS)

  useEffect(() => {
    let vigente = true
    pedir<EjercicioResumen[]>('/api/ejercicios').then(
      (lista) => {
        if (vigente) {
          setEjercicios(lista)
          setErrorCarga(null)
        }
      },
      (e: unknown) => {
        if (vigente) setErrorCarga(detalleDe(e))
      },
    )
    return () => {
      vigente = false
    }
  }, [intento])

  const visibles = useMemo(() => (ejercicios === null ? [] : filtrar(ejercicios, filtros)), [ejercicios, filtros])

  function cambiar(cambio: Partial<Filtros>) {
    setFiltros((actuales) => ({ ...actuales, ...cambio }))
  }

  return (
    <Modal opened onClose={alCerrar} title="Agregar de la biblioteca" size="xl" transitionProps={{ duration: 0 }}>
      <Stack>
        <Group align="flex-end">
          <TextInput
            label="Buscar"
            value={filtros.texto}
            onChange={(e) => cambiar({ texto: e.currentTarget.value })}
          />
          <NativeSelect
            label="Objetivo"
            value={filtros.objetivo}
            onChange={(e) => cambiar({ objetivo: e.currentTarget.value as Objetivo | '' })}
            data={[{ value: '', label: 'Todos' }, ...OBJETIVOS.map((o) => ({ value: o, label: NOMBRES_OBJETIVO[o] }))]}
          />
          <NativeSelect
            label="Nivel"
            value={filtros.nivel}
            onChange={(e) => cambiar({ nivel: e.currentTarget.value as Nivel | '' })}
            data={[{ value: '', label: 'Todos' }, ...NIVELES.map((n) => ({ value: n, label: NOMBRES_NIVEL[n] }))]}
          />
          <NumberInput
            label="Hasta jugadoras"
            min={0}
            allowDecimal={false}
            allowNegative={false}
            value={filtros.hastaJugadoras}
            onChange={(v) => cambiar({ hastaJugadoras: typeof v === 'number' ? v : '' })}
          />
        </Group>

        <Chip.Group multiple value={filtros.materiales} onChange={(materiales) => cambiar({ materiales })}>
          <Group gap="xs">
            <Text size="sm" fw={500}>
              Material
            </Text>
            {MATERIALES.map((m) => (
              <Chip key={m} value={m}>
                {nombreDeMaterial(m)}
              </Chip>
            ))}
          </Group>
        </Chip.Group>

        {errorCarga !== null && (
          <>
            <Alert color="red" role="alert">
              {errorCarga}
            </Alert>
            <Button
              onClick={() => {
                setErrorCarga(null)
                setIntento((n) => n + 1)
              }}
              style={{ alignSelf: 'flex-start' }}
            >
              Reintentar
            </Button>
          </>
        )}

        {ejercicios === null && errorCarga === null && <Loader aria-label="Cargando" />}

        {ejercicios !== null && ejercicios.length === 0 && <Text>Todavía no tenés ejercicios.</Text>}
        {ejercicios !== null && ejercicios.length > 0 && visibles.length === 0 && (
          <Text>Ningún ejercicio coincide con la búsqueda.</Text>
        )}

        {visibles.map((e) => (
          <Card key={e.id} withBorder>
            <Group justify="space-between" align="flex-start" wrap="wrap" gap="md">
              <Group align="flex-start" wrap="wrap" gap="md" style={{ flex: 1, minWidth: 0 }}>
                <Box
                  w={{ base: '100%', xs: 168 }}
                  style={{ flexShrink: 0, borderRadius: 'var(--mantine-radius-sm)', overflow: 'hidden' }}
                >
                  <MiniaturaCancha dibujo={e.miniatura} etiqueta={`Cancha de ${e.nombre}`} />
                </Box>
                <Stack gap="xs" style={{ minWidth: 0 }}>
                  <Title order={3} size="h4">
                    {e.nombre}
                  </Title>
                  <Group gap="xs">
                    <Badge>{NOMBRES_OBJETIVO[e.objetivo]}</Badge>
                    <Badge variant="outline">{NOMBRES_NIVEL[e.nivel]}</Badge>
                  </Group>
                  <Text size="sm">{e.cantidadJugadoras === 1 ? '1 jugadora' : `${e.cantidadJugadoras} jugadoras`}</Text>
                  <Text size="sm">
                    {e.materiales.length === 0 ? 'Sin materiales' : e.materiales.map(nombreDeMaterial).join(', ')}
                  </Text>
                  {e.duracionMinutos !== null && <Text size="sm">{e.duracionMinutos} min</Text>}
                </Stack>
              </Group>
              <Button size="xs" aria-label={`Agregar ${e.nombre}`} onClick={() => alElegir(e)}>
                Agregar
              </Button>
            </Group>
          </Card>
        ))}
      </Stack>
    </Modal>
  )
}
