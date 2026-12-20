import { Alert, AppShell, Badge, Burger, Button, Group, Menu, Modal, NavLink, Stack, Text } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  CheckCircle2,
  CloudUpload,
  Home,
  KeyRound,
  LogOut,
  User,
  Users,
  Volleyball,
} from 'lucide-react'
import { useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router'

import { fechaLarga } from './entrenamientos/fechas'
import { useEstadoOffline } from './offline/contexto'
import { leerRegistrosPendientes } from './offline/copiaLocal'
import { useSesion } from './sesion/contexto'

const ENLACES = [
  { ruta: '/', texto: 'Inicio', Icono: Home },
  { ruta: '/calendario', texto: 'Calendario', Icono: Calendar },
  { ruta: '/ejercicios', texto: 'Biblioteca', Icono: BookOpen },
  { ruta: '/equipos', texto: 'Equipos', Icono: Users },
]

// El calendario también es la sección de un entrenamiento abierto.
function activo(ruta: string, pathname: string): boolean {
  if (ruta === '/') return pathname === '/'
  if (ruta === '/calendario' && pathname.startsWith('/entrenamientos')) return true
  return pathname.startsWith(ruta)
}

export function Marco() {
  const { sesion, salir } = useSesion()
  const { listo, pendientes, conflictos, registrosEnConflicto } = useEstadoOffline()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [menuAbierto, { toggle, close }] = useDisclosure(false)
  const [confirmarSalida, setConfirmarSalida] = useState(false)
  const [saliendo, setSaliendo] = useState(false)

  const usuarioId =
    sesion.estado === 'con-sesion'
      ? sesion.usuario.id
      : sesion.estado === 'modo-offline'
        ? sesion.usuarioId
        : undefined
  const conflictosPendientes = registrosEnConflicto.filter(
    (r) => pathname !== `/entrenamientos/${r.entrenamientoId}/registro`,
  )

  async function manejarCerrarSesion() {
    if (pendientes > 0) {
      setConfirmarSalida(true)
      return
    }
    if (usuarioId !== undefined) {
      const lista = await leerRegistrosPendientes(usuarioId)
      if (lista.length > 0) {
        setConfirmarSalida(true)
        return
      }
    }
    await salir()
  }

  async function confirmarYCerrarSesion() {
    setSaliendo(true)
    try {
      await salir()
    } finally {
      setSaliendo(false)
      setConfirmarSalida(false)
    }
  }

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
            <Group gap="xs" wrap="nowrap">
              <Volleyball size={20} color="var(--mantine-primary-color-filled)" aria-hidden="true" />
              <Text fw={700}>Voley Coach</Text>
            </Group>
          </Group>
          <Group gap="sm">
            {pendientes > 0 && (
              <Badge
                variant="light"
                color={conflictos > 0 ? 'red' : 'yellow'}
                leftSection={
                  conflictos > 0 ? (
                    <AlertTriangle size={14} aria-hidden="true" />
                  ) : (
                    <CloudUpload size={14} aria-hidden="true" />
                  )
                }
                role="status"
              >
                Cambios sin enviar
              </Badge>
            )}
            {listo && (
              <Badge
                variant="light"
                color="green"
                leftSection={<CheckCircle2 size={14} aria-hidden="true" />}
                role="status"
              >
                Listo para usar sin internet
              </Badge>
            )}
            <Menu position="bottom-end">
              <Menu.Target>
                <Button
                  variant="default"
                  leftSection={<User size={16} aria-hidden="true" />}
                  aria-label="Menú del usuario"
                >
                  Mi cuenta
                </Button>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Item
                  leftSection={<KeyRound size={16} aria-hidden="true" />}
                  onClick={() => navigate('/cambiar-password')}
                >
                  Cambiar contraseña
                </Menu.Item>
                <Menu.Item
                  leftSection={<LogOut size={16} aria-hidden="true" />}
                  onClick={() => void manejarCerrarSesion()}
                >
                  Cerrar sesión
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          </Group>
        </Group>
      </AppShell.Header>
      <AppShell.Navbar p="md">
        {ENLACES.map(({ ruta, texto, Icono }) => (
          <NavLink
            key={ruta}
            component={Link}
            to={ruta}
            label={texto}
            leftSection={<Icono size={18} aria-hidden="true" />}
            active={activo(ruta, pathname)}
            onClick={close}
          />
        ))}
      </AppShell.Navbar>
      <AppShell.Main>
        {conflictosPendientes.length > 0 && (
          <Alert color="red" role="alert" mb="md" title="Otro dispositivo guardó un registro">
            <Stack gap="xs">
              <Text size="sm">
                Tenés cambios en conflicto. Abrí el registro para elegir qué versión queda entera.
              </Text>
              <Group gap="xs" wrap="wrap">
                {conflictosPendientes.map((r) => (
                  <Button
                    key={r.entrenamientoId}
                    component={Link}
                    to={`/entrenamientos/${r.entrenamientoId}/registro`}
                    color="red"
                    variant="light"
                    size="xs"
                  >
                    {r.equipoNombre && r.fecha
                      ? `${r.equipoNombre} · ${fechaLarga(r.fecha)}`
                      : `Abrir registro #${r.entrenamientoId}`}
                  </Button>
                ))}
              </Group>
            </Stack>
          </Alert>
        )}
        <Outlet />
      </AppShell.Main>

      <Modal
        opened={confirmarSalida}
        onClose={() => {
          if (!saliendo) setConfirmarSalida(false)
        }}
        title="Cerrar sesión con cambios sin enviar"
        transitionProps={{ duration: 0 }}
      >
        <Stack>
          <Text>Tenés cambios sin enviar en este dispositivo. Si cerrás sesión ahora, esos cambios se van a perder.</Text>
          <Group justify="flex-end">
            <Button variant="default" disabled={saliendo} onClick={() => setConfirmarSalida(false)}>
              Cancelar
            </Button>
            <Button color="red" loading={saliendo} onClick={() => void confirmarYCerrarSesion()}>
              Cerrar sesión igual
            </Button>
          </Group>
        </Stack>
      </Modal>
    </AppShell>
  )
}
