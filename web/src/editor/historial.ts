export const MAX_HISTORIAL = 50

export interface Historial<T> {
  pasado: T[]
  presente: T
  futuro: T[]
}

export function crearHistorial<T>(inicial: T): Historial<T> {
  return {
    pasado: [],
    presente: inicial,
    futuro: [],
  }
}

export function registrarCambio<T>(
  historial: Historial<T>,
  nuevo: T,
  limite = MAX_HISTORIAL,
): Historial<T> {
  if (Object.is(nuevo, historial.presente)) {
    return historial
  }
  const limiteSeguro = Math.max(0, Math.trunc(limite))
  const pasado =
    limiteSeguro === 0
      ? []
      : [...historial.pasado, historial.presente].slice(-limiteSeguro)
  return {
    pasado,
    presente: nuevo,
    futuro: [],
  }
}

export function puedeDeshacer<T>(historial: Historial<T>): boolean {
  return historial.pasado.length > 0
}

export function puedeRehacer<T>(historial: Historial<T>): boolean {
  return historial.futuro.length > 0
}

export function deshacer<T>(historial: Historial<T>): Historial<T> {
  if (!puedeDeshacer(historial)) {
    return historial
  }
  const anterior = historial.pasado[historial.pasado.length - 1]
  return {
    pasado: historial.pasado.slice(0, -1),
    presente: anterior,
    futuro: [historial.presente, ...historial.futuro],
  }
}

export function rehacer<T>(historial: Historial<T>): Historial<T> {
  if (!puedeRehacer(historial)) {
    return historial
  }
  const [siguiente, ...restoFuturo] = historial.futuro
  return {
    pasado: [...historial.pasado, historial.presente],
    presente: siguiente,
    futuro: restoFuturo,
  }
}
