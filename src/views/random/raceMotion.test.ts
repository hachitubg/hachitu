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
    expect(result.filter((r) => r.nose > 324).map((r) => r.rank)).toEqual([0])
    for (const i of plan.order) {
      const frames = Array.from({ length: Math.floor(plan.duration * 10) }, (_, j) =>
        plan.sample(i, j / 10),
      )
      expect(new Set(frames.map((r) => r.kind))).toEqual(new Set(['run', 'dash', 'tired', 'trip']))
      expect(frames.every((r, j) => !j || r.distance >= frames[j - 1]!.distance)).toBe(true)
    }
  }
})
