import { Alert, Button, Group, Modal, NativeSelect, NumberInput, Stack, Textarea, TextInput } from '@mantine/core'
import { type FormEvent, useState } from 'react'

import { pedir } from '../api/cliente'
import { detalleDe, ErrorApi } from '../api/errores'
import { NIVELES, NOMBRES_NIVEL, NOMBRES_OBJETIVO, OBJETIVOS } from './textos'
import type { DatosEjercicio, EjercicioResumen, Nivel, Objetivo } from './tipos'

const MAX_ETIQUETAS = 10
const MAX_LARGO_ETIQUETA = 30

function separarEtiquetas(texto: string): string[] {
  return texto
    .split(',')
    .map((e) => e.trim())
    .filter((e) => e !== '')
}

const AVISO_409 =
  'Otro dispositivo cambió este ejercicio. Cargamos la versión guardada: revisá los datos y volvé a guardar.'

interface Props {
  /** Sin ejercicio, crea uno nuevo. */
  ejercicio: EjercicioResumen | null
  alCerrar: () => void
  /** Se llama después de guardar bien, para que el padre recargue la lista. */
  alGuardar: () => void
}

export function FormularioEjercicio({ ejercicio, alCerrar, alGuardar }: Props) {
  const [nombre, setNombre] = useState(ejercicio?.nombre ?? '')
  const [objetivo, setObjetivo] = useState<Objetivo | ''>(ejercicio?.objetivo ?? '')
  const [nivel, setNivel] = useState<Nivel | ''>(ejercicio?.nivel ?? '')
  const [descripcion, setDescripcion] = useState(ejercicio?.descripcion ?? '')
  const [duracion, setDuracion] = useState<number | string>(ejercicio?.duracionMinutos ?? '')
  const [etiquetasTexto, setEtiquetasTexto] = useState((ejercicio?.etiquetas ?? []).join(', '))
  const [version, setVersion] = useState(ejercicio?.version ?? 0)
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (nombre.trim() === '') {
      setError('El nombre es obligatorio')
      return
    }
    if (objetivo === '' || nivel === '') {
      setError('Elegí el objetivo y el nivel del ejercicio')
      return
    }
    const etiquetas = separarEtiquetas(etiquetasTexto)
    if (etiquetas.length > MAX_ETIQUETAS) {
      setError(`Podés poner hasta ${MAX_ETIQUETAS} etiquetas`)
      return
    }
    if (etiquetas.some((e) => e.length > MAX_LARGO_ETIQUETA)) {
      setError(`Cada etiqueta puede tener hasta ${MAX_LARGO_ETIQUETA} caracteres`)
      return
    }
    const datos: DatosEjercicio = {
      nombre: nombre.trim(),
      objetivo,
      nivel,
      descripcion: descripcion.trim() === '' ? null : descripcion,
      duracionMinutos: typeof duracion === 'number' ? duracion : null,
      etiquetas,
    }
    setError(null)
    setEnviando(true)
    try {
      if (ejercicio === null) {
        await pedir('/api/ejercicios', { metodo: 'POST', cuerpo: datos })
      } else {
        await pedir(`/api/ejercicios/${ejercicio.id}`, { metodo: 'PUT', cuerpo: { ...datos, version } })
      }
      alGuardar()
      alCerrar()
    } catch (e) {
      if (ejercicio !== null && e instanceof ErrorApi && e.status === 409) {
        await cargarVersionGuardada(ejercicio.id)
      } else {
        setError(detalleDe(e))
      }
      setEnviando(false)
    }
  }

  // Ante un 409 se traen los datos guardados al formulario; no se guarda nada solo.
  async function cargarVersionGuardada(id: number) {
    try {
      const actual = await pedir<EjercicioResumen>(`/api/ejercicios/${id}`)
      setNombre(actual.nombre)
      setObjetivo(actual.objetivo)
      setNivel(actual.nivel)
      setDescripcion(actual.descripcion ?? '')
      setDuracion(actual.duracionMinutos ?? '')
      setEtiquetasTexto(actual.etiquetas.join(', '))
      setVersion(actual.version)
      setError(AVISO_409)
    } catch (e) {
      setError(detalleDe(e))
    }
  }

  return (
    <Modal
      opened
      onClose={alCerrar}
      title={ejercicio === null ? 'Nuevo ejercicio' : 'Editar ejercicio'}
      transitionProps={{ duration: 0 }}
    >
      <form onSubmit={enviar}>
        <Stack>
          <TextInput
            label="Nombre"
            required
            maxLength={100}
            value={nombre}
            onChange={(e) => setNombre(e.currentTarget.value)}
          />
          <NativeSelect
            label="Objetivo"
            withAsterisk
            value={objetivo}
            onChange={(e) => setObjetivo(e.currentTarget.value as Objetivo | '')}
            data={[
              { value: '', label: '' },
              ...OBJETIVOS.map((o) => ({ value: o, label: NOMBRES_OBJETIVO[o] })),
            ]}
          />
          <NativeSelect
            label="Nivel"
            withAsterisk
            value={nivel}
            onChange={(e) => setNivel(e.currentTarget.value as Nivel | '')}
            data={[{ value: '', label: '' }, ...NIVELES.map((n) => ({ value: n, label: NOMBRES_NIVEL[n] }))]}
          />
          <Textarea
            label="Descripción"
            maxLength={4000}
            rows={4}
            value={descripcion}
            onChange={(e) => setDescripcion(e.currentTarget.value)}
          />
          <NumberInput
            label="Duración (minutos)"
            min={1}
            max={180}
            allowDecimal={false}
            allowNegative={false}
            value={duracion}
            onChange={setDuracion}
          />
          <TextInput
            label="Etiquetas (separadas por coma)"
            value={etiquetasTexto}
            onChange={(e) => setEtiquetasTexto(e.currentTarget.value)}
          />
          {error !== null && (
            <Alert color="red" role="alert">
              {error}
            </Alert>
          )}
          <Group justify="flex-end">
            <Button variant="default" onClick={alCerrar}>
              Cancelar
            </Button>
            <Button type="submit" loading={enviando}>
              Guardar
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  )
}
