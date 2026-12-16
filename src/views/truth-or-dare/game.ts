import defaults from './decks.json'
export type Kind = 'truth' | 'dare'
export type Deck = (typeof defaults)[number]
export type Card = { type: Kind; text: string; name: string }
export const presets = defaults
export const key = 'hachitu.truth.decks.v1'
export function parseDeck(raw: string): Deck {
  let data: Record<string, unknown>
  try {
    data = JSON.parse(
      raw
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/, ''),
    )
  } catch {
    throw Error('Chưa đọc được JSON. Hãy dán đủ nội dung từ dấu { đến dấu }.')
  }
  const name = typeof data?.name === 'string' ? data.name.trim() : ''
  if (!name || name.length > 48) throw Error('Tên bộ bài cần từ 1 đến 48 ký tự.')
  function lines(kind: Kind) {
    const list: unknown = data[kind]
    const label = kind === 'truth' ? 'Thật' : 'Thách'
    if (!Array.isArray(list) || !list.length || list.length > 200)
      throw Error('Cần từ 1 đến 200 lá ' + label + '.')
    return [
      ...new Set(
        list.map((s: unknown, i) => {
          if (typeof s !== 'string' || !s.trim() || s.trim().length > 400)
            throw Error('Lá ' + label + ' số ' + (i + 1) + ' cần từ 1 đến 400 ký tự.')
          return s.trim().replace(/\s+/g, ' ')
        }),
      ),
    ]
  }
  return { name, icon: '✨', hint: 'Bộ của mình', truth: lines('truth'), dare: lines('dare') }
}
export function promptFor(topic: string) {
  return `Hãy tạo bộ bài Thật hay Thách bằng tiếng Việt về chủ đề “${topic.trim() || 'Hội bạn thân'}”. Viết 10 câu hỏi Thật và 10 thử thách vui, sáng tạo, không trùng nhau. Dùng tình huống cụ thể, làm được tại chỗ trong 30 giây, không nguy hiểm, không gây áp lực, không đụng chạm hay tiết lộ thông tin riêng tư. Tên bộ tối đa 48 ký tự, mỗi lá tối đa 400 ký tự. Chỉ trả về một đối tượng JSON hợp lệ, không Markdown, đúng cấu trúc sau:
{"name":"Tên bộ bài","truth":["Câu hỏi 1","Câu hỏi 2"],"dare":["Thử thách 1","Thử thách 2"]}`
}
export function poolFor(decks: Deck[], type: Kind) {
  const cards = new Map<string, Card>()
  for (const deck of decks)
    for (const text of deck[type]) cards.set(text, { type, text, name: deck.name })
  return [...cards.values()]
}
export function createDraw(decks: Deck[]) {
  const pools = { truth: poolFor(decks, 'truth'), dare: poolFor(decks, 'dare') }
  const remaining: Record<Kind, Card[]> = { truth: [], dare: [] }
  const last: Partial<Record<Kind, Card>> = {}
  return (type: Kind) => {
    const pile = remaining[type]
    if (!pile.length) pile.push(...pools[type])
    // Avoid repeating the last card as a new cycle starts.
    let index = Math.floor(Math.random() * pile.length)
    if (pile.length > 1 && pile[index] === last[type]) index = (index + 1) % pile.length
    const card = pile.splice(index, 1)[0]!
    last[type] = card
    return card
  }
}
