import { ink, cream, sin, round, abs, PI, type Pen, type Scene } from './pixels'

// Palette-indexed hair and fringe. Each cell is one world pixel.
const hair = [
  '...............###....##........',
  '...........####ccc####ac##......',
  '......##.##cclllccccclaacc##....',
  '.....#cc#clllccccbbbcccbaacc#...',
  '.....#bcllccbbbbbaaabbcccbba#...',
  '...##acccccbbbcccbbbaaabcbba##..',
  '..#clccbbbcccbbbbbaccbbabbbacc#.',
  '.#cbabbcclcbbbaaaaabbcbaabbab#..',
  '.#aabbcbccbaabbbbbbbaabbaabbba#.',
  '..#abbbbbbaabbbccbbbaabbaaaaba#.',
  '.#abbccbaaabbccbaabbbbaaaabbba#.',
  '#abbbbaaaabbaabaaaabbaaabbbbba#.',
  '.#aaaaaabbaaaabaaasaaabaaaabba#.',
  '.#abaaabaaaassaassssaaassaaaba#.',
  '..#aaaaassssssaasssssasssssaaa#.',
  '..#aassssssssssssssssssssssaa#..',
  '..#aassssssssssssssssssssssaa#..',
  '..#aa......................aa#..',
  '...#a......................a#...',
]
const colors: Record<string, string> = {
  '#': ink,
  a: '#51212d',
  b: '#863125',
  c: '#c45529',
  l: '#ffab52',
  s: '#eb8353',
}
function face(p: Pen, t: number, smile: boolean, side: boolean) {
  const { oval, box, line } = p
  oval(0, -43, 14, 14, ink)
  oval(0, -43, 13, 13, '#ce6041')
  oval(0, -43, 12, 12, '#ffab65')
  oval(0, -42, 11, 10, '#ffcd8f')
  for (const d of [-1, 1]) {
    oval(13 * d, -39, 2, 3, ink)
    oval(13 * d, -39, 1, 2, '#ee8553')
  }
  hair.forEach((row, i) => {
    for (let j = 0; j < row.length; j++) {
      const color = colors[row.charAt(j)]
      if (color) box(j - 16, i - 60, 1, 1, color)
    }
  })
  p.c.save()
  if (side) p.c.translate(2, 0)
  for (const x of [-11, 1]) {
    box(x, -45, 10, 7, ink)
    box(x + 1, -44, 8, 7, ink)
    box(x + 1, -44, 8, 5, '#f7b787')
    box(x + 1, -44, 8, 1, '#ca7870')
    line(x + 1, -42, x + 3, -44, '#fff0c4')
    if (smile || t % 3.9 < 0.16) {
      box(x + 4, -41, 3, 1, ink)
      if (smile) box(x + 5, -42, 1, 1, ink)
    } else {
      box(x + 4 + (side ? 1 : 0), -43, 3, 4, ink)
      box(x + 4 + (side ? 1 : 0), -43, 1, 1, '#fff')
    }
    box(x + 2, -47, 5, 1, '#7a3327')
    box(x + 3, -36, 4, 1, '#ff866e')
  }
  box(-2, -44, 4, 2, ink)
  box(-2, -35, 4, 1, ink)
  if (smile) {
    box(-2, -35, 4, 2, ink)
    box(-1, -34, 2, 1, '#ff675b')
  }
  p.c.restore()
}

function hoodie(p: Pen) {
  const { box, oval, line } = p
  oval(0, -25, 12, 9, ink)
  box(-11, -26, 23, 15, ink)
  box(-9, -25, 19, 12, '#57388b')
  box(-7, -23, 11, 9, '#7651ad')
  box(-8, -15, 17, 2, '#422658')
  for (const d of [-1, 1]) {
    line(d * 9, -31, 0, -26, ink, 2)
    line(d * 8, -30, 0, -26, '#ac76d8')
    box(d * 3, -25, 1, 5, cream)
  }
  box(-1, -26, 1, 14, '#432560')
}

export function tu(p: Pen, t: number, wave: boolean) {
  const { box, frame, oval, line, glow } = p
  for (const x of [-10, 3]) {
    frame(x, -15, 8, 14, '#463350')
    box(x + 1, -14, 5, 2, '#716387')
    frame(x - 1, -6, 10, 6, '#54315d')
    box(x, -2, 8, 2, cream)
    box(x + 2, -5, 4, 1, '#ffa753')
  }
  hoodie(p)
  p.c.save()
  p.c.translate(0, round(sin(t * 2.4) * 0.7))
  face(p, t, wave, false)
  p.c.restore()
  const coffee = !wave && t % 10 > 7.5
  for (const d of [-1, 1]) {
    let x = d * 8,
      y = -22 + round(sin(t * 14 + d) * 1.5)
    if (d === 1 && wave) {
      x = 19 + round(sin(t * 15) * 3)
      y = -43
    }
    if (d === 1 && coffee) {
      x = 9
      y = -34
    }
    line(d * 11, -26, x, y, ink, 5)
    line(d * 11 + 1, -25, x + 1, y + 1, '#7d51ab', 3)
    oval(x + 1, y, 3, 3, ink)
    oval(x + 1, y, 2, 2, '#ffbd7d')
    if (coffee && d === 1) {
      frame(x - 7, y - 2, 9, 8, cream)
      box(x - 6, y - 1, 7, 1, '#683842')
      for (let i = 0; i < 3; i++) box(x - 3 + sin(t * 6 + i), y - 5 - i * 3, 2, 2, '#fffad4bb')
    }
  }
  frame(-15, -22, 26, 13, '#493f70')
  box(-14, -21, 24, 1, '#c89afa')
  box(-14, -20, 1, 10, '#9780d3')
  box(-16, -10, 30, 2, '#b4a6f7')
  p.heart(-2, -19, '#7dfff2')
  glow(-2, -21, 13, '#82c5ff55')
  if (wave) p.star(18, -51 + round(sin(t * 7)), 2)
}

export type Trip = 'machine' | 'house'
export function approach(s: Scene, destination: Trip, age: number) {
  const arcade = destination === 'machine'
  const target = s.actors[destination]
  const progress = Math.min(age / 0.76, 1)
  const k = progress * progress * (3 - 2 * progress)
  const x = s.seat + (target.x + (arcade ? 34 : -15) - s.seat) * k
  // Step around the bench before approaching the target.
  const y = s.base + (target.y + 6 - s.base) * k + sin(progress * PI) * 16
  return { x: round(x), y: round(y), progress, arcade }
}

export function walk(p: Pen, age: number, left: boolean) {
  const { c, box, line, oval } = p
  const beat = sin(age * 26),
    stride = round(beat * 6)
  if (left) c.scale(-1, 1)
  oval(0, 0, 12, 2, '#1c11267f')
  for (const d of [-1, 1]) {
    const foot = stride * d,
      y = -5 - round(Math.max(0, sin(age * 26 + PI / 2) * d) * 5)
    line(d * 3 - 3, -16, foot - 3, y, ink, 6)
    line(d * 3 - 2, -15, foot - 2, y, '#544469', 4)
    box(foot - 3, y, 9, 5, ink)
    box(foot - 2, y + 1, 6, 2, '#c96038')
    box(foot - 2, y + 3, 8, 1, cream)
  }
  c.translate(0, -round(abs(beat) * 2))
  hoodie(p)
  face(p, age, false, true)
  const hand = -stride - 5
  line(-9, -26, hand, -18, ink, 6)
  line(-8, -25, hand + 1, -18, '#8d60cd', 4)
  oval(hand + 2, -15, 3, 3, ink)
  oval(hand + 2, -15, 2, 2, '#ffb37c')
}
