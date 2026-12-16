// Round the net balances once, after all shared expenses and loans.
// Assign the remaining đồng by fractional part, preserving member order on ties.
export function wholeDong(balances: Record<string, number>) {
  const rows = Object.entries(balances).map(([id, value]) => {
    const amount = Math.floor(value)
    return { id, amount, fraction: value - amount }
  })
  const remainder = -rows.reduce((total, row) => total + row.amount, 0)
  rows.sort((a, b) => b.fraction - a.fraction)
  const result: Record<string, number> = {}
  rows.forEach(({ id, amount }, index) => {
    result[id] = amount + (index < remainder ? 1 : 0)
  })
  return result
}
