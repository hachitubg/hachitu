import { describe, it, expect } from 'vitest'
import {
  newMatch,
  apply,
  choose,
  legalMoves,
  actor,
  coast,
  goal,
  gate,
  finished,
  player,
  maxRound,
  value,
  rent,
  resale,
  canBuild,
  type Game,
  type Match,
} from './engine'

function table(game: Game, quick = true, count = 2) {
  return newMatch(
    game,
    quick,
    'normal',
    Array.from({ length: count }, (_, id) => ({ name: 'P' + id, color: id, bot: !!id })),
  )
}
function roll(m: Match, n: number) {
  return apply(m, { type: 'roll' }, () => (n - 0.5) / 6)
}
function seeded(seed: number) {
  let state = seed
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 2 ** 32
  }
}
describe('Đường đua', () => {
  it('có hai lựa chọn ngay lượt đầu mọi ván nhanh', () => {
    for (let count = 2; count <= 4; count++)
      for (let face = 1; face <= 6; face++) {
        const m = table('horse', true, count)
        roll(m, face)
        expect(legalMoves(m)).toHaveLength(2)
      }
  })
  it('xuất ngựa, đá và không đi xuyên qua quân khác', () => {
    const m = table('horse')
    player(m).horses = [3, -1]
    m.players[1]!.horses = [39, 44]
    roll(m, 6)
    expect(legalMoves(m).map((x) => x.id)).toEqual([1])
    expect(apply(m, { type: 'move', id: 0 })).toBe(false)
    apply(m, { type: 'move', id: 1 })
    expect(m.players[1]!.horses[0]).toBe(-1)
    expect(m.turn).toBe(0)
    expect(player(m).captures).toBe(1)
    expect(apply(m, { type: 'move', id: 1 })).toBe(false)
  })
  it('về đúng đích, cho phép cả hai ngựa kết thúc', () => {
    const m = table('horse')
    player(m).horses = [goal, goal - 2]
    roll(m, 2)
    apply(m, { type: 'move', id: 1 })
    expect(finished(m, player(m))).toBe(2)
    expect(m.winners).toEqual([0])
    expect(roll(m, 3)).toBe(false)
  })
  it('truyền thống phải đỗ ở cửa rồi leo đúng bậc', () => {
    const m = table('horse', false)
    player(m).horses = [goal, goal - 1, goal - 2, gate - 1]
    roll(m, 2)
    expect(m.turn).toBe(1)
    roll(m, 2)
    roll(m, 1)
    apply(m, { type: 'move', id: 3 })
    expect(player(m).horses[3]).toBe(gate)
    roll(m, 2)
    apply(m, { type: 'move', id: 3 })
    roll(m, 2)
    roll(m, 3)
    apply(m, { type: 'move', id: 3 })
    expect(m.winners).toEqual([0])
  })
})
describe('Vịnh Hachi', () => {
  it('hai người có thể trả giá qua lại nhưng không tự hạ giá khi không có người mua', () => {
    const m = table('city')
    roll(m, 1)
    apply(m, { type: 'skip' })
    apply(m, { type: 'bid' })
    expect(actor(m)).toBe(0)
    apply(m, { type: 'bid' })
    apply(m, { type: 'pass' })
    expect(m.lots[2]!.owner).toBe(0)
    expect(m.players[0]!.money).toBe(1560 - 147)
    const b = table('city')
    roll(b, 1)
    apply(b, { type: 'skip' })
    apply(b, { type: 'pass' })
    expect(b.phase).toBe('roll')
    expect(b.lots[2]!.owner).toBe(-1)
  })
  it('tiền thuê dự kiến khớp khi mua đủ cặp và xây nhà', () => {
    const m = table('city')
    m.lots[1]!.owner = 0
    roll(m, 1)
    const projected = rent(m, 2, 0, 0)
    apply(m, { type: 'buy' })
    expect(rent(m, 2)).toBe(projected)
    m.turn = 0
    const upgraded = rent(m, 2, 1)
    apply(m, { type: 'build', id: 2 })
    expect(rent(m, 2)).toBe(upgraded)
  })
  it('nhận thưởng qua cảng và tung đôi, nâng một lần, thưởng cặp', () => {
    const m = table('city')
    player(m).pos = 26
    roll(m, 2)
    expect(player(m).money).toBe(1800)
    expect(roll(m, 1)).toBe(false)
    apply(m, { type: 'buy' })
    expect(m.players[0]!.money).toBe(1620)
    expect(value(m, 0)).toBe(1800)
    m.turn = 0
    m.lots[1]!.owner = 0
    expect(rent(m, 2)).toBe(76)
    expect(apply(m, { type: 'build', id: 2 })).toBe(true)
    expect(canBuild(m, 1)).toBe(false)
    expect(rent(m, 2)).toBe(149)
    expect(resale(m, 2)).toBe(189)
  })
  it('đấu giá luân phiên và trả đúng giá trúng', () => {
    const m = table('city', true, 3)
    roll(m, 1)
    apply(m, { type: 'skip' })
    expect(actor(m)).toBe(1)
    apply(m, { type: 'bid' })
    expect(actor(m)).toBe(2)
    apply(m, { type: 'bid' })
    expect(actor(m)).toBe(0)
    apply(m, { type: 'pass' })
    expect(actor(m)).toBe(1)
    apply(m, { type: 'pass' })
    expect(m.lots[2]!.owner).toBe(2)
    expect(m.players[2]!.money).toBe(1500 - 117 - 30)
    expect(m.turn).toBe(1)
    expect(m.sale).toBeNull()
  })
  it('không bắt buộc người hết tiền mua đất', () => {
    const m = table('city')
    m.players.forEach((p) => (p.money = 0))
    roll(m, 1)
    expect(apply(m, { type: 'buy' })).toBe(false)
    apply(m, { type: 'skip' })
    expect(m.phase).toBe('roll')
    expect(m.lots[2]!.owner).toBe(-1)
  })
  it('bán tài sản, thanh toán phần còn lại rồi mới phá sản', () => {
    const m = table('city')
    player(m).money = 0
    m.lots[1]!.owner = 0
    m.lots[2] = { owner: 1, level: 3 }
    roll(m, 1)
    expect(m.phase).toBe('debt')
    expect(apply(m, { type: 'sell', id: 2 })).toBe(false)
    apply(m, { type: 'sell', id: 1 })
    expect(m.winners).toEqual([1])
    expect(m.players[1]!.money).toBe(1500 + 60 + 112)
    expect(m.players[0]!.out).toBe(true)
  })
  it('tàu nhanh đi thêm ba ô rồi giải quyết phí cầu', () => {
    const m = table('city')
    player(m).pos = 12
    roll(m, 1)
    expect(m.players[0]!.pos).toBe(17)
    expect(m.players[0]!.money).toBe(1470)
  })
})
describe('Mô phỏng ván đầy đủ', () => {
  for (const game of ['city', 'horse'] as const)
    for (const quick of [true, false])
      for (const n of [2, 3, 4]) {
        it(game + ' ' + (quick ? 'nhanh' : 'dài') + ' · ' + n + ' người, mọi độ khó', () => {
          for (let i = 0; i < 12; i++) {
            let m = table(game, quick, n)
            m.skill = (['easy', 'normal', 'hard'] as const)[i % 3]!
            const rng = seeded(i + 1)
            let actions = 0
            while (m.phase !== 'done' && actions++ < 5000) {
              if (actions % 40 === 0) m = JSON.parse(JSON.stringify(m))
              if (m.players[actor(m)]!.out || !apply(m, choose(m, rng), rng))
                throw Error(JSON.stringify(m))
            }
            expect(m.phase).toBe('done')
            expect(m.round).toBeLessThanOrEqual(maxRound(m))
            expect(m.winners.length).toBeGreaterThan(0)
            expect(m.players.every((p) => p.money >= 0 && p.pos >= 0 && p.pos < coast.length)).toBe(
              true,
            )
            expect(m.log.length).toBeLessThanOrEqual(30)
          }
        })
      }
})
