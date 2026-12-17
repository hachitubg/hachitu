import { pick, shuffled } from './engine'
export type Point = { x: number; y: number }
export const pegs = Array.from({ length: 8 }, (_, row) =>
  Array.from({ length: row % 2 ? 7 : 8 }, (_, i) => ({
    x: 43 + 42 * i + 21 * (row % 2),
    y: 100 + 40 * row,
  })),
)
  .flat()
  .filter(
    (p) =>
      ![
        { x: 105, y: 199 },
        { x: 255, y: 281 },
      ].some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 56),
  )
export const gears = [
  { x: 105, y: 199, d: 1 },
  { x: 255, y: 281, d: -1 },
]
export const rails = [
  [0, 380, 151, 488],
  [360, 380, 209, 488],
  [0, 120, 56, 144],
  [360, 200, 315, 220],
]
export const step = 0.008
export function rotor(g: (typeof gears)[number], t: number, j: number) {
  const a = t * 2.2 * g.d + (j * Math.PI) / 2
  return [g.x, g.y, g.x + 44 * Math.cos(a), g.y + 44 * Math.sin(a)]
}
// Solve contacts at 125 Hz before playback so skipping and slow devices see the same finish.
export function simulate(n: number) {
  const radius = n > 18 ? 6 : 10
  const order = shuffled(Array.from({ length: n }, (_, i) => i))
  const balls = order.map((id, i) => ({
    id,
    x:
      180 +
      ((i % 12) - (Math.min(n - Math.floor(i / 12) * 12, 12) - 1) / 2) *
        Math.min(28, 285 / Math.min(12, n)),
    y: 53 - Math.floor(i / 12) * (radius * 2 + 2),
    vx: pick(161) - 80,
    vy: pick(30),
  }))
  const frames: Point[][] = []
  let winner = -1
  for (let k = 0; k < 2000; k++) {
    const t = k * step
    const blades = gears.flatMap((g) => [0, 1, 2, 3].map((j) => ({ g, line: rotor(g, t, j) })))
    const before = balls.map((b) => b.y)
    let first = 2
    for (const [i, b] of balls.entries()) {
      b.vy += step * 620
      b.x += step * b.vx
      b.y += step * b.vy
      function hit(x: number, y: number, r: number, vx = 0, vy = 0) {
        const dx = b.x - x,
          dy = b.y - y,
          dist = Math.hypot(dx, dy) || 0.001
        if (dist >= radius + r) return
        const nx = dx / dist,
          ny = dy / dist
        b.x += nx * (radius + r - dist)
        b.y += ny * (radius + r - dist)
        const bounce = 1.52 * Math.min(0, (b.vx - vx) * nx + (b.vy - vy) * ny)
        b.vx -= bounce * nx
        b.vy -= bounce * ny
      }
      function line(coords: number[], speed = 0) {
        const [x = 0, y = 0, X = 0, Y = 0] = coords,
          dx = X - x,
          dy = Y - y
        const f = Math.min(1, Math.max(0, ((b.x - x) * dx + (b.y - y) * dy) / (dx * dx + dy * dy)))
        hit(x + dx * f, y + dy * f, 5, -speed * dy * f, speed * dx * f)
      }
      for (const p of pegs) hit(p.x, p.y, 5)
      for (const rail of rails) line(rail)
      for (const blade of blades) line(blade.line, blade.g.d * 2.2)
      for (let j = 0; j < i; j++) {
        const other = balls[j]!
        const dx = b.x - other.x,
          dy = b.y - other.y,
          d = Math.hypot(dx, dy)
        if (!d || d >= 2 * radius) continue
        const nx = dx / d,
          ny = dy / d,
          s = (2 * radius - d) / 2
        b.x += s * nx
        b.y += s * ny
        other.x -= s * nx
        other.y -= s * ny
        const push = Math.min(0, (b.vx - other.vx) * nx + (b.vy - other.vy) * ny) * 0.83
        b.vx -= push * nx
        b.vy -= push * ny
        other.vx += push * nx
        other.vy += push * ny
      }
      if (b.x < radius || b.x > 360 - radius) {
        b.x = Math.min(360 - radius, Math.max(radius, b.x))
        b.vx *= -0.72
      }
      b.vx = Math.min(340, Math.max(-340, b.vx * 0.999))
      b.vy = Math.min(420, Math.max(-300, b.vy))
      if (b.y > 484) {
        b.x = Math.max(155, Math.min(205, b.x))
        b.vx += (180 - b.x) * 0.35
      }
    }
    // Resolve all pair contacts before checking sub-frame order at the cup.
    for (const [i, b] of balls.entries()) {
      const prev = before[i]!
      if (b.y >= 503) {
        const fraction = (503 - prev) / (b.y - prev)
        if (fraction < first) {
          first = fraction
          winner = b.id
        }
      }
    }
    frames.push(balls.map((b) => ({ x: b.x, y: b.y })))
    if (winner >= 0) break
  }
  return { balls, frames, winner, radius }
}

// Ease only the last part of playback. The contact simulation is unchanged.
export function playback(p: number) {
  const tail = Math.max(0, (p - 0.65) / 0.35)
  return p === 1 ? 1 : (p - 0.14 * tail * tail) / 0.86
}
