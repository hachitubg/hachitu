import { describe, it, expect } from 'vitest'
import { createGame, addPlayer, decks, play, removePlayer } from '../../../server/truth/game.mjs'
describe('Truth or Dare', () => {
  it('provides distinct cards in balanced packs', () => {
    const cards = decks.flatMap((d) => [...d.truth, ...d.dare])
    expect(new Set(cards).size).toBe(cards.length)
    for (const d of decks) expect(d.truth.length).toBe(d.dare.length)
  })
  it('rejects empty selections, duplicates and solo starts', () => {
    expect(() => createGame([])).toThrow(/bộ bài/)
    const g = createGame([0])
    addPlayer(g, 'Tú')
    expect(() => addPlayer(g, ' tú ')).toThrow(/đã có/)
    expect(play(g, 'start')).toBe(false)
  })
  it('cycles each chosen category without repeats or redrawing a turn', () => {
    const g = createGame([1, 2])
    addPlayer(g, 'A')
    addPlayer(g, 'B')
    play(g, 'start')
    const seen = new Set()
    for (let i = 0; i < 20; i++) {
      expect(play(g, 'truth')).toBe(true)
      expect(g.packs).toContain(g.card?.pack)
      seen.add(g.card?.text)
      expect(play(g, 'dare')).toBe(false)
      play(g, 'next')
    }
    expect(seen.size).toBe(20)
    expect(play(g, 'truth')).toBe(true)
    expect(g.used.truth).toHaveLength(1)
  })
  it('passes the turn safely when players leave', () => {
    const g = createGame([0])
    for (const n of ['A', 'B', 'C']) addPlayer(g, n)
    play(g, 'start')
    play(g, 'next')
    play(g, 'random')
    removePlayer(g, 0)
    expect(g.players[g.turn]).toBe('B')
    expect(g.card).toBeTruthy()
    removePlayer(g, 0)
    expect(g.round).toBe(0)
    expect(g.card).toBeNull()
  })
})
