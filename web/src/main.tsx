import '@fontsource-variable/plus-jakarta-sans'
import '@mantine/core/styles.css'
import './tema.css'

import { MantineProvider } from '@mantine/core'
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
import { resolvedorCss, tema } from './tema'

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
