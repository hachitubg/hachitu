// World coordinates are independent of the display's pixel density.
export const span = 400,
  radius = 60,
  floor = 298,
  step = 1 / 180
const gravity = 1640
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max))
export type Sample = { x: number; y: number; t: number }
export function releaseVelocity(points: Sample[]) {
  const last = points[points.length - 1]!
  // Ignore the wind-up. Interpolate the oldest segment for low-frequency touch events.
  const start = last.t - 82
  let i = points.length - 1
  while (i > 0 && points[i]!.t > start) i--
  const a = points[i]!,
    b = points[i + 1] ?? a
  const f = clamp((start - a.t) / Math.max(1, b.t - a.t), 0, 1)
  const dt = Math.max(16, last.t - Math.max(start, a.t)) / 1000
  const vx = (last.x - a.x - (b.x - a.x) * f) / dt
  const vy = (last.y - a.y - (b.y - a.y) * f) / dt
  const speed = Math.hypot(vx, vy)
  if (speed < 32) return { vx: 0, vy: 0 }
  const scale = (1380 * Math.tanh(speed / 1280)) / speed
  return { vx: vx * scale, vy: vy * scale }
}
export function launch(
  x: number,
  y: number,
  angle: number,
  vx: number,
  vy: number,
  entropy: number,
) {
  const speed = Math.hypot(vx, vy)
  // Vary the impulse at release, not the result displayed at rest.
  const spin = (vx < 0 ? -1 : 1) * (6 + speed * 0.015 + entropy * 10)
  return {
    x,
    y,
    vx,
    vy,
    angle,
    spin,
    tilt: clamp(vx / 1500, -0.75, 0.75),
    target: null as number | null,
    rest: false,
  }
}
export type Flight = ReturnType<typeof launch>
export function advance(s: Flight) {
  if (s.rest) return 0
  let hit = 0
  s.x += s.vx * step
  if (s.x < radius || s.x > span - radius) {
    s.x = clamp(s.x, radius, span - radius)
    hit = Math.abs(s.vx)
    s.vx *= -0.61
    s.tilt *= -0.65
  }
  if (s.target === null) {
    s.vy += gravity * step
    s.y += s.vy * step
    s.angle += s.spin * step
    if (s.y >= floor && s.vy >= 0) {
      hit = Math.max(hit, s.vy)
      s.y = floor
      s.vy *= -0.41
      s.spin *= 0.57
      s.vx *= 0.69
      if (Math.abs(s.vy) < 100) {
        s.target = Math.round((s.angle + s.spin * 0.06) / Math.PI) * Math.PI
        s.vy = 0
      }
    }
  } else {
    // Damped rocking around the nearest stable face.
    s.spin += ((s.target - s.angle) * 370 - 21 * s.spin) * step
    s.angle += s.spin * step
    s.vx *= Math.exp(-12 * step)
    s.tilt *= Math.exp(-9 * step)
    if (Math.abs(s.target - s.angle) < 0.008 && Math.abs(s.spin) < 0.13 && Math.abs(s.vx) < 2) {
      s.angle = s.target
      s.rest = true
      s.tilt = 0
    }
  }
  return hit
}
// Compress only the high part of the arc so a hard flick stays visible.
export function project(y: number, releaseY = floor) {
  const boundary = Math.min(124, releaseY)
  const distance = Math.max(0, boundary - y)
  const zoom = distance / (distance + 92)
  return { y: distance ? boundary - (boundary - 32) * zoom : y, scale: 1 - 0.52 * zoom }
}
