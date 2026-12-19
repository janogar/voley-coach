// Las fechas son texto AAAA-MM-DD en hora local. No se pasa por toISOString ni por
// new Date('AAAA-MM-DD'): ambos van por UTC y pueden correr el día.

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const DIAS_CORTOS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']
const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
]

/** Los encabezados de las columnas de una semana, de lunes a domingo. */
export const ENCABEZADOS_SEMANA = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom']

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

/** 'lunes 16 de marzo de 2026' */
export function fechaLarga(fecha: string): string {
  const f = aFecha(fecha)
  return `${DIAS[f.getDay()]} ${f.getDate()} de ${MESES[f.getMonth()]} de ${f.getFullYear()}`
}

/** 'Marzo de 2026' */
export function tituloMes(fecha: string): string {
  const f = aFecha(fecha)
  const mes = MESES[f.getMonth()]
  return `${mes[0].toUpperCase()}${mes.slice(1)} de ${f.getFullYear()}`
}

/** '16 al 22 de marzo de 2026', repitiendo el mes o el año solo cuando cambian. */
export function tituloSemana(fecha: string): string {
  const dias = diasDeLaSemana(fecha)
  const desde = aFecha(dias[0])
  const hasta = aFecha(dias[6])
  const finales = `${hasta.getDate()} de ${MESES[hasta.getMonth()]} de ${hasta.getFullYear()}`
  if (desde.getFullYear() !== hasta.getFullYear()) {
    return `${desde.getDate()} de ${MESES[desde.getMonth()]} de ${desde.getFullYear()} al ${finales}`
  }
  if (desde.getMonth() !== hasta.getMonth()) {
    return `${desde.getDate()} de ${MESES[desde.getMonth()]} al ${finales}`
  }
  return `${desde.getDate()} al ${finales}`
}
