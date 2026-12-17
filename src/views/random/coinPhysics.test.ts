import { expect, it } from 'vitest'
import { releaseVelocity, advance, launch, project, radius, span, step, floor } from './coinPhysics'
it('uses the final flick rather than total distance or a stale sample', () => {
  const path = [
    { x: 210, y: 150, t: 0 },
    { x: 90, y: 300, t: 210 },
    { x: 180, y: 160, t: 284 },
  ]
  const v = releaseVelocity(path)
  expect(v.vx).toBeGreaterThan(0)
  expect(v.vy).toBeLessThan(0)
  expect(releaseVelocity([...path, { x: 180, y: 160, t: 390 }])).toEqual({ vx: 0, vy: 0 })
})
it('keeps hard throws in view and settles on both faces', () => {
  const sides = new Set()
  for (const vx of [-1200, 0, 1200])
    for (const vy of [-1380, 0, 950])
      for (const entropy of [0, 0.25, 0.5, 0.75]) {
        const s = launch(180, 144, 0, vx, vy, entropy)
        let onScreen = true
        for (let i = 0; i < 5 / step && !s.rest; i++) {
          advance(s)
          const pos = project(s.y)
          onScreen &&= s.x >= radius && s.x <= span - radius && pos.y >= pos.scale * radius
        }
        expect(onScreen).toBe(true)
        expect(s.rest).toBe(true)
        expect(s.y).toBe(floor)
        expect(Math.abs(Math.cos(s.angle))).toBeCloseTo(1)
        sides.add(Math.sign(Math.cos(s.angle)))
      }
  expect(sides.size).toBe(2)
})
it('flies higher with more momentum', () => {
  function apex(vy: number) {
    const s = launch(200, floor, 0, 0, vy, 0.5)
    while (s.vy < 0) advance(s)
    return project(s.y).y
  }
  expect(apex(-900)).toBeLessThan(apex(-450))
})

it('keeps the coin centered under the pointer at a high release without clipping the apex', () => {
  for (const y of [radius, 84, 122, floor]) {
    expect(project(y, y)).toEqual({ y, scale: 1 })
    for (let h = y; h > -600; h -= 10) {
      const p = project(h, y)
      expect(p.y).toBeGreaterThanOrEqual(radius * p.scale)
    }
  }
})
