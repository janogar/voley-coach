import { Text } from '@mantine/core'
import { Fragment } from 'react'

import { nombreDeMaterial } from './textos'
import type { EjercicioResumen } from './tipos'

interface Props {
  ejercicio: Pick<EjercicioResumen, 'cantidadJugadoras' | 'materiales' | 'duracionMinutos'>
}

/** Jugadoras, materiales y duración en una sola línea, separados por un punto. */
export function DatosEjercicio({ ejercicio: e }: Props) {
  const datos = [
    e.cantidadJugadoras === 1 ? '1 player' : `${e.cantidadJugadoras} players`,
    e.materiales.length === 0 ? 'No equipment' : e.materiales.map(nombreDeMaterial).join(', '),
    ...(e.duracionMinutos !== null ? [`${e.duracionMinutos} min`] : []),
  ]
  return (
    <Text size="xs" c="dimmed" fw={500}>
      {datos.map((dato, i) => (
        <Fragment key={dato}>
          {i > 0 && ' · '}
          <span>{dato}</span>
        </Fragment>
      ))}
    </Text>
  )
}
