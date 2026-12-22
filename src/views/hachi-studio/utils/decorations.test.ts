import { describe, expect, it, vi } from 'vitest'
import { clock, contains, decorate, newLayer } from './decorations'

describe('photo overlay', () => {
  it.each([
    { opacity: 0, color: null, expected: '#12111c' },
    { opacity: 48, color: '#2845c3', expected: '#2845c3' },
    { opacity: 100, color: '#ff458d', expected: '#ff458d' },
  ])('keeps glyphs opaque with a $opacity percent background', ({ opacity, color, expected }) => {
    const stack: number[] = []
    const backgrounds: number[] = []
    const glyphs: number[] = []
    const ctx = {
      globalAlpha: 1,
      fillStyle: '',
      save() {
        stack.push(this.globalAlpha)
      },
      restore() {
        this.globalAlpha = stack.pop()!
      },
      clearRect: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      scale: vi.fn(),
      beginPath: vi.fn(),
      roundRect: vi.fn(),
      measureText: (value: string) => ({ width: value.length * 12 }),
      fill() {
        expect(this.fillStyle).toBe(expected)
        backgrounds.push(this.globalAlpha)
      },
      fillText() {
        expect(this.fillStyle).toBe('#ffffff')
        glyphs.push(this.globalAlpha)
      },
    }
    const canvas = { getContext: () => ctx } as unknown as HTMLCanvasElement
    const layer = newLayer(1, 'text', 'Hẹn nhau ở\nHà Nội')
    layer.style = 'label'
    layer.backgroundOpacity = opacity
    layer.backgroundColor = color
    const boxes = decorate(canvas, 800, 1000, [layer, newLayer(2, 'text', ' ')])
    expect(boxes).toHaveLength(1)
    expect(backgrounds).toEqual([opacity / 100, opacity / 100])
    expect(glyphs).toEqual([1, 1])
    expect(stack).toHaveLength(0)
  })

  it('tests a rotated sticker in its own coordinate system', () => {
    const box = { id: 1, x: 0, y: 40, width: 100, height: 20, angle: 90 }
    expect(contains(box, 50, 10)).toBe(true)
    expect(contains(box, 10, 50)).toBe(false)
  })

  it('inserts hours and minutes in local time', () => {
    expect(clock(new Date(2026, 11, 22, 8, 5))).toBe('08:05')
  })
})
