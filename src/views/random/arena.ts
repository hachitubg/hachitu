import { color, shuffled, pick } from './engine'
import { pegs, gears, rails, rotor, step, simulate } from './marbles'
type C = CanvasRenderingContext2D
const tau = Math.PI * 2
function circle(c: C, x: number, y: number, r: number, fill: string | CanvasGradient) {
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.fillStyle = fill
  c.fill()
}
function pill(c: C, x: number, y: number, w: number, h: number, r: number, fill: string) {
  c.fillStyle = fill
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fill()
}
function stroke(c: C, line: number[], w: number, fill: string) {
  c.beginPath()
  c.moveTo(line[0]!, line[1]!)
  c.lineTo(line[2]!, line[3]!)
  c.strokeStyle = fill
  c.lineWidth = w
  c.stroke()
}
function orb(c: C, x: number, y: number, r: number, hue: string) {
  const g = c.createRadialGradient(x - r * 0.4, y - r * 0.5, 0, x, y, r)
  g.addColorStop(0, 'white')
  g.addColorStop(0.35, hue)
  g.addColorStop(0.8, hue)
  g.addColorStop(1, '#442448')
  circle(c, x, y, r + 1, '#230f37')
  circle(c, x, y, r, g)
  circle(c, x - r * 0.4, y - r * 0.45, r * 0.21, 'white')
}
export function drop(names: string[], board: HTMLCanvasElement) {
  let sim = simulate(names.length)
  for (let i = 0; i < 3 && sim.winner < 0; i++) sim = simulate(names.length)
  if (sim.winner < 0) throw Error('Bi bị kẹt, hãy thả lại.')
  const { frames, radius, balls, winner } = sim
  // Rasterize static details once at the same resolution as the playfield.
  board.width = 720
  board.height = 1120
  const bg = board.getContext('2d')!
  bg.scale(2, 2)
  bg.lineCap = 'round'
  for (const v of pegs) {
    circle(bg, v.x, v.y, 8, '#fead3433')
    orb(bg, v.x, v.y, 5, '#ffb539')
  }
  for (const line of rails) {
    stroke(bg, line, 15, '#7023ff66')
    stroke(bg, line, 10, '#aa41ff')
    stroke(bg, line, 4, '#fff3ff')
  }
  const light = bg.createRadialGradient(180, 503, 0, 180, 503, 66)
  light.addColorStop(0, '#fff090')
  light.addColorStop(1, '#ff7c0000')
  circle(bg, 180, 503, 66, light)
  const textures = Array.from({ length: 8 }, (_, i) => {
    const image = document.createElement('canvas')
    image.width = image.height = 112
    const pen = image.getContext('2d')!
    pen.scale(2, 2)
    const glow = pen.createRadialGradient(28, 28, radius, 28, 28, 28)
    glow.addColorStop(0, color(i) + 'bb')
    glow.addColorStop(1, color(i) + '00')
    circle(pen, 28, 28, 28, glow)
    orb(pen, 28, 28, radius, color(i))
    return image
  })
  return {
    order: [winner],
    paint(c: C, p: number) {
      c.clearRect(0, 0, 360, 560)
      const time = p * (frames.length - 1)
      const k = Math.floor(time)
      const fraction = time - k
      for (let i = 0; i < 40; i++)
        circle(
          c,
          (i * 137) % 360,
          60 + ((i * 53) % 420),
          1 + 0.8 * Math.sin(k * 0.025 + i),
          '#ffe89999',
        )
      c.lineCap = 'round'
      for (const g of gears) {
        for (let j = 0; j < 4; j++) {
          const line = rotor(g, time * step, j)
          stroke(c, line, 12, '#4a1b38')
          stroke(c, line, 9, '#e97d32')
          stroke(c, line, 3, '#ffcc69')
        }
        orb(c, g.x, g.y, 10, '#ff9d32')
      }
      c.textAlign = 'center'
      stroke(c, [156, 505, 204, 505], 4, '#fff4ae')
      for (const [i, b] of balls.entries()) {
        const start = frames[k]![i]!
        const end = frames[k + 1]?.[i] ?? start
        const pos = {
          x: start.x + (end.x - start.x) * fraction,
          y: start.y + (end.y - start.y) * fraction,
        }
        const hue = color(b.id)
        if (balls.length <= 12) {
          // Sparks are emitted by direction changes at actual contacts.
          for (let j = 0; j < 15 && k - j > 1; j++) {
            const h = k - j
            const u = frames[h - 2]![i]!,
              v = frames[h - 1]![i]!,
              w = frames[h]![i]!
            if (Math.hypot(u.x + w.x - 2 * v.x, u.y + w.y - 2 * v.y) < 1.1) continue
            for (let m = 0; m < 5; m++)
              circle(
                c,
                v.x + Math.cos(m * 1.26) * (j + 8),
                v.y + Math.sin(m * 1.26) * (j + 8),
                1.7 - j / 10,
                '#ffefaa',
              )
            break
          }
        }
        c.beginPath()
        c.moveTo(pos.x, pos.y)
        for (let j = 1; j <= 6; j++) {
          const v = frames[Math.max(0, k - j * 2)]![i]!
          c.lineTo(v.x, v.y)
        }
        c.strokeStyle = hue + '66'
        c.lineWidth = radius * 0.85
        c.stroke()
        c.drawImage(textures[b.id % 8]!, pos.x - 28, pos.y - 28, 56, 56)
        if (names.length > 8) {
          c.fillStyle = '#180d33'
          c.font = 'bold 9px sans-serif'
          c.fillText(String(b.id + 1), pos.x, pos.y + 3)
        }
      }
    },
  }
}
function makeTrack(lane: number, count: number, context: C) {
  const tile = context.canvas.ownerDocument.createElement('canvas')
  tile.width = 720
  tile.height = Math.round(lane * count * 2)
  const c = tile.getContext('2d')!
  c.scale(2, 2)
  for (let i = 0; i < count; i++) {
    const y = lane * i
    c.fillStyle = i % 2 ? '#efa56f' : '#ffc184'
    c.fillRect(0, y, 360, lane + 1)
    c.fillStyle = '#bd643d55'
    c.fillRect(0, y + 2, 360, 4)
    c.fillStyle = '#fff2c6'
    c.fillRect(0, y, 360, 2)
    for (let j = 0; j < 22; j++) {
      const left = (j * 79 + 1800) % 360
      const top = y + 7 + ((j * 31 + i * 9) % (lane - 12))
      c.fillStyle = j % 2 ? '#ffeaad99' : '#bd693955'
      c.fillRect(left, top, 3 + (j % 8), 2)
      if (j % 5 === 0) c.fillRect(left + 12, top + 3, 3, 2)
    }
    for (let j = 0; j < 4; j++) {
      c.fillStyle = '#fff5cb'
      c.fillRect(j * 120, y, 43, 3)
    }
  }

  return tile
}
export function race(names: string[], sprites: HTMLImageElement) {
  const order = shuffled(names.map((_, i) => i))
  const phases = names.map(() => pick(628) / 100)
  const lane = Math.min(95, 420 / names.length)
  let track: HTMLCanvasElement | undefined
  const ranks = names.map((_, i) => order.indexOf(i))
  return {
    order,
    paint(c: C, p: number) {
      const h = lane * names.length
      c.clearRect(0, 0, 360, 420)
      c.imageSmoothingEnabled = true
      const t = Math.max(0, (p - 0.2) / 0.8)
      // Smooth acceleration out of the blocks, then track the pack.
      const distance = 1380 * t * t * (2 - t)
      const finish = 324 + Math.min(1380 - distance, Math.max(0, 1 - t) * 330)
      const offset = distance % 360
      if (!track) track = makeTrack(lane, names.length, c)
      c.drawImage(track, -offset, 0, 360, h)
      c.drawImage(track, 360 - offset, 0, 360, h)
      c.fillStyle = '#fff5ce'
      c.fillRect(90 - distance, 0, 4, h)
      if (finish < 360)
        for (let j = 0; j < h / 9; j++) {
          c.fillStyle = j % 2 ? '#302341' : '#fffbe3'
          c.fillRect(finish, j * 9, 9, 9)
          c.fillStyle = j % 2 ? '#fffbe3' : '#302341'
          c.fillRect(finish + 9, j * 9, 9, 9)
        }
      for (const [i, name] of names.entries()) {
        const rank = ranks[i]!,
          phase = phases[i]!,
          y = (i + 1) * lane
        const size = Math.min(lane * 0.8, 78)
        const surge =
          Math.sin(Math.PI * t) * (32 * Math.sin(t * 12 + phase) + 11 * Math.sin(t * 22 + phase))
        const stretch = Math.max(0, (t - 0.62) / 0.38)
        const target = rank === 0 ? 342 : 315 - (87 * rank) / names.length
        const start = lane < 61 ? 86 : 9
        const x = start + (289 - start - size) * t + surge + (target - 289) * stretch ** 2
        const cx = x + size / 2
        if (t > 0 && p < 1)
          for (let j = 0; j < 7; j++) {
            const f = (t * 18 + j / 7) % 1
            circle(c, x + 7 - f * 32, y - 6 - f * (8 + j), 5 * (1 - f), '#ffebccbf')
            if (j < 3)
              stroke(
                c,
                [x - 4 - f * 33, y - size * 0.32 - j * 5, x + 6 - f * 20, y - size * 0.32 - j * 5],
                1.8,
                '#fff697',
              )
          }
        pill(c, x + 6, y - 8, size * 0.8, 6, 4, '#69284155')
        const frame = t === 0 || p === 1 ? 0 : Math.floor(t * 96 + phase) % 4
        c.drawImage(
          sprites,
          frame * 192 + 2,
          (i % 4) * 192 + 2,
          188,
          188,
          x,
          y - size - 2 - Math.abs(Math.sin(t * 24 * Math.PI + (phase * Math.PI) / 4)) * 3,
          size,
          size,
        )
        c.font = 'bold 12px sans-serif'
        c.textAlign = 'center'
        const w = Math.min(lane < 61 ? 80 : 126, c.measureText(name).width + 18)
        const tx = lane < 61 ? 42 : Math.max(w / 2 + 2, Math.min(cx, 358 - w / 2)),
          ty = y - lane + (lane < 61 ? (lane - 18) / 2 : 1)
        pill(c, tx - w / 2, ty, w, 18, 6, '#321835')
        pill(c, tx - w / 2 + 2, ty + 2, w - 4, 14, 4, rank === 0 && p === 1 ? '#ffe054' : '#fffdf1')
        c.fillStyle = '#2e1637'
        c.fillText(name, tx, ty + 13, w - 10)
      }
      if (p < 0.2 && p > 0) {
        circle(c, 180, h / 2, 37 + 7 * (1 - ((p * 15) % 1)), '#371856eb')
        c.font = 'bold ' + (46 + 10 * (1 - ((p * 15) % 1))) + 'px sans-serif'
        c.fillStyle = '#ffdb59'
        c.fillText(String(Math.ceil(3 - p * 15)), 180, h / 2 + 17)
      }
    },
  }
}
