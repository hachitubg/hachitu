import { it, expect } from 'vitest'
import { collections } from './collections'
import { createDraw, parseDeck, poolFor } from './game'
it('ships four fully playable starter sets with 80 distinct cards', () => {
  const decks = collections.map((d) => parseDeck(JSON.stringify(d)))
  expect(decks).toHaveLength(4)
  const draw = createDraw(decks)
  for (const type of ['truth', 'dare'] as const) {
    expect(poolFor(decks, type)).toHaveLength(40)
    expect(new Set(Array.from({ length: 40 }, () => draw(type).text)).size).toBe(40)
  }
})
