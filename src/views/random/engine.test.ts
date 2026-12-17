import { it, expect, vi, afterEach } from 'vitest'
import { rank, lines, numbers, face, shuffled } from './engine'
import { simulate, playback } from './marbles'
import { race } from './arena'
afterEach(() => vi.restoreAllMocks())
it('trims pasted lines but preserves repeated entries and internal spaces', () => {
  expect(lines(' Hà Nội \r\n\nTú\n Tú ')).toEqual(['Hà Nội', 'Tú', 'Tú'])
})
it('samples both endpoints and rejects impossible draws', () => {
  expect(numbers(-5, 5, 11, true).sort((a, b) => a - b)).toEqual(
    Array.from({ length: 11 }, (_, i) => i - 5),
  )
  expect(numbers(0, 0, 3, false)).toEqual([0, 0, 0])
  expect(() => numbers(1, 2, 3, true)).toThrow(RangeError)
  expect(() => numbers(3, 2, 1, false)).toThrow(RangeError)
})
it('shuffles a full pack and applies ace and suit choices', () => {
  const deck = shuffled(Array.from({ length: 52 }, (_, i) => i))
  expect(new Set(deck.map(face)).size).toBe(52)
  expect(rank(0, true, false)).toBeGreaterThan(rank(12, true, false))
  expect(rank(0, false, false)).toBeLessThan(rank(1, false, false))
  expect(rank(0, true, false)).toBe(rank(39, true, false))
  expect(rank(0, true, true)).toBeLessThan(rank(39, true, true))
  expect(rank(52, true, true)).toBeGreaterThan(rank(39, true, true))
})
it('draws the entire field beyond the line before showing the podium', () => {
  const sprites = {} as HTMLImageElement
  for (const n of [2, 4, 12]) {
    const scene = race(
      Array.from({ length: n }, (_, i) => String(i)),
      [sprites],
      Array.from({ length: n }, (_, i) => i % 4),
      15,
    )
    const drawImage = vi.fn()
    const noop = () => undefined
    const c = {
      canvas: {
        ownerDocument: {
          createElement: () => ({ getContext: () => ({ scale: noop, fillRect: noop }) }),
        },
      },
      drawImage,
      fillRect: noop,
      clearRect: noop,
      roundRect: noop,
      beginPath: noop,
      fill: noop,
      fillText: noop,
      measureText: () => ({ width: 20 }),
    } as unknown as CanvasRenderingContext2D
    expect(scene.paint(c, 1)).toBe(n)
    const crossed = drawImage.mock.calls
      .filter((args) => args[0] === sprites)
      .flatMap((args, i) => (args[5] > 300 ? [i] : []))
    expect(crossed).toHaveLength(n)
    expect(new Set(scene.order).size).toBe(n)
  }
})
it('uses the first crossing of the cup after all contacts', () => {
  let seed = 4567
  vi.spyOn(crypto, 'getRandomValues').mockImplementation((a) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    ;(a as Uint32Array)[0] = seed
    return a
  })
  for (const n of [2, 4, 12, 24, 48]) {
    const { frames, balls, winner } = simulate(n)
    expect(winner).toBeGreaterThanOrEqual(0)
    expect(frames.slice(0, -1).every((row) => row.every((p) => p.y < 503))).toBe(true)
    const id = balls.findIndex((b) => b.id === winner)
    expect(frames[frames.length - 1]![id]!.y).toBeGreaterThanOrEqual(503)
    expect(Math.abs(frames[frames.length - 1]![id]!.x - 180)).toBeLessThanOrEqual(25)
  }
})
it('slows near the cup without skipping the last frame', () => {
  const steps = Array.from({ length: 101 }, (_, i) => playback(i / 100))
  expect(steps[0]).toBe(0)
  expect(steps[100]).toBe(1)
  expect(steps.every((p, i) => !i || p > steps[i - 1]!)).toBe(true)
  expect(1 - steps[99]!).toBeLessThan(steps[1]! / 2)
})
