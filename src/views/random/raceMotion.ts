import { pick, shuffled } from './engine'
export const durations = [15, 30, 60]
export const countdown = 1.8
const hz = 60
type Action = 'dash' | 'tired' | 'trip' | 'run'
const random = () => pick(10000) / 10000
const smooth = (x: number) => x * x * (3 - 2 * x)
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
    for (let start = 0.85; start < duration - 2.6; start += 3.3) {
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
  function sample(i: number, time: number) {
    const r = runners[i]!
    const frame = clamp(time / duration) * length
    const k = Math.min(length - 1, Math.floor(frame))
    const fraction = frame - k
    const distance = r.distance[k]! * (1 - fraction) + r.distance[k + 1]! * fraction
    const gap = distance - means[k]! * (1 - fraction) - means[k + 1]! * fraction
    const event = r.events.find((e) => e.start <= time && time < e.start + e.span)
    const f = event ? (time - event.start) / event.span : 0
    const rank = ranks[i]!
    const sprint = smooth(clamp((time - duration + 1.65) / 1.65))
    const pack = 201 + 65 * Math.tanh(gap / 60)
    const target = rank === 0 ? 344 : 316 - (110 * rank) / count
    const nose = pack + (target - pack) * sprint
    return { nose, distance, phase: r.phase, kind: event?.kind ?? 'run', f, rank }
  }
  return { order, sample, duration }
}
