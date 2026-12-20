import './Marco.css'

import { Alert, AppShell, Badge, Button, Group, Menu, Modal, NavLink, Stack, Text } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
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

const CONSULTA_ESCRITORIO = '(min-width: 1200px)'
const ALTURA_BARRA_INFERIOR = 64

const ENLACES = [
  { ruta: '/', texto: 'Home', Icono: Home },
  { ruta: '/calendario', texto: 'Calendar', Icono: Calendar },
  { ruta: '/ejercicios', texto: 'Library', Icono: BookOpen },
  { ruta: '/equipos', texto: 'Teams', Icono: Users },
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
  const esEscritorio = useMediaQuery(CONSULTA_ESCRITORIO, undefined, { getInitialValueInEffect: false })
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
      navbar={esEscritorio ? { width: 220, breakpoint: 0 } : undefined}
      footer={esEscritorio ? undefined : { height: ALTURA_BARRA_INFERIOR }}
      padding="md"
    >
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between">
          <Group gap="xs" wrap="nowrap">
            <Volleyball size={20} color="var(--mantine-primary-color-filled)" aria-hidden="true" />
            <Text fw={700}>Volley Coach</Text>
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
                Unsynced changes
              </Badge>
            )}
            {listo && (
              <Badge
                variant="light"
                color="green"
                leftSection={<CheckCircle2 size={14} aria-hidden="true" />}
                role="status"
              >
                Ready to use offline
              </Badge>
            )}
            <Menu position="bottom-end">
              <Menu.Target>
                <Button
                  variant="default"
                  leftSection={<User size={16} aria-hidden="true" />}
                  aria-label="User menu"
                >
                  My account
                </Button>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Item
                  leftSection={<KeyRound size={16} aria-hidden="true" />}
                  onClick={() => navigate('/cambiar-password')}
                >
                  Change password
                </Menu.Item>
                <Menu.Item
                  leftSection={<LogOut size={16} aria-hidden="true" />}
                  onClick={() => void manejarCerrarSesion()}
                >
                  Sign out
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          </Group>
        </Group>
      </AppShell.Header>
      {esEscritorio && (
        <AppShell.Navbar p="md" aria-label="Main navigation">
          {ENLACES.map(({ ruta, texto, Icono }) => {
            const esActivo = activo(ruta, pathname)
            return (
              <NavLink
                key={ruta}
                component={Link}
                to={ruta}
                label={texto}
                leftSection={<Icono size={18} aria-hidden="true" />}
                active={esActivo}
                aria-current={esActivo ? 'page' : undefined}
              />
            )
          })}
        </AppShell.Navbar>
      )}
      <AppShell.Main>
        {conflictosPendientes.length > 0 && (
          <Alert color="red" role="alert" mb="md" title="Another device saved a session log">
            <Stack gap="xs">
              <Text size="sm">
                You have conflicting changes. Open the session log to choose which version to keep.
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
                      : `Open log #${r.entrenamientoId}`}
                  </Button>
                ))}
              </Group>
            </Stack>
          </Alert>
        )}
        <Outlet />
      </AppShell.Main>

      {!esEscritorio && (
        <AppShell.Footer style={{ backgroundColor: 'var(--vc-superficie, var(--mantine-color-body))' }}>
          <nav aria-label="Main navigation" className="vc-barra-inferior">
            {ENLACES.map(({ ruta, texto, Icono }) => {
              const esActivo = activo(ruta, pathname)
              return (
                <Link
                  key={ruta}
                  to={ruta}
                  className="vc-barra-inferior-enlace"
                  data-active={esActivo ? 'true' : undefined}
                  aria-current={esActivo ? 'page' : undefined}
                >
                  <Icono size={20} aria-hidden="true" />
                  <span>{texto}</span>
                </Link>
              )
            })}
          </nav>
        </AppShell.Footer>
      )}

      <Modal
        opened={confirmarSalida}
        onClose={() => {
          if (!saliendo) setConfirmarSalida(false)
        }}
        title="Sign out with unsynced changes"
        transitionProps={{ duration: 0 }}
      >
        <Stack>
          <Text>You have unsynced changes on this device. If you sign out now, those changes will be lost.</Text>
          <Group justify="flex-end">
            <Button variant="default" disabled={saliendo} onClick={() => setConfirmarSalida(false)}>
              Cancel
            </Button>
            <Button color="red" loading={saliendo} onClick={() => void confirmarYCerrarSesion()}>
              Sign out anyway
            </Button>
          </Group>
        </Stack>
      </Modal>
    </AppShell>
  )
}
