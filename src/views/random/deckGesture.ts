export function deckGesture(x: number, y: number) {
  if (Math.hypot(x, y) < 10) return 'draw'
  if (Math.abs(x) >= 42 && Math.abs(x) > Math.abs(y)) return 'shuffle'
  if (y <= -26 && -y >= Math.abs(x)) return 'draw'
  return 'cancel'
}
export function dealFrom(pile: number[], index: number, seats: number, per: number) {
  // Promote only the card touched. Leave the remaining shuffled order intact.
  const [chosen] = pile.splice(index, 1)
  pile.unshift(chosen!)
  return Array.from({ length: seats }, () => pile.splice(0, per))
}
