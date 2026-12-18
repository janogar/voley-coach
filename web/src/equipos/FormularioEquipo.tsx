import { Alert, Button, Group, Modal, Stack, TextInput } from '@mantine/core'
import { type FormEvent, useState } from 'react'

import { pedir } from '../api/cliente'
import { detalleDe } from '../api/errores'
import type { DatosEquipo, EquipoResumen } from './tipos'

function vacioANulo(texto: string): string | null {
  const recortado = texto.trim()
  return recortado === '' ? null : recortado
}

interface Props {
  /** Sin equipo, crea uno nuevo. */
  equipo: EquipoResumen | null
  alCerrar: () => void
  /** Se llama después de guardar bien, para que el padre recargue la lista. */
  alGuardar: () => void
  /** Se llama si la API falla, para que el padre recargue la lista por si cambió algo. */
  alFallar: () => void
}

export function FormularioEquipo({ equipo, alCerrar, alGuardar, alFallar }: Props) {
  const [nombre, setNombre] = useState(equipo?.nombre ?? '')
  const [categoria, setCategoria] = useState(equipo?.categoria ?? '')
  const [temporada, setTemporada] = useState(equipo?.temporada ?? '')
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (nombre.trim() === '') {
      setError('El nombre es obligatorio')
      return
    }
    const datos: DatosEquipo = {
      nombre: nombre.trim(),
      categoria: vacioANulo(categoria),
      temporada: vacioANulo(temporada),
    }
    setError(null)
    setEnviando(true)
    try {
      if (equipo === null) {
        await pedir('/api/equipos', { metodo: 'POST', cuerpo: datos })
      } else {
        await pedir(`/api/equipos/${equipo.id}`, { metodo: 'PUT', cuerpo: datos })
      }
      alGuardar()
      alCerrar()
    } catch (e) {
      setError(detalleDe(e))
      setEnviando(false)
      alFallar()
    }
  }

  return (
    <Modal
      opened
      onClose={alCerrar}
      title={equipo === null ? 'Nuevo equipo' : 'Editar equipo'}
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
          <TextInput
            label="Categoría"
            maxLength={50}
            value={categoria}
            onChange={(e) => setCategoria(e.currentTarget.value)}
          />
          <TextInput
            label="Temporada"
            maxLength={20}
            value={temporada}
            onChange={(e) => setTemporada(e.currentTarget.value)}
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
