import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import {
  avanzarTiempoAnimacion,
  calcularFotograma,
  duracionTotalAnimacion,
  tiempoDePaso,
  type VelocidadReproduccion,
} from '../editor/animacion'
import type { Dibujo } from '../editor/modelo'

/** Controla la reproducción por pasos de un dibujo, conservando repetir y velocidad al cambiar de dibujo. */
export function useReproduccion(dibujo: Dibujo) {
  const [dibujoPrevio, setDibujoPrevio] = useState(dibujo)
  const [tiempoMs, setTiempoMs] = useState(0)
  const [reproduciendo, setReproduciendo] = useState(false)
  const [repetir, setRepetir] = useState(false)
  const [velocidad, setVelocidad] = useState<VelocidadReproduccion>(1)

  const repetirRef = useRef(false)
  const velocidadRef = useRef<VelocidadReproduccion>(1)

  if (dibujo !== dibujoPrevio) {
    setDibujoPrevio(dibujo)
    setTiempoMs(0)
    setReproduciendo(false)
  }

  const tiempoEfectivo = dibujo === dibujoPrevio ? tiempoMs : 0
  const duracionTotal = useMemo(() => duracionTotalAnimacion(dibujo), [dibujo])
  const cantidadPasos = dibujo.pasos.length
  const fotograma = useMemo(() => calcularFotograma(dibujo, tiempoEfectivo), [dibujo, tiempoEfectivo])

  useEffect(() => {
    if (!reproduciendo || dibujo.pasos.length < 2) return
    let rafId = 0
    let ultimoMs: number | null = null
    // Un tiempo local: el estado solo se lee al arrancar y la reproducción sigue desde ahí.
    let actualMs = tiempoMs >= duracionTotal ? 0 : tiempoMs

    const tick = (ahoraMs: number) => {
      const deltaRealMs = ultimoMs === null ? 0 : Math.max(0, ahoraMs - ultimoMs)
      ultimoMs = ahoraMs
      const avance = avanzarTiempoAnimacion(
        actualMs,
        deltaRealMs,
        velocidadRef.current,
        duracionTotal,
        repetirRef.current,
      )
      actualMs = avance.tiempoMs
      setTiempoMs(avance.tiempoMs)
      if (avance.terminado) {
        setReproduciendo(false)
        return
      }
      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
    // Se reanuda con el tiempo del momento en que se aprieta "Reproducir", no en cada fotograma.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reproduciendo, duracionTotal, dibujo])

  const alternar = useCallback(() => {
    if (dibujo.pasos.length < 2) return
    if (reproduciendo) {
      setReproduciendo(false)
      return
    }
    if (tiempoMs >= duracionTotal) setTiempoMs(0)
    setReproduciendo(true)
  }, [dibujo.pasos.length, reproduciendo, tiempoMs, duracionTotal])

  const pasoAnterior = useCallback(() => {
    if (dibujo.pasos.length < 2) return
    setReproduciendo(false)
    setTiempoMs((actual) => {
      const indice = calcularFotograma(dibujo, actual).pasoIndice
      return tiempoDePaso(dibujo, Math.max(0, indice - 1))
    })
  }, [dibujo])

  const pasoSiguiente = useCallback(() => {
    if (dibujo.pasos.length < 2) return
    setReproduciendo(false)
    setTiempoMs((actual) => {
      const indice = calcularFotograma(dibujo, actual).pasoIndice
      return tiempoDePaso(dibujo, Math.min(dibujo.pasos.length - 1, indice + 1))
    })
  }, [dibujo])

  const alternarRepetir = useCallback(() => {
    const siguiente = !repetirRef.current
    repetirRef.current = siguiente
    setRepetir(siguiente)
  }, [])

  const cambiarVelocidad = useCallback((nueva: VelocidadReproduccion) => {
    velocidadRef.current = nueva
    setVelocidad(nueva)
  }, [])

  const reiniciar = useCallback(() => {
    setReproduciendo(false)
    setTiempoMs(0)
  }, [])

  return {
    fotograma,
    cantidadPasos,
    reproduciendo,
    repetir,
    velocidad,
    alternar,
    pasoAnterior,
    pasoSiguiente,
    alternarRepetir,
    cambiarVelocidad,
    reiniciar,
  }
}
