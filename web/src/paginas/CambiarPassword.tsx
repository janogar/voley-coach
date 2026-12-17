import { Alert, Anchor, Button, Card, Container, PasswordInput, Stack, Text, Title } from '@mantine/core'
import { type FormEvent, useState } from 'react'
import { Link, useNavigate } from 'react-router'

import { type RespuestaSesion, pedir } from '../api/cliente'
import { detalleDe } from '../api/errores'
import { useSesion } from '../sesion/contexto'

const LARGO_MINIMO = 10

export function CambiarPassword() {
  const { sesion, entrar, salir } = useSesion()
  const navigate = useNavigate()
  const [actual, setActual] = useState('')
  const [nueva, setNueva] = useState('')
  const [repetida, setRepetida] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [saliendo, setSaliendo] = useState(false)

  const obligatorio = sesion.estado === 'con-sesion' && sesion.usuario.debeCambiarPassword

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    // El largo y la coincidencia se controlan acá, sin llamar a la API.
    if (nueva.length < LARGO_MINIMO) {
      setError(`La contraseña nueva tiene que tener al menos ${LARGO_MINIMO} caracteres`)
      return
    }
    if (nueva !== repetida) {
      setError('Las contraseñas nuevas no coinciden')
      return
    }
    setError(null)
    setEnviando(true)
    try {
      const respuesta = await pedir<RespuestaSesion>('/api/yo/password', {
        metodo: 'POST',
        cuerpo: { passwordActual: actual, passwordNueva: nueva },
      })
      entrar(respuesta.accessToken)
      navigate('/', { replace: true })
    } catch (e) {
      setError(detalleDe(e))
      setEnviando(false)
    }
  }

  async function cerrar() {
    setSaliendo(true)
    await salir()
  }

  return (
    <Container size={440} py="xl">
      <Card withBorder p="lg">
        <Stack>
          <Title order={1}>Cambiar contraseña</Title>
          {obligatorio && <Text>Antes de seguir, tenés que elegir una contraseña nueva.</Text>}
          <form onSubmit={enviar}>
            <Stack>
              <PasswordInput
                label="Contraseña actual"
                autoComplete="current-password"
                required
                value={actual}
                onChange={(e) => setActual(e.currentTarget.value)}
              />
              <PasswordInput
                label="Contraseña nueva"
                description={`Al menos ${LARGO_MINIMO} caracteres`}
                autoComplete="new-password"
                required
                value={nueva}
                onChange={(e) => setNueva(e.currentTarget.value)}
              />
              <PasswordInput
                label="Repetí la contraseña nueva"
                autoComplete="new-password"
                required
                value={repetida}
                onChange={(e) => setRepetida(e.currentTarget.value)}
              />
              {error !== null && (
                <Alert color="red" role="alert">
                  {error}
                </Alert>
              )}
              <Button type="submit" loading={enviando}>
                Cambiar contraseña
              </Button>
            </Stack>
          </form>
          {obligatorio ? (
            <Button variant="default" loading={saliendo} onClick={cerrar}>
              Cerrar sesión
            </Button>
          ) : (
            <Anchor component={Link} to="/">
              Volver al inicio
            </Anchor>
          )}
        </Stack>
      </Card>
    </Container>
  )
}
