import '@mantine/core/styles.css'

import { MantineProvider } from '@mantine/core'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'

import { Inicio } from './Inicio'
import { CambiarPassword } from './paginas/CambiarPassword'
import { Login } from './paginas/Login'
import { NoEncontrada } from './paginas/NoEncontrada'
import { ProveedorSesion } from './sesion/ProveedorSesion'
import { RequiereSesion } from './sesion/RequiereSesion'

const router = createBrowserRouter([
  {
    element: <ProveedorSesion />,
    children: [
      { path: '/login', element: <Login /> },
      {
        element: <RequiereSesion />,
        children: [
          { path: '/', element: <Inicio /> },
          { path: '/cambiar-password', element: <CambiarPassword /> },
        ],
      },
      { path: '*', element: <NoEncontrada /> },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MantineProvider defaultColorScheme="auto">
      <RouterProvider router={router} />
    </MantineProvider>
  </StrictMode>,
)
