import { numbers } from './engine'

// The remaining values belong only to this configuration and are never logged in advance.
export function nextDraw(
  lo: number,
  hi: number,
  total: number,
  unique: boolean,
  single: boolean,
  remaining: number[],
) {
  const pool = single && remaining.length ? remaining : numbers(lo, hi, total, unique)
  return {
    shown: single ? pool.slice(0, 1) : pool,
    remaining: single ? pool.slice(1) : [],
  }
}

// The strip runs over whole cycles, with an independent stopping time for each reel.
export function reelOffset(
  progress: number,
  index: number,
  count: number,
  from: number,
  to: number,
) {
  const t = Math.min(1, progress / (0.58 + (0.42 * (index + 1)) / count))
  const distance = 20 + ((to - from + 10) % 10)
  const eased = 1 - (1 - t) ** 3 * (1 + 3 * t)
  const settle = t > 0.85 ? 0.12 * Math.sin(((t - 0.85) / 0.15) * Math.PI) : 0
  return t === 1 ? to : from + distance * eased + settle
}
