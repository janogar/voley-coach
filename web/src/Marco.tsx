import { AppShell, Badge, Burger, Button, Group, Menu, NavLink, Text } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { Link, Outlet, useLocation, useNavigate } from 'react-router'

import { useEstadoOffline } from './offline/contexto'
import { useSesion } from './sesion/contexto'

const ENLACES = [
  { ruta: '/', texto: 'Inicio' },
  { ruta: '/calendario', texto: 'Calendario' },
  { ruta: '/ejercicios', texto: 'Biblioteca' },
  { ruta: '/equipos', texto: 'Equipos' },
]

// El calendario también es la sección de un entrenamiento abierto.
function activo(ruta: string, pathname: string): boolean {
  if (ruta === '/') return pathname === '/'
  if (ruta === '/calendario' && pathname.startsWith('/entrenamientos')) return true
  return pathname.startsWith(ruta)
}

export function Marco() {
  const { salir } = useSesion()
  const { listo } = useEstadoOffline()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [menuAbierto, { toggle, close }] = useDisclosure(false)

  return (
    <AppShell
      header={{ height: 56 }}
      navbar={{ width: 220, breakpoint: 'sm', collapsed: { mobile: !menuAbierto } }}
      padding="md"
    >
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between">
          <Group>
            <Burger opened={menuAbierto} onClick={toggle} hiddenFrom="sm" size="sm" aria-label="Abrir o cerrar el menú" />
            <Text fw={700}>Voley Coach</Text>
          </Group>
          <Group gap="sm">
            {listo && (
              <Badge variant="light" color="green" role="status">
                Listo para usar sin internet
              </Badge>
            )}
            <Menu position="bottom-end">
              <Menu.Target>
                <Button variant="default" aria-label="Menú del usuario">
                  Mi cuenta
                </Button>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Item onClick={() => navigate('/cambiar-password')}>Cambiar contraseña</Menu.Item>
                <Menu.Item onClick={() => void salir()}>Cerrar sesión</Menu.Item>
              </Menu.Dropdown>
            </Menu>
          </Group>
        </Group>
      </AppShell.Header>
      <AppShell.Navbar p="md">
        {ENLACES.map((enlace) => (
          <NavLink
            key={enlace.ruta}
            component={Link}
            to={enlace.ruta}
            label={enlace.texto}
            active={activo(enlace.ruta, pathname)}
            onClick={close}
          />
        ))}
      </AppShell.Navbar>
      <AppShell.Main>
        <Outlet />
      </AppShell.Main>
    </AppShell>
  )
}
