import { Alert, Anchor, Button, Group, Modal, NativeSelect, Stack, Text, Textarea, TextInput } from '@mantine/core'
import { type FormEvent, useState } from 'react'
import { Link } from 'react-router'

import { pedir } from '../api/cliente'
import { detalleDe } from '../api/errores'
import type { EquipoResumen } from '../equipos/tipos'
import { fechaLarga } from './fechas'
import type { DatosDuplicado, DatosEntrenamiento, EntrenamientoResumen } from './tipos'

function vacioANulo(texto: string): string | null {
  const recortado = texto.trim()
  return recortado === '' ? null : recortado
}

interface Props {
  /** Sin entrenamiento, crea uno nuevo; con uno, lo duplica. */
  original: EntrenamientoResumen | null
  fechaInicial: string
  equipoInicial: number | null
  /** Todos los equipos; la ventana ofrece solo los que no están archivados. */
  equipos: EquipoResumen[]
  alCerrar: () => void
  /** Se llama después de guardar bien, con la fecha y el equipo del entrenamiento nuevo. */
  alGuardar: (fecha: string, equipoId: number) => void
  /** Se llama si la API falla, para que el padre recargue por si cambió algo. */
  alFallar: () => void
}

export function FormularioEntrenamiento({
  original,
  fechaInicial,
  equipoInicial,
  equipos,
  alCerrar,
  alGuardar,
  alFallar,
}: Props) {
  const ofrecidos = equipos.filter((e) => !e.archivado)
  const [equipoId, setEquipoId] = useState(() => {
    if (equipoInicial !== null && ofrecidos.some((e) => e.id === equipoInicial)) return String(equipoInicial)
    return ofrecidos.length === 1 ? String(ofrecidos[0].id) : ''
  })
  const [fecha, setFecha] = useState(fechaInicial)
  const [hora, setHora] = useState('')
  const [objetivo, setObjetivo] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const titulo = original === null ? 'New practice' : 'Duplicate practice'

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (equipoId === '') {
      setError('Choose a team')
      return
    }
    if (fecha === '') {
      setError('Date is required')
      return
    }
    setError(null)
    setEnviando(true)
    try {
      if (original === null) {
        const datos: DatosEntrenamiento = {
          equipoId: Number(equipoId),
          fecha,
          hora: hora === '' ? null : hora,
          objetivo: vacioANulo(objetivo),
        }
        await pedir('/api/entrenamientos', { metodo: 'POST', cuerpo: datos })
      } else {
        const datos: DatosDuplicado = { fecha, equipoId: Number(equipoId) }
        await pedir(`/api/entrenamientos/${original.id}/duplicar`, { metodo: 'POST', cuerpo: datos })
      }
      alGuardar(fecha, Number(equipoId))
      alCerrar()
    } catch (e) {
      setError(detalleDe(e))
      setEnviando(false)
      alFallar()
    }
  }

  if (ofrecidos.length === 0) {
    return (
      <Modal opened onClose={alCerrar} title={titulo} transitionProps={{ duration: 0 }}>
        <Stack>
          <Text>
            {original === null
              ? 'To create a practice, you need an active (unarchived) team.'
              : 'To duplicate a practice, you need an active (unarchived) team.'}
          </Text>
          <Anchor component={Link} to="/equipos">
            Go to Teams
          </Anchor>
        </Stack>
      </Modal>
    )
  }

  return (
    <Modal opened onClose={alCerrar} title={titulo} transitionProps={{ duration: 0 }}>
      <form onSubmit={enviar}>
        <Stack>
          {original !== null && (
            <Text size="sm">
              {`Duplicating ${original.equipoNombre}'s practice from ${fechaLarga(original.fecha)}. Time, goal, and blocks will be copied.`}
            </Text>
          )}
          <NativeSelect
            label="Team"
            required
            value={equipoId}
            onChange={(e) => setEquipoId(e.currentTarget.value)}
            data={[
              { value: '', label: 'Choose a team' },
              ...ofrecidos.map((e) => ({ value: String(e.id), label: e.nombre })),
            ]}
          />
          <TextInput
            label="Date"
            type="date"
            required
            max="9999-12-31"
            value={fecha}
            onChange={(e) => setFecha(e.currentTarget.value)}
          />
          {original === null && (
            <>
              <TextInput label="Time" type="time" value={hora} onChange={(e) => setHora(e.currentTarget.value)} />
              <Textarea
                label="Goal"
                maxLength={500}
                autosize
                minRows={2}
                value={objetivo}
                onChange={(e) => setObjetivo(e.currentTarget.value)}
              />
            </>
          )}
          {error !== null && (
            <Alert color="red" role="alert">
              {error}
            </Alert>
          )}
          <Group justify="flex-end">
            <Button variant="default" onClick={alCerrar}>
              Cancel
            </Button>
            <Button type="submit" loading={enviando}>
              Save
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  )
}
