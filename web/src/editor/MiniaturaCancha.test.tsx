import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ESTILO_RECORRIDO } from './animacion'
import { MiniaturaCancha } from './MiniaturaCancha'

describe('MiniaturaCancha', () => {
  it('dibuja la cancha con los colores actuales (decisión 69)', () => {
    render(<MiniaturaCancha dibujo={null} etiqueta="Cancha vacía" />)

    const svg = screen.getByRole('img', { name: 'Cancha vacía' })
    const rects = svg.querySelectorAll('rect')
    expect(rects[0]).toHaveAttribute('fill', '#d9e6dc')
    expect(rects[1]).toHaveAttribute('fill', '#f3d2a2')
    expect(rects[1]).toHaveAttribute('stroke', '#ffffff')

    const lines = svg.querySelectorAll('line')
    expect(lines[0]).toHaveAttribute('stroke', '#ffffff')
    expect(lines[1]).toHaveAttribute('stroke', '#ffffff')
    expect(lines[2]).toHaveAttribute('stroke', '#1e293b')
  })

  it('sin etiqueta es decorativa (aria-hidden)', () => {
    const { container } = render(<MiniaturaCancha dibujo={null} />)

    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg).not.toHaveAttribute('role')
  })

  it.each([
    ['null', null],
    ['undefined', undefined],
    ['objeto vacío', {}],
    ['un solo paso vacío', { version: 1, elementos: [], pasos: [{ posiciones: {} }] }],
  ])('tolera dibujo %s sin elementos ni flechas', (_, dibujo) => {
    const { container } = render(<MiniaturaCancha dibujo={dibujo} etiqueta="Vacía" />)

    const svg = container.querySelector('svg')!
    expect(svg.querySelectorAll('[data-elemento]')).toHaveLength(0)
    expect(svg.querySelectorAll('[data-trayectoria]')).toHaveLength(0)
  })

  it('renderiza todos los tipos de elementos del paso 0 y omite los ocultos', () => {
    const dibujo = {
      version: 1,
      elementos: [
        { id: 'j1', tipo: 'jugadora', puesto: 'armadora' },
        { id: 'j2', tipo: 'jugadora', puesto: 'coach' },
        { id: 'j3', tipo: 'jugadora', puesto: 'punta' },
        { id: 'p1', tipo: 'pelota' },
        { id: 'ca1', tipo: 'carrito', rotacion: 30 },
        { id: 'c1', tipo: 'cono', color: 'naranja' },
        { id: 'a1', tipo: 'aro', color: 'azul' },
        { id: 'ab1', tipo: 'aroBasquet' },
        { id: 'v1', tipo: 'varilla' },
        { id: 't1', tipo: 'tape', forma: 'linea', color: 'blanco' },
        { id: 't2', tipo: 'tape', forma: 'zona', color: 'blanco', ancho: 2, alto: 2 },
        { id: 'f1', tipo: 'flecha', color: 'rojo', trazo: 'punteada' },
        { id: 'z1', tipo: 'zona', color: 'verde', ancho: 3, alto: 3 },
        { id: 'tx1', tipo: 'texto', texto: 'Zona 1', tamano: 'mediano', color: 'negro' },
      ],
      pasos: [
        {
          posiciones: {
            j1: { x: 2, y: 6 },
            j2: { x: 1, y: 1 },
            j3: { x: 4, y: 4, visible: false },
            p1: { x: 4.5, y: 0 },
            ca1: { x: 1, y: 17 },
            c1: { x: 6, y: 3 },
            a1: { x: 7, y: 14 },
            ab1: { x: 4.5, y: -5 },
            v1: { x: 0, y: 9 },
            t1: { x: 2, y: 10, x2: 5, y2: 12 },
            t2: { x: 5, y: 14 },
            f1: { x: 3, y: 2, x2: 3, y2: 5 },
            z1: { x: 6, y: 15 },
            tx1: { x: 4, y: 16 },
          },
        },
      ],
    }

    render(<MiniaturaCancha dibujo={dibujo} etiqueta="Todos" />)
    const svg = screen.getByRole('img', { name: 'Todos' })

    for (const id of ['j1', 'j2', 'p1', 'ca1', 'c1', 'a1', 'ab1', 'v1', 't1', 't2', 'f1', 'z1', 'tx1']) {
      expect(svg.querySelector(`[data-elemento="${id}"]`)).not.toBeNull()
    }
    expect(svg.querySelector('[data-elemento="j3"]')).toBeNull()

    expect(svg.querySelector('[data-elemento="j1"] circle')).not.toBeNull()
    expect(svg.querySelector('[data-elemento="j2"] rect')).not.toBeNull()
    expect(svg.querySelector('[data-elemento="ca1"]')).toHaveAttribute('transform', expect.stringContaining('rotate(30)'))
    expect(svg.querySelector('[data-elemento="t1"] line[stroke="#475569"]')).not.toBeNull()
    expect(svg.querySelector('[data-elemento="t2"] rect[stroke="#475569"]')).not.toBeNull()
    expect(svg.querySelector('[data-elemento="z1"] rect')?.getAttribute('fill-opacity')).toBe('0.25')
    expect(svg.querySelector('[data-elemento="f1"] line')).toHaveAttribute('stroke-dasharray')
    expect(svg.querySelector('[data-elemento="f1"] polygon')).not.toBeNull()
  })

  it('dibuja solo las flechas del primer movimiento con su estilo y curva, ignorando pasos 2+ y ocultos', () => {
    const dibujo = {
      version: 1,
      elementos: [
        { id: 'p1', tipo: 'pelota' },
        { id: 'p2', tipo: 'pelota' },
        { id: 'j1', tipo: 'jugadora', puesto: 'punta' },
        { id: 'j2', tipo: 'jugadora', puesto: 'central' },
        { id: 'j3', tipo: 'jugadora', puesto: 'opuesta' },
        { id: 'j4', tipo: 'jugadora', puesto: 'armadora' },
        { id: 'j5', tipo: 'jugadora', puesto: 'libero' },
      ],
      pasos: [
        {
          posiciones: {
            p1: { x: 2, y: 0 },
            p2: { x: 5, y: 2 },
            j1: { x: 3, y: 6 },
            j2: { x: 6, y: 7 },
            j3: { x: 4, y: 12 },
            j4: { x: 2, y: 15 },
            j5: { x: 7, y: 15 },
          },
        },
        {
          posiciones: {
            p1: { x: 6, y: 15, recorrido: 'saque', curva: { x: 2, y: 9 } },
            p2: { x: 4, y: 9, recorrido: 'pase' },
            j1: { x: 4, y: 8, recorrido: 'ataque' },
            j2: { x: 5, y: 8, recorrido: 'armado' },
            j3: { x: 2, y: 10 }, // desplazamiento por defecto
            j4: { x: 2, y: 15 }, // no se movió
            j5: { x: 7, y: 10, visible: false }, // oculta en el paso 1
          },
        },
        {
          posiciones: {
            j4: { x: 5, y: 12, recorrido: 'desplazamiento' }, // paso 2: no debe dibujarse
          },
        },
      ],
    }

    render(<MiniaturaCancha dibujo={dibujo} etiqueta="Movimientos" />)
    const svg = screen.getByRole('img', { name: 'Movimientos' })

    const esperado: Array<[string, keyof typeof ESTILO_RECORRIDO]> = [
      ['p1', 'saque'],
      ['p2', 'pase'],
      ['j1', 'ataque'],
      ['j2', 'armado'],
      ['j3', 'desplazamiento'],
    ]

    for (const [id, recorrido] of esperado) {
      const g = svg.querySelector(`[data-trayectoria="${id}"]`)
      expect(g).toHaveAttribute('data-recorrido', recorrido)
      const poly = g!.querySelector('polyline')!
      expect(poly).toHaveAttribute('stroke', ESTILO_RECORRIDO[recorrido].color)
      if (ESTILO_RECORRIDO[recorrido].punteada) {
        expect(poly).toHaveAttribute('stroke-dasharray')
      } else {
        expect(poly).not.toHaveAttribute('stroke-dasharray')
      }
      expect(g!.querySelector('polygon')).toHaveAttribute('fill', ESTILO_RECORRIDO[recorrido].color)
    }

    // La curva genera múltiples puntos en el polyline
    const puntosCurva = svg
      .querySelector('[data-trayectoria="p1"] polyline')!
      .getAttribute('points')!
      .trim()
      .split(/\s+/)
    expect(puntosCurva.length).toBeGreaterThan(2)

    // No se dibujan j4 (sin movimiento en paso 1 / movimiento en paso 2) ni j5 (oculta en paso 1)
    expect(svg.querySelector('[data-trayectoria="j4"]')).toBeNull()
    expect(svg.querySelector('[data-trayectoria="j5"]')).toBeNull()
  })

  describe('recorte de la zona libre', () => {
    const PROPORCION = 28 / 15

    function recorteDe(posiciones: Record<string, unknown>, elementos: unknown[], segundo?: Record<string, unknown>) {
      const pasos = [{ posiciones }, ...(segundo ? [{ posiciones: segundo }] : [])]
      const { container } = render(<MiniaturaCancha dibujo={{ version: 1, elementos, pasos }} />)
      const [x, y, ancho, alto] = container.querySelector('svg')!.getAttribute('viewBox')!.split(' ').map(Number)
      return { x1: x, y1: y, x2: x + ancho, y2: y + alto, ancho, alto }
    }

    const JUGADORA = [{ id: 'j', tipo: 'jugadora', puesto: 'punta' }]

    it('con todo dentro de la cancha recorta el margen, deja la cancha entera y conserva la proporción', () => {
      const r = recorteDe({ j: { x: 4, y: 4 } }, JUGADORA)
      expect(r.ancho).toBeLessThan(210)
      expect(r.ancho / r.alto).toBeCloseTo(PROPORCION)
      // La cancha ocupa de 50 a 230 a lo ancho y de 30 a 120 a lo alto.
      expect(r.x1).toBeLessThanOrEqual(40)
      expect(r.x2).toBeGreaterThanOrEqual(240)
      expect(r.y1).toBeLessThanOrEqual(20)
      expect(r.y2).toBeGreaterThanOrEqual(130)
    })

    it('se agranda para no cortar lo que está en la zona libre, sin salir del área', () => {
      const r = recorteDe({ j: { x: -2.5, y: -4.5 } }, JUGADORA)
      expect(r.x1).toBe(0)
      expect(r.y1).toBe(0)
      expect(r.x2).toBeGreaterThanOrEqual(240)
      expect(r.y2).toBeGreaterThanOrEqual(130)
      expect(r.ancho / r.alto).toBeCloseTo(PROPORCION)
    })

    it('incluye el destino del primer movimiento y las zonas rotadas', () => {
      const pelota = recorteDe({ p: { x: 4, y: 4 } }, [{ id: 'p', tipo: 'pelota' }], { p: { x: 4, y: 22 } })
      expect(pelota.x2).toBeGreaterThan(270)

      const zona = [{ id: 'z', tipo: 'zona', color: 'azul', ancho: 6, alto: 1, rotacion: 90 }]
      // Rotada 90 grados, los 6 m van a lo alto: llega hasta y = 1,0 m del borde del área.
      expect(recorteDe({ z: { x: 1, y: 9 } }, zona).y1).toBeLessThanOrEqual(10)
    })

    it('con elementos en las dos esquinas opuestas muestra el área completa', () => {
      const r = recorteDe({ a: { x: -3, y: -5 }, b: { x: 12, y: 23 } }, [
        { id: 'a', tipo: 'cono', color: 'naranja' },
        { id: 'b', tipo: 'cono', color: 'naranja' },
      ])
      expect([r.x1, r.y1, r.ancho, r.alto]).toEqual([0, 0, 280, 150])
    })
  })

  it('con jugadorasGrandes agranda el círculo y la letra', () => {
    const dibujo = {
      version: 1,
      elementos: [{ id: 'j', tipo: 'jugadora', puesto: 'punta' }],
      pasos: [{ posiciones: { j: { x: 4, y: 4 } } }],
    }
    const medidas = (grandes: boolean) => {
      const { container } = render(<MiniaturaCancha dibujo={dibujo} jugadorasGrandes={grandes} />)
      const g = container.querySelector('[data-elemento="j"]')!
      return [g.querySelector('circle')!.getAttribute('r'), g.querySelector('text')!.getAttribute('font-size')].map(Number)
    }
    const [radio, letra] = medidas(false)
    const [radioGrande, letraGrande] = medidas(true)
    expect(radioGrande).toBeGreaterThan(radio)
    expect(letraGrande).toBeGreaterThan(letra)
  })
})
