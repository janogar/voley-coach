import { Badge, Container, Stack, Text, Title } from '@mantine/core'
import { useEffect, useState } from 'react'

type Estado = 'consultando' | 'conectado' | 'sin-conexion'

const AVISOS: Record<Estado, { texto: string; color: string }> = {
  consultando: { texto: 'Conectando…', color: 'gray' },
  conectado: { texto: 'Servidor conectado', color: 'green' },
  'sin-conexion': { texto: 'Sin conexión con el servidor', color: 'red' },
}

// Página de prueba (T1): confirma que la web, el backend y la base funcionan juntos.
export function Inicio() {
  const [estado, setEstado] = useState<Estado>('consultando')

  useEffect(() => {
    const control = new AbortController()
    fetch('/actuator/health', { signal: control.signal })
      .then((respuesta) => setEstado(respuesta.ok ? 'conectado' : 'sin-conexion'))
      .catch(() => {
        if (!control.signal.aborted) {
          setEstado('sin-conexion')
        }
      })
    return () => control.abort()
  }, [])

  const aviso = AVISOS[estado]
  return (
    <Container size="sm" py="xl">
      <Stack align="flex-start">
        <Title order={1}>Voley Coach</Title>
        <Text c="dimmed">Planificá, explicá y registrá tus entrenamientos.</Text>
        <Badge color={aviso.color} size="lg" variant="light" tt="none" role="status">
          {aviso.texto}
        </Badge>
      </Stack>
    </Container>
  )
}
