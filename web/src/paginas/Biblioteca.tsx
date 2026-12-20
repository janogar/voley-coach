import {
  Alert,
  Badge,
  Box,
  Button,
  Card,
  Chip,
  Container,
  Group,
  Loader,
  Modal,
  NativeSelect,
  NumberInput,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core'
import { Copy, ExternalLink, Pencil, Plus, RotateCw, Search, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'

import { pedir } from '../api/cliente'
import { detalleDe } from '../api/errores'
import { MiniaturaCancha } from '../editor/MiniaturaCancha'
import { DatosEjercicio } from '../ejercicios/DatosEjercicio'
import { FormularioEjercicio } from '../ejercicios/FormularioEjercicio'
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
import { colorDeObjetivo } from '../ui/colores'

type Formulario = { ejercicio: EjercicioResumen | null } | null

export function Biblioteca() {
  const [ejercicios, setEjercicios] = useState<EjercicioResumen[] | null>(null)
  const [errorCarga, setErrorCarga] = useState<string | null>(null)
  const [errorAccion, setErrorAccion] = useState<string | null>(null)
  const [intento, setIntento] = useState(0)
  const [filtros, setFiltros] = useState<Filtros>(SIN_FILTROS)
  const [formulario, setFormulario] = useState<Formulario>(null)
  const [aBorrar, setABorrar] = useState<EjercicioResumen | null>(null)
  const [trabajando, setTrabajando] = useState(false)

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

  // Recargar no vacía la grilla: la lista vieja queda hasta que llega la nueva.
  const recargar = useCallback(() => setIntento((n) => n + 1), [])

  const visibles = useMemo(() => (ejercicios === null ? [] : filtrar(ejercicios, filtros)), [ejercicios, filtros])

  function cambiar(cambio: Partial<Filtros>) {
    setFiltros((actuales) => ({ ...actuales, ...cambio }))
  }

  async function duplicar(ejercicio: EjercicioResumen) {
    setErrorAccion(null)
    setTrabajando(true)
    try {
      await pedir(`/api/ejercicios/${ejercicio.id}/duplicar`, { metodo: 'POST' })
      recargar()
    } catch (e) {
      setErrorAccion(detalleDe(e))
    }
    setTrabajando(false)
  }

  async function borrar(ejercicio: EjercicioResumen) {
    setErrorAccion(null)
    setTrabajando(true)
    try {
      await pedir(`/api/ejercicios/${ejercicio.id}`, { metodo: 'DELETE' })
      setABorrar(null)
      recargar()
    } catch (e) {
      setABorrar(null)
      setErrorAccion(detalleDe(e))
    }
    setTrabajando(false)
  }

  const hayFiltroActivo =
    filtros.texto !== '' ||
    filtros.objetivo !== '' ||
    filtros.nivel !== '' ||
    filtros.hastaJugadoras !== '' ||
    filtros.materiales.length > 0

  return (
    <Container size="lg" py="md">
      <Stack gap="lg">
        <Group justify="space-between" align="flex-end" wrap="wrap" gap="sm">
          <Stack gap={4}>
            <Text className="vc-eyebrow">Visual drill library</Text>
            <Group gap="sm" align="center" wrap="wrap">
              <Title order={1} fz={{ base: 28, sm: 34 }}>
                Library
              </Title>
              {ejercicios !== null && (
                <Badge
                  variant="light"
                  color={hayFiltroActivo ? 'teal' : 'gray'}
                  size="lg"
                  style={hayFiltroActivo ? { border: '1px solid var(--vc-acento-borde)' } : undefined}
                >
                  {hayFiltroActivo
                    ? `${visibles.length} of ${ejercicios.length}`
                    : `${ejercicios.length} ${ejercicios.length === 1 ? 'drill' : 'drills'}`}
                </Badge>
              )}
            </Group>
          </Stack>
          <Button
            size="md"
            leftSection={<Plus size={16} aria-hidden="true" />}
            onClick={() => setFormulario({ ejercicio: null })}
          >
            New drill
          </Button>
        </Group>

        <Card withBorder padding="md">
          <Stack gap="sm">
            <Group align="flex-end" wrap="wrap" gap="sm">
              <TextInput
                label="Search"
                placeholder="Search by name or tag…"
                leftSection={<Search size={16} aria-hidden="true" />}
                value={filtros.texto}
                onChange={(e) => cambiar({ texto: e.currentTarget.value })}
                style={{ flex: '1 1 220px' }}
              />
              <NativeSelect
                label="Goal"
                value={filtros.objetivo}
                onChange={(e) => cambiar({ objetivo: e.currentTarget.value as Objetivo | '' })}
                data={[{ value: '', label: 'All' }, ...OBJETIVOS.map((o) => ({ value: o, label: NOMBRES_OBJETIVO[o] }))]}
              />
              <NativeSelect
                label="Level"
                value={filtros.nivel}
                onChange={(e) => cambiar({ nivel: e.currentTarget.value as Nivel | '' })}
                data={[{ value: '', label: 'All' }, ...NIVELES.map((n) => ({ value: n, label: NOMBRES_NIVEL[n] }))]}
              />
              <NumberInput
                label="Max players"
                min={0}
                allowDecimal={false}
                allowNegative={false}
                w={120}
                value={filtros.hastaJugadoras}
                onChange={(v) => cambiar({ hastaJugadoras: typeof v === 'number' ? v : '' })}
              />
            </Group>

            <Chip.Group multiple value={filtros.materiales} onChange={(materiales) => cambiar({ materiales })}>
              <Group gap="xs" wrap="wrap">
                <Text className="vc-section-label" mr={4}>
                  Equipment
                </Text>
                {MATERIALES.map((m) => (
                  <Chip key={m} value={m} size="xs" variant="light">
                    {nombreDeMaterial(m)}
                  </Chip>
                ))}
              </Group>
            </Chip.Group>
          </Stack>
        </Card>

        {errorAccion !== null && (
          <Alert color="red" role="alert">
            {errorAccion}
          </Alert>
        )}

        {errorCarga !== null && (
          <>
            <Alert color="red" role="alert">
              {errorCarga}
            </Alert>
            <Button
              leftSection={<RotateCw size={16} aria-hidden="true" />}
              onClick={() => {
                setErrorCarga(null)
                recargar()
              }}
              style={{ alignSelf: 'flex-start' }}
            >
              Retry
            </Button>
          </>
        )}

        {ejercicios === null && errorCarga === null && <Loader aria-label="Loading" />}

        {ejercicios !== null && ejercicios.length === 0 && (
          <Card withBorder padding="xl">
            <Text c="dimmed">You do not have any drills yet.</Text>
          </Card>
        )}
        {ejercicios !== null && ejercicios.length > 0 && visibles.length === 0 && (
          <Card withBorder padding="xl">
            <Text c="dimmed">No drills match your search.</Text>
          </Card>
        )}

        {visibles.length > 0 && (
          <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="md">
            {visibles.map((e) => (
              <Card key={e.id} withBorder padding="md" className="vc-card-interactiva">
                <Stack gap="sm" h="100%">
                  <Box
                    p={8}
                    style={{
                      borderRadius: 12,
                      backgroundColor: 'var(--vc-superficie-suave)',
                      border: '1px solid var(--mantine-color-default-border)',
                    }}
                  >
                    <Box
                      style={{
                        borderRadius: 8,
                        overflow: 'hidden',
                        lineHeight: 0,
                      }}
                    >
                      <MiniaturaCancha dibujo={e.miniatura} etiqueta={`Court diagram for ${e.nombre}`} />
                    </Box>
                  </Box>
                  <Stack gap="xs" style={{ flex: 1 }}>
                    <Title order={3} size="h4" style={{ overflowWrap: 'anywhere' }}>
                      {e.nombre}
                    </Title>
                    <Group gap="xs">
                      <Badge variant="light" color={colorDeObjetivo(e.objetivo)}>
                        {NOMBRES_OBJETIVO[e.objetivo]}
                      </Badge>
                      <Badge variant="default">{NOMBRES_NIVEL[e.nivel]}</Badge>
                    </Group>
                    <DatosEjercicio ejercicio={e} />
                  </Stack>
                  <Group
                    gap="xs"
                    pt="xs"
                    style={{ borderTop: '1px solid var(--mantine-color-default-border)' }}
                  >
                    <Button
                      component={Link}
                      to={`/ejercicios/${e.id}`}
                      size="xs"
                      leftSection={<ExternalLink size={14} aria-hidden="true" />}
                      aria-label={`Open ${e.nombre}`}
                    >
                      Open
                    </Button>
                    <Button
                      variant="default"
                      size="xs"
                      leftSection={<Pencil size={14} aria-hidden="true" />}
                      aria-label={`Edit ${e.nombre}`}
                      onClick={() => setFormulario({ ejercicio: e })}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="default"
                      size="xs"
                      leftSection={<Copy size={14} aria-hidden="true" />}
                      aria-label={`Duplicate ${e.nombre}`}
                      disabled={trabajando}
                      onClick={() => duplicar(e)}
                    >
                      Duplicate
                    </Button>
                    <Button
                      variant="subtle"
                      color="red"
                      size="xs"
                      leftSection={<Trash2 size={14} aria-hidden="true" />}
                      aria-label={`Delete ${e.nombre}`}
                      onClick={() => setABorrar(e)}
                    >
                      Delete
                    </Button>
                  </Group>
                </Stack>
              </Card>
            ))}
          </SimpleGrid>
        )}
      </Stack>

      {formulario !== null && (
        <FormularioEjercicio
          ejercicio={formulario.ejercicio}
          alCerrar={() => setFormulario(null)}
          alGuardar={recargar}
        />
      )}

      <Modal
        opened={aBorrar !== null}
        onClose={() => setABorrar(null)}
        title="Delete drill"
        transitionProps={{ duration: 0 }}
      >
        <Stack>
          <Text>Delete “{aBorrar?.nombre}”? This action cannot be undone.</Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setABorrar(null)}>
              Cancel
            </Button>
            <Button color="red" loading={trabajando} onClick={() => aBorrar !== null && borrar(aBorrar)}>
              Delete
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Container>
  )
}
