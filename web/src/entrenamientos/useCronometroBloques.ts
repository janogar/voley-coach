import { useCallback, useEffect, useState } from 'react'

export interface VistaCronometro {
  texto: string
  excedido: boolean
  cuentaRegresiva: boolean
}

interface EstadoCronometro {
  bloqueActualId: number
  transcurridosMs: Record<number, number>
  corriendo: boolean
  inicioTramoMs: number | null
  ahoraMs: number | null
}

export function formatearMinutosSegundos(totalSegundos: number): string {
  const seg = Math.max(0, Math.floor(totalSegundos))
  const minutos = Math.floor(seg / 60)
  const segundos = seg % 60
  return `${String(minutos).padStart(2, '0')}:${String(segundos).padStart(2, '0')}`
}

export function calcularVistaCronometro(
  transcurridoMs: number,
  duracionMinutos: number | null,
): VistaCronometro {
  const transcurridoSeg = Math.max(0, Math.floor(transcurridoMs / 1000))
  if (duracionMinutos === null || duracionMinutos <= 0) {
    return {
      texto: formatearMinutosSegundos(transcurridoSeg),
      excedido: false,
      cuentaRegresiva: false,
    }
  }
  const objetivoSeg = duracionMinutos * 60
  if (transcurridoSeg <= objetivoSeg) {
    return {
      texto: formatearMinutosSegundos(objetivoSeg - transcurridoSeg),
      excedido: false,
      cuentaRegresiva: true,
    }
  }
  return {
    texto: `+${formatearMinutosSegundos(transcurridoSeg - objetivoSeg)}`,
    excedido: true,
    cuentaRegresiva: true,
  }
}

function pausarEstado(prev: EstadoCronometro, ahora: number): EstadoCronometro {
  if (!prev.corriendo || prev.inicioTramoMs === null) return prev
  const delta = Math.max(0, ahora - prev.inicioTramoMs)
  return {
    ...prev,
    transcurridosMs: {
      ...prev.transcurridosMs,
      [prev.bloqueActualId]: (prev.transcurridosMs[prev.bloqueActualId] ?? 0) + delta,
    },
    corriendo: false,
    inicioTramoMs: null,
    ahoraMs: null,
  }
}

/** Controla el cronómetro independiente de cada bloque; al cambiar de bloque pausa el anterior. */
export function useCronometroBloques(bloqueId: number, duracionMinutos: number | null) {
  const [estado, setEstado] = useState<EstadoCronometro>(() => ({
    bloqueActualId: bloqueId,
    transcurridosMs: {},
    corriendo: false,
    inicioTramoMs: null,
    ahoraMs: null,
  }))

  if (bloqueId !== estado.bloqueActualId) {
    const delta =
      estado.corriendo && estado.inicioTramoMs !== null && estado.ahoraMs !== null
        ? Math.max(0, estado.ahoraMs - estado.inicioTramoMs)
        : 0
    const transcurridosMs =
      delta > 0
        ? {
            ...estado.transcurridosMs,
            [estado.bloqueActualId]: (estado.transcurridosMs[estado.bloqueActualId] ?? 0) + delta,
          }
        : estado.transcurridosMs
    setEstado({
      bloqueActualId: bloqueId,
      transcurridosMs,
      corriendo: false,
      inicioTramoMs: null,
      ahoraMs: null,
    })
  }

  const esMismoBloque = bloqueId === estado.bloqueActualId
  const baseMs = estado.transcurridosMs[bloqueId] ?? 0
  const deltaActualMs =
    esMismoBloque && estado.corriendo && estado.inicioTramoMs !== null && estado.ahoraMs !== null
      ? Math.max(0, estado.ahoraMs - estado.inicioTramoMs)
      : 0
  const transcurridoMs = baseMs + deltaActualMs
  const corriendo = esMismoBloque && estado.corriendo
  const vista = calcularVistaCronometro(transcurridoMs, duracionMinutos)

  useEffect(() => {
    if (!corriendo) return
    const id = window.setInterval(() => {
      const ahora = Date.now()
      setEstado((prev) => {
        if (!prev.corriendo || prev.inicioTramoMs === null) return prev
        const base = prev.transcurridosMs[prev.bloqueActualId] ?? 0
        const previo = prev.ahoraMs ?? prev.inicioTramoMs
        const segPrevio = Math.floor((base + Math.max(0, previo - prev.inicioTramoMs)) / 1000)
        const segNuevo = Math.floor((base + Math.max(0, ahora - prev.inicioTramoMs)) / 1000)
        if (segNuevo === segPrevio) return prev
        return { ...prev, ahoraMs: ahora }
      })
    }, 200)
    return () => window.clearInterval(id)
  }, [corriendo])

  const iniciar = useCallback(() => {
    setEstado((prev) => {
      if (prev.corriendo) return prev
      const ahora = Date.now()
      return { ...prev, corriendo: true, inicioTramoMs: ahora, ahoraMs: ahora }
    })
  }, [])

  const pausar = useCallback(() => {
    setEstado((prev) => pausarEstado(prev, Date.now()))
  }, [])

  const alternar = useCallback(() => {
    setEstado((prev) => {
      const ahora = Date.now()
      if (prev.corriendo) return pausarEstado(prev, ahora)
      return { ...prev, corriendo: true, inicioTramoMs: ahora, ahoraMs: ahora }
    })
  }, [])

  const reiniciar = useCallback(() => {
    setEstado((prev) => ({
      ...prev,
      transcurridosMs: {
        ...prev.transcurridosMs,
        [prev.bloqueActualId]: 0,
      },
      corriendo: false,
      inicioTramoMs: null,
      ahoraMs: null,
    }))
  }, [])

  return {
    ...vista,
    corriendo,
    transcurridoMs,
    iniciar,
    pausar,
    alternar,
    reiniciar,
  }
}
