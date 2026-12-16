import {
  cream,
  ink,
  pixels,
  random,
  round,
  sin,
  abs,
  floor,
  type Scene,
  type Period,
  type Pen,
} from './pixels'

export const density = 3
const frames = { morning: [0, 0], day: [768, 0], dusk: [0, 512], night: [768, 512] } as const

// Cache static scenery at a higher density than the logical grid for the actors.
export function landscape(s: Scene, period: Period, atlas: HTMLImageElement) {
  const { w, h, actors, portrait } = s
  const layer = document.createElement('canvas')
  layer.width = w * density
  layer.height = h * density
  const c = layer.getContext('2d')!
  const [sx, sy] = frames[period]
  const horizon = portrait ? 0.53 : 0.63
  const ground = round(h * horizon)
  // Keep the skyline clear of the mobile cabin and reserve extra meadow below it.
  c.scale(density, density)
  const inset = portrait ? 88 : 0
  c.drawImage(atlas, sx + 2 + inset * 0.55, sy + 2, 764 - inset * 2, 322, 0, 0, w, ground)
  c.drawImage(
    atlas,
    sx + 2 + inset * 0.55,
    sy + 324,
    764 - inset * 2,
    186,
    0,
    ground,
    w,
    h - ground,
  )
  const { box, glow, oval } = pixels(c)
  const night = period === 'night'
  const rand = random(337)
  const start = actors.house.y - 2
  const stones: [string, string, string] = night
    ? ['#575189', '#3b416f', '#7970a6']
    : period === 'dusk'
      ? ['#e19873', '#b26167', '#ffc086']
      : ['#c29166', '#9e7357', '#f2c781']
  for (let y = start; y < h; y++) {
    const k = (y - start) / (h - start)
    const x = actors.house.x - 15 - w * 0.34 * k + sin(k * 6) * w * 0.065
    const span = 10 + k * 19 + rand() * 3
    box(x - span, y, span * 2, 1, stones[0])
    for (let i = 0; i < 5; i++)
      box(x - span + rand() * span * 2, y, rand() * 6, 1, stones[(i % 2) + 1] + '88')
    if ((y - start) % 5 === 0) box(x - span + 1, y, span * 2 - 1, 1, stones[1] + '9c')
    for (const dir of [-1, 1]) box(x + dir * span, y - 1, 2, 2, night ? '#15345d' : '#64733c')
  }
  for (const [a, r] of [
    [actors.house, 60],
    [actors.machine, 28],
    [actors.sign, 14],
  ] as const) {
    oval(a.x, a.y, r, 4, '#1b082a66')
    oval(a.x, a.y + 2, r - 3, 2, '#1b082a45')
  }
  if (night || period === 'dusk') {
    glow(actors.house.x - 15, actors.house.y, 38, '#ff9a39a6')
    glow(actors.machine.x, actors.machine.y - 9, 40, '#fe43c558')
  }
  return layer
}

// The two irregular silhouettes share an atlas. Clip the overlapping empty corners.
export function cottage(p: Pen, atlas: HTMLImageElement, t: number, open: number, night: boolean) {
  const { c, box, oval, frame, glow, star } = p
  c.save()
  c.beginPath()
  c.rect(-58, -100, 116, 60)
  c.rect(-58, -40, 112, 40)
  c.clip()
  c.drawImage(atlas, 0, 0, 1150, 1000, -58, -100, 115, 100)
  c.restore()
  // Flag, chimney and lanterns each move independently of the painted timber.
  box(-15, -118, 1, 20, ink)
  star(-15, -118, 1)
  for (let i = 0; i < 19; i++) {
    const y = -116 + round(sin(i * 0.35 - t * 4))
    box(-14 + i, y, 1, 11, '#94234c')
    box(-14 + i, y, 1, 9, '#ed3a5f')
    box(-14 + i, y, 1, 1, '#ffac6e')
  }
  p.heart(-5, -114 + sin(3 - t * 4), cream)
  for (let i = 0; i < 6; i++) {
    const k = (t * 0.24 + i / 6) % 1
    c.globalAlpha = 0.5 * (1 - k)
    oval(42 + sin(k * 7) * 3 + k * 8, -90 - k * 28, 2 + round(4 * k), 2 + round(3 * k), '#ffe3da')
  }
  c.globalAlpha = 1
  for (const x of [-33, 1]) glow(x, -34, 13 + sin(t * 3 + x) * 2, '#ffbc4399')
  glow(26, -31, night ? 31 : 17, '#ffb52a66')
  // Left-hinged oak door. The portion behind it is already lit.
  const width = round(18 - 15 * open)
  frame(-25, -41, width, 30, '#6c2a2e', '#451d2e')
  for (let i = 1; i < width - 1; i++)
    box(-25 + i, -40, 1, 27, i % 4 === 0 ? '#80322a' : i % 4 === 1 ? '#de7b39' : '#ab4828')
  if (width > 6) {
    frame(-23, -39, width - 4, 12, '#ffc74e', '#713021')
    box(-22, -34, width - 6, 1, '#7d351d')
    box(-25 + width / 2, -39, 1, 12, '#8f481f')
    frame(-23, -25, width - 4, 11, '#a24125', '#702626')
    star(width - 28, -25, 1)
  }
  glow(-16, -32, 14, '#ffc44966')
  if (open > 0) {
    c.globalAlpha = open
    for (let i = 0; i < 15; i++) box(-24 - i * 0.7, -11 + i, 17 + i * 1.4, 1, '#ffeb8d88')
    glow(-15, -18, 29, '#ffcd76ce')
    c.globalAlpha = 1
  }
}
export function cabinet(
  p: Pen,
  atlas: HTMLImageElement,
  t: number,
  active: boolean,
  launch: boolean,
) {
  const { c, box, oval, glow, line } = p
  c.save()
  c.beginPath()
  c.rect(-21, -82, 45, 40)
  c.rect(-24, -42, 48, 42)
  c.clip()
  c.drawImage(atlas, 1128, 338, 384, 656, -24, -82, 48, 82)
  c.restore()
  const phase = t * (active ? 2 : 1)
  glow(-1, -74, 14, '#ff35a166')
  for (let i = 0; i < 3; i++) if (floor(t * 3) % 3 === i) glow(-9 + i * 8, -73 - i, 6, '#fff890ac')
  // Draw the paddle game in the sloping CRT.
  c.save()
  c.transform(1, 0, -0.18, 1, -8, -63)
  for (let i = 0; i < 5; i++) box(i * 4, 1, 3, 2, i % 2 ? '#ff66ce' : '#67ffec')
  const x = round(sin(phase * 2) * 6)
  box(6 + x, 17, 7, 1, '#93ffe6')
  box(9 + x, 4 + abs(sin(phase * 3)) * 11, 2, 2, cream)
  box(0, floor(t * 12) % 19, 19, 1, '#bcffff40')
  if (launch) {
    box(0, 0, 20, 19, '#4e1465')
    p.heart(10, 7)
  }
  c.restore()
  glow(-1, -53, 21, active ? '#64ffff80' : '#ab5ff644')
  const tilt = round(sin(phase * 5) * (active ? 3 : 1))
  box(-13, -46, 6, 6, '#431439')
  line(-11, -39, -11 + tilt, -44, ink, 2)
  oval(-10 + tilt, -44, 2, 2, '#ff2543')
  box(-11 + tilt, -45, 1, 1, cream)
  glow(floor(phase * 4) % 2 ? 2 : 5, -39, 6, '#ffe846aa')
}

// The top row contains typing, greeting and coffee poses. The lower row contains
// CT at rest, CT begging, and the bag. Positions are in logical yard coordinates.
export function developer(p: Pen, atlas: HTMLImageElement, t: number, greet: boolean) {
  const coffee = !greet && t % 10 > 7.5
  const column = greet ? 1 : coffee ? 2 : 0
  const y = round(sin(t * 2) * 0.65)
  p.c.drawImage(atlas, column * 512, 0, 512, 512, -33, -62 + y, 66, 64)
  if (greet) {
    p.heart(-19, -54 + sin(t * 6))
    p.star(-23, -44 + sin(t * 6), 1)
  } else if (coffee) {
    for (let i = 0; i < 4; i++)
      p.box(-15 + sin(t * 4 + i), -41 - ((t * 8 + i * 3) % 12), 2, 1, '#fff4d89c')
  } else {
    const key = round(sin(t * 15))
    p.box(3, -20 + key, 3, 1, '#ffbd89')
    p.glow(-7, -23, 12 + sin(t * 4) * 3, '#8bffff40')
  }
}
export function companion(p: Pen, atlas: HTMLImageElement, t: number, happy: boolean) {
  const x = happy ? 512 : 0
  const lift = happy ? 1 : round(sin(t * 3) * 0.7)
  p.c.drawImage(atlas, x + 70, 560, 390, 430, -17, -39 + lift, 34, 37)
  if (!happy) p.glow(2, -12, 3 + sin(t * 6), '#47daff70')
}
export function backpack(p: Pen, atlas: HTMLImageElement, t: number, opened: boolean) {
  const y = opened ? -3 : 0
  p.c.drawImage(atlas, 1080, 560, 400, 420, -15, -36 + y, 30, 32)
  if (opened) {
    p.oval(0, -32, 10, 3, '#371435')
    p.oval(0, -32, 8, 2, '#ffbb5a')
    p.glow(0, -36, 17, '#ffb63b99')
    p.heart(0, -46 + sin(t * 6))
    p.star(-8, -41, 1)
  }
}
