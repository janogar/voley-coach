import { Alert, Button, Card, Container, Group, PasswordInput, Stack, TextInput, Title } from '@mantine/core'
import { LogIn, Volleyball } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { Navigate, useLocation } from 'react-router'

import { type RespuestaSesion, pedir } from '../api/cliente'
import { detalleDe } from '../api/errores'
import { useSesion } from '../sesion/contexto'
import type { DesdeRuta } from '../sesion/RequiereSesion'

export function Login() {
  const { sesion, entrar } = useSesion()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const estado = location.state as DesdeRuta | null

  // Con sesión (recién entró o ya la tenía), vuelve a la ruta pedida o al inicio.
  if (sesion.estado === 'con-sesion') {
    return <Navigate to={estado?.desde ?? '/'} replace />
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setError(null)
    setEnviando(true)
    try {
      const respuesta = await pedir<RespuestaSesion>('/api/auth/login', {
        metodo: 'POST',
        cuerpo: { email, password },
      })
      entrar(respuesta.accessToken)
    } catch (e) {
      setError(detalleDe(e))
      setEnviando(false)
    }
  }

  return (
    <Container size={440} py="xl">
      <Card withBorder p="xl">
        <Group gap="xs" mb="lg" wrap="nowrap">
          <Volleyball size={26} color="var(--mantine-primary-color-filled)" aria-hidden="true" />
          <Title order={1}>Volley Coach</Title>
        </Group>
        {sesion.estado === 'sin-sesion' && sesion.motivo === 'terminada' && (
          <Alert color="yellow" mb="md">
            Your session expired. Please sign in again.
          </Alert>
        )}
        <form onSubmit={enviar}>
          <Stack>
            <TextInput
              label="Email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.currentTarget.value)}
            />
            <PasswordInput
              label="Password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.currentTarget.value)}
            />
            {error !== null && (
              <Alert color="red" role="alert">
                {error}
              </Alert>
            )}
            <Button
              type="submit"
              fullWidth
              size="md"
              leftSection={<LogIn size={18} aria-hidden="true" />}
              loading={enviando}
            >
              Sign in
            </Button>
          </Stack>
        </form>
      </Card>
    </Container>
  )
}
