import { Alert, Badge, Box, Button, Card, Container, Group, PasswordInput, Stack, Text, TextInput, Title } from '@mantine/core'
import { LogIn } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { Navigate, useLocation } from 'react-router'

import { type RespuestaSesion, pedir } from '../api/cliente'
import { detalleDe } from '../api/errores'
import { useSesion } from '../sesion/contexto'
import type { DesdeRuta } from '../sesion/RequiereSesion'
import { BotonTema } from '../ui/BotonTema'
import { LogoVolley } from '../ui/LogoVolley'

const PILDORAS = ['Animated 2D Court', 'Practice Builder', 'Offline Court Mode', 'Session Logs']

function FondoCanchaHero() {
  return (
    <svg
      className="vc-hero-cancha-svg"
      viewBox="0 0 1920 1080"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <g fill="none" stroke="var(--vc-linea-hero)" strokeWidth="2">
        <rect x="200" y="160" width="1520" height="760" />
        <line x1="960" y1="124" x2="960" y2="956" />
        <line x1="706.67" y1="160" x2="706.67" y2="920" />
        <line x1="1213.33" y1="160" x2="1213.33" y2="920" />
      </g>
    </svg>
  )
}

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
    <Box className="vc-hero-fondo">
      <FondoCanchaHero />
      <Box pos="absolute" top={16} right={16} style={{ zIndex: 2 }}>
        <BotonTema />
      </Box>
      <Container size={560} py="xl" className="vc-hero-contenido" style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center' }}>
        <Stack w="100%" gap="lg" align="center">
          <Stack gap="xs" align="center" ta="center">
            <LogoVolley size={68} glow />
            <Title order={1} fz={{ base: 34, sm: 44 }} style={{ lineHeight: 1.08 }}>
              Volley Coach
            </Title>
            <Text size="md" c="dimmed" fw={500} maw={420}>
              Plan on desktop. Explain courtside. Works even offline.
            </Text>
            <Group gap="xs" justify="center" mt={4}>
              {PILDORAS.map((label) => (
                <Badge
                  key={label}
                  variant="light"
                  color="teal"
                  size="md"
                  leftSection={<span className="vc-dot" style={{ backgroundColor: '#14b8a6' }} aria-hidden="true" />}
                  style={{ border: '1px solid var(--vc-acento-borde)' }}
                >
                  {label}
                </Badge>
              ))}
            </Group>
          </Stack>

          <Card withBorder p="xl" w="100%" maw={430}>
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
        </Stack>
      </Container>
    </Box>
  )
}
