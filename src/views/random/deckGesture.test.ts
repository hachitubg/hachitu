import { expect, it } from 'vitest'
import { deckGesture, dealFrom } from './deckGesture'
it('distinguishes a tap, a lift, a sideways shuffle and an abandoned drag', () => {
  expect(deckGesture(2, 4)).toBe('draw')
  expect(deckGesture(-42, -80)).toBe('draw')
  for (const x of [-70, 70]) expect(deckGesture(x, -10)).toBe('shuffle')
  expect(deckGesture(0, 60)).toBe('cancel')
  expect(deckGesture(20, 0)).toBe('cancel')
})
it('deals the touched card first without duplicating or losing cards', () => {
  for (const n of [52, 54]) {
    const deck = Array.from({ length: n }, (_, i) => i)
    const hands = dealFrom(deck, 6, 12, 4)
    expect(hands[0]![0]).toBe(6)
    expect(hands.every((h) => h.length === 4)).toBe(true)
    expect(deck.length).toBe(n - 48)
    expect(new Set([...hands.flat(), ...deck]).size).toBe(n)
    expect(dealFrom(deck, 0, 1, deck.length).flat().length).toBe(n - 48)
    expect(deck).toHaveLength(0)
  }
})
