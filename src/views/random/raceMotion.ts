import { pick, shuffled } from './engine'
export const durations = [15, 30, 60]
export const countdown = 1.8
const hz = 60
type Action = 'dash' | 'tired' | 'trip' | 'run'
const random = () => pick(10000) / 10000
export const finishLine = 300
export const fieldHeight = (n: number) => (n <= 3 ? 270 : n <= 6 ? 338 : 420)
const clamp = (x: number) => Math.min(1, Math.max(0, x))

// Simulate the whole field once. Pause, skip and frame rate never change the podium.
export function racePlan(count: number, seconds: number) {
  const duration = seconds - countdown
  const length = Math.round(duration * hz)
  const runners = Array.from({ length: count }, () => {
    const phase = random() * Math.PI * 2
    const events: { start: number; span: number; kind: Action }[] = []
    const actions: Action[] = ['dash', 'tired', 'trip']
    let bag: Action[] = []
    for (let start = 0.85; start < duration - 4.55; start += 3.3) {
      if (!bag.length) bag = shuffled(actions)
      const kind = bag.pop()!
      events.push({ start: start + random() * 1.1, span: kind === 'trip' ? 0.92 : 1.55, kind })
    }
    const distance = new Float32Array(length + 1)
    let event = 0
    for (let k = 1; k <= length; k++) {
      const time = k / hz
      if (events[event] && time > events[event]!.start + events[event]!.span) event++
      const e = events[event]
      const power = e ? Math.sin(Math.PI * clamp((time - e.start) / e.span)) : 0
      const pace = 1 + 0.16 * Math.sin(phase + time * 1.65) + 0.1 * Math.sin(phase * 3 + time * 3.2)
      const speed = Math.max(
        0.025,
        pace + power * (e?.kind === 'dash' ? 0.72 : e?.kind === 'trip' ? -1.28 : -0.48),
      )
      distance[k] = distance[k - 1]! + (speed * 135) / hz
    }
    return { phase, events, distance }
  })
  const order = shuffled(runners.map((_, i) => i)).sort(
    (a, b) => runners[b]!.distance[length]! - runners[a]!.distance[length]!,
  )
  const ranks = runners.map((_, i) => order.indexOf(i))
  const means = Array.from(
    { length: length + 1 },
    (_, k) => runners.reduce((sum, r) => sum + r.distance[k]!, 0) / count,
  )
  const height = fieldHeight(count)
  const size = count <= 3 ? 72 : count <= 6 ? 59 : 46
  const spacing = count <= 3 ? 106 : count <= 6 ? 92 : 72
  const rows = count <= 3 ? 2 : count <= 6 ? 3 : 4
  const rowOrder = shuffled(Array.from({ length: rows }, (_, i) => i))
  const interval = Math.max(spacing / rows, Math.min(115, (259 - spacing / 2) / (count - 1)))
  const sprint = 2.9
  const start = Math.round((duration - sprint) * hz)
  const step = (finishLine - 260 + interval * (count - 1) + size * 0.65) / sprint
  // Trace paths back from a staggered sprint. Reserve a rectangle for each
  // runner AND its name. Sliding along a blocked axis lets runners pass.
  const paths = runners.map((_, i) => {
    const x = new Float32Array(length + 1),
      y = new Float32Array(length + 1)
    const rank = ranks[i]!
    const drift = (height / rows - size - 32) * 0.46
    for (let k = start; k <= length; k++) {
      x[k] = 260 - rank * interval + (step * (k - start)) / hz
      y[k] =
        ((rowOrder[rank % rows]! + 0.5) * height) / rows +
        drift * Math.sin(runners[i]!.phase + ((k - start) * 2) / hz)
    }
    return { x, y }
  })
  const halfHeight = (size + 32) / 2
  for (let k = start - 1; k >= 0; k--) {
    const t = k / hz
    for (const { x, y } of paths) {
      x[k] = x[k + 1]!
      y[k] = y[k + 1]!
    }
    for (const [i, path] of paths.entries()) {
      const r = runners[i]!,
        { x, y } = path
      const gap = r.distance[k]! - means[k]!
      let targetX = 180 + 100 * Math.tanh(gap / 85) + 55 * Math.sin(t * 2 + r.phase)
      let targetY =
        height / 2 + (height / 2 - halfHeight) * Math.sin(t * (1.1 + i * 0.038) + r.phase)
      // Bend around neighbours before contact instead of settling into a queue.
      for (const other of paths) {
        if (path === other) continue
        const u = (x[k]! - other.x[k]!) / spacing,
          v = (y[k]! - other.y[k]!) / (2 * halfHeight)
        const force = Math.max(0, 1.53 - Math.hypot(u, v)) * 135
        targetX += force * (u - v * 0.87)
        targetY += force * (v + u * 0.87)
      }
      targetX = Math.max(spacing / 2, Math.min(360 - spacing / 2, targetX))
      targetY = Math.max(halfHeight, Math.min(height - halfHeight, targetY))
      const steer = (v: number) => Math.max(-125, Math.min(125, v * 3)) / hz
      let dx = steer(targetX - x[k]!),
        dy = steer(targetY - y[k]!)
      for (const other of paths) {
        if (path === other) continue
        const u = x[k]! - other.x[k]!,
          v = y[k]! - other.y[k]!
        if (Math.abs(u + dx) < spacing && Math.abs(v) < halfHeight * 2) dx = 0
      }
      for (const other of paths) {
        if (path === other) continue
        const u = x[k]! - other.x[k]!,
          v = y[k]! - other.y[k]!
        if (Math.abs(v + dy) < halfHeight * 2 && Math.abs(u + dx) < spacing) dy = 0
      }
      x[k] = x[k]! + dx
      y[k] = y[k]! + dy
    }
  }
  function sample(i: number, time: number) {
    const r = runners[i]!
    const frame = clamp(time / duration) * length
    const k = Math.min(length - 1, Math.floor(frame))
    const fraction = frame - k
    const distance = r.distance[k]! * (1 - fraction) + r.distance[k + 1]! * fraction
    const event = r.events.find((e) => e.start <= time && time < e.start + e.span)
    const f = event ? (time - event.start) / event.span : 0
    const rank = ranks[i]!
    const lerp = (a: Float32Array) => a[k]! * (1 - fraction) + a[k + 1]! * fraction
    const x = lerp(paths[i]!.x),
      y = lerp(paths[i]!.y)
    return {
      x,
      y,
      crossed: frame >= start && x >= finishLine,
      distance,
      phase: r.phase,
      kind: event?.kind ?? 'run',
      f,
      rank,
    }
  }
  return { order, sample, duration, height, size, spacing, sprint }
}
