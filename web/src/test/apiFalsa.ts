import { afterEach, vi } from 'vitest'

import { borrarToken } from '../api/sesion'

afterEach(() => {
  vi.unstubAllGlobals()
  borrarToken()
})

export interface Pedido {
  ruta: string
  metodo: string
  cuerpo: unknown
  authorization: string | null
  contentType: string | null
}

type Resultado = Response | Error
type Respuesta = Resultado | ((pedido: Pedido) => Resultado | Promise<Resultado>)

export const NO_AUTORIZADO = problema(401, 'Unauthorized', 'Token inválido o vencido')

/** Un token falso con los claims dados; la web no verifica la firma. */
export function jwt(claims: { sub?: string; rol?: string; debeCambiarPassword?: true } = {}): string {
  const base64Url = (datos: unknown) =>
    btoa(JSON.stringify(datos)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')
  const cuerpo = { sub: '1', rol: 'COACH', ...claims }
  return `${base64Url({ alg: 'HS256' })}.${base64Url(cuerpo)}.firma`
}

export function json(cuerpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(cuerpo), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

/** Una respuesta de error con forma de ProblemDetail. */
export function problema(status: number, title: string, detail: string): Response {
  return json({ type: 'about:blank', title, status, detail }, status)
}

/** La respuesta del login, el refresh y el cambio de contraseña. */
export function sesionCon(accessToken: string): Response {
  return json({ accessToken, tipo: 'Bearer', expiraEn: 900 })
}

/**
 * Reemplaza fetch. `respuestas` va por "MÉTODO ruta"; una respuesta puede ser una
 * función (para contar llamadas o decidir según el pedido) o un Error (falla de red).
 * Devuelve la lista de pedidos recibidos.
 */
export function apiFalsa(respuestas: Record<string, Respuesta>): Pedido[] {
  const pedidos: Pedido[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (ruta: string, init: RequestInit = {}) => {
      const headers = new Headers(init.headers)
      const pedido: Pedido = {
        ruta,
        metodo: init.method ?? 'GET',
        cuerpo: typeof init.body === 'string' ? JSON.parse(init.body) : undefined,
        authorization: headers.get('Authorization'),
        contentType: headers.get('Content-Type'),
      }
      pedidos.push(pedido)
      const respuesta = respuestas[`${pedido.metodo} ${ruta}`]
      if (respuesta === undefined) {
        throw new Error(`Pedido sin respuesta falsa: ${pedido.metodo} ${ruta}`)
      }
      const resultado = typeof respuesta === 'function' ? await respuesta(pedido) : respuesta
      if (resultado instanceof Error) {
        throw resultado
      }
      // Clon: una Response de un solo uso podría pedirse más de una vez.
      return resultado.clone()
    }),
  )
  return pedidos
}
