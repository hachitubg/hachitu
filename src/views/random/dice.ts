export type Point = { x: number; y: number }
export function score(values: number[]) {
  const sum = values.reduce((a, b) => a + b, 0)
  const label =
    values.length !== 3
      ? ''
      : values.every((n) => n === values[0])
        ? 'Bộ ba'
        : sum >= 11
          ? 'Tài'
          : 'Xỉu'
  return { sum, label, text: values.join(' + ') + ' = ' + sum + (label ? ' · ' + label : '') }
}
export function lift(offset: Point, velocity: Point, width: number) {
  const distance = Math.hypot(offset.x, offset.y)
  const speed = distance ? (offset.x * velocity.x + offset.y * velocity.y) / distance : 0
  return distance >= width * 0.36 || (distance >= width * 0.13 && speed > 0.48)
}
// Centers in percent of the dish. The cup covers the entire resting footprint.
const layout = [
  [[50, 50]],
  [
    [35, 46],
    [65, 54],
  ],
  [
    [50, 34],
    [34, 61],
    [66, 62],
  ],
  [
    [36, 36],
    [64, 36],
    [36, 64],
    [64, 64],
  ],
  [
    [32, 32],
    [68, 32],
    [50, 50],
    [32, 68],
    [68, 68],
  ],
  [
    [28, 39],
    [50, 39],
    [72, 39],
    [28, 61],
    [50, 61],
    [72, 61],
  ],
] as const
const sizes = [30, 22, 21, 19, 15, 14] as const
export function placement(n: number, i: number) {
  const [x, y] = layout[n - 1]![i]!
  return { left: x + '%', top: y + '%', width: sizes[n - 1] + '%' }
}
