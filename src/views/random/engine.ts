const range = 2 ** 32
export function pick(n: number) {
  if (!Number.isInteger(n) || n < 1 || n > range) throw new RangeError('Khoảng chọn không hợp lệ')
  const a = new Uint32Array(1)
  do {
    crypto.getRandomValues(a)
  } while (a[0]! >= range - (range % n))
  return a[0]! % n
}
export function shuffled<T>(items: readonly T[]) {
  const a = items.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = pick(i + 1)
    ;[a[i], a[j]] = [a[j]!, a[i]!]
  }
  return a
}
export function numbers(lo: number, hi: number, count: number, unique: boolean) {
  const size = hi - lo + 1
  if (
    ![lo, hi, count].every(Number.isInteger) ||
    lo < -999999 ||
    hi > 999999 ||
    size < 1 ||
    count < 1 ||
    count > 100 ||
    (unique && count > size)
  )
    throw new RangeError('Kiểm tra khoảng số và số lượng.')
  const out: number[] = []
  while (out.length < count) {
    const v = lo + pick(size)
    if (!unique || !out.includes(v)) out.push(v)
  }
  return out
}
export const suits = ['♠', '♣', '♦', '♥']
export const faces = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
export function rank(i: number, high: boolean, compare: boolean) {
  const face = i % 13
  return i >= 52 ? 60 : (high && !face ? 13 : face) * 4 + (compare ? Math.floor(i / 13) : 0)
}
export function face(i: number) {
  return i >= 52 ? 'Joker' : faces[i % 13]! + suits[Math.floor(i / 13)]!
}
export const colors = [
  '#f94b61',
  '#24bcfa',
  '#ffb426',
  '#30df9a',
  '#bb73ff',
  '#ff88c2',
  '#22dce2',
  '#f88544',
]
export function color(i: number) {
  return colors[i % colors.length]!
}
export function lines(text: string) {
  return text
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean)
}
