import { useEffect, useState } from 'react'

/**
 * true cuando el service worker está activo en este dispositivo. Recién ahí la app puede abrir sin red:
 * para activarse antes tuvo que guardar todos sus archivos. Si el navegador no tiene service workers o el
 * registro falla, queda en false, porque `ready` nunca se resuelve.
 */
export function useAppGuardada(): boolean {
  const [guardada, setGuardada] = useState(false)

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    let vigente = true
    navigator.serviceWorker.ready.then(
      () => {
        if (vigente) setGuardada(true)
      },
      () => {},
    )
    return () => {
      vigente = false
    }
  }, [])

  return guardada
}
