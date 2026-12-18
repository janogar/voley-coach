import { Alert, Button, Group, Modal, NativeSelect, NumberInput, Stack, TextInput } from '@mantine/core'
import { type FormEvent, useState } from 'react'

import { pedir } from '../api/cliente'
import { detalleDe } from '../api/errores'
import { NOMBRES_PUESTO, PUESTOS } from './textos'
import type { DatosJugadora, Jugadora, Puesto } from './tipos'

interface Props {
  equipoId: number
  /** Sin jugadora, agrega una nueva. */
  jugadora: Jugadora | null
  alCerrar: () => void
  /** Se llama después de guardar bien, para que el padre recargue el plantel. */
  alGuardar: () => void
  /** Se llama si la API falla, para que el padre recargue el plantel por si cambió algo. */
  alFallar: () => void
}

export function FormularioJugadora({ equipoId, jugadora, alCerrar, alGuardar, alFallar }: Props) {
  const [nombre, setNombre] = useState(jugadora?.nombre ?? '')
  // El 0 es un número válido: solo el texto vacío significa "sin número".
  const [numero, setNumero] = useState<number | string>(jugadora?.numero ?? '')
  const [puesto, setPuesto] = useState<Puesto | ''>(jugadora?.puesto ?? '')
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (nombre.trim() === '') {
      setError('El nombre es obligatorio')
      return
    }
    // NumberInput puede devolver un string (por ejemplo "07"): se convierte, no se descarta.
    const valor = numero === '' ? null : Number(numero)
    if (valor !== null && (!Number.isInteger(valor) || valor < 0 || valor > 99)) {
      setError('El número va de 0 a 99')
      return
    }
    const datos: DatosJugadora = {
      nombre: nombre.trim(),
      numero: valor,
      puesto: puesto === '' ? null : puesto,
    }
    setError(null)
    setEnviando(true)
    try {
      if (jugadora === null) {
        await pedir(`/api/equipos/${equipoId}/jugadoras`, { metodo: 'POST', cuerpo: datos })
      } else {
        await pedir(`/api/equipos/${equipoId}/jugadoras/${jugadora.id}`, { metodo: 'PUT', cuerpo: datos })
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
      title={jugadora === null ? 'Nueva jugadora' : 'Editar jugadora'}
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
          <NumberInput
            label="Número"
            min={0}
            max={99}
            allowDecimal={false}
            allowNegative={false}
            clampBehavior="none"
            value={numero}
            onChange={setNumero}
          />
          <NativeSelect
            label="Puesto"
            value={puesto}
            onChange={(e) => setPuesto(e.currentTarget.value as Puesto | '')}
            data={[{ value: '', label: 'Sin puesto' }, ...PUESTOS.map((p) => ({ value: p, label: NOMBRES_PUESTO[p] }))]}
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
