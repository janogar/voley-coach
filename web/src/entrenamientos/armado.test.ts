import { describe, expect, it } from 'vitest'

import {
  type Armado,
  armadoDe,
  asignar,
  type BloqueArmado,
  conBiblioteca,
  cuerpoDe,
  DURACION_INVALIDA,
  errorDeDuracion,
  errorDeFecha,
  errorDeTitulo,
  esValido,
  fusionar,
  hayBloquesSinCopia,
  jugadorasDelDibujo,
  leerDuracion,
  materialesDe,
  opcionesDeJugadora,
  tiempoTotal,
} from './armado'
import type { Jugadora } from '../equipos/tipos'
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
    asignaciones: [],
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
    asignaciones: [],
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
          asignaciones: [],
        },
      ],
    })
  })

  it('copia las asignaciones del servidor', () => {
    const asignaciones = [{ elementoId: 'j1', jugadoraId: 4, jugadoraNombre: 'Ana' }]
    expect(armadoDe(respuesta([recibido({ asignaciones })])).bloques[0].asignaciones).toEqual(asignaciones)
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
        { id: null, ejercicioId: null, titulo: 'Juego', duracionMinutos: null, notas: null, asignaciones: [] },
        { id: 2, ejercicioId: 9, titulo: 'Saque', duracionMinutos: 5, notas: 'ojo', asignaciones: [] },
      ],
    })
  })

  it('manda las asignaciones sin el nombre', () => {
    const cuerpo = cuerpoDe(
      armado([bloque({ asignaciones: [{ elementoId: 'j1', jugadoraId: 4, jugadoraNombre: 'Ana' }] })]),
      1,
    )
    expect(cuerpo.bloques[0].asignaciones).toEqual([{ elementoId: 'j1', jugadoraId: 4 }])
  })

  it('no incluye la miniatura temporal en el cuerpo del PUT', () => {
    const cuerpo = cuerpoDe(
      armado([bloque({ tipo: 'EJERCICIO', ejercicioId: 9, miniatura: dibujoCon('pelota') })]),
      1,
    )
    expect('miniatura' in cuerpo.bloques[0]).toBe(false)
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

  it('no pierde lo asignado durante el guardado', () => {
    const enviado = armado([bloque({ clave: 'b1', id: 1 })])
    const asignaciones = [{ elementoId: 'j1', jugadoraId: 4, jugadoraNombre: 'Ana' }]
    const actual = armado([bloque({ clave: 'b1', id: 1, asignaciones })])
    const f = fusionar(actual, enviado, respuesta([recibido({ id: 1 })]))
    expect(f.bloques[0].asignaciones).toEqual(asignaciones)
  })

  it('limpia la miniatura al recibir la copia del servidor', () => {
    const enviado = armado([
      bloque({ clave: 'nuevo1', id: null, tipo: 'EJERCICIO', titulo: 'Saque', ejercicioId: 9, miniatura: dibujoCon('pelota') }),
    ])
    const r = respuesta([
      recibido({ id: 31, tipo: 'EJERCICIO', titulo: 'Saque', ejercicioId: 9, ejercicio: copia(dibujoCon('cono')) }),
    ])
    const [b] = fusionar(enviado, enviado, r).bloques
    expect('miniatura' in b).toBe(false)
  })

  it('conserva la miniatura en un bloque agregado después de lo enviado', () => {
    const a = bloque({ clave: 'nuevo1', id: null, titulo: 'A' })
    const mini = dibujoCon('pelota')
    const extra = bloque({ clave: 'nuevo2', id: null, tipo: 'EJERCICIO', titulo: 'B', ejercicioId: 9, miniatura: mini })
    const r = respuesta([recibido({ id: 11, titulo: 'A' })])
    const { bloques } = fusionar(armado([a, extra]), armado([a]), r)
    expect(bloques[1].miniatura).toBe(mini)
  })
})

function dibujoConJugadoras(...puestos: (string | undefined)[]) {
  return {
    version: 1,
    elementos: puestos.map((puesto, i) => ({ id: `j${i + 1}`, tipo: 'jugadora', ...(puesto ? { puesto } : {}) })),
    pasos: [],
  }
}

function jugadora(datos: Partial<Jugadora> & { id: number; nombre: string }): Jugadora {
  return { numero: null, puesto: null, activa: true, creadoEn: '', ...datos }
}

describe('jugadorasDelDibujo', () => {
  it('lista las jugadoras en el orden del dibujo y deja fuera al coach y a los demás elementos', () => {
    const dibujo = {
      elementos: [
        { id: 'p', tipo: 'pelota' },
        { id: 'c', tipo: 'jugadora', puesto: 'coach' },
        { id: 'l', tipo: 'jugadora', puesto: 'libero' },
        { id: 'a', tipo: 'jugadora', puesto: 'armadora' },
      ],
    }
    expect(jugadorasDelDibujo(dibujo)).toEqual([
      { id: 'l', puesto: 'libero', etiqueta: 'Líbero', inicial: 'L' },
      { id: 'a', puesto: 'armadora', etiqueta: 'Armadora', inicial: 'A' },
    ])
  })

  it('numera la etiqueta solo si el puesto se repite', () => {
    expect(jugadorasDelDibujo(dibujoConJugadoras('punta', 'libero', 'punta')).map((j) => j.etiqueta)).toEqual([
      'Punta 1',
      'Líbero',
      'Punta 2',
    ])
  })

  it('la inicial lleva el número solo si el puesto se repite, igual que la etiqueta', () => {
    expect(jugadorasDelDibujo(dibujoConJugadoras('punta', 'libero', 'punta')).map((j) => j.inicial)).toEqual([
      'P1',
      'L',
      'P2',
    ])
  })

  it('un puesto desconocido o faltante vale armadora', () => {
    expect(jugadorasDelDibujo(dibujoConJugadoras(undefined, 'xyz')).map((j) => [j.puesto, j.etiqueta])).toEqual([
      ['armadora', 'Armadora 1'],
      ['armadora', 'Armadora 2'],
    ])
  })

  it('tolera cualquier forma del dibujo', () => {
    expect(jugadorasDelDibujo(null)).toEqual([])
    expect(jugadorasDelDibujo('x')).toEqual([])
    expect(jugadorasDelDibujo({ elementos: 3 })).toEqual([])
    expect(jugadorasDelDibujo({ elementos: [null, 4, { tipo: 'jugadora' }, { id: 5, tipo: 'jugadora' }] })).toEqual([])
  })
})

describe('opcionesDeJugadora', () => {
  const elemento = { id: 'j1', puesto: 'punta' as const, etiqueta: 'Punta 1', inicial: 'P1' }
  const plantel = [
    jugadora({ id: 1, nombre: 'Ana', numero: 7, puesto: 'PUNTA' }),
    jugadora({ id: 2, nombre: 'Bea', puesto: 'LIBERO' }),
    jugadora({ id: 3, nombre: 'Caro' }),
    jugadora({ id: 4, nombre: 'Dani', numero: 9 }),
    jugadora({ id: 5, nombre: 'Eli', puesto: 'PUNTA', numero: 3 }),
    jugadora({ id: 6, nombre: 'Fer', puesto: 'PUNTA', activa: false }),
  ]

  it('primero las del mismo puesto y después el resto, en el orden del plantel, sin las inactivas', () => {
    const o = opcionesDeJugadora(bloque(), elemento, plantel)
    expect(o).toEqual([
      { value: '1', label: 'Ana (n.º 7, Punta)' },
      { value: '5', label: 'Eli (n.º 3, Punta)' },
      { value: '2', label: 'Bea (Líbero)' },
      { value: '3', label: 'Caro' },
      { value: '4', label: 'Dani (n.º 9)' },
    ])
  })

  it('deja fuera a las usadas en otro círculo pero no a la de este', () => {
    const b = bloque({
      asignaciones: [
        { elementoId: 'j2', jugadoraId: 1, jugadoraNombre: 'Ana' },
        { elementoId: 'j1', jugadoraId: 5, jugadoraNombre: 'Eli' },
      ],
    })
    expect(opcionesDeJugadora(b, elemento, plantel).map((x) => x.value)).toEqual(['5', '2', '3', '4'])
  })

  it('pone primero a la asignada que está de baja, con la aclaración', () => {
    const b = bloque({ asignaciones: [{ elementoId: 'j1', jugadoraId: 6, jugadoraNombre: 'Fer' }] })
    expect(opcionesDeJugadora(b, elemento, plantel)[0]).toEqual({ value: '6', label: 'Fer (dada de baja)' })
  })

  it('pone primero a la asignada que ya no está en el plantel, con su nombre guardado', () => {
    const b = bloque({ asignaciones: [{ elementoId: 'j1', jugadoraId: 99, jugadoraNombre: 'Gabi' }] })
    expect(opcionesDeJugadora(b, elemento, plantel)[0]).toEqual({ value: '99', label: 'Gabi' })
  })
})

describe('asignar', () => {
  const ana = { id: 1, nombre: 'Ana' }

  it('pone, cambia en su lugar y quita la asignación de un círculo', () => {
    const puesta = asignar(bloque(), 'j1', ana)
    expect(puesta.asignaciones).toEqual([{ elementoId: 'j1', jugadoraId: 1, jugadoraNombre: 'Ana' }])
    const dos = asignar(puesta, 'j2', { id: 2, nombre: 'Bea' })
    const cambiada = asignar(dos, 'j1', { id: 3, nombre: 'Caro' })
    expect(cambiada.asignaciones).toEqual([
      { elementoId: 'j1', jugadoraId: 3, jugadoraNombre: 'Caro' },
      { elementoId: 'j2', jugadoraId: 2, jugadoraNombre: 'Bea' },
    ])
    expect(asignar(cambiada, 'j1', null).asignaciones).toEqual([
      { elementoId: 'j2', jugadoraId: 2, jugadoraNombre: 'Bea' },
    ])
  })
})

describe('conBiblioteca', () => {
  it('toma título, ejercicio y copia nuevos y filtra las asignaciones a las jugadoras del dibujo nuevo', () => {
    const actual = bloque({
      tipo: 'EJERCICIO',
      titulo: 'Viejo',
      ejercicioId: 9,
      notas: 'ojo',
      ejercicio: copia(dibujoConJugadoras('punta', 'punta')),
      asignaciones: [
        { elementoId: 'j1', jugadoraId: 1, jugadoraNombre: 'Ana' },
        { elementoId: 'j2', jugadoraId: 2, jugadoraNombre: 'Bea' },
        { elementoId: 'j9', jugadoraId: 3, jugadoraNombre: 'Caro' },
      ],
    })
    const nueva = copia({ version: 1, elementos: [{ id: 'j1', tipo: 'jugadora' }, { id: 'j2', tipo: 'jugadora', puesto: 'coach' }], pasos: [] })
    const b = conBiblioteca(actual, recibido({ tipo: 'EJERCICIO', titulo: 'Nuevo', ejercicioId: 9, ejercicio: nueva }))
    expect(b).toMatchObject({ titulo: 'Nuevo', ejercicioId: 9, ejercicio: nueva, notas: 'ojo' })
    expect(b.asignaciones).toEqual([{ elementoId: 'j1', jugadoraId: 1, jugadoraNombre: 'Ana' }])
  })

  it('conserva lo asignado en la pantalla aunque el servidor devuelva otras asignaciones', () => {
    const actual = bloque({
      tipo: 'EJERCICIO',
      ejercicio: copia(dibujoConJugadoras('punta')),
      asignaciones: [{ elementoId: 'j1', jugadoraId: 7, jugadoraNombre: 'Gabi' }],
    })
    const r = recibido({ tipo: 'EJERCICIO', ejercicio: copia(dibujoConJugadoras('punta')), asignaciones: [] })
    expect(conBiblioteca(actual, r).asignaciones).toEqual([{ elementoId: 'j1', jugadoraId: 7, jugadoraNombre: 'Gabi' }])
  })

  it('limpia la miniatura al recibir la copia nueva', () => {
    const actual = bloque({ tipo: 'EJERCICIO', miniatura: dibujoCon('pelota') })
    const r = recibido({ tipo: 'EJERCICIO', ejercicio: copia(dibujoCon('cono')) })
    expect('miniatura' in conBiblioteca(actual, r)).toBe(false)
  })
})
