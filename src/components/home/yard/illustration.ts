import { daylight } from './daylight'
import { sin, cos, round, abs, type Pen, type Scene, type Period } from './pixels'

// Coordinates in the original 1672 × 941 scene. Clip each object independently.
const house = new Path2D(
  'M1047 355 L1090 316 1201 176 1225 154 1230 118 1249 103 1280 104 1468 132 1468 121 1463 118 1463 98 1500 91 1544 96 1544 118 1536 121 1537 141 1672 160 1672 665 1590 673 1540 661 1477 634 1432 652 1260 627 1230 612 1130 595 1117 574 1128 452 1113 414 1104 368 1080 377Z',
)
const machine = new Path2D(
  'M87 695 L87 452 142 412 250 417 261 423 261 453 245 472 266 564 296 578 296 603 282 610 282 689 168 705Z',
)
const bag = new Path2D(
  'M413 771 L413 722 420 702 438 699 438 683 446 674 465 674 475 696 490 700 506 739 505 769 445 779Z',
)
function cut(
  p: Pen,
  img: HTMLImageElement,
  path: Path2D,
  x: number,
  y: number,
  scale: number,
  period: Period = 'dusk',
) {
  const { c } = p
  c.save()
  c.scale(scale, scale)
  c.translate(-x, -y)
  c.clip(path)
  if (period === 'dusk') c.drawImage(img, 0, 0)
  else {
    const part = daylight(img, path === house ? 'house' : 'machine', period)
    c.drawImage(part.image, part.x, part.y)
  }
  c.restore()
}
export function cottage(
  p: Pen,
  img: HTMLImageElement,
  size: number,
  t: number,
  hot: boolean,
  lit: boolean,
  period: Period,
) {
  const { c, glow, oval } = p
  c.save()
  c.scale(size / 160, size / 160)
  oval(7, -4, 78, 8, '#25143277')
  for (let i = 0; i < 14; i++) {
    const v = (i * 3 + t * 9) % 42
    oval(
      36 + v * 0.9 + sin(v * 0.27) * 2,
      -145 - v,
      2 + round(v * 0.14),
      3,
      'rgba(255,226,213,' + (0.28 - v / 155) + ')',
    )
  }
  cut(p, img, house, 1359, 665, 0.26, period)
  const dark = period === 'night' || period === 'dusk'
  glow(4, -48, hot ? 50 : 30, hot ? '#ffcc6eaf' : dark ? '#ffb13145' : '#ffe7bd18')
  if (dark) glow(4, -6, 36, '#ffbf4344')
  if (lit) glow(-17, -72, 22 + sin(t * 4) * 3, '#ffdb72be')
  else oval(-17, -72, 3, 5, '#3c2040e8')
  if (dark)
    for (const x of [-36, 61]) glow(x, -60, 22, period === 'night' ? '#ffaf4266' : '#ffae4144')
  c.restore()
}
export function cabinet(p: Pen, img: HTMLImageElement, t: number, hot: boolean, period: Period) {
  const { c, glow, oval, line } = p
  const pulse = sin(t * 4)
  oval(2, 0, 32, 4, '#2e102977')
  const neon = { morning: '#ffaf56', day: '#32dfff', dusk: '#ff1ae7', night: '#846bff' }[period]
  glow(4, -3, 42, neon + (period === 'night' ? 'ce' : period === 'dusk' ? '95' : '3a'))
  if (hot) c.translate(0, -2)
  cut(p, img, machine, 190, 700, 0.26, period)
  glow(2, -48, hot ? 29 : 14 + pulse * 3, '#22ffff7b')
  glow(10, -70, 18 + pulse * 4, neon + '82')
  line(-9, -34, 14, -36, '#fff4fe99')
  if (hot) {
    line(4, -30, 7, -37, '#27122a', 2)
    oval(8, -37, 2, 2, '#ff3e57')
    p.box(7, -38, 2, 1, '#ffe677')
  }
}
export function pack(p: Pen, img: HTMLImageElement, hot: boolean, t: number) {
  p.oval(0, 0, 14, 2, '#250e1ad9')
  if (hot) p.c.translate(0, -4 + sin(t * 5))
  cut(p, img, bag, 458, 778, 0.267)
  p.glow(0, -12, 18, hot ? '#ffbf6399' : '#ffa01627')
}

export function landscape(
  p: Pen,
  s: Scene,
  period: Period,
  img: HTMLImageElement,
  t: number,
  dx: number,
  dy: number,
) {
  const { w, h, skyX, portrait } = s,
    { c, box, glow } = p
  const row = { morning: 0, day: 1, night: 2, dusk: 0 }[period]
  const span = Math.max(w * 1.024, h * (portrait ? 1.41 : 1.18)),
    rise = h * (portrait ? 0.846 : 1.024)
  const left = skyX - span * 0.37 + dx,
    top = -h * 0.012 + dy
  const dusk = period === 'dusk'
  const sourceTop = dusk ? 0 : row * 540 + 2,
    sourceHeight = dusk ? img.height : 535
  // Keep the ridge under the cottage while extending the near grass on tall screens.
  const split = portrait ? 0.745 : 1
  c.drawImage(img, 0, sourceTop, img.width, sourceHeight * split, left, top, span, rise * split)
  if (portrait) {
    const edge = top + rise * split
    c.drawImage(
      img,
      0,
      sourceTop + sourceHeight * split,
      img.width,
      sourceHeight * (1 - split),
      left,
      edge - 0.5,
      span,
      h - edge + 1,
    )
  }
  // Specks of reflected light follow the bends of the river.
  for (let i = 0; i < 28; i++) {
    const v = i / 28
    const x = left + span * (0.376 + 0.029 * cos(6.7 * v + 0.35))
    const y = top + rise * (0.408 + 0.157 * v)
    const a = sin(i * 45 + t * 3)
    if (a > 0.25) box(x, y, 1 + a * 3, 0.8, '#fffadaac')
  }
  if (period === 'night') {
    const k = t % 9
    if (k < 1) {
      const x = w * (0.74 - k * 0.28),
        y = h * (0.04 + k * 0.14)
      p.line(x, y, x + 10, y - 5, '#a9dbffbb')
      p.star(x, y, 1)
    }
  } else if (period === 'morning') {
    for (let i = 0; i < 3; i++) {
      const x = w * ((t * 0.026 + i * 0.036) % 1),
        y = h * 0.18 + sin(t + i) * 4 + i * 3
      for (const d of [-1, 1]) p.line(x, y, x + d * 3, y + sin(t * 6 + i) * 2, '#322040')
    }
  } else if (period === 'day') {
    for (let i = 0; i < 3; i++)
      glow(w * ((t * 0.015 + i * 0.3) % 1), h * 0.14 + i * 3, 21, '#ffffff45')
  }
  if (portrait) glow(skyX, h * 0.31, 35, '#ffdda522')
}

export function breeze(p: Pen, s: Scene, t: number, night: boolean) {
  const { w, h } = s
  for (let i = 0; i < 13; i++) {
    const k = (t / (7 + (i % 5)) + i * 0.314) % 1
    const x = w * (((i * 0.173) % 0.34) + k * 0.22) + sin(k * 14 + i) * 13,
      y = h * k * 0.92
    const a = sin(i + t * 3)
    p.line(x, y, x + 3 * a, y - 2, i % 2 ? '#f35a25' : '#d72236', 2)
    p.box(x, y, 1, 1, '#ffad4b')
  }
  for (let i = 0; i < (night ? 40 : 16); i++) {
    const x = w * ((i * 0.618) % 1) + cos(t + i) * 7,
      y = h * (0.68 + 0.3 * ((i * 0.71) % 1)) + sin(t * 0.7 + i) * 5
    const a = sin(i * 4 + t * 1.9)
    if (a > 0) {
      p.glow(x, y, 7 * a, '#ffde45cb')
      p.box(x, y, 1, 1, '#fffbb1')
    }
  }
}
export function butterfly(p: Pen, x: number, y: number, t: number) {
  p.glow(x, y, 12, '#ffb000df')
  const beat = abs(sin(t * 10))
  for (const d of [-1, 1]) {
    p.line(x, y, x + d * (1 + beat * 4), y - 5, '#ffac22', 3)
    p.line(x, y, x + d * (1 + beat * 4), y - 5, '#fffeb5', 2)
    p.line(x, y + 1, x + d * beat * 3, y + 3, '#fff579', 2)
  }
}
