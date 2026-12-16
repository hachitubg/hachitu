import { expect, it } from 'vitest'
import { layout } from './pixels'

it.each([
  [320, 568],
  [390, 844],
  [768, 1024],
  [844, 390],
  [1024, 768],
  [1440, 900],
  [2560, 1080],
] as const)('keeps each pixel actor reachable at %i x %i', (width, height) => {
  const { w, h, actors } = layout(width, height)
  const targets = Object.values(actors)
  for (const [i, actor] of targets.entries()) {
    const { x, y, width: span, height: rise } = actor
    expect(x - span / 2).toBeGreaterThanOrEqual(0)
    expect(x + span / 2).toBeLessThanOrEqual(w)
    expect(y - rise).toBeGreaterThanOrEqual(0)
    expect(y).toBeLessThanOrEqual(h)
    for (const other of targets.slice(i + 1)) {
      expect(
        Math.abs(x - other.x) > other.width / 2 ||
          y - rise / 2 < other.y - other.height ||
          y - rise / 2 > other.y,
      ).toBe(true)
    }
  }
})
