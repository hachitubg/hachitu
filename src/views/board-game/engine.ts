// All player decisions (including the bots) use the same legal actions.
// Animations are a view of the last transition, never a source of game state.
export type Game = 'horse' | 'city'
export type Phase = 'roll' | 'move' | 'offer' | 'auction' | 'debt' | 'done'
export type Skill = 'easy' | 'normal' | 'hard'
export interface Seat {
  name: string
  color: number
  bot: boolean
}
export interface Player extends Seat {
  horses: number[]
  captures: number
  money: number
  pos: number
  out: boolean
}
export interface Lot {
  owner: number
  level: number
}
export interface Match {
  version: 1
  mode: Game
  quick: boolean
  skill: Skill
  players: Player[]
  turn: number
  round: number
  phase: Phase
  dice: number[]
  lots: Lot[]
  debt: { receiver: number; amount: number } | null
  sale: { queue: number[]; bid: number; leader: number } | null
  built: boolean
  log: string[]
  winners: number[]
}
export type Action =
  | { type: 'roll' | 'buy' | 'skip' | 'bid' | 'pass' }
  | { type: 'move' | 'sell' | 'build'; id: number }
export const titles = { horse: 'Cờ cá ngựa', city: 'Cờ tỷ phú' }
export const colors = [
  { label: 'Đỏ', main: '#d95745', light: '#f4876c', dark: '#993e2e', tint: '#f4cabb' },
  { label: 'Xanh dương', main: '#3785bd', light: '#69b5dd', dark: '#245480', tint: '#c4e0ef' },
  { label: 'Xanh lá', main: '#35996d', light: '#73bd87', dark: '#266846', tint: '#cce4cd' },
  { label: 'Vàng', main: '#e2a329', light: '#ffd260', dark: '#96600d', tint: '#f7e4ad' },
]
export const ring = 52
export const gate = ring - 1
export const goal = gate + 6
export const maxRound = (m: Match) => (m.mode === 'city' ? (m.quick ? 12 : 28) : m.quick ? 70 : 160)
export const player = (m: Match) => m.players[m.turn]!
export const actor = (m: Match) => m.sale?.queue[0] ?? m.turn
export const track = (color: number, step: number) => (color * 13 + step) % ring
export const faces = (m: Match) => m.dice.reduce((s, d) => s + d, 0)
export const lucky = (roll: number) => roll === 1 || roll === 6

// A circuit of four coastal regions. Each has two pairs of waterfront properties.
export type Place = {
  name: string
  kind: 'port' | 'market' | 'gift' | 'tax' | 'boat' | 'park' | 'lot'
  group: number
  price: number
}
const stop = (name: string, kind: Place['kind']): Place => ({ name, kind, price: 0, group: -1 })
const land = (name: string, group: number, price: number): Place => ({
  name,
  group,
  price,
  kind: 'lot',
})
export const coast = [
  stop('Bến cảng', 'port'),
  land('Cát Bà', 0, 160),
  land('Hạ Long', 0, 180),
  stop('Kho báu', 'gift'),
  land('Sa Pa', 1, 200),
  stop('Phí cầu', 'tax'),
  land('Hà Giang', 1, 220),
  stop('Lễ hội', 'park'),
  land('Đà Nẵng', 2, 240),
  land('Hội An', 2, 260),
  stop('Chợ phiên', 'market'),
  land('Huế', 3, 280),
  stop('Kho báu', 'gift'),
  land('Đồng Hới', 3, 300),
  stop('Tàu nhanh', 'boat'),
  land('Đà Lạt', 4, 320),
  land('Nha Trang', 4, 340),
  stop('Phí cầu', 'tax'),
  land('Mũi Né', 5, 360),
  stop('Chợ phiên', 'market'),
  land('Vũng Tàu', 5, 380),
  stop('Lễ hội', 'park'),
  land('Cần Thơ', 6, 400),
  land('Cà Mau', 6, 420),
  stop('Kho báu', 'gift'),
  land('Phú Quốc', 7, 440),
  stop('Phí cầu', 'tax'),
  land('Sài Gòn', 7, 460),
]
export const districts = [
  '#1192c7',
  '#9d60da',
  '#ff705a',
  '#e7559f',
  '#1caa7b',
  '#dc9131',
  '#5c71df',
  '#158d91',
]
export function newMatch(mode: Game, quick: boolean, skill: Skill, seats: Seat[]): Match {
  const players = seats.map((s) => ({
    ...s,
    horses: quick ? [0, 7] : [-1, -1, -1, -1],
    captures: 0,
    money: 1500,
    pos: 0,
    out: false,
  }))
  return {
    version: 1,
    mode,
    quick,
    skill,
    players,
    turn: 0,
    round: 1,
    phase: 'roll',
    dice: [],
    debt: null,
    sale: null,
    lots: coast.map(() => ({ owner: -1, level: 0 })),
    built: false,
    log: [
      mode === 'horse'
        ? quick
          ? 'Hai ngựa mỗi đội đã sẵn sàng trên đường đua.'
          : 'Tung 1 hoặc 6 để đưa ngựa ra sân.'
        : 'Mỗi người có 1.500 xu lập nghiệp.',
    ],
    winners: [],
  }
}

export function inventory(m: Match, id: number) {
  return m.lots.flatMap((lot, i) => (lot.owner === id ? [i] : []))
}
export function paired(m: Match, id: number) {
  const lot = m.lots[id]!
  return lot.owner >= 0 && m.lots[partner(id)]?.owner === lot.owner
}
export const buildCost = (id: number) => coast[id]!.price / 2
export const assetValue = (m: Match, id: number) =>
  coast[id]!.price + m.lots[id]!.level * buildCost(id)
export const resale = (m: Match, id: number) => Math.floor((assetValue(m, id) * 7) / 10)
export function partner(id: number) {
  return coast.findIndex((p, i) => p.group >= 0 && p.group === coast[id]!.group && i !== id)
}
export function rent(m: Match, id: number, level = m.lots[id]!.level, owner = m.lots[id]!.owner) {
  const pair = owner >= 0 && m.lots[partner(id)]?.owner === owner
  return Math.round(coast[id]!.price * [0.28, 0.55, 0.9, 1.35][level]! * (pair ? 1.5 : 1))
}
export function canBuild(m: Match, id: number) {
  const lot = m.lots[id]
  return (
    m.mode === 'city' &&
    m.phase === 'roll' &&
    !m.built &&
    lot?.owner === m.turn &&
    lot.level < 3 &&
    player(m).money >= buildCost(id)
  )
}
export function canSell(m: Match, id: number) {
  return (
    m.mode === 'city' && (m.phase === 'roll' || m.phase === 'debt') && m.lots[id]?.owner === m.turn
  )
}
export function nextBid(m: Match) {
  return m.sale?.bid ? m.sale.bid + 30 : Math.round(coast[player(m).pos]!.price * 0.65)
}
export function finished(m: Match, p: Player) {
  return p.horses.filter((x) => (m.quick ? x === goal : x >= gate + 3)).length
}
export function value(m: Match, i: number) {
  const p = m.players[i]!
  if (m.mode === 'horse') return p.horses.reduce((s, v) => s + v + 1, 0) + finished(m, p) * 300
  return p.out ? -1 : inventory(m, i).reduce((s, id) => s + assetValue(m, id), p.money)
}
export function ranking(m: Match) {
  return m.players.map((_, id) => id).sort((a, b) => value(m, b) - value(m, a))
}
function note(m: Match, msg: string) {
  m.log.unshift(msg)
  if (m.log.length > 30) m.log.pop()
}
function end(m: Match) {
  const order = ranking(m)
  m.phase = 'done'
  m.winners = order.filter((i) => value(m, i) === value(m, order[0]!))
}
function advance(m: Match, again = false) {
  if (m.players.filter((p) => !p.out).length <= 1) {
    end(m)
    return
  }
  m.phase = 'roll'
  m.built = false
  if (again) return
  do {
    m.turn = (m.turn + 1) % m.players.length
    if (!m.turn) {
      if (m.round >= maxRound(m)) {
        end(m)
        return
      }
      m.round++
    }
  } while (player(m).out)
}

export interface Move {
  id: number
  from: number
  dest: number
  knock?: { seat: number; horse: number }
}
export function legalMoves(m: Match): Move[] {
  if (m.mode !== 'horse' || m.phase !== 'move') return []
  const p = player(m),
    n = faces(m)
  const occupied = new Map<number, { seat: number; horse: number }>()
  m.players.forEach((a, seat) =>
    a.horses.forEach((x, horse) => {
      if (x >= 0 && x <= gate) occupied.set(track(a.color, x), { seat, horse })
    }),
  )
  const moves: Move[] = []
  p.horses.forEach((from, id) => {
    if (from === goal || (from === -1 && !lucky(n))) return
    let dest = from === -1 ? 0 : from + n
    if (!m.quick) {
      // In traditional play a horse must stop at the gate before climbing.
      if (from < gate && dest > gate) return
      if (from > gate) {
        if (from + 1 !== gate + n) return
        dest = from + 1
      }
    }
    if (dest > goal) return
    if (dest > gate && !(m.quick && dest === goal) && p.horses.includes(dest)) return
    for (let i = from + 1; i < dest && i <= gate; i++) {
      if (occupied.has(track(p.color, i))) return
    }
    const knock = dest <= gate ? occupied.get(track(p.color, dest)) : undefined
    if (knock?.seat === m.turn) return
    moves.push({ id, from, dest, knock })
  })
  return moves
}
function moveHorse(m: Match, move: Move) {
  const p = player(m)
  p.horses[move.id] = move.dest
  let msg = p.name + ' đưa ngựa ' + (move.id + 1)
  if (move.knock) {
    const other = m.players[move.knock.seat]!
    other.horses[move.knock.horse] = -1
    p.captures++
    msg = p.name + ' đá ngựa của ' + other.name + ' về chuồng!'
  } else if (move.dest === 0) msg += ' ra sân.'
  else if (move.dest > gate) msg += ' lên bậc ' + (move.dest - gate) + '.'
  else if (move.dest === gate) msg += ' đến cửa chuồng.'
  else msg += ' tiến ' + faces(m) + ' ô.'
  const again = lucky(faces(m))
  const won = finished(m, p) === p.horses.length
  note(m, msg + (again && !won ? ' Tung tiếp!' : ''))
  if (won) end(m)
  else advance(m, again)
}

function settle(m: Match) {
  const p = player(m),
    debt = m.debt!
  if (p.money < debt.amount && inventory(m, m.turn).length) {
    m.phase = 'debt'
    return
  }
  const paid = Math.min(debt.amount, p.money)
  p.money -= paid
  if (debt.receiver >= 0) m.players[debt.receiver]!.money += paid
  if (paid < debt.amount) {
    p.out = true
    note(m, p.name + ' phá sản và rời cuộc đua.')
  }
  m.debt = null
  advance(m)
}
function charge(m: Match, amount: number, receiver = -1) {
  m.debt = { amount, receiver }
  settle(m)
}
function landOn(m: Match, steps: number, random: () => number) {
  const p = player(m)
  const passed = p.pos + steps >= coast.length
  p.pos = (p.pos + steps) % coast.length
  if (passed) p.money += 240
  const at = coast[p.pos]!,
    lot = m.lots[p.pos]!
  const msg = p.name + (passed ? ' qua cảng (+240), đến ' : ' đến ') + at.name
  switch (at.kind) {
    case 'lot':
      if (lot.owner < 0) {
        m.phase = 'offer'
        note(m, msg + '. Giá ' + at.price + ' xu.')
        return
      }
      if (lot.owner !== m.turn) {
        const amount = rent(m, p.pos)
        note(m, msg + ', trả ' + amount + ' xu cho ' + m.players[lot.owner]!.name + '.')
        charge(m, amount, lot.owner)
        return
      }
      note(m, msg + ' của mình, thu 80 xu.')
      p.money += 80
      break
    case 'port':
      note(m, msg + '. Thưởng cập bến 100 xu.')
      p.money += 100
      break
    case 'boat':
      note(m, p.name + ' bắt tàu nhanh, tiến 3 ô.')
      landOn(m, 3, random)
      return
    case 'tax':
      note(m, msg + ', nộp 90 xu.')
      charge(m, 90)
      return
    case 'gift':
    case 'market': {
      const gifts = [
        ['tìm được ngọc trai', 180],
        ['nhận quà từ biển', 120],
        ['vớt được kho báu', 260],
      ] as const
      const market = [
        ['bán hết lô hàng', 160],
        ['sửa tàu sau bão', -120],
        ['được hoàn thuế', 100],
        ['mất hàng trên biển', -80],
      ] as const
      const events = at.kind === 'gift' ? gifts : market
      const [reason, amount] = events[Math.floor(random() * events.length)]!
      note(m, p.name + ' ' + reason + ' (' + (amount > 0 ? '+' : '') + amount + ' xu).')
      if (amount < 0) {
        charge(m, -amount)
        return
      }
      p.money += amount
      break
    }
    case 'park': {
      const bonus = 60 + inventory(m, m.turn).length * 25
      note(m, msg + ', nhận ' + bonus + ' xu.')
      p.money += bonus
    }
  }
  advance(m)
}
function resolveAuction(m: Match) {
  const sale = m.sale!
  while (sale.queue.length && m.players[sale.queue[0]!]!.money < nextBid(m)) sale.queue.shift()
  if (sale.queue.length) return
  const place = player(m).pos
  if (sale.leader >= 0) {
    const winner = m.players[sale.leader]!
    winner.money -= sale.bid
    m.lots[place]!.owner = sale.leader
    note(m, winner.name + ' trúng đấu giá ' + coast[place]!.name + ' với ' + sale.bid + ' xu.')
  } else note(m, coast[place]!.name + ' chưa có chủ.')
  m.sale = null
  advance(m)
}

// Returns false on stale or out-of-phase inputs, including repeated clicks.
export function apply(m: Match, action: Action, random: () => number = Math.random): boolean {
  if (m.phase === 'done') return false
  const p = player(m)
  switch (action.type) {
    case 'roll': {
      if (m.phase !== 'roll') return false
      const die = () => 1 + Math.floor(random() * 6)
      m.dice = m.mode === 'horse' ? [die()] : [die(), die()]
      if (m.mode === 'horse') {
        m.phase = 'move'
        if (!legalMoves(m).length) {
          note(
            m,
            p.name +
              ' tung ' +
              faces(m) +
              ', không có nước đi.' +
              (lucky(faces(m)) ? ' Tung tiếp!' : ''),
          )
          advance(m, lucky(faces(m)))
        }
      } else {
        if (m.dice[0] === m.dice[1]) {
          p.money += 60
          note(m, p.name + ' tung đôi, nhận 60 xu.')
        }
        landOn(m, faces(m), random)
      }
      break
    }
    case 'move': {
      const move = legalMoves(m).find((x) => x.id === action.id)
      if (!move) return false
      moveHorse(m, move)
      break
    }
    case 'buy': {
      const price = coast[p.pos]!.price
      if (m.phase !== 'offer' || p.money < price) return false
      p.money -= price
      m.lots[p.pos]!.owner = m.turn
      note(m, p.name + ' mua ' + coast[p.pos]!.name + ' với ' + price + ' xu.')
      advance(m)
      break
    }
    case 'skip': {
      if (m.phase !== 'offer') return false
      const queue = m.players
        .map((_, i) => (m.turn + i + 1) % m.players.length)
        .filter((i) => i !== m.turn && !m.players[i]!.out)
      m.sale = { queue, bid: 0, leader: -1 }
      m.phase = 'auction'
      resolveAuction(m)
      break
    }
    case 'bid':
    case 'pass': {
      if (m.phase !== 'auction' || !m.sale) return false
      const sale = m.sale
      const id = sale.queue[0]!
      if (action.type === 'pass') note(m, m.players[id]!.name + ' rời phiên đấu giá.')
      if (action.type === 'bid') {
        const bid = nextBid(m)
        if (m.players[id]!.money < bid) return false
        // The visitor may counter only after someone else opens bidding.
        if (sale.leader !== -1) sale.queue.push(sale.leader)
        else sale.queue.push(m.turn)
        note(m, m.players[id]!.name + ' trả ' + bid + ' xu cho ' + coast[p.pos]!.name + '.')
        sale.leader = id
        sale.bid = bid
      }
      sale.queue.shift()
      resolveAuction(m)
      break
    }
    case 'sell': {
      if (!canSell(m, action.id)) return false
      const money = resale(m, action.id)
      p.money += money
      m.lots[action.id] = { owner: -1, level: 0 }
      note(m, p.name + ' bán ' + coast[action.id]!.name + ', thu ' + money + ' xu.')
      if (m.debt) settle(m)
      break
    }
    case 'build': {
      if (!canBuild(m, action.id)) return false
      p.money -= buildCost(action.id)
      m.lots[action.id]!.level++
      m.built = true
      note(m, p.name + ' nâng cấp ' + coast[action.id]!.name + '.')
    }
  }
  return true
}

export function choose(m: Match, random: () => number = Math.random): Action {
  const turn = actor(m),
    p = m.players[turn]!
  const smart = m.skill === 'hard',
    easy = m.skill === 'easy'
  const reserve = easy ? 80 : smart ? 220 : 160
  const landId = player(m).pos
  const pair = m.lots[partner(landId)]?.owner === turn
  switch (m.phase) {
    case 'move': {
      const choices = legalMoves(m)
      if (easy) return { type: 'move', id: choices[Math.floor(random() * choices.length)]!.id }
      function score(move: Move) {
        let result = move.dest * 0.35 + (move.knock ? 62 : 0) + (move.from < 0 ? 15 : 0)
        if (move.dest === goal) result += 100
        if (move.dest > gate) result += move.dest * 0.6
        if (smart && move.dest <= gate) {
          const target = track(p.color, move.dest)
          for (const other of m.players)
            if (other !== p)
              for (const h of other.horses) {
                if (h >= 0 && h <= gate && (target - track(other.color, h) + ring) % ring <= 6)
                  result -= 9
              }
        }
        return result
      }
      return { type: 'move', id: choices.sort((a, b) => score(b) - score(a))[0]!.id }
    }
    case 'offer':
      return {
        type:
          p.money >= coast[landId]!.price + (pair ? 0 : reserve) && (!easy || random() > 0.35)
            ? 'buy'
            : 'skip',
      }
    case 'auction': {
      const limit = coast[landId]!.price * (pair ? 1.4 : easy ? 0.78 : 1)
      return { type: nextBid(m) <= Math.min(limit, p.money - reserve / 2) ? 'bid' : 'pass' }
    }
    case 'debt': {
      const ids = inventory(m, turn)
      const cost = (i: number) => resale(m, i) + (paired(m, i) ? 500 : 0)
      return { type: 'sell', id: ids.sort((a, b) => cost(a) - cost(b))[0]! }
    }
    case 'roll': {
      if (m.mode === 'city' && !m.built) {
        const roi = (i: number) => {
          const increase = rent(m, i, m.lots[i]!.level + 1) - rent(m, i)
          const soon = m.players.some((other, k) => {
            const distance = (i - other.pos + coast.length) % coast.length
            return k !== turn && !other.out && distance >= 2 && distance <= 12
          })
          return increase * (smart && soon ? 2 : 1)
        }
        const id = inventory(m, turn)
          .filter(
            (i) => canBuild(m, i) && p.money - buildCost(i) > (easy ? 600 : smart ? 350 : 450),
          )
          .sort((a, b) => roi(b) - roi(a))[0]
        if (id !== undefined) return { type: 'build', id }
      }
      return { type: 'roll' }
    }
    default:
      return { type: 'roll' }
  }
}
