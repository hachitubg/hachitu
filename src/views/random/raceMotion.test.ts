import { it, expect } from 'vitest'
import { durations, racePlan, countdown } from './raceMotion'
it('uses every animation and preserves the order of actual distances at the finish', () => {
  for (const seconds of durations) {
    const plan = racePlan(12, seconds)
    expect(plan.duration + countdown).toBe(seconds)
    const result = plan.order.map((i) => plan.sample(i, plan.duration))
    expect(result.map((r) => r.distance)).toEqual(
      result.map((r) => r.distance).sort((a, b) => b - a),
    )
    expect(result.every((r) => r.crossed)).toBe(true)
    for (const i of plan.order) {
      const frames = Array.from({ length: Math.floor(plan.duration * 10) }, (_, j) =>
        plan.sample(i, j / 10),
      )
      expect(new Set(frames.map((r) => r.kind))).toEqual(new Set(['run', 'dash', 'tired', 'trip']))
      expect(frames.every((r, j) => !j || r.distance >= frames[j - 1]!.distance)).toBe(true)
    }
  }
})
it('keeps overhead names clear while runners weave and cross in podium order', () => {
  for (let n = 2; n <= 12; n++) {
    const plan = racePlan(n, 15)
    const arrivals: number[] = []
    let clear = true
    for (let k = 0; k <= plan.duration * 60; k++) {
      const pack = Array.from({ length: n }, (_, i) => plan.sample(i, k / 60))
      for (const [i, a] of pack.entries()) {
        if (a.crossed && k / 60 < plan.duration - plan.sprint) throw Error('Crossing before sprint')
        if (a.crossed && !arrivals.includes(i)) arrivals.push(i)
        for (const b of pack.slice(i + 1)) {
          if (Math.abs(a.x - b.x) < plan.spacing - 3 && Math.abs(a.y - b.y) < plan.size + 29)
            clear = false
        }
      }
    }
    expect(clear).toBe(true)
    expect(arrivals).toEqual(plan.order)
  }
})
