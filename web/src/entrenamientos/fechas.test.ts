import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  diaCorto,
  diasDeLaSemana,
  diasDelMes,
  ENCABEZADOS_SEMANA,
  fechaLarga,
  hoy,
  mismoMes,
  numeroDeDia,
  primerDiaDelMes,
  sumarDias,
  tituloMes,
  tituloSemana,
} from './fechas'

describe('sumarDias', () => {
  it('suma y resta días dentro del mes', () => {
    expect(sumarDias('2026-03-18', 3)).toBe('2026-03-21')
    expect(sumarDias('2026-03-18', -7)).toBe('2026-03-11')
    expect(sumarDias('2026-03-18', 0)).toBe('2026-03-18')
  })

  it('cruza el mes y el año', () => {
    expect(sumarDias('2026-03-31', 1)).toBe('2026-04-01')
    expect(sumarDias('2026-03-01', -1)).toBe('2026-02-28')
    expect(sumarDias('2025-12-31', 1)).toBe('2026-01-01')
    expect(sumarDias('2026-01-01', -1)).toBe('2025-12-31')
  })

  it('respeta los febreros bisiestos', () => {
    expect(sumarDias('2028-02-28', 1)).toBe('2028-02-29')
    expect(sumarDias('2028-02-29', 1)).toBe('2028-03-01')
    expect(sumarDias('2026-02-28', 1)).toBe('2026-03-01')
  })
})

describe('primerDiaDelMes', () => {
  it('devuelve el día 1 del mes de la fecha', () => {
    expect(primerDiaDelMes('2026-03-18')).toBe('2026-03-01')
    expect(primerDiaDelMes('2026-03-01')).toBe('2026-03-01')
    expect(primerDiaDelMes('2026-03-31')).toBe('2026-03-01')
  })

  it('corre meses hacia adelante y hacia atrás, también entre años', () => {
    expect(primerDiaDelMes('2026-03-31', 1)).toBe('2026-04-01')
    expect(primerDiaDelMes('2026-03-31', -1)).toBe('2026-02-01')
    expect(primerDiaDelMes('2026-12-15', 1)).toBe('2027-01-01')
    expect(primerDiaDelMes('2026-01-15', -1)).toBe('2025-12-01')
    expect(primerDiaDelMes('2026-01-31', 13)).toBe('2027-02-01')
  })
})

describe('diasDeLaSemana', () => {
  it('va de lunes a domingo desde un día cualquiera', () => {
    const semana = ['2026-03-16', '2026-03-17', '2026-03-18', '2026-03-19', '2026-03-20', '2026-03-21', '2026-03-22']
    expect(diasDeLaSemana('2026-03-18')).toEqual(semana)
  })

  it('un lunes empieza ahí y un domingo termina ahí', () => {
    expect(diasDeLaSemana('2026-03-16')[0]).toBe('2026-03-16')
    expect(diasDeLaSemana('2026-03-22')[0]).toBe('2026-03-16')
    expect(diasDeLaSemana('2026-03-22')[6]).toBe('2026-03-22')
    expect(diasDeLaSemana('2026-03-23')[0]).toBe('2026-03-23')
  })

  it('cruza el mes y el año', () => {
    const dias = diasDeLaSemana('2026-03-31')
    expect(dias[0]).toBe('2026-03-30')
    expect(dias[6]).toBe('2026-04-05')
    const fin = diasDeLaSemana('2026-01-01')
    expect(fin[0]).toBe('2025-12-29')
    expect(fin[6]).toBe('2026-01-04')
  })
})

describe('diasDelMes', () => {
  it('febrero de 2027 empieza lunes y termina domingo: 28 días', () => {
    const dias = diasDelMes('2027-02-10')
    expect(dias).toHaveLength(28)
    expect(dias[0]).toBe('2027-02-01')
    expect(dias[27]).toBe('2027-02-28')
  })

  it('febrero de 2026 ocupa 5 semanas: 35 días', () => {
    const dias = diasDelMes('2026-02-18')
    expect(dias).toHaveLength(35)
    expect(dias[0]).toBe('2026-01-26')
    expect(dias[34]).toBe('2026-03-01')
  })

  it('agosto de 2026 ocupa 6 semanas: 42 días', () => {
    const dias = diasDelMes('2026-08-31')
    expect(dias).toHaveLength(42)
    expect(dias[0]).toBe('2026-07-27')
    expect(dias[41]).toBe('2026-09-06')
  })

  it('febrero bisiesto incluye el 29', () => {
    const dias = diasDelMes('2028-02-01')
    expect(dias).toContain('2028-02-29')
    expect(dias).toHaveLength(35)
    expect(dias[0]).toBe('2028-01-31')
    expect(dias[34]).toBe('2028-03-05')
  })

  it('en el cambio de año incluye días del año vecino', () => {
    const dias = diasDelMes('2026-01-20')
    expect(dias[0]).toBe('2025-12-29')
    expect(dias[dias.length - 1]).toBe('2026-02-01')
  })

  it('siempre son semanas completas de lunes a domingo', () => {
    for (let mes = 1; mes <= 12; mes++) {
      const dias = diasDelMes(`2026-${String(mes).padStart(2, '0')}-10`)
      expect(dias.length % 7).toBe(0)
      expect(diaCorto(dias[0])).toBe('lun')
      expect(diaCorto(dias[dias.length - 1])).toBe('dom')
    }
  })
})

describe('mismoMes', () => {
  it('compara año y mes', () => {
    expect(mismoMes('2026-03-01', '2026-03-31')).toBe(true)
    expect(mismoMes('2026-03-31', '2026-04-01')).toBe(false)
    expect(mismoMes('2025-03-10', '2026-03-10')).toBe(false)
  })
})

describe('textos', () => {
  it('fechaLarga', () => {
    expect(fechaLarga('2026-03-16')).toBe('lunes 16 de marzo de 2026')
    expect(fechaLarga('2026-03-22')).toBe('domingo 22 de marzo de 2026')
    expect(fechaLarga('2026-01-01')).toBe('jueves 1 de enero de 2026')
    expect(fechaLarga('2026-12-23')).toBe('miércoles 23 de diciembre de 2026')
    expect(fechaLarga('2026-03-21')).toBe('sábado 21 de marzo de 2026')
  })

  it('tituloMes', () => {
    expect(tituloMes('2026-03-18')).toBe('Marzo de 2026')
    expect(tituloMes('2027-02-01')).toBe('Febrero de 2027')
  })

  it('tituloSemana dentro de un mes', () => {
    expect(tituloSemana('2026-03-18')).toBe('16 al 22 de marzo de 2026')
  })

  it('tituloSemana entre dos meses', () => {
    expect(tituloSemana('2026-03-31')).toBe('30 de marzo al 5 de abril de 2026')
  })

  it('tituloSemana entre dos años', () => {
    expect(tituloSemana('2026-01-01')).toBe('29 de diciembre de 2025 al 4 de enero de 2026')
  })

  it('diaCorto, numeroDeDia y los encabezados', () => {
    expect(diaCorto('2026-03-16')).toBe('lun')
    expect(diaCorto('2026-03-18')).toBe('mié')
    expect(diaCorto('2026-03-21')).toBe('sáb')
    expect(diaCorto('2026-03-22')).toBe('dom')
    expect(numeroDeDia('2026-03-05')).toBe(5)
    expect(ENCABEZADOS_SEMANA).toEqual(['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'])
  })
})

describe('hoy', () => {
  beforeEach(() => {
    vi.stubEnv('TZ', 'America/Argentina/Buenos_Aires')
    vi.useFakeTimers({ toFake: ['Date'] })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
  })

  it('la zona horaria de la prueba quedó en Buenos Aires', () => {
    expect(new Date(2026, 2, 18, 12).getTimezoneOffset()).toBe(180)
  })

  it('a las 23:30 locales sigue siendo ese día (en UTC ya sería el siguiente)', () => {
    vi.setSystemTime(new Date(2026, 2, 18, 23, 30))
    expect(hoy()).toBe('2026-03-18')
  })

  it('a las 00:30 locales ya es ese día', () => {
    vi.setSystemTime(new Date(2026, 2, 18, 0, 30))
    expect(hoy()).toBe('2026-03-18')
  })
})
