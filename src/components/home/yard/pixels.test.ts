import { expect, it } from 'vitest'
import { approach } from './hero'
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

it.each(['machine', 'house'] as const)(
  'walks from the bench to %s and stops there',
  (destination) => {
    for (const [w, h] of [
      [390, 844],
      [1440, 900],
      [844, 390],
    ] as const) {
      const stage = layout(w, h)
      const start = approach(stage, destination, 0)
      const end = approach(stage, destination, 1)
      expect([start.x, start.y]).toEqual([stage.seat, stage.base])
      expect(end.x).toBe(stage.actors[destination].x + (destination === 'house' ? -15 : 34))
      expect(end.y).toBe(stage.actors[destination].y + 6)
      expect(approach(stage, destination, 2)).toEqual(end)
      for (let i = 0; i <= 10; i++) {
        const step = approach(stage, destination, i / 10)
        expect(step.y).toBeLessThan(stage.h)
        expect(step.y).toBeGreaterThan(60)
      }
    }
  },
)
