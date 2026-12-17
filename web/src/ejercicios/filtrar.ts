import type { EjercicioResumen, Nivel, Objetivo } from './tipos'

export interface Filtros {
  texto: string
  objetivo: Objetivo | ''
  nivel: Nivel | ''
  hastaJugadoras: number | ''
  materiales: string[]
}

export const SIN_FILTROS: Filtros = {
  texto: '',
  objetivo: '',
  nivel: '',
  hastaJugadoras: '',
  materiales: [],
}

function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

export function filtrar(ejercicios: EjercicioResumen[], filtros: Filtros): EjercicioResumen[] {
  const buscado = normalizar(filtros.texto.trim())
  return ejercicios.filter((e) => {
    if (buscado !== '') {
      const campos = [e.nombre, e.descripcion ?? '', ...e.etiquetas]
      if (!campos.some((c) => normalizar(c).includes(buscado))) return false
    }
    if (filtros.objetivo !== '' && e.objetivo !== filtros.objetivo) return false
    if (filtros.nivel !== '' && e.nivel !== filtros.nivel) return false
    if (filtros.hastaJugadoras !== '' && e.cantidadJugadoras > filtros.hastaJugadoras) return false
    return filtros.materiales.every((m) => e.materiales.includes(m))
  })
}
