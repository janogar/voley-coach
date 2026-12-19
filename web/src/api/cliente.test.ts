import { describe, expect, it, vi } from 'vitest'

import { apiFalsa, json, NO_AUTORIZADO, problema, sesionCon } from '../test/apiFalsa'
import { cerrarSesion, pedir, renovar, TIMEOUT_PEDIDO_MS } from './cliente'
import { DETALLE_GENERICO, ErrorApi, errorDeTiempoAgotado } from './errores'
import { alTerminarSesion, borrarToken, guardarToken, obtenerToken } from './sesion'

const esperar = (ms: number) => new Promise<void>((resolver) => setTimeout(resolver, ms))

/** Reemplaza fetch por uno que no responde hasta que se aborta su señal. */
function fetchQueSeCuelga(): AbortSignal[] {
  const senales: AbortSignal[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn((_ruta: string, init: RequestInit = {}) => {
      const senal = init.signal
      if (senal) senales.push(senal)
      return new Promise<Response>((_resolver, rechazar) => {
        senal?.addEventListener('abort', () => rechazar(new DOMException('Abortado', 'AbortError')))
      })
    }),
  )
  return senales
}

/** /api/yo responde 200 solo con el token dado; si no, 401. */
function yoQueAcepta(tokenValido: string) {
  return (pedido: { authorization: string | null }) =>
    pedido.authorization === `Bearer ${tokenValido}` ? json({ nombre: 'Ana' }) : NO_AUTORIZADO.clone()
}

async function errorDe(promesa: Promise<unknown>): Promise<ErrorApi> {
  try {
    await promesa
  } catch (error) {
    expect(error).toBeInstanceOf(ErrorApi)
    return error as ErrorApi
  }
  throw new Error('El pedido no falló')
}

describe('cliente de la API', () => {
  it('manda el access token como Bearer', async () => {
    const pedidos = apiFalsa({ 'GET /api/yo': yoQueAcepta('token-1') })
    guardarToken('token-1')

    const yo = await pedir('/api/yo')

    expect(yo).toEqual({ nombre: 'Ana' })
    expect(pedidos[0].authorization).toBe('Bearer token-1')
  })

  it('manda el cuerpo como JSON, con Content-Type solo si hay cuerpo', async () => {
    const pedidos = apiFalsa({
      'POST /api/cosa': json({}),
      'GET /api/otra': json({}),
    })

    await pedir('/api/cosa', { metodo: 'POST', cuerpo: { a: 1 } })
    await pedir('/api/otra')

    expect(pedidos[0].cuerpo).toEqual({ a: 1 })
    expect(pedidos[0].contentType).toBe('application/json')
    expect(pedidos[1].contentType).toBeNull()
  })

  it('manda un PUT con cuerpo y un DELETE que responde 204', async () => {
    const pedidos = apiFalsa({
      'PUT /api/cosa/1': json({ ok: true }),
      'DELETE /api/cosa/1': new Response(null, { status: 204 }),
    })

    const editada = await pedir('/api/cosa/1', { metodo: 'PUT', cuerpo: { a: 2 } })
    const borrada = await pedir('/api/cosa/1', { metodo: 'DELETE' })

    expect(editada).toEqual({ ok: true })
    expect(borrada).toBeUndefined()
    expect(pedidos.map((p) => p.metodo)).toEqual(['PUT', 'DELETE'])
    expect(pedidos[0].cuerpo).toEqual({ a: 2 })
    expect(pedidos[1].cuerpo).toBeUndefined()
  })

  it('ante un 401 renueva el token y repite el pedido con el nuevo', async () => {
    const pedidos = apiFalsa({
      'GET /api/yo': yoQueAcepta('token-nuevo'),
      'POST /api/auth/refresh': sesionCon('token-nuevo'),
    })
    guardarToken('token-vencido')

    const yo = await pedir('/api/yo')

    expect(yo).toEqual({ nombre: 'Ana' })
    expect(pedidos.map((p) => `${p.metodo} ${p.ruta} ${p.authorization}`)).toEqual([
      'GET /api/yo Bearer token-vencido',
      'POST /api/auth/refresh null',
      'GET /api/yo Bearer token-nuevo',
    ])
    expect(obtenerToken()).toBe('token-nuevo')
  })

  it('varios 401 simultáneos hacen una sola renovación y todos se resuelven', async () => {
    const pedidos = apiFalsa({
      'GET /api/yo': yoQueAcepta('token-nuevo'),
      'POST /api/auth/refresh': async () => {
        await esperar(20)
        return sesionCon('token-nuevo')
      },
    })
    guardarToken('token-vencido')

    const yos = await Promise.all([pedir('/api/yo'), pedir('/api/yo'), pedir('/api/yo')])

    expect(yos).toHaveLength(3)
    expect(yos.every((yo) => (yo as { nombre: string }).nombre === 'Ana')).toBe(true)
    expect(pedidos.filter((p) => p.ruta === '/api/auth/refresh')).toHaveLength(1)
  })

  it('un 401 que llega cuando otro pedido ya renovó no renueva otra vez', async () => {
    const pedidos = apiFalsa({
      'GET /api/yo': (pedido) => {
        if (pedido.authorization === 'Bearer token-viejo') {
          // Mientras este pedido volaba, otro renovó el token.
          guardarToken('token-nuevo')
          return NO_AUTORIZADO.clone()
        }
        return json({ nombre: 'Ana' })
      },
    })
    guardarToken('token-viejo')

    const yo = await pedir('/api/yo')

    expect(yo).toEqual({ nombre: 'Ana' })
    expect(pedidos.filter((p) => p.ruta === '/api/auth/refresh')).toHaveLength(0)
    expect(pedidos[1].authorization).toBe('Bearer token-nuevo')
  })

  it('si la renovación da 401, borra el token y avisa una vez', async () => {
    apiFalsa({
      'GET /api/yo': yoQueAcepta('token-nuevo'),
      'POST /api/auth/refresh': problema(401, 'Unauthorized', 'Sesión inválida'),
    })
    guardarToken('token-vencido')
    const aviso = vi.fn()
    const quitar = alTerminarSesion(aviso)

    const error = await errorDe(pedir('/api/yo'))
    quitar()

    expect(error.status).toBe(401)
    expect(obtenerToken()).toBeNull()
    expect(aviso).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['un error de red', new TypeError('sin red'), 0],
    ['un 503', problema(503, 'Service Unavailable', 'Servidor caído'), 503],
  ])('si la renovación falla por %s, no termina la sesión y conserva el token', async (_, refresh, status) => {
    apiFalsa({
      'GET /api/yo': yoQueAcepta('token-nuevo'),
      'POST /api/auth/refresh': refresh,
    })
    guardarToken('token-vencido')
    const aviso = vi.fn()
    const quitar = alTerminarSesion(aviso)

    const error = await errorDe(pedir('/api/yo'))
    quitar()

    expect(error.status).toBe(status)
    expect(obtenerToken()).toBe('token-vencido')
    expect(aviso).not.toHaveBeenCalled()
  })

  it('un 401 del pedido repetido se lanza sin otra renovación ni fin de sesión', async () => {
    let renovaciones = 0
    apiFalsa({
      'GET /api/yo': () => NO_AUTORIZADO.clone(),
      'POST /api/auth/refresh': () => {
        renovaciones++
        return sesionCon('token-nuevo')
      },
    })
    guardarToken('token-vencido')
    const aviso = vi.fn()
    const quitar = alTerminarSesion(aviso)

    const error = await errorDe(pedir('/api/yo'))
    quitar()

    expect(error.status).toBe(401)
    expect(renovaciones).toBe(1)
    expect(aviso).not.toHaveBeenCalled()
    expect(obtenerToken()).toBe('token-nuevo')
  })

  it('si la sesión se cerró mientras el pedido volaba, lanza el 401 original sin renovar ni repetir', async () => {
    const pedidos = apiFalsa({
      'GET /api/yo': () => {
        // Un logout borra el token mientras llega el 401.
        borrarToken()
        return problema(401, 'Unauthorized', 'Token vencido')
      },
    })
    guardarToken('token-viejo')

    const error = await errorDe(pedir('/api/yo'))

    expect(error.status).toBe(401)
    expect(error.detalle).toBe('Token vencido')
    expect(pedidos).toHaveLength(1)
  })

  it('el 401 del login no renueva y muestra su detalle', async () => {
    const pedidos = apiFalsa({
      'POST /api/auth/login': problema(401, 'Unauthorized', 'Email o contraseña incorrectos'),
    })
    guardarToken('token-1')

    const error = await errorDe(
      pedir('/api/auth/login', { metodo: 'POST', cuerpo: { email: 'a@b.c', password: 'x' } }),
    )

    expect(error.detalle).toBe('Email o contraseña incorrectos')
    expect(pedidos).toHaveLength(1)
    expect(obtenerToken()).toBe('token-1')
  })

  it('/api/auth/logout no lleva Authorization aunque haya token', async () => {
    const pedidos = apiFalsa({ 'POST /api/auth/logout': new Response(null, { status: 204 }) })
    guardarToken('token-1')

    const resultado = await pedir('/api/auth/logout', { metodo: 'POST' })

    expect(resultado).toBeUndefined()
    expect(pedidos[0].authorization).toBeNull()
  })

  it('cerrarSesion espera una renovación en curso antes del logout', async () => {
    let terminarRefresh: () => void = () => {}
    const pedidos = apiFalsa({
      'GET /api/yo': yoQueAcepta('token-nuevo'),
      'POST /api/auth/refresh': () =>
        new Promise<Response>((resolver) => {
          terminarRefresh = () => resolver(sesionCon('token-nuevo'))
        }),
      'POST /api/auth/logout': new Response(null, { status: 204 }),
    })
    guardarToken('token-vencido')
    const yo = pedir('/api/yo')
    await vi.waitFor(() => expect(pedidos.some((p) => p.ruta === '/api/auth/refresh')).toBe(true))

    const cierre = cerrarSesion()
    await esperar(20)
    expect(pedidos.some((p) => p.ruta === '/api/auth/logout')).toBe(false)

    terminarRefresh()
    await cierre
    await yo.catch(() => {})

    const rutas = pedidos.map((p) => p.ruta)
    expect(rutas.indexOf('/api/auth/logout')).toBeGreaterThan(rutas.indexOf('/api/auth/refresh'))
    expect(obtenerToken()).toBeNull()
  })

  it('un ProblemDetail se lanza con su título y su detalle', async () => {
    apiFalsa({ 'GET /api/yo': problema(403, 'Forbidden', 'No podés hacer esto') })
    guardarToken('token-1')

    const error = await errorDe(pedir('/api/yo'))

    expect(error.status).toBe(403)
    expect(error.titulo).toBe('Forbidden')
    expect(error.detalle).toBe('No podés hacer esto')
  })

  it('un cuerpo que no es JSON, aunque sea 2xx, da el detalle genérico', async () => {
    apiFalsa({ 'GET /api/yo': new Response('<html>Portal wifi</html>', { status: 200 }) })
    guardarToken('token-1')

    const error = await errorDe(pedir('/api/yo'))

    expect(error.detalle).toBe(DETALLE_GENERICO)
  })

  it('un fallo de red se lanza con status 0', async () => {
    apiFalsa({ 'GET /api/yo': new TypeError('sin red') })
    guardarToken('token-1')

    const error = await errorDe(pedir('/api/yo'))

    expect(error.status).toBe(0)
  })

  it('pedir corta al vencer el tiempo límite y no deja timers pendientes', async () => {
    vi.useFakeTimers()
    try {
      const senales = fetchQueSeCuelga()
      guardarToken('token-1')

      const promesaError = errorDe(pedir('/api/yo'))
      await vi.advanceTimersByTimeAsync(TIMEOUT_PEDIDO_MS)
      const error = await promesaError

      expect(senales).toHaveLength(1)
      expect(senales[0].aborted).toBe(true)
      expect(error.status).toBe(0)
      expect(error.detalle).toBe(errorDeTiempoAgotado().detalle)
      expect(vi.getTimerCount()).toBe(0)
    } finally {
      vi.useRealTimers()
    }
  })

  it('renovar corta al vencer el tiempo límite sin cerrar la sesión y limpia refreshEnCurso', async () => {
    vi.useFakeTimers()
    const aviso = vi.fn()
    const quitar = alTerminarSesion(aviso)
    try {
      fetchQueSeCuelga()
      guardarToken('token-vencido')

      const promesaError = errorDe(renovar())
      await vi.advanceTimersByTimeAsync(TIMEOUT_PEDIDO_MS)
      const error = await promesaError

      expect(error.status).toBe(0)
      expect(error.detalle).toBe(errorDeTiempoAgotado().detalle)
      expect(obtenerToken()).toBe('token-vencido')
      expect(aviso).not.toHaveBeenCalled()
      expect(vi.getTimerCount()).toBe(0)

      // refreshEnCurso quedó limpio: un intento posterior vuelve a ejecutarse.
      const pedidos = apiFalsa({ 'POST /api/auth/refresh': sesionCon('token-nuevo') })
      await renovar()
      expect(pedidos).toHaveLength(1)
      expect(obtenerToken()).toBe('token-nuevo')
    } finally {
      quitar()
      vi.useRealTimers()
    }
  })

  it('cerrarSesion corta al vencer el tiempo límite en logout y deja el token borrado', async () => {
    vi.useFakeTimers()
    try {
      const senales = fetchQueSeCuelga()
      guardarToken('token-1')

      const promesaError = errorDe(cerrarSesion())
      await vi.advanceTimersByTimeAsync(TIMEOUT_PEDIDO_MS)
      const error = await promesaError

      expect(senales).toHaveLength(1)
      expect(senales[0].aborted).toBe(true)
      expect(error.status).toBe(0)
      expect(error.detalle).toBe(errorDeTiempoAgotado().detalle)
      expect(obtenerToken()).toBeNull()
      expect(vi.getTimerCount()).toBe(0)
    } finally {
      vi.useRealTimers()
    }
  })

  it.each([
    ['responde 200', json({ nombre: 'Ana' })],
    ['falla por red', new TypeError('sin red')],
  ])('limpia el timer cuando pedir %s antes del tiempo límite', async (_, respuesta) => {
    vi.useFakeTimers()
    try {
      apiFalsa({ 'GET /api/yo': respuesta })
      guardarToken('token-1')

      await pedir('/api/yo').catch(() => {})

      expect(vi.getTimerCount()).toBe(0)
    } finally {
      vi.useRealTimers()
    }
  })
})
