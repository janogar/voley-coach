import { Alert, Anchor, Box, Button, Card, Container, Group, PasswordInput, Stack, Text, Title } from '@mantine/core'
import { type FormEvent, useState } from 'react'
import { Link, useNavigate } from 'react-router'

import { type RespuestaSesion, pedir } from '../api/cliente'
import { detalleDe } from '../api/errores'
import { useSesion } from '../sesion/contexto'
import { BotonTema } from '../ui/BotonTema'
import { LogoVolley } from '../ui/LogoVolley'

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
      setError(`New password must be at least ${LARGO_MINIMO} characters`)
      return
    }
    if (nueva !== repetida) {
      setError('New passwords do not match')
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
    <Box className="vc-hero-fondo">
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
      <Box pos="absolute" top={16} right={16} style={{ zIndex: 2 }}>
        <BotonTema />
      </Box>
      <Container size={440} py="xl" className="vc-hero-contenido" style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center' }}>
        <Card withBorder p="xl" w="100%">
          <Stack>
            <Group gap="xs" wrap="nowrap">
              <LogoVolley size={36} />
              <Stack gap={0}>
                <Text className="vc-eyebrow">Account Security</Text>
                <Title order={1} size="h2">
                  Change password
                </Title>
              </Stack>
            </Group>
            {obligatorio && <Text>Before continuing, you need to choose a new password.</Text>}
            <form onSubmit={enviar}>
              <Stack>
                <PasswordInput
                  label="Current password"
                  autoComplete="current-password"
                  required
                  value={actual}
                  onChange={(e) => setActual(e.currentTarget.value)}
                />
                <PasswordInput
                  label="New password"
                  description={`At least ${LARGO_MINIMO} characters`}
                  autoComplete="new-password"
                  required
                  value={nueva}
                  onChange={(e) => setNueva(e.currentTarget.value)}
                />
                <PasswordInput
                  label="Confirm new password"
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
                  Change password
                </Button>
              </Stack>
            </form>
            {obligatorio ? (
              <Button variant="default" loading={saliendo} onClick={cerrar}>
                Sign out
              </Button>
            ) : (
              <Anchor component={Link} to="/">
                Back to Home
              </Anchor>
            )}
          </Stack>
        </Card>
      </Container>
    </Box>
  )
}
