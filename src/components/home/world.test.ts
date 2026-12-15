import { expect, it } from 'vitest'
import { periodAt } from './world'
it.each([
  [0, 'night'],
  [5, 'night'],
  [6, 'morning'],
  [11, 'morning'],
  [12, 'day'],
  [16, 'day'],
  [17, 'dusk'],
  [18, 'dusk'],
  [19, 'night'],
  [23, 'night'],
] as const)('selects scenery at %i:00', (hour, expected) => {
  expect(periodAt(hour)).toBe(expected)
})
