/** Error de un pedido a la API: lo que la web muestra al usuario. */
export class ErrorApi extends Error {
  readonly status: number
  readonly titulo: string
  readonly detalle: string

  constructor(status: number, titulo: string, detalle: string) {
    super(detalle)
    this.name = 'ErrorApi'
    this.status = status
    this.titulo = titulo
    this.detalle = detalle
  }
}

export const DETALLE_GENERICO = 'Ocurrió un error inesperado. Probá de nuevo en un rato.'

export function errorDeRed(): ErrorApi {
  return new ErrorApi(0, 'Sin conexión', 'No se pudo conectar con el servidor')
}

export function errorDeTiempoAgotado(): ErrorApi {
  return new ErrorApi(0, 'Tiempo agotado', 'El servidor tardó demasiado en responder. Probá de nuevo.')
}

/** Una respuesta 2xx cuyo cuerpo no es JSON (por ejemplo, el portal de una red wifi). */
export function errorDeCuerpoInvalido(respuesta: Response): ErrorApi {
  return new ErrorApi(respuesta.status, respuesta.statusText || 'Error', DETALLE_GENERICO)
}

/** El detalle para mostrar: el del ErrorApi o el genérico. */
export function detalleDe(error: unknown): string {
  return error instanceof ErrorApi ? error.detalle : DETALLE_GENERICO
}

/**
 * Convierte una respuesta que no es 2xx en un ErrorApi, con el title y el detail
 * del ProblemDetail cuando lo trae.
 */
export async function errorDeRespuesta(respuesta: Response): Promise<ErrorApi> {
  const titulo = respuesta.statusText || 'Error'
  let cuerpo: unknown
  try {
    cuerpo = await respuesta.json()
  } catch {
    return new ErrorApi(respuesta.status, titulo, DETALLE_GENERICO)
  }
  if (typeof cuerpo !== 'object' || cuerpo === null) {
    return new ErrorApi(respuesta.status, titulo, DETALLE_GENERICO)
  }
  const problema = cuerpo as { title?: unknown; detail?: unknown }
  const tituloProblema = typeof problema.title === 'string' ? problema.title : null
  const detalleProblema = typeof problema.detail === 'string' ? problema.detail : null
  if (tituloProblema === null && detalleProblema === null) {
    return new ErrorApi(respuesta.status, titulo, DETALLE_GENERICO)
  }
  return new ErrorApi(
    respuesta.status,
    tituloProblema ?? titulo,
    detalleProblema ?? tituloProblema ?? DETALLE_GENERICO,
  )
}
