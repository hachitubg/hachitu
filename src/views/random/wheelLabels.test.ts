import { it, expect } from 'vitest'
import { fitLabel, searchKey, badgeRadius } from './wheelLabels'
it('preserves the ends of long entries without squeezing short labels', () => {
  const size = (s: string) => Array.from(s).length
  expect(fitLabel('Hà Nội', 9, size)).toBe('Hà Nội')
  const label = fitLabel('Nguyễn Thị Minh Anh 123', 10, size)
  expect(label.length).toBeLessThanOrEqual(10)
  expect(label).toMatch(/^Ngu.*….*123$/)
  expect(searchKey(' Đặng Thị Tú ')).toBe('dang thi tu')
})
it('separates adjacent badges around the seam on crowded wheels', () => {
  for (let n = 61; n <= 100; n++) {
    for (let i = 0; i < n; i++) expect(badgeRadius(i, n)).not.toBe(badgeRadius((i + 1) % n, n))
  }
})
