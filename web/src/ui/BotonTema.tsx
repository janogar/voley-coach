import { ActionIcon, useComputedColorScheme, useMantineColorScheme } from '@mantine/core'
import { Moon, Sun } from 'lucide-react'

export function BotonTema() {
  const { setColorScheme } = useMantineColorScheme()
  const esquema = useComputedColorScheme('light', { getInitialValueInEffect: false })
  const esOscuro = esquema === 'dark'
  const etiqueta = esOscuro ? 'Switch to light mode' : 'Switch to dark mode'

  return (
    <ActionIcon
      variant="default"
      size="lg"
      radius="md"
      aria-label={etiqueta}
      title={etiqueta}
      onClick={() => setColorScheme(esOscuro ? 'light' : 'dark')}
    >
      {esOscuro ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
    </ActionIcon>
  )
}
