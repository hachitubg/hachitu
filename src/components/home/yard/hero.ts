import { sin, round, PI, type Scene } from './pixels'
export type Trip = 'machine' | 'house'
export function approach(s: Scene, destination: Trip, age: number) {
  const arcade = destination === 'machine'
  const target = s.actors[destination]
  const progress = Math.min(age / 0.76, 1)
  const k = progress * progress * (3 - 2 * progress)
  const x = s.seat + (target.x + (arcade ? 34 : -15) - s.seat) * k
  // Step around the bench before approaching the target.
  const y = s.base + (target.y + 6 - s.base) * k + sin(progress * PI) * 16
  return { x: round(x), y: round(y), progress, arcade }
}
