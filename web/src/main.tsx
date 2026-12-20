import '@fontsource-variable/plus-jakarta-sans'
import '@mantine/core/styles.css'

import {
  AppShell,
  Badge,
  Button,
  Card,
  createTheme,
  type CSSVariablesResolver,
  MantineProvider,
  NavLink,
  PasswordInput,
} from '@mantine/core'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'

import { Inicio } from './Inicio'
import { Marco } from './Marco'
import { Biblioteca } from './paginas/Biblioteca'
import { Calendario } from './paginas/Calendario'
import { CambiarPassword } from './paginas/CambiarPassword'
import { Editor } from './paginas/Editor'
import { Entrenamiento } from './paginas/Entrenamiento'
import { Equipo } from './paginas/Equipo'
import { Equipos } from './paginas/Equipos'
import { Login } from './paginas/Login'
import { ModoCancha } from './paginas/ModoCancha'
import { NoEncontrada } from './paginas/NoEncontrada'
import { Registro } from './paginas/Registro'
import { ProveedorSesion } from './sesion/ProveedorSesion'
import { RequiereSesion } from './sesion/RequiereSesion'

const FUENTE_PRINCIPAL = "'Plus Jakarta Sans Variable', 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif"

// Mantine trae en inglés el nombre del botón de mostrar la contraseña.
const tema = createTheme({
  primaryColor: 'teal',
  primaryShade: { light: 7, dark: 5 },
  autoContrast: true,
  defaultRadius: 'md',
  fontFamily: FUENTE_PRINCIPAL,
  headings: {
    fontFamily: FUENTE_PRINCIPAL,
    fontWeight: '700',
  },
  colors: {
    teal: [
      '#f0fdfa',
      '#ccfbf1',
      '#99f6e4',
      '#5eead4',
      '#2dd4bf',
      '#14b8a6',
      '#0d9488',
      '#0f766e',
      '#115e59',
      '#134e4a',
    ],
    dark: [
      '#e6f0ef',
      '#c4d6d4',
      '#93a8a6',
      '#6c8280',
      '#263637',
      '#202f30',
      '#172223',
      '#0f1717',
      '#0b1212',
      '#080d0d',
    ],
  },
  components: {
    PasswordInput: PasswordInput.extend({
      defaultProps: {
        visibilityToggleButtonProps: { 'aria-label': 'Mostrar u ocultar la contraseña' },
      },
    }),
    AppShell: AppShell.extend({
      styles: {
        header: { backgroundColor: 'var(--vc-superficie)' },
        navbar: { backgroundColor: 'var(--vc-superficie)' },
      },
    }),
    Card: Card.extend({
      defaultProps: {
        radius: 'md',
        padding: 'md',
      },
      styles: {
        root: {
          backgroundColor: 'var(--vc-superficie)',
          boxShadow: 'var(--vc-sombra-tarjeta)',
        },
      },
    }),
    Button: Button.extend({
      defaultProps: {
        radius: 'md',
      },
      styles: {
        label: { fontWeight: 600 },
      },
    }),
    NavLink: NavLink.extend({
      styles: {
        root: {
          borderRadius: 'var(--mantine-radius-md)',
          fontWeight: 500,
        },
      },
    }),
    Badge: Badge.extend({
      defaultProps: {
        radius: 'sm',
      },
    }),
  },
})

const resolvedorCss: CSSVariablesResolver = () => ({
  variables: {},
  light: {
    '--mantine-color-body': '#f4f7f7',
    '--mantine-color-default-border': '#dce4e4',
    '--vc-superficie': '#ffffff',
    '--vc-sombra-tarjeta': '0 1px 2px rgba(15, 23, 23, 0.05)',
  },
  dark: {
    '--mantine-color-body': '#0f1717',
    '--mantine-color-default-border': '#263637',
    '--vc-superficie': '#172223',
    '--vc-sombra-tarjeta': 'none',
  },
})

const router = createBrowserRouter([
  {
    element: <ProveedorSesion />,
    children: [
      { path: '/login', element: <Login /> },
      {
        element: <RequiereSesion />,
        children: [
          {
            element: <Marco />,
            children: [
              { path: '/', element: <Inicio /> },
              { path: '/calendario', element: <Calendario /> },
              { path: '/ejercicios', element: <Biblioteca /> },
              { path: '/equipos', element: <Equipos /> },
              { path: '/equipos/:id', element: <Equipo /> },
              { path: '/entrenamientos/:id', element: <Entrenamiento /> },
              { path: '/entrenamientos/:id/registro', element: <Registro /> },
            ],
          },
          { path: '/ejercicios/:id', element: <Editor /> },
          { path: '/entrenamientos/:id/cancha', element: <ModoCancha /> },
          { path: '/cambiar-password', element: <CambiarPassword /> },
        ],
      },
      { path: '*', element: <NoEncontrada /> },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MantineProvider theme={tema} cssVariablesResolver={resolvedorCss} defaultColorScheme="auto">
      <RouterProvider router={router} />
    </MantineProvider>
  </StrictMode>,
)
