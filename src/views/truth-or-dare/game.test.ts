import { describe, it, expect } from 'vitest'
import { createDraw, poolFor, parseDeck, promptFor } from './game'
describe('Thật hay Thách', () => {
  it('starts without any built-in cards', () => {
    expect(poolFor([], 'truth')).toEqual([])
    expect(poolFor([], 'dare')).toEqual([])
  })
  it('accepts fenced AI output and removes duplicate lines', () => {
    const input = JSON.stringify({ name: ' Hội ', truth: ['A', ' A '], dare: ['B'] })
    const deck = parseDeck('```json\n' + input + '\n```')
    expect(deck.name).toBe('Hội')
    expect(deck.truth).toEqual(['A'])
    expect(promptFor('Tú')).toContain('Tú')
    expect(createDraw([deck])('dare')?.text).toBe('B')
  })
  it('rejects invalid inputs before saving', () => {
    expect(() => parseDeck('oops')).toThrow(/JSON/)
    expect(() => parseDeck('{"name":"A","truth":["Hi"],"dare":[]}')).toThrow(/Thách/)
    expect(() => parseDeck('{"name":"A","truth":[1]}')).toThrow(/Thật/)
  })
  it('cycles without duplicates when mixing decks', () => {
    const draw = createDraw([
      { name: 'Một', truth: ['A', 'B'], dare: ['C', 'D'] },
      { name: 'Hai', truth: ['B', 'E'], dare: ['D', 'F'] },
    ])
    for (const kind of ['truth', 'dare'] as const) {
      const cards = new Set(Array.from({ length: 3 }, () => draw(kind)?.text))
      expect(cards.size).toBe(3)
      expect(cards.has(draw(kind)?.text)).toBe(true)
    }
  })
})
it('does not repeat the same card when redrawing across cycles', () => {
  const draw = createDraw([{ name: 'Test', truth: ['A', 'B'], dare: ['C'] }])
  let previous = draw('truth')
  for (let i = 0; i < 12; i++) {
    const card = draw('truth')
    expect(card.text).not.toBe(previous.text)
    expect(draw('dare').text).toBe('C')
    previous = card
  }
})
