import { expect, it } from 'vitest'
import { coast, delta, selected, turn, velocity } from './wheelMotion'
it('unwraps circular gestures in both directions', () => {
  expect(delta(Math.PI - 0.1, -Math.PI + 0.1)).toBeCloseTo(0.2)
  expect(delta(-Math.PI + 0.1, Math.PI - 0.1)).toBeCloseTo(-0.2)
})
it('uses final direction and loses momentum while held still', () => {
  const points = [
    { angle: 0, time: 0 },
    { angle: 3, time: 150 },
    { angle: 2, time: 240 },
  ]
  expect(velocity(points)).toBeLessThan(0)
  expect(velocity([...points, { angle: 2, time: 360 }])).toBe(0)
})
it('respects launch speed and direction and always ends under the fixed pointer', () => {
  for (const n of [2, 3, 8, 27, 100]) {
    for (let i = 0; i < n; i++) expect(selected((-i * turn) / n, n)).toBe(i)
    for (const speed of [-18, -7, 7, 18]) {
      const s = coast(0.4, speed, n)
      expect(s.at(0)).toBeCloseTo(0.4)
      expect(s.at(1)).toBe(s.end)
      const idx = selected(s.end, n)
      expect(Math.cos(s.end + (idx * turn) / n)).toBeCloseTo(1)
      expect(Math.sign(s.at(0.1) - 0.4)).toEqual(Math.sign(speed))
    }
    expect(coast(0, 18, n).end).toBeGreaterThan(coast(0, 7, n).end)
  }
})
