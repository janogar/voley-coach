import { describe, expect, it } from 'vitest'

import {
  type Armado,
  armadoDe,
  type BloqueArmado,
  cuerpoDe,
  DURACION_INVALIDA,
  errorDeDuracion,
  errorDeFecha,
  errorDeTitulo,
  esValido,
  fusionar,
  hayBloquesSinCopia,
  leerDuracion,
  materialesDe,
  tiempoTotal,
} from './armado'
import type { Bloque, EjercicioCopia, EntrenamientoCompleto } from './tipos'

function copia(dibujo: unknown): EjercicioCopia {
  return {
    nombre: 'Recepción',
    objetivo: 'RECEPCION',
    descripcion: null,
    nivel: 'INICIAL',
    duracionMinutos: 15,
    etiquetas: [],
    cantidadJugadoras: 6,
    materiales: [],
    dibujo,
  }
}

function dibujoCon(...tipos: string[]) {
  return { version: 1, elementos: tipos.map((tipo, i) => ({ id: `e${i}`, tipo })), pasos: [] }
}

function bloque(datos: Partial<BloqueArmado> = {}): BloqueArmado {
  return {
    clave: 'b1',
    id: 1,
    tipo: 'LIBRE',
    titulo: 'Pelota',
    duracion: 10,
    notas: '',
    ejercicioId: null,
    ejercicio: null,
    ...datos,
  }
}

function armado(bloques: BloqueArmado[] = [], datos: Partial<Armado> = {}): Armado {
  return { fecha: '2026-03-18', hora: '', objetivo: '', bloques, ...datos }
}

function recibido(datos: Partial<Bloque>): Bloque {
  return {
    id: 1,
    tipo: 'LIBRE',
    titulo: 'Pelota',
    duracionMinutos: null,
    notas: null,
    ejercicioId: null,
    ejercicio: null,
    ...datos,
  }
}

function respuesta(bloques: Bloque[]): EntrenamientoCompleto {
  return {
    id: 1,
    equipoId: 1,
    equipoNombre: 'Sub 16',
    fecha: '2026-03-18',
    hora: null,
    objetivo: null,
    estado: 'PLANIFICADO',
    version: 1,
    creadoEn: '',
    actualizadoEn: '',
    bloques,
  }
}

describe('armadoDe', () => {
  it('convierte los nulos en vacíos y la clave sale del id', () => {
    const a = armadoDe(respuesta([recibido({ id: 7, duracionMinutos: 20, notas: 'ojo' })]))
    expect(a).toEqual({
      fecha: '2026-03-18',
      hora: '',
      objetivo: '',
      bloques: [
        {
          clave: 'b7',
          id: 7,
          tipo: 'LIBRE',
          titulo: 'Pelota',
          duracion: 20,
          notas: 'ojo',
          ejercicioId: null,
          ejercicio: null,
        },
      ],
    })
  })
})

describe('leerDuracion', () => {
  it('lee enteros de 1 a 180, vacío como null y el resto como inválido', () => {
    expect(leerDuracion(10)).toBe(10)
    expect(leerDuracion('05')).toBe(5)
    expect(leerDuracion('180')).toBe(180)
    expect(leerDuracion('')).toBeNull()
    expect(leerDuracion(0)).toBe(DURACION_INVALIDA)
    expect(leerDuracion('0')).toBe(DURACION_INVALIDA)
    expect(leerDuracion(181)).toBe(DURACION_INVALIDA)
    expect(leerDuracion(2.5)).toBe(DURACION_INVALIDA)
    expect(leerDuracion('-')).toBe(DURACION_INVALIDA)
    expect(leerDuracion('1.5')).toBe(DURACION_INVALIDA)
  })
})

describe('validación', () => {
  it('valida la fecha', () => {
    expect(errorDeFecha('')).toBe('La fecha es obligatoria')
    expect(errorDeFecha('18/03/2026')).toBe('La fecha no es válida')
    expect(errorDeFecha('2026-03-18')).toBeNull()
  })

  it('solo el bloque libre exige título', () => {
    expect(errorDeTitulo(bloque({ titulo: '  ' }))).toBe('El título es obligatorio')
    expect(errorDeTitulo(bloque({ titulo: 'Juego' }))).toBeNull()
    expect(errorDeTitulo(bloque({ tipo: 'EJERCICIO', titulo: '' }))).toBeNull()
  })

  it('valida la duración', () => {
    expect(errorDeDuracion(bloque({ duracion: 181 }))).toBe('Tiene que ser un número entero de 1 a 180')
    expect(errorDeDuracion(bloque({ duracion: '' }))).toBeNull()
  })

  it('el armado es válido solo si lo son la fecha y todos los bloques', () => {
    expect(esValido(armado([bloque()]))).toBe(true)
    expect(esValido(armado([bloque()], { fecha: '' }))).toBe(false)
    expect(esValido(armado([bloque(), bloque({ clave: 'b2', titulo: '' })]))).toBe(false)
    expect(esValido(armado([bloque({ duracion: 0 })]))).toBe(false)
  })
})

describe('cuerpoDe', () => {
  it('recorta los textos y manda los vacíos como null', () => {
    const cuerpo = cuerpoDe(
      armado(
        [
          bloque({ id: null, titulo: '  Juego  ', duracion: '', notas: '   ' }),
          bloque({ clave: 'b2', id: 2, tipo: 'EJERCICIO', titulo: 'Saque', duracion: '05', notas: ' ojo ', ejercicioId: 9 }),
        ],
        { hora: ' 18:30 ', objetivo: '   ' },
      ),
      4,
    )
    expect(cuerpo).toEqual({
      fecha: '2026-03-18',
      hora: '18:30',
      objetivo: null,
      version: 4,
      bloques: [
        { id: null, ejercicioId: null, titulo: 'Juego', duracionMinutos: null, notas: null },
        { id: 2, ejercicioId: 9, titulo: 'Saque', duracionMinutos: 5, notas: 'ojo' },
      ],
    })
  })
})

describe('tiempoTotal', () => {
  it('suma las duraciones y cuenta los bloques sin duración', () => {
    expect(tiempoTotal([bloque({ duracion: 10 }), bloque({ duracion: '20' })])).toEqual({ minutos: 30, sinDuracion: 0 })
    expect(tiempoTotal([bloque({ duracion: 10 }), bloque({ duracion: '' })])).toEqual({ minutos: 10, sinDuracion: 1 })
  })

  it('una duración inválida no suma y cuenta como sin duración', () => {
    expect(tiempoTotal([bloque({ duracion: 10 }), bloque({ duracion: 500 })])).toEqual({ minutos: 10, sinDuracion: 1 })
  })

  it('sin bloques es cero', () => {
    expect(tiempoTotal([])).toEqual({ minutos: 0, sinDuracion: 0 })
  })
})

describe('materialesDe', () => {
  it('se queda con el máximo de un solo bloque, no con la suma', () => {
    const bloques = [
      bloque({ ejercicio: copia(dibujoCon('cono', 'cono', 'pelota')) }),
      bloque({ clave: 'b2', ejercicio: copia(dibujoCon('cono', 'cono', 'cono', 'cono')) }),
    ]
    expect(materialesDe(bloques)).toEqual([
      { material: 'pelota', cantidad: 1 },
      { material: 'cono', cantidad: 4 },
    ])
  })

  it('sigue el orden de MATERIALES y no cuenta jugadoras, flechas, zonas ni textos', () => {
    const dibujo = dibujoCon('tape', 'jugadora', 'flecha', 'zona', 'texto', 'varilla', 'pelota')
    expect(materialesDe([bloque({ ejercicio: copia(dibujo) })])).toEqual([
      { material: 'pelota', cantidad: 1 },
      { material: 'varilla', cantidad: 1 },
      { material: 'tape', cantidad: 1 },
    ])
  })

  it('tolera un dibujo con forma inesperada y bloques sin copia', () => {
    const bloques = [
      bloque({ ejercicio: copia(null) }),
      bloque({ ejercicio: copia('texto') }),
      bloque({ ejercicio: copia({ elementos: 3 }) }),
      bloque({ ejercicio: copia({ elementos: [null, 4, { tipo: 5 }, { tipo: 'cono' }] }) }),
      bloque({ ejercicio: null }),
    ]
    expect(materialesDe(bloques)).toEqual([{ material: 'cono', cantidad: 1 }])
    expect(materialesDe([bloque()])).toEqual([])
  })
})

describe('hayBloquesSinCopia', () => {
  it('detecta un ejercicio recién agregado', () => {
    expect(hayBloquesSinCopia([bloque({ tipo: 'EJERCICIO', ejercicio: null })])).toBe(true)
    expect(hayBloquesSinCopia([bloque({ tipo: 'EJERCICIO', ejercicio: copia(null) }), bloque()])).toBe(false)
  })
})

describe('fusionar', () => {
  it('un bloque nuevo recibe id, ejercicioId, copia, título y la duración del ejercicio', () => {
    const enviado = armado([bloque({ clave: 'nuevo1', id: null, tipo: 'EJERCICIO', titulo: 'Saque', duracion: '', ejercicioId: 9 })])
    const origen = copia(dibujoCon('cono'))
    const r = respuesta([
      recibido({ id: 31, tipo: 'EJERCICIO', titulo: 'Saque', duracionMinutos: 15, ejercicioId: 9, ejercicio: origen }),
    ])
    const [b] = fusionar(enviado, enviado, r).bloques
    expect(b).toMatchObject({ clave: 'nuevo1', id: 31, ejercicioId: 9, ejercicio: origen, titulo: 'Saque', duracion: 15 })
  })

  it('no pisa la duración si ya existía o si se editó durante el guardado', () => {
    const enviado = armado([
      bloque({ clave: 'b1', id: 1, duracion: 10 }),
      bloque({ clave: 'nuevo1', id: null, tipo: 'EJERCICIO', duracion: '', ejercicioId: 9 }),
    ])
    const actual = armado([
      bloque({ clave: 'b1', id: 1, duracion: 10 }),
      bloque({ clave: 'nuevo1', id: null, tipo: 'EJERCICIO', duracion: 25, ejercicioId: 9 }),
    ])
    const r = respuesta([
      recibido({ id: 1, duracionMinutos: 99 }),
      recibido({ id: 2, tipo: 'EJERCICIO', duracionMinutos: 15, ejercicioId: 9, ejercicio: copia(null) }),
    ])
    const { bloques } = fusionar(actual, enviado, r)
    expect(bloques[0].duracion).toBe(10)
    expect(bloques[1].duracion).toBe(25)
    expect(bloques[1].id).toBe(2)
  })

  it('con el orden cambiado durante el guardado empareja por clave y conserva el orden actual', () => {
    const a = bloque({ clave: 'nuevo1', id: null, titulo: 'A' })
    const b = bloque({ clave: 'nuevo2', id: null, titulo: 'B' })
    const enviado = armado([a, b])
    const actual = armado([b, a])
    const r = respuesta([recibido({ id: 11, titulo: 'A' }), recibido({ id: 12, titulo: 'B' })])
    expect(fusionar(actual, enviado, r).bloques.map((x) => [x.clave, x.id])).toEqual([
      ['nuevo2', 12],
      ['nuevo1', 11],
    ])
  })

  it('un bloque quitado durante el guardado no vuelve', () => {
    const a = bloque({ clave: 'nuevo1', id: null, titulo: 'A' })
    const b = bloque({ clave: 'nuevo2', id: null, titulo: 'B' })
    const r = respuesta([recibido({ id: 11, titulo: 'A' }), recibido({ id: 12, titulo: 'B' })])
    const { bloques } = fusionar(armado([b]), armado([a, b]), r)
    expect(bloques).toHaveLength(1)
    expect(bloques[0]).toMatchObject({ clave: 'nuevo2', id: 12 })
  })

  it('un bloque agregado después sigue sin id', () => {
    const a = bloque({ clave: 'nuevo1', id: null, titulo: 'A' })
    const extra = bloque({ clave: 'nuevo2', id: null, titulo: 'B' })
    const r = respuesta([recibido({ id: 11, titulo: 'A' })])
    const { bloques } = fusionar(armado([a, extra]), armado([a]), r)
    expect(bloques.map((x) => x.id)).toEqual([11, null])
  })

  it('no toca notas, título libre, fecha, hora ni objetivo editados durante el guardado', () => {
    const enviado = armado([bloque({ id: null, clave: 'nuevo1', titulo: 'A', notas: '' })])
    const actual = armado([bloque({ id: null, clave: 'nuevo1', titulo: 'A editado', notas: 'nueva' })], {
      fecha: '2026-04-01',
      hora: '10:00',
      objetivo: 'otro',
    })
    const r = respuesta([recibido({ id: 5, titulo: 'A', notas: null })])
    const f = fusionar(actual, enviado, r)
    expect(f).toMatchObject({ fecha: '2026-04-01', hora: '10:00', objetivo: 'otro' })
    expect(f.bloques[0]).toMatchObject({ id: 5, titulo: 'A editado', notas: 'nueva' })
  })

  it('en un bloque de ejercicio toma el título que respondió el servidor', () => {
    const enviado = armado([bloque({ id: null, clave: 'nuevo1', tipo: 'EJERCICIO', titulo: 'Saque', ejercicioId: 9 })])
    const r = respuesta([recibido({ id: 5, tipo: 'EJERCICIO', titulo: 'Saque flotante', ejercicioId: 9 })])
    expect(fusionar(enviado, enviado, r).bloques[0].titulo).toBe('Saque flotante')
  })
})
