import { AppShell, Burger, Button, Group, Menu, NavLink, Text } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { Link, Outlet, useLocation, useNavigate } from 'react-router'

import { useSesion } from './sesion/contexto'

const ENLACES = [
  { ruta: '/', texto: 'Inicio' },
  { ruta: '/calendario', texto: 'Calendario' },
  { ruta: '/ejercicios', texto: 'Biblioteca' },
  { ruta: '/equipos', texto: 'Equipos' },
]

export function Marco() {
  const { salir } = useSesion()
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
      </AppShell.Header>
      <AppShell.Navbar p="md">
        {ENLACES.map((enlace) => (
          <NavLink
            key={enlace.ruta}
            component={Link}
            to={enlace.ruta}
            label={enlace.texto}
            active={enlace.ruta === '/' ? pathname === '/' : pathname.startsWith(enlace.ruta)}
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
