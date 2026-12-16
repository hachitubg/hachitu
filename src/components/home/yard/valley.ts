import {
  pixels,
  random,
  sin,
  cos,
  abs,
  round,
  ink,
  cream,
  type Period,
  type Scene,
  type Pen,
} from './pixels'

const palettes = {
  morning: [
    '#6877df',
    '#ff99a8',
    '#ffe6a5',
    '#cc89aa',
    '#9469a0',
    '#5a558c',
    '#314572',
    '#71af65',
    '#356654',
    '#25465a',
    '#fba8ae',
    '#ffda93',
  ],
  day: [
    '#2475c9',
    '#5dd4ff',
    '#fff0b6',
    '#7bbad1',
    '#5394b7',
    '#32628e',
    '#214670',
    '#80b84c',
    '#418451',
    '#185054',
    '#70ad34',
    '#ddf975',
  ],
  dusk: [
    '#322870',
    '#f56089',
    '#ffca67',
    '#b95a84',
    '#884778',
    '#513671',
    '#30295c',
    '#968245',
    '#615438',
    '#38304b',
    '#de495c',
    '#ffa347',
  ],
  night: [
    '#100f38',
    '#302d7c',
    '#b45ead',
    '#593f97',
    '#383077',
    '#241f59',
    '#151539',
    '#303965',
    '#28396b',
    '#181935',
    '#844bae',
    '#e883bd',
  ],
} as const

export function valley(scene: Scene, period: Period) {
  const { w, h, skyX: sx, skyY: sy, actors, portrait } = scene
  const surface = document.createElement('canvas')
  surface.width = w
  surface.height = h
  const { c, box, oval, line, glow, star } = pixels(surface.getContext('2d')!)
  const [top, mid, edge, far, ridge, pines, shade, grass, turf, deep, leaf, tip] = palettes[period]
  const night = period === 'night',
    rand = random(819)
  const lake = round(h * 0.445),
    ground = round(h * (portrait ? 0.515 : 0.61))
  const gradient = c.createLinearGradient(0, 0, 0, lake)
  gradient.addColorStop(0, top)
  gradient.addColorStop(0.61, mid)
  gradient.addColorStop(1, edge)
  c.fillStyle = gradient
  c.fillRect(0, 0, w, lake)
  if (night)
    for (let i = 0; i < w; i++)
      star(rand() * w, rand() * lake, rand() > 0.95 ? 1 : 0, i % 3 ? '#f5daff' : '#818bf6')
  glow(sx, sy, round(h * 0.31), night ? '#a8beff69' : '#ffdb6fa8')
  for (let i = 0; i < 22; i++) {
    const x = rand() * w,
      y = rand() * lake * 0.83
    c.globalAlpha = 0.12 + rand() * 0.36
    for (let j = 0; j < 9; j++) {
      const u = x + rand() * 50,
        v = y + rand() * 5
      oval(u, v, round(rand() * 16 + 2), round(rand() * 3), night ? ridge : edge)
      box(u - 15, v + 2, 22, 1, night ? far : cream)
    }
  }
  c.globalAlpha = 1
  // Atmospheric ridges and individual fir silhouettes.
  ;[far, ridge, pines, shade].forEach((tone, i) => {
    let rough = 0
    for (let x = 0; x < w; x++) {
      rough = rough * 0.95 + rand() * 1.8 - 0.9
      const d = abs(x - sx) / w
      const y = round(
        lake -
          (0.075 - i * 0.036 + Math.min(0.21, d * 0.51)) * h +
          sin(x * 0.053 + i * 6.9) * 5 +
          cos(x * 0.12 - i) * 2 +
          rough,
      )
      box(x, y, 1, lake + 32 - y, tone)
      if (i > 1 && rand() < 0.42) {
        const r = round(rand() * i * 2 + 1)
        line(x, y - r, x, y, tone)
        for (let k = 1; k < r; k += 2) box(x - k * 0.27, y - r + k, k * 0.57 + 1, 2, tone)
      } else if (i < 2 && rand() < 0.4) box(x, y, 1, 2, edge + '66')
    }
  })
  const water = c.createLinearGradient(0, lake, 0, ground)
  water.addColorStop(0, mid)
  water.addColorStop(1, shade)
  c.fillStyle = water
  c.fillRect(0, lake, w, ground - lake)
  for (let i = 0; i < w * 2; i++)
    box(
      rand() * w,
      lake + rand() * (ground - lake),
      1 + rand() * 8,
      1,
      i % 2 ? edge + '55' : ridge + '66',
    )
  for (let y = lake; y < ground; y++) {
    const r = (y - lake) / (ground - lake)
    const bend = sx + sin(r * 4) * 12
    const width = w * (0.06 + r * 0.23) + rand() * 5
    box(0, y, bend - width, 1, shade)
    box(bend + width, y, w, 1, shade)
    box(sx - rand() * 12, y, rand() * 20, 1, edge + 'aa')
    if (y % 3 === 0) box(bend + width - 4, y, 12, 1, ridge)
  }
  for (let i = 0; i < 84; i++) {
    const x = rand() * w,
      y = ground + rand() * 6
    if (abs(x - sx) < w * 0.18) continue
    const r = round(7 + rand() * h * 0.14)
    box(x, y - r, 1, r, shade)
    for (let j = 2; j < r; j += 2) {
      const a = j * 0.2 + rand() * 3
      box(x - a, y - r + j, a * 2, 3, i % 3 ? deep : shade)
      if (j % 4 === 0) box(x - a, y - r + j, a * 0.55, 1, pines)
    }
  }
  function field(x: number) {
    return ground + sin(x * 0.03) * 3 + cos(x * 0.067) * 2
  }
  for (let x = 0; x < w; x++) box(x, field(x), 1, h, grass)
  for (let i = 0; i < w * 0.24; i++) {
    const x = rand() * w,
      y = field(x) + rand() * (h - ground)
    oval(x, y, round(4 + rand() * 25), round(rand() * 4), turf + '77')
  }
  const path = night ? '#736398' : period === 'dusk' ? '#db886c' : '#e4ac71'
  for (let y = ground; y < h; y++) {
    const t = (y - ground) / (h - ground),
      x = actors.house.x - 16 + sin(t * 6) * w * 0.066 - w * t * 0.32
    const width = 7 + 26 * t + rand() * 3
    box(x - width, y, width * 2, 1, path)
    for (let j = 0; j < 3; j++)
      box(x - width + rand() * width * 2, y, rand() * 8, 1, j === 1 ? cream + '59' : ridge + '70')
  }
  for (let i = 0; i < w * h * 0.025; i++) {
    const x = rand() * w,
      y = field(x) + rand() * (h - ground)
    if (y > ground + 4 && y < h && rand() > 0.72) continue
    const t = (y - ground) / (h - ground)
    if (abs(x - (actors.house.x - 16 + sin(t * 6) * w * 0.066 - w * t * 0.32)) < 6 + 25 * t)
      continue
    const col = i % 8 === 0 ? (night ? '#7775af' : tip) : i % 3 ? grass : turf
    box(x, y, rand() * 3 + 1, 1, col)
    if (i % 3 === 0) line(x, y, x + 1, y - 2, col)
  }
  function cluster(x: number, y: number, r: number, a: string, b: string, d: string) {
    oval(x, y, r, round(r * 0.7), a)
    for (let j = 0; j < r * 3; j++) {
      const u = x + (rand() - 0.5) * r * 1.85,
        v = y + (rand() - 0.6) * r
      const size = round(rand() * r * 0.22 + 1)
      oval(u, v, size, round(size * 0.7), j % 3 ? b : a)
      if (v < y) box(u - size, v - 2, size + 1, 2, j % 2 ? b : d)
    }
  }
  for (let x = 0; x < w; x += 6)
    if (abs(x - sx) > w * 0.2) cluster(x, field(x), round(rand() * 6 + 3), deep, turf, grass)
  // Low fence along the bank and shaded islands of greenery.
  const fenceY = ground + 4
  for (const y of [fenceY - 12, fenceY - 6]) {
    box(0, y, w * 0.33, 4, ink)
    box(0, y, w * 0.33, 2, night ? ridge : '#b36444')
  }
  for (let x = 4; x < w * 0.34; x += 17) {
    box(x, fenceY - 16, 5, 19, ink)
    box(x + 1, fenceY - 15, 3, 17, night ? ridge : '#854436')
    box(x, fenceY - 16, 5, 2, night ? far : '#eea466')
  }
  for (const side of [0, w]) {
    for (let i = 0; i < 24; i++) {
      const y = ground + rand() * (h - ground)
      const x = side + (side === 0 ? 1 : -1) * rand() * w * 0.077
      cluster(x, y, round(rand() * 6 + 3), deep, turf, grass)
      if (i % 2 === 0) star(x, y - 4, 1, i % 4 ? '#ff82ac' : cream)
    }
  }
  // A framing tree, boughs and distinct leaf clusters.
  const trunk = portrait ? 3 : 12
  for (let y = 0; y < ground + 20; y++) {
    const x = trunk + sin(y * 0.037) * 4
    box(x - 10, y, 18, 1, ink)
    box(x + 1, y, 5, 1, shade)
    box(x + 6, y, 2, 1, far)
  }
  for (let i = 0; i < 8; i++) {
    const x = rand() * w * 0.32,
      y = rand() * h * 0.1
    line(0, h * 0.22, x, y, ink, 5)
    line(0, h * 0.22 + 4, x, y + 3, shade, 2)
    cluster(x, y, round(rand() * 9 + 9), shade, leaf, tip)
  }
  for (let i = 0; i < 66; i++) {
    const x = rand() ** 2 * w * 0.38
    cluster(
      x,
      rand() * h * 0.18 * (1 - x / (w * 0.38)) - 5,
      round(5 + rand() * 13),
      shade,
      leaf,
      tip,
    )
  }
  for (let i = 0; i < w / 4; i++) {
    const x = rand() * w,
      y = h + 3 - (abs(x - w * 0.5) ** 2 / w) * 0.19
    cluster(x, y + rand() * 9, round(4 + rand() * 7), deep, turf, grass)
  }
  for (let i = 0; i < w * 0.55; i++) {
    const x = rand() * w,
      y = h - rand() * (abs(x - w / 2) * 0.16 + 8)
    line(x, y, x - 1, y + 5, turf)
    const color = i % 4 === 0 ? '#ffa4e2' : i % 3 === 0 ? '#ffb33e' : i % 2 ? '#df65a1' : '#a695ff'
    star(x, y, 1, color)
    box(x, y, 1, 1, cream)
  }
  // Wildflowers and stones bordering the path.
  for (const dir of [-1, 1]) {
    for (let i = 0; i < 44; i++) {
      const t = 0.29 + rand() * 0.7,
        y = ground + t * (h - ground)
      const x =
        actors.house.x -
        16 +
        sin(t * 6) * w * 0.066 -
        w * t * 0.32 +
        dir * (10 + 26 * t + rand() * 10)
      if (i % 4 === 0) {
        oval(x, y, 3, 1, deep)
        box(x - 2, y - 1, 4, 1, far)
        continue
      }
      line(x, y, x + 1, y - 4, turf)
      box(x - 2, y - 2, 3, 1, turf)
      star(x + 1, y - 4, 1, i % 3 === 0 ? '#ffa5cc' : i % 2 ? '#ffbd4b' : cream)
    }
  }
  // Ground shadows keep the separate sprites anchored in the same light.
  oval(actors.house.x, actors.house.y, 68, 7, ink + '50')
  oval(actors.machine.x + 5, actors.machine.y, 34, 5, ink + '60')
  oval(actors.sign.x, actors.sign.y, 14, 3, ink + '55')
  if (night || period === 'dusk') {
    glow(actors.house.x - 22, actors.house.y, 46, '#ffab3477')
    glow(actors.machine.x, actors.machine.y - 10, 49, '#ff41b951')
  }
  return surface
}

export function air(
  p: Pen,
  s: Scene,
  period: Period,
  t: number,
  active: boolean,
  lit: boolean,
  swing: number,
) {
  const { w, h, skyX: x, skyY: y } = s,
    { oval, box, glow, line, star } = p
  const night = period === 'night',
    color = night ? '#e3faff' : '#fffaad'
  const hookX = s.actors.lamp.x,
    hookY = round(h * 0.22)
  line(4, hookY, hookX + 4, hookY, ink, 3)
  line(5, hookY + 14, hookX - 6, hookY, ink, 2)
  const u = hookX + round(sin(t * 1.7) * 2 + swing),
    v = hookY + round(h * 0.12)
  line(hookX, hookY, u, v, ink)
  line(5, hookY, hookX, hookY, '#975139')
  for (let i = 0; i < 4; i++) box(u - i - 2, v - 4 + i, 5 + 2 * i, 1, i % 2 ? '#a85327' : ink)
  p.frame(u - 5, v, 11, 15, '#e7852e')
  box(u - 3, v + 2, 7, 11, lit ? cream : '#562e45')
  box(u - 4, v + 2, 1, 10, '#ff942c')
  box(u - 2, v + 15, 5, 2, ink)
  box(u - 1, v + 17, 3, 2, '#b95a27')
  box(u, v, 1, 15, '#a35232')
  box(u - 6, v, 13, 2, ink)
  box(u - 6, v + 13, 13, 2, ink)
  if (lit) glow(u, v + 7, 23 + sin(t * 3) * 2, '#ffb532aa')
  const r = active ? 16 : 13
  glow(x, y, r * 2.8, night ? '#aacbffab' : '#ffd454ed')
  if (night) {
    for (let j = -r; j <= r; j++) {
      const half = round(Math.sqrt(r * r - j * j))
      const edge = 5 - round(Math.sqrt(Math.max(0, (r - 1) ** 2 - (j + 3) ** 2)))
      box(x - half, y + j, Math.max(0, Math.min(half, edge) + half), 1, color)
    }
    const m = t % 9
    if (m < 1.2)
      for (let i = 0; i < 16; i++)
        box(w * 0.73 - m * 96 + i * 2, 6 + m * 48 - i, 2, 1, i > 6 ? '#ffd9fc66' : cream)
  } else {
    oval(x, y, r, r, color)
    for (let i = 0; i < 5; i++) {
      const u = round(((t * 8 + w * 0.22 + i * 9) % (w + 70)) - 35),
        v = round(y + 11 + abs(i - 2) * 3 + sin(t + i))
      const wing = round(sin(t * 6 + i) * 2)
      line(u - 3, v - wing, u, v, ink)
      line(u, v, u + 3, v - wing, ink)
    }
  }
  for (let i = 0; i < 34; i++) {
    const dx = sin(i * 17) * i * 0.33,
      dy = h * 0.45 + ((i * 23) % 31) * h * (s.portrait ? 0.0017 : 0.004)
    if (sin(t * 3 + i * 2) > 0.17) box(x + dx + sin(t + i) * 2, dy, 1 + (i % 3), 1, color + '96')
  }
  if (active)
    for (let i = 0; i < 8; i++) star(x + cos(i * 0.785 + t) * 21, y + sin(i * 0.785 + t) * 21, 1)
}
export function breeze(p: Pen, s: Scene, period: Period, t: number) {
  const { w, h } = s,
    { box, glow, star } = p
  for (let i = 0; i < 14; i++) {
    const v = (i * 0.373 + t * (0.045 + 0.003 * i)) % 1
    const x = round(w * (((i * 0.213) % 0.29) + v * 0.38) + sin(v * 14 + i) * 11),
      y = round(v * h)
    const col = period === 'day' ? '#d8ef69' : period === 'night' ? '#b18cff' : '#ff9964'
    box(x, y, 3, 1, col)
    box(x + 1, y + round(sin(i + t * 4)), 2, 1, col)
  }
  for (let i = 0; i < 32; i++) {
    const x = round(((i * 137) % w) + sin(t + i) * 6),
      y = round(h * (0.55 + ((i * 0.261) % 0.43)) + sin(t * 0.8 + i * 7) * 6)
    if (sin(t * 1.8 + i) > 0) {
      glow(x, y, 5, '#ffdd5766')
      star(x, y, i % 9 ? 0 : 1, cream)
    }
  }
}
