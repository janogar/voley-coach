// Al salir del armado el guardado y la lista del calendario salen casi a la vez, y la lista
// llegaba con el dato anterior. Los guardados se registran aquí y las cargas esperan a que terminen.
const pendientes = new Set<Promise<void>>()

/** Registra un guardado en curso; se saca solo al terminar, bien o mal. */
export function registrarGuardado(guardado: Promise<unknown>): void {
  // La promesa registrada incluye el borrado: al resolverse ya no está en el Set.
  const terminado: Promise<void> = guardado
    .then(
      () => undefined,
      () => undefined,
    )
    .then(() => {
      pendientes.delete(terminado)
    })
  pendientes.add(terminado)
}

/** Llama a `hacer` en el momento si no hay guardados pendientes; si no, cuando terminen todos. */
export function trasGuardar<T>(hacer: () => Promise<T>): Promise<T> {
  if (pendientes.size === 0) return hacer()
  // Al terminar uno puede haberse encolado otro, por eso se vuelve a comprobar.
  return Promise.allSettled([...pendientes]).then(() => trasGuardar(hacer))
}
