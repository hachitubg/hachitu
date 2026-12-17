/// <reference lib="es2022.intl" />
// Preserve both ends, especially distinguishing words or numbers at the end of a line.
const splitter =
  typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('vi', { granularity: 'grapheme' })
    : null
export function fitLabel(name: string, limit: number, measure: (s: string) => number) {
  if (measure(name) <= limit) return name
  const units = splitter ? Array.from(splitter.segment(name), (s) => s.segment) : Array.from(name)
  let keep = Math.min(units.length - 1, 32)
  while (keep >= 2) {
    const left = Math.round(keep * 0.54)
    const candidate =
      units.slice(0, left).join('').trimEnd() +
      '…' +
      units
        .slice(left - keep)
        .join('')
        .trimStart()
    if (measure(candidate) <= limit) return candidate
    keep--
  }
  return '…'
}
// Adjacent numbers sit at different radii so two-digit labels never share a sliver.
export function badgeRadius(index: number, total: number) {
  if (total <= 40) return 132
  if (total <= 60) return index % 2 ? 106 : 143
  const band = index === total - 1 && index % 3 === 0 ? 1 : index % 3
  return 147 - 34 * band
}
export function searchKey(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').trim()
}
