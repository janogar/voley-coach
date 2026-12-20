import {
  AppShell,
  Badge,
  Button,
  Card,
  createTheme,
  type CSSVariablesResolver,
  Modal,
  NavLink,
  Paper,
  PasswordInput,
} from '@mantine/core'

export const FUENTE_PRINCIPAL =
  "'Plus Jakarta Sans Variable', 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif"

export const tema = createTheme({
  primaryColor: 'teal',
  primaryShade: { light: 7, dark: 5 },
  autoContrast: true,
  defaultRadius: 'md',
  fontFamily: FUENTE_PRINCIPAL,
  headings: {
    fontFamily: FUENTE_PRINCIPAL,
    fontWeight: '800',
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
        visibilityToggleButtonProps: { 'aria-label': 'Show or hide password' },
      },
    }),
    AppShell: AppShell.extend({
      styles: {
        header: {
          backgroundColor: 'var(--vc-superficie-vidrio)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderColor: 'var(--mantine-color-default-border)',
        },
        navbar: {
          backgroundColor: 'var(--vc-superficie)',
          borderColor: 'var(--mantine-color-default-border)',
        },
      },
    }),
    Card: Card.extend({
      defaultProps: {
        radius: 'lg',
        padding: 'md',
      },
      styles: {
        root: {
          backgroundColor: 'var(--vc-superficie)',
          boxShadow: 'var(--vc-sombra-tarjeta)',
          borderColor: 'var(--mantine-color-default-border)',
        },
      },
    }),
    Paper: Paper.extend({
      defaultProps: {
        radius: 'lg',
      },
      styles: {
        root: {
          backgroundColor: 'var(--vc-superficie)',
          borderColor: 'var(--mantine-color-default-border)',
        },
      },
    }),
    Modal: Modal.extend({
      defaultProps: {
        radius: 'lg',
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
          fontWeight: 600,
        },
      },
    }),
    Badge: Badge.extend({
      defaultProps: {
        radius: 'xl',
      },
      styles: {
        root: {
          fontWeight: 600,
          textTransform: 'none',
          letterSpacing: '0.01em',
        },
      },
    }),
  },
})

export const resolvedorCss: CSSVariablesResolver = () => ({
  variables: {},
  light: {
    '--mantine-color-body': '#eef4f4',
    '--mantine-color-default-border': '#dce4e4',
    '--vc-superficie': '#ffffff',
    '--vc-superficie-suave': '#f8fafa',
    '--vc-superficie-vidrio': 'rgba(255, 255, 255, 0.88)',
    '--vc-acento-suave': '#f0fdfa',
    '--vc-acento-borde': '#99f6e4',
    '--vc-acento-texto': '#0f766e',
    '--vc-sombra-tarjeta': '0 4px 18px rgba(15, 23, 23, 0.05), 0 1px 2px rgba(15, 23, 23, 0.04)',
    '--vc-sombra-tarjeta-hover': '0 10px 26px rgba(15, 118, 110, 0.11), 0 2px 6px rgba(15, 23, 23, 0.05)',
    '--vc-sombra-cancha': '0 10px 28px rgba(15, 23, 42, 0.12)',
    '--vc-borde-cancha': '#9eb5a4',
    '--vc-fondo-pagina':
      'radial-gradient(900px 600px at 90% 0%, rgba(20, 184, 166, 0.12), transparent 70%), radial-gradient(700px 520px at 6% 96%, rgba(37, 99, 235, 0.07), transparent 70%), linear-gradient(180deg, #eef4f4 0%, #e3eceb 100%)',
    '--vc-fondo-hero':
      'radial-gradient(900px 640px at 50% 24%, rgba(20, 184, 166, 0.18), transparent 68%), radial-gradient(560px 440px at 88% 12%, rgba(28, 126, 214, 0.12), transparent 70%), linear-gradient(135deg, #f0f7f7 0%, #e2eeed 55%, #edf4f4 100%)',
    '--vc-linea-hero': 'rgba(15, 118, 110, 0.11)',
    '--vc-reloj-fondo': '#0f1717',
    '--vc-reloj-borde': '#263637',
    '--vc-reloj-texto': '#5eead4',
    '--vc-ink-suave': '#475569',
  },
  dark: {
    '--mantine-color-body': '#0f1717',
    '--mantine-color-default-border': '#263637',
    '--vc-superficie': '#172223',
    '--vc-superficie-suave': '#0f1717',
    '--vc-superficie-vidrio': 'rgba(23, 34, 35, 0.88)',
    '--vc-acento-suave': 'rgba(20, 184, 166, 0.14)',
    '--vc-acento-borde': 'rgba(94, 234, 212, 0.34)',
    '--vc-acento-texto': '#5eead4',
    '--vc-sombra-tarjeta': '0 8px 24px rgba(0, 0, 0, 0.32)',
    '--vc-sombra-tarjeta-hover': '0 12px 32px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(45, 212, 191, 0.35)',
    '--vc-sombra-cancha': '0 14px 36px rgba(0, 0, 0, 0.48)',
    '--vc-borde-cancha': '#3b4e4c',
    '--vc-fondo-pagina':
      'radial-gradient(960px 620px at 50% 0%, rgba(20, 184, 166, 0.15), transparent 65%), radial-gradient(640px 480px at 88% 12%, rgba(28, 126, 214, 0.11), transparent 70%), linear-gradient(135deg, #091212 0%, #0c1818 55%, #081010 100%)',
    '--vc-fondo-hero':
      'radial-gradient(920px 680px at 50% 34%, rgba(20, 184, 166, 0.24), transparent 65%), radial-gradient(560px 460px at 86% 14%, rgba(28, 126, 214, 0.16), transparent 70%), linear-gradient(135deg, #091212 0%, #0c1818 55%, #081010 100%)',
    '--vc-linea-hero': 'rgba(94, 234, 212, 0.09)',
    '--vc-reloj-fondo': '#0b1212',
    '--vc-reloj-borde': '#263637',
    '--vc-reloj-texto': '#5eead4',
    '--vc-ink-suave': '#a7bdbb',
  },
})
