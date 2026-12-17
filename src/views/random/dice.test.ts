import { expect, it } from 'vitest'
import { lift, score, placement } from './dice'
it('classifies three dice only and separates triples', () => {
  let small = 0,
    big = 0,
    triples = 0
  for (let a = 1; a <= 6; a++)
    for (let b = 1; b <= 6; b++)
      for (let c = 1; c <= 6; c++) {
        const { label } = score([a, b, c])
        if (label === 'Bộ ba') triples++
        if (label === 'Tài') big++
        if (label === 'Xỉu') small++
      }
  expect([big, small, triples]).toEqual([105, 105, 6])
  expect(score([4, 4, 2]).label).toBe('Xỉu')
  expect(score([4, 4, 3]).label).toBe('Tài')
  expect(score([6, 6]).label).toBe('')
  expect(score([4, 4, 4]).label).toBe('Bộ ba')
})
it('distinguishes a peek from a full drag and an outward flick', () => {
  for (const x of [-1, 1]) {
    expect(lift({ x: x * 70, y: 0 }, { x: 0, y: 0 }, 300)).toBe(false)
    expect(lift({ x: x * 70, y: 0 }, { x: -x, y: 0 }, 300)).toBe(false)
    expect(lift({ x: x * 70, y: 0 }, { x, y: 0 }, 300)).toBe(true)
    expect(lift({ x: 0, y: x * 112 }, { x: 0, y: 0 }, 300)).toBe(true)
  }
})
it('keeps the resting dice under the cover', () => {
  for (let n = 1; n <= 6; n++)
    for (let i = 0; i < n; i++) {
      const { left, top, width } = placement(n, i)
      expect(
        Math.hypot(parseFloat(left) - 50, parseFloat(top) - 50) + parseFloat(width) * 0.8,
      ).toBeLessThan(40)
    }
})
