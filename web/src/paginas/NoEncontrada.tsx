import { Anchor, Container, Stack, Title } from '@mantine/core'
import { Link } from 'react-router'

export function NoEncontrada() {
  return (
    <Container size="sm" py="xl">
      <Stack align="flex-start">
        <Title order={1}>Página no encontrada</Title>
        <Anchor component={Link} to="/">
          Volver al inicio
        </Anchor>
      </Stack>
    </Container>
  )
}
