import { it, expect } from 'vitest'
import { nextDraw, reelOffset } from './numberSeries'
it('reveals every number once over a single-value series and then starts a new one', () => {
  let rest: number[] = []
  const results: number[] = []
  for (let i = 0; i < 5; i++) {
    const draw = nextDraw(-2, 2, 5, true, true, rest)
    expect(draw.shown).toHaveLength(1)
    results.push(...draw.shown)
    rest = draw.remaining
    expect(rest).toHaveLength(4 - i)
  }
  expect(results.sort((a, b) => a - b)).toEqual([-2, -1, 0, 1, 2])
  expect(nextDraw(-2, 2, 5, true, true, rest).remaining).toHaveLength(4)
})
it('supports zero and duplicates in both modes, rejects impossible unique series', () => {
  expect(nextDraw(0, 0, 3, false, false, [])).toEqual({ shown: [0, 0, 0], remaining: [] })
  expect(nextDraw(0, 0, 3, false, true, [])).toEqual({ shown: [0], remaining: [0, 0] })
  expect(() => nextDraw(1, 2, 3, true, true, [])).toThrow(RangeError)
})
it('starts on the prior digit and stops on the target without overrunning the strip', () => {
  for (let from = 0; from < 10; from++)
    for (let to = 0; to < 10; to++) {
      expect(reelOffset(0, 0, 6, from, to)).toBe(from)
      expect(reelOffset(1, 5, 6, from, to)).toBe(to)
      expect(reelOffset(0.8, 0, 6, from, to)).toBe(to)
      for (let k = 0; k < 100; k++) expect(reelOffset(k / 100, 5, 6, from, to)).toBeLessThan(39)
    }
})
