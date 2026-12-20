import { MantineProvider } from '@mantine/core'
import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { BotonTema } from './BotonTema'

afterEach(() => {
  window.localStorage.clear()
  delete document.documentElement.dataset.mantineColorScheme
})

describe('BotonTema', () => {
  it('alterna entre modo claro y modo oscuro y persiste el esquema', () => {
    render(
      <MantineProvider defaultColorScheme="light" env="test">
        <BotonTema />
      </MantineProvider>,
    )

    const botonOscuro = screen.getByRole('button', { name: 'Switch to dark mode' })
    fireEvent.click(botonOscuro)

    expect(document.documentElement.dataset.mantineColorScheme).toBe('dark')
    expect(screen.getByRole('button', { name: 'Switch to light mode' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Switch to light mode' }))
    expect(document.documentElement.dataset.mantineColorScheme).toBe('light')
    expect(screen.getByRole('button', { name: 'Switch to dark mode' })).toBeInTheDocument()
  })
})
