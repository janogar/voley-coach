import {
  Alert,
  Badge,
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

  return (
    <Container size="lg" py="md">
      <Stack>
        <Group justify="space-between">
          <Title order={1}>Biblioteca</Title>
          <Button
            leftSection={<Plus size={16} aria-hidden="true" />}
            onClick={() => setFormulario({ ejercicio: null })}
          >
            Nuevo ejercicio
          </Button>
        </Group>

        <Group align="flex-end">
          <TextInput
            label="Buscar"
            leftSection={<Search size={16} aria-hidden="true" />}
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
              Reintentar
            </Button>
          </>
        )}

        {ejercicios === null && errorCarga === null && <Loader aria-label="Cargando" />}

        {ejercicios !== null && ejercicios.length === 0 && <Text>Todavía no tenés ejercicios.</Text>}
        {ejercicios !== null && ejercicios.length > 0 && visibles.length === 0 && (
          <Text>Ningún ejercicio coincide con la búsqueda.</Text>
        )}

        {visibles.length > 0 && (
          <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }}>
            {visibles.map((e) => (
              <Card key={e.id} withBorder>
                <Card.Section withBorder>
                  <MiniaturaCancha dibujo={e.miniatura} etiqueta={`Cancha de ${e.nombre}`} />
                </Card.Section>
                <Stack gap="xs" mt="sm">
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
                  <Group gap="xs">
                    <Button
                      component={Link}
                      to={`/ejercicios/${e.id}`}
                      size="xs"
                      leftSection={<ExternalLink size={14} aria-hidden="true" />}
                      aria-label={`Abrir ${e.nombre}`}
                    >
                      Abrir
                    </Button>
                    <Button
                      variant="default"
                      size="xs"
                      leftSection={<Pencil size={14} aria-hidden="true" />}
                      aria-label={`Editar ${e.nombre}`}
                      onClick={() => setFormulario({ ejercicio: e })}
                    >
                      Editar
                    </Button>
                    <Button
                      variant="default"
                      size="xs"
                      leftSection={<Copy size={14} aria-hidden="true" />}
                      aria-label={`Duplicar ${e.nombre}`}
                      disabled={trabajando}
                      onClick={() => duplicar(e)}
                    >
                      Duplicar
                    </Button>
                    <Button
                      variant="default"
                      color="red"
                      size="xs"
                      leftSection={<Trash2 size={14} aria-hidden="true" />}
                      aria-label={`Borrar ${e.nombre}`}
                      onClick={() => setABorrar(e)}
                    >
                      Borrar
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
        title="Borrar ejercicio"
        transitionProps={{ duration: 0 }}
      >
        <Stack>
          <Text>¿Borrar «{aBorrar?.nombre}»? El borrado es definitivo.</Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setABorrar(null)}>
              Cancelar
            </Button>
            <Button color="red" loading={trabajando} onClick={() => aBorrar !== null && borrar(aBorrar)}>
              Borrar
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Container>
  )
}
