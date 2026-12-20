// Las fechas son texto AAAA-MM-DD en hora local. No se pasa por toISOString ni por
// new Date('AAAA-MM-DD'): ambos van por UTC y pueden correr el día.

const DIAS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const DIAS_CORTOS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MESES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

/** Column headers for a week, Monday through Sunday. */
export const ENCABEZADOS_SEMANA = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

// Al mediodía y con setFullYear: un cambio de horario no corre el día y los años menores a 100 no se tocan.
function aFecha(texto: string): Date {
  const [anio, mes, dia] = texto.split('-').map(Number)
  const fecha = new Date(2000, 0, 1, 12)
  fecha.setFullYear(anio, mes - 1, dia)
  return fecha
}

function aTexto(fecha: Date): string {
  const anio = String(fecha.getFullYear()).padStart(4, '0')
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')
  return `${anio}-${mes}-${dia}`
}

export function hoy(): string {
  return aTexto(new Date())
}

export function sumarDias(fecha: string, dias: number): string {
  const f = aFecha(fecha)
  f.setDate(f.getDate() + dias)
  return aTexto(f)
}

/** El día 1 del mes de la fecha, corrido `meses` meses. */
export function primerDiaDelMes(fecha: string, meses = 0): string {
  const f = aFecha(fecha)
  f.setFullYear(f.getFullYear(), f.getMonth() + meses, 1)
  return aTexto(f)
}

/** Los 7 días de la semana de la fecha, de lunes a domingo. */
export function diasDeLaSemana(fecha: string): string[] {
  const lunes = sumarDias(fecha, -((aFecha(fecha).getDay() + 6) % 7))
  return Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i))
}

/** Las semanas completas, de lunes a domingo, que cubren el mes de la fecha. */
export function diasDelMes(fecha: string): string[] {
  const primero = primerDiaDelMes(fecha)
  const ultimo = sumarDias(primerDiaDelMes(fecha, 1), -1)
  const dias: string[] = []
  let lunes = diasDeLaSemana(primero)[0]
  while (lunes <= ultimo) {
    dias.push(...diasDeLaSemana(lunes))
    lunes = sumarDias(lunes, 7)
  }
  return dias
}

export function mismoMes(a: string, b: string): boolean {
  return a.slice(0, 7) === b.slice(0, 7)
}

/** El número del día del mes, sin cero a la izquierda. */
export function numeroDeDia(fecha: string): number {
  return aFecha(fecha).getDate()
}

/** 'lun', 'mar', … */
export function diaCorto(fecha: string): string {
  return DIAS_CORTOS[aFecha(fecha).getDay()]
}

/** 'Monday, March 16, 2026' */
export function fechaLarga(fecha: string): string {
  const f = aFecha(fecha)
  return `${DIAS[f.getDay()]}, ${MESES[f.getMonth()]} ${f.getDate()}, ${f.getFullYear()}`
}

/** 'March 2026' */
export function tituloMes(fecha: string): string {
  const f = aFecha(fecha)
  const mes = MESES[f.getMonth()]
  return `${mes} ${f.getFullYear()}`
}

/** 'March 16–22, 2026', repeating month or year only when they change. */
export function tituloSemana(fecha: string): string {
  const dias = diasDeLaSemana(fecha)
  const desde = aFecha(dias[0])
  const hasta = aFecha(dias[6])
  if (desde.getFullYear() !== hasta.getFullYear()) {
    return `${MESES[desde.getMonth()]} ${desde.getDate()}, ${desde.getFullYear()} – ${MESES[hasta.getMonth()]} ${hasta.getDate()}, ${hasta.getFullYear()}`
  }
  if (desde.getMonth() !== hasta.getMonth()) {
    return `${MESES[desde.getMonth()]} ${desde.getDate()} – ${MESES[hasta.getMonth()]} ${hasta.getDate()}, ${hasta.getFullYear()}`
  }
  return `${MESES[desde.getMonth()]} ${desde.getDate()}–${hasta.getDate()}, ${hasta.getFullYear()}`
}
