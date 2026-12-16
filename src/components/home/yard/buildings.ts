import { abs, cream, ink, round, floor, sin, random, type Pen } from './pixels'

function paw(p: Pen, x: number, y: number, color = cream) {
  p.oval(x, y, 3, 2, color)
  for (let i = 0; i < 4; i++) p.box(x - 5 + i * 3, y - (i === 0 || i === 3 ? 4 : 6), 2, 2, color)
}

export function cabin(p: Pen, t: number, open: number, night: boolean) {
  const { box, frame, oval, line, star, glow } = p
  const rand = random(52)
  const tile = night ? '#60377c' : '#ba394e',
    highlight = night ? '#ab589c' : '#f36a50'
  const wood = night ? '#743d5b' : '#ab5236',
    light = night ? '#a55a61' : '#e4834a'
  oval(0, -1, 64, 6, '#160e346e')
  // Foundation and split log walls
  frame(-54, -62, 111, 59, '#4a283f')
  for (let i = 0; i < 9; i++) {
    const y = -58 + i * 6
    box(-52, y, 107, 5, wood)
    box(-51, y, 105, 1, light)
    for (let j = 0; j < 9; j++)
      box(rand() * 92 - 49, y + 1 + rand() * 2, rand() * 8, 1, '#692c4077')
  }
  for (const x of [-54, 12, 51]) {
    frame(x, -64, 6, 61, '#643042')
    box(x + 1, -58, 1, 52, light)
  }
  // Brick chimney with rising puffs
  frame(31, -100, 15, 37, '#7d5361')
  for (let i = 0; i < 7; i++) {
    box(32, -98 + i * 5, 13, 1, ink)
    box(36 + (i % 2) * 5, -98 + i * 5, 1, 5, ink)
  }
  frame(29, -103, 19, 6, '#ad7280')
  box(30, -102, 17, 1, cream)
  for (let i = 0; i < 6; i++) {
    const k = (t * 0.29 + i / 6) % 1
    p.c.globalAlpha = 0.58 * (1 - k)
    oval(38 + sin(k * 7) * 4 + k * 8, -105 - k * 28, 2 + round(4 * k), 2 + round(3 * k), '#fff2e7')
  }
  p.c.globalAlpha = 1
  // Staggered rows of roof tiles
  for (let i = 0; i < 10; i++) {
    const y = -96 + i * 4,
      x = -24 - i * 4
    box(x - 2, y - 1, 68 + i * 6, 7, ink)
    for (let j = 0; j < 65 + i * 6; j += 7) {
      box(x + j, y, 6, 4, rand() > 0.35 ? tile : '#8c365a')
      box(x + j, y, 6, 1, highlight)
      box(x + j, y, 1, 3, highlight)
      if (rand() > 0.68) box(x + j + 2, y + 1, 3, 1, '#ffae6966')
    }
  }
  frame(-57, -57, 120, 6, '#68304a')
  box(-56, -56, 118, 1, highlight)
  for (let i = 0; i < 41; i++) {
    box(-23 - i, -96 + i, 2 * i + 1, 1, i % 5 === 0 ? '#5f3040' : wood)
  }
  for (const d of [-1, 1]) {
    line(-26, -101, -26 + d * 44, -57, ink, 7)
    line(-25, -100, -25 + d * 44, -56, tile, 5)
    line(-24, -100, -24 + d * 44, -56, highlight, 2)
  }
  // Round paw window and flag
  oval(-23, -73, 11, 11, ink)
  oval(-23, -73, 9, 9, '#ffae44')
  oval(-23, -73, 8, 8, '#683044')
  paw(p, -23, -71)
  glow(-23, -73, 16, '#ffc54556')
  box(-24, -119, 2, 20, ink)
  box(-24, -119, 1, 19, '#ffbc61')
  oval(-23, -120, 2, 2, ink)
  star(-23, -120, 1)
  for (let i = 0; i < 22; i++) {
    const y = -118 + round(sin(i * 0.31 - t * 4) * 1.4)
    box(-22 + i, y, 1, 13, '#8e2747')
    box(-22 + i, y, 1, 11, '#f44364')
    box(-22 + i, y, 1, 1, '#ff9b68')
  }
  p.heart(-12, -115 + round(sin(3 - t * 4)), '#fff4ae')
  // Glazed side window, curtains and flower box
  frame(19, -46, 27, 30, '#603043')
  frame(21, -44, 23, 26, '#ffbb42')
  for (let i = 0; i < 3; i++) box(22, -43 + i * 8, 21, 7, i === 2 ? '#ff9f37' : '#ffeb88')
  for (let i = 0; i < 8; i++) {
    box(22, -43 + i, i < 5 ? 6 - i : 2, 1, tile)
    box(41, -43 + i, 2, 1, tile)
  }
  box(31, -44, 2, 26, '#863631')
  box(21, -33, 22, 2, '#863631')
  glow(32, -32, night ? 31 : 20, '#ffd63d88')
  frame(17, -19, 31, 6, wood)
  box(18, -18, 29, 1, light)
  for (let i = 0; i < 8; i++) {
    const u = 15 + i * 6,
      v = -53 + round(3 * sin(i * 0.45))
    line(u, v, u + 6, -53 + round(3 * sin((i + 1) * 0.45)), ink)
    oval(u, v + 2, 1, 1, i % 2 ? '#ffd43a' : '#fff7bb')
    glow(u, v + 1, 5 + sin(i + t * 2), '#ffbf3099')
  }
  // Door opens around the left hinge. Light falls onto the steps.
  frame(-39, -49, 32, 46, '#5e2834')
  frame(-37, -47, 28, 44, '#ffac3b')
  box(-35, -45, 24, 39, '#fff396')
  box(-35, -28, 24, 22, '#fa8c36')
  for (let i = 0; i < 3; i++) {
    frame(-40 - i * 3, -10 + i * 4, 34 + i * 6, 5, wood)
    box(-39 - i * 3, -9 + i * 4, 32 + i * 6, 1, '#ffbd69')
  }
  const width = round(25 - open * 21)
  frame(-36, -46, width, 40, '#7f3830')
  for (let i = 0; i < width - 2; i++)
    box(-35 + i, -45, 1, 37, i % 5 === 0 ? '#833132' : i % 5 === 1 ? light : wood)
  if (width >= 10) {
    frame(-34, -43, width - 4, 15, '#ffcd51')
    box(-33, -37, width - 6, 2, '#824033')
    box(-36 + width / 2, -42, 1, 13, '#862e2a')
    glow(-23, -37, 12, '#ffcb5099')
    frame(-34, -24, width - 4, 15, wood, '#752f2c')
  }
  oval(width - 39, -25, 2, 2, ink)
  star(width - 39, -26, 1)
  if (open > 0) {
    for (let i = 0; i < 15; i++) box(-35 - i * 0.6, -6 + i, round((23 + i) * open), 1, '#ffde7166')
    glow(-21, -23, 38, '#ffcf5699')
  }
  // Hanging copper lanterns
  for (const x of [-45, -1]) {
    box(x, -53, 1, 10, ink)
    frame(x - 4, -44, 9, 12, '#ff9429')
    box(x - 2, -43, 5, 9, cream)
    box(x - 5, -45, 11, 2, ink)
    box(x - 2, -33, 5, 3, ink)
    glow(x, -38, 16 + sin(t * 4 + x) * 2, '#ffaf24c9')
  }
  for (let j = 0; j < 85; j++) {
    const a = j < 40 ? rand() * 36 : rand() * 24,
      b = j < 40 ? 0 : 1
    const x = b ? 20 + a : 15 + rand() * 8 - (a < 10 ? 10 - a : 0),
      y = b ? -18 - rand() * 4 : -59 + a
    oval(x, y, 2, 2, '#244137')
    box(x - 1, y - 2, 3, 2, j % 3 ? '#64833a' : '#aaba43')
    if (j % 6 === 0) star(x, y, 1, '#ff8c86')
  }
  for (const x of [-51, 3, 54]) {
    frame(x - 5, -10, 11, 9, '#c75232')
    frame(x - 6, -12, 13, 4, '#f48242')
    for (let j = 0; j < 9; j++) {
      const u = x + rand() * 12 - 6,
        v = -12 - rand() * 7
      oval(u, v, 2, 2, '#334832')
      box(u - 1, v - 1, 2, 2, '#94bd38')
      if (j % 3 === 0) star(u, v, 1, '#ffbc67')
    }
  }
}

export function arcade(p: Pen, t: number, active: boolean, launch: number) {
  const { box, glow, frame, oval, line, star } = p
  const pink = '#fa5dcd',
    mint = '#74fff4'
  oval(0, 0, 29, 4, '#21133488')
  box(-16, -68, 16, 66, ink)
  box(-14, -65, 7, 62, '#462066')
  // Side panel, sloping bezel and control deck
  for (let i = 0; i < 17; i++) {
    const y = -69 - round(i * 0.6)
    box(i - 27, y, 1, -y - 5 + round(i * 0.3), ink)
    box(i - 27, y + 2, 1, -y - 9 + round(i * 0.3), '#462066')
  }
  line(-27, -69, -11, -79, pink)
  box(-27, -68, 1, 60, '#a465ec')
  paw(p, -19, -43, '#ffb846')
  frame(-12, -79, 37, 15, '#8533a6')
  frame(-11, -78, 35, 13, '#542470', pink)
  for (let i = 0; i < 3; i++) {
    const x = i * 10 - 4
    star(x, -72, 3, i === floor(t * 4) % 3 ? mint : cream)
    glow(x, -72, 7, '#ff69ad95')
  }
  for (let i = 0; i < 32; i++) {
    const dx = round(i * 0.12)
    box(-12 + dx, -65 + i, 34, 1, ink)
    box(-12 + dx, -65 + i, 1, 1, pink)
    box(20 + dx, -65 + i, 1, 1, '#ad5ac9')
  }
  frame(-7, -62, 27, 23, '#261847', '#8146ac')
  const phase = t * (active ? 2 : 1)
  for (let i = 0; i < 12; i++) box(((i * 17) % 24) - 6, -60 + ((i * 7) % 18), 1, 1, '#9863d4')
  // A tiny, independently animated paddle game inside the CRT
  const ball = round(sin(phase * 2.6) * 8)
  for (let i = 0; i < 5; i++) box(-5 + i * 5, -60, 4, 2, i % 2 ? pink : mint)
  box(2 + ball, -43, 9, 2, mint)
  box(6 + ball, -56 + abs(sin(phase * 3)) * 11, 2, 2, cream)
  box(-6, -61 + (floor(t * 12) % 21), 25, 1, '#bcffff38')
  glow(6, -51, 24, active ? '#45fffc66' : '#ae67ff44')
  if (launch > 0) {
    box(-6, -61, 25, 21, '#452260')
    p.heart(6, -54)
    glow(6, -51, 33, '#ff70d2aa')
  }
  frame(-8, -33, 34, 33, '#6a2488')
  frame(-6, -31, 30, 30, '#412067', pink)
  frame(-2, -24, 22, 20, '#2e144d', '#883998')
  paw(p, 8, -11, '#ef61be')
  frame(11, -22, 7, 6, '#452056')
  box(14, -21, 1, 3, '#ffad3b')
  for (let i = 0; i < 7; i++)
    box(-9 + i * 0.54, -39 + i, 34 + i * 0.33, 1, i === 0 ? pink : '#ae58ce')
  frame(-7, -33, 36, 6, '#7a368a')
  box(-6, -32, 34, 1, pink)
  const tilt = round(sin(phase * 5) * (active ? 3 : 1))
  oval(1, -35, 4, 1, ink)
  line(0, -36, tilt, -41, ink, 2)
  oval(tilt, -42, 3, 3, ink)
  oval(tilt, -42, 2, 2, '#ff355e')
  box(tilt - 1, -43, 2, 1, cream)
  for (const x of [12, 20]) {
    oval(x, -35, 4, 2, ink)
    oval(x, -36, 3, 1, x === 12 ? '#ff3974' : cream)
    if ((floor(phase * 3) % 2 === 0) === (x === 12)) glow(x, -36, 7, '#ffc243c9')
  }
  if (active) glow(6, -68, 24, '#ff83c788')
}
