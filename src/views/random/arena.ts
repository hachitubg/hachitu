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
export function drop(names: string[]) {
  let sim = simulate(names.length)
  for (let i = 0; i < 3 && sim.winner < 0; i++) sim = simulate(names.length)
  if (sim.winner < 0) throw Error('Bi bị kẹt, hãy thả lại.')
  const { frames, radius, balls, winner } = sim
  return {
    order: [winner],
    paint(c: C, p: number) {
      c.clearRect(0, 0, 360, 560)
      const k = Math.floor(p * (frames.length - 1))
      for (let j = 1; j < 6; j++) {
        const g = c.createRadialGradient(180, 502, 2, 180, 502, 20 + j * 9)
        g.addColorStop(0, '#ffc93377')
        g.addColorStop(1, '#ffb10500')
        circle(c, 180, 502, 20 + j * 9, g)
      }
      for (let i = 0; i < 40; i++)
        circle(
          c,
          (i * 137) % 360,
          60 + ((i * 53) % 420),
          1 + 0.8 * Math.sin(k * 0.025 + i),
          '#ffe89999',
        )
      for (const v of pegs) orb(c, v.x, v.y, 5, '#ffb539')
      c.lineCap = 'round'
      for (const line of rails) {
        stroke(c, line, 11, '#712fbc')
        stroke(c, line, 5, '#ebacff')
      }
      for (const g of gears) {
        for (let j = 0; j < 4; j++) {
          const line = rotor(g, k * step, j)
          stroke(c, line, 12, '#4a1b38')
          stroke(c, line, 9, '#e97d32')
          stroke(c, line, 3, '#ffcc69')
        }
        orb(c, g.x, g.y, 10, '#ff9d32')
      }
      c.font = '50px serif'
      c.textAlign = 'center'
      c.fillText('🏆', 180, 546)
      for (const [i, b] of balls.entries()) {
        const pos = frames[k]![i]!,
          hue = color(b.id)
        if (balls.length <= 12) {
          const glow = c.createRadialGradient(pos.x, pos.y, 2, pos.x, pos.y, 28)
          glow.addColorStop(0, hue + 'c0')
          glow.addColorStop(1, hue + '00')
          circle(c, pos.x, pos.y, 28, glow)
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
        c.globalAlpha = 0.35
        for (let j = 8; j >= 1; j--) {
          const v = frames[Math.max(0, k - 3 * j)]![i]!
          circle(c, v.x, v.y, radius * (1 - j / 9), hue)
        }
        c.globalAlpha = 1
        orb(c, pos.x, pos.y, radius, hue)
        if (names.length > 8) {
          c.fillStyle = '#180d33'
          c.font = 'bold 9px sans-serif'
          c.fillText(String(b.id + 1), pos.x, pos.y + 3)
        }
      }
    },
  }
}
export function race(names: string[], sprites: HTMLImageElement) {
  const order = shuffled(names.map((_, i) => i))
  const phases = names.map(() => pick(628) / 100)
  const lane = Math.min(95, 420 / names.length)
  return {
    order,
    paint(c: C, p: number) {
      const h = lane * names.length
      c.clearRect(0, 0, 360, 420)
      c.imageSmoothingEnabled = false
      const t = Math.max(0, (p - 0.2) / 0.8)
      const finish = 324 + Math.min(150, Math.max(0, 0.82 - t) * 850)
      for (let i = 0; i < names.length; i++) {
        const y = lane * i
        c.fillStyle = i % 2 ? '#efa46b' : '#f8b97a'
        c.fillRect(0, y, 360, lane + 1)
        for (let j = 0; j < 64; j++) {
          c.fillStyle = j % 2 ? '#ffd294' : '#bb673a55'
          c.fillRect(
            (j * 79 + 3600 - Math.round(t * 2160)) % 360,
            y + 4 + ((j * 31 + i * 9) % (lane - 8)),
            3 + (j % 6),
            2,
          )
        }
        c.fillStyle = '#ffe7b5'
        c.fillRect(0, y, 360, 3)
      }
      for (let j = 0; j < h / 9; j++) {
        c.fillStyle = j % 2 ? '#302341' : '#fffbe3'
        c.fillRect(finish, j * 9, 9, 9)
        c.fillStyle = j % 2 ? '#fffbe3' : '#302341'
        c.fillRect(finish + 9, j * 9, 9, 9)
      }
      for (const [i, name] of names.entries()) {
        const rank = order.indexOf(i),
          phase = phases[i]!,
          y = (i + 1) * lane
        const size = Math.min(lane * 0.91, 81)
        // Separate the racers in the home stretch. Only the winner reaches the stripe.
        const surge =
          Math.sin(Math.PI * t) *
          (0.16 * Math.sin(t * 8 + phase) + 0.045 * Math.sin(t * 15 + phase))
        const x =
          5 + (319 - size) * (t + surge) + (rank === 0 ? 14 : (-rank * 92) / names.length) * t ** 5
        const cx = x + size / 2
        if (t > 0 && p < 1)
          for (let j = 0; j < 7; j++) {
            const f = (t * 11 + j / 7) % 1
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
        const frame = t === 0 || p === 1 ? 0 : Math.floor(t * 84 + phase) % 4
        c.drawImage(
          sprites,
          frame * 192 + 2,
          (i % 4) * 192 + 2,
          188,
          188,
          x,
          y - size + 1 - Math.abs(Math.sin(t * 42 + phase)) * 3,
          size,
          size,
        )
        c.font = 'bold 12px sans-serif'
        c.textAlign = 'center'
        const w = Math.min(126, c.measureText(name).width + 18)
        const tx = Math.max(
            w / 2 + 2,
            Math.min(
              lane < 61 ? (cx < 180 ? cx + size / 2 + w / 2 : cx - size / 2 - w / 2) : cx,
              358 - w / 2,
            ),
          ),
          ty = y - lane + (lane < 61 ? (lane - 18) / 2 : 1)
        pill(c, tx - w / 2, ty, w, 18, 6, '#321835')
        pill(c, tx - w / 2 + 2, ty + 2, w - 4, 14, 4, '#fffbf2')
        c.fillStyle = '#2e1637'
        c.fillText(name, tx, ty + 13, w - 10)
      }
      if (p < 0.2 && p > 0) {
        circle(c, 180, h / 2, 37, '#371856eb')
        c.font = 'bold 48px sans-serif'
        c.fillStyle = '#ffdb59'
        c.fillText(String(Math.ceil(3 - p * 15)), 180, h / 2 + 17)
      }
    },
  }
}
