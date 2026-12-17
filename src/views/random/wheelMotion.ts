export const turn = 2 * Math.PI
export type Sample = { angle: number; time: number }

// Unwrap each movement across atan2's -π / +π seam.
export function delta(from: number, to: number) {
  const d = to - from
  return Math.atan2(Math.sin(d), Math.cos(d))
}
export function velocity(samples: Sample[]) {
  const end = samples[samples.length - 1]!
  const cutoff = end.time - 95
  let i = samples.length - 1
  while (i > 0 && samples[i]!.time > cutoff) i--
  const a = samples[i]!,
    b = samples[i + 1] ?? a
  const fraction = Math.max(0, cutoff - a.time) / Math.max(1, b.time - a.time)
  const distance = end.angle - a.angle - (b.angle - a.angle) * fraction
  const speed = (1000 * distance) / Math.max(16, end.time - Math.max(cutoff, a.time))
  return 24 * Math.tanh(speed / 24)
}
export function selected(angle: number, n: number) {
  return ((-Math.round((angle * n) / turn) % n) + n) % n
}
export function coast(start: number, speed: number, count: number) {
  // Integrate friction analytically so the stopping point is independent of frame rate.
  const drag = 3.9
  const travel = (speed * Math.abs(speed)) / (2 * drag)
  const slice = turn / count
  const end = Math.round((start + travel) / slice) * slice
  const seconds = Math.abs(speed) / drag
  // Once friction stops the wheel the spring-loaded pointer rests in the nearest slot.
  const duration = seconds + 0.4
  return {
    duration,
    end,
    at(progress: number) {
      if (progress >= 1) return end
      const t = duration * progress
      if (t < seconds) return start + speed * t * (1 - (0.5 * t) / seconds)
      const u = (t - seconds) / 0.4
      return start + travel + (end - start - travel) * (1 - (1 - u) ** 3 * Math.cos(5 * u))
    },
  }
}
