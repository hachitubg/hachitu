import { it, expect } from 'vitest'
import { wholeDong } from './settlement'
it('conserves the total for uneven bills and small debts', () => {
  for (let members = 2; members <= 20; members++) {
    for (const cost of [1, 2, 10, 100000, 245001]) {
      const balances: Record<string, number> = {}
      for (let i = 0; i < members; i++) balances[i] = (i === 0 ? cost : 0) - cost / members
      const rounded = wholeDong(balances)
      expect(Object.values(rounded).reduce((a, b) => a + b, 0)).toBe(0)
      for (const [id, n] of Object.entries(rounded)) {
        expect(Number.isInteger(n)).toBe(true)
        expect(Math.abs(n - balances[id]!)).toBeLessThan(1)
      }
    }
  }
})
