import decks from './decks.json' with { type: 'json' }
export { decks }
export function createGame(packs) {
  if (
    !Array.isArray(packs) ||
    !packs.length ||
    packs.length > decks.length ||
    packs.some((i) => !Number.isInteger(i) || !decks[i])
  )
    throw Error('Chọn ít nhất một bộ bài.')
  return {
    packs: [...new Set(packs)],
    players: [],
    turn: 0,
    round: 0,
    card: null,
    used: { truth: [], dare: [] },
    revision: 0,
  }
}
export function addPlayer(game, name) {
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 24)
    throw Error('Nhập tên từ 1 đến 24 ký tự.')
  name = name.trim()
  if (game.players.length >= 20) throw Error('Phòng đã đủ 20 người.')
  if (game.players.some((n) => n.toLowerCase() === name.toLowerCase()))
    throw Error('Tên này đã có người dùng.')
  game.players.push(name)
  game.revision++
}
export function removePlayer(game, index) {
  if (index < 0 || index >= game.players.length) return
  game.players.splice(index, 1)
  if (index === game.turn) game.card = null
  if (index < game.turn) game.turn--
  if (game.turn >= game.players.length) game.turn = 0
  if (game.players.length < 2) {
    game.card = null
    game.turn = game.round = 0
  }
  game.revision++
}
export function play(game, action) {
  if (game.players.length < 2) return false
  if (!game.round) {
    if (action !== 'start') return false
    game.round = 1
  } else if (action === 'reset') {
    game.round = game.turn = 0
    game.card = null
    game.used = { truth: [], dare: [] }
  } else if (action === 'next') {
    game.card = null
    game.turn = (game.turn + 1) % game.players.length
    game.round++
  } else {
    if (game.card || !['truth', 'dare', 'random'].includes(action)) return false
    const type = action === 'random' ? (Math.random() < 0.5 ? 'truth' : 'dare') : action
    const pool = game.packs.flatMap((pack) =>
      decks[pack][type].map((text) => ({ pack, text, type })),
    )
    const used = game.used[type]
    if (used.length === pool.length) used.length = 0
    const available = pool.filter((card) => !used.includes(card.text))
    game.card = available[Math.floor(Math.random() * available.length)]
    used.push(game.card.text)
  }
  game.revision++
  return true
}
