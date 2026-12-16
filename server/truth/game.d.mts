export type Kind = 'truth' | 'dare'
export type Action = Kind | 'start' | 'reset' | 'random' | 'next'
export type Game = {
  packs: number[]
  players: string[]
  turn: number
  round: number
  revision: number
  card: null | { type: Kind; text: string; pack: number }
  used: Record<Kind, string[]>
}
export const decks: { name: string; icon: string; hint: string; truth: string[]; dare: string[] }[]
export function createGame(packs: number[]): Game
export function addPlayer(game: Game, name: string): void
export function removePlayer(game: Game, index: number): void
export function play(game: Game, action: Action): boolean
