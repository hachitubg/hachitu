import { racePlan, countdown } from './raceMotion'
import { sprite } from './runners'
import { fitLabel } from './wheelLabels'
import { color } from './engine'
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
export function race(names: string[], sheets: HTMLImageElement[], ids: number[], seconds: number) {
  const plan = racePlan(names.length, seconds)
  const lane = Math.min(95, 420 / names.length)
  const art = ids.map(sprite)
  let track: HTMLCanvasElement | undefined
  let captions: { label: string; w: number }[] | undefined
  return {
    order: plan.order,
    paint(c: C, p: number) {
      const h = lane * names.length
      const time = Math.max(0, p * seconds - countdown)
      const distance = 135 * time
      const finish = 324 + Math.max(0, plan.duration - time) * 55
      c.font = 'bold 12px sans-serif'
      captions ??= names.map((name, i) => {
        const label = fitLabel(name, lane < 61 ? 66 : 108, (s) => c.measureText(s).width)
        return {
          label: label === name ? name : i + 1 + ' ' + label,
          w: Math.min(
            lane < 61 ? 84 : 144,
            c.measureText(label === name ? name : i + 1 + ' ' + label).width + 14,
          ),
        }
      })
      const offset = distance % 360
      if (!track) track = makeTrack(lane, names.length, c)
      c.drawImage(track, -offset, 0, 360, h)
      c.drawImage(track, 360 - offset, 0, 360, h)
      c.fillStyle = '#fff5ce'
      c.fillRect(92 - distance, 0, 4, h)
      if (finish < 360)
        for (let j = 0; j < h / 9; j++) {
          c.fillStyle = j % 2 ? '#302341' : '#fffbe3'
          c.fillRect(finish, j * 9, 9, 9)
          c.fillStyle = j % 2 ? '#fffbe3' : '#302341'
          c.fillRect(finish + 9, j * 9, 9, 9)
        }
      for (const [i, artwork] of art.entries()) {
        const { nose, distance: travel, phase, kind, f, rank } = plan.sample(i, time)
        const size = Math.min(lane * 0.8, 78)
        const start = lane < 61 ? 88 : 9
        const x = start + (nose - size - start) * Math.min(1, time / 1.6)
        const y = (i + 1) * lane
        const stride = travel / 37 + phase
        const active = time > 0 && p < 1
        const trip = kind === 'trip'
        const dash = kind === 'dash'
        const power = Math.sin(Math.PI * f)
        const bounce = active && !trip ? Math.abs(Math.sin(stride * Math.PI)) * size * 0.065 : 0
        pill(c, x + size * 0.12, y - 7, size * 0.78, 5, 3, '#67214052')
        if (active) {
          const particles = dash ? 13 : 5
          for (let j = 0; j < particles; j++) {
            const a = (time * 3 + j / particles) % 1
            const left = x + size * 0.17 - a * (dash ? 65 : 29)
            const top = y - 5 - Math.sin(a * Math.PI) * (5 + (j % 4) * 3)
            if (dash) {
              stroke(
                c,
                [left, top - j * size * 0.034, left + 18 * (1 - a), top - j * size * 0.034],
                2,
                '#fffb9b',
              )
            } else circle(c, left, top, (trip ? 7 : 4) * (1 - a), '#fff2ccaa')
          }
        }
        const frame = active ? (trip ? 2 : Math.floor(stride * 4) % 4) : 0
        const { sheet, cell, top } = artwork
        if (trip) {
          c.save()
          c.translate(x + size * 0.5, y - size * 0.44)
          c.rotate(0.86 * power)
          c.translate(-x - size * 0.5, -y + size * 0.44)
        }
        c.drawImage(
          sheets[sheet]!,
          frame * cell + 2,
          top + 2,
          cell - 4,
          cell - 4,
          x,
          y - size - 2 - bounce,
          size,
          size,
        )
        if (trip) c.restore()
        if (kind !== 'run') {
          c.save()
          c.globalAlpha = Math.min(1, power * 4)
          if (kind === 'tired') {
            for (let j = 0; j < 3; j++) {
              const a = (time * 2 + j / 3) % 1
              const tx = x + size * 0.25 - a * 22,
                ty = y - size * 0.61 - Math.sin(a * Math.PI) * 7
              circle(c, tx, ty, 3.3, '#228be8')
              circle(c, tx - 0.8, ty - 1, 1.4, '#e8ffff')
            }
          } else {
            c.font = '900 ' + Math.min(19, size * 0.47) + 'px sans-serif'
            c.lineWidth = 2.5
            c.strokeStyle = '#87302b'
            c.fillStyle = '#fff45c'
            for (let j = 0; j < (trip ? 3 : 1); j++) {
              const theta = time * 7 + (j * tau) / 3
              const tx = trip ? x + size * (0.69 + 0.34 * Math.cos(theta)) : x - 7
              const ty = y - size * (trip ? 0.59 + 0.1 * Math.sin(theta) : 0.52)
              const mark = trip ? '★' : 'ϟ'
              c.strokeText(mark, tx, ty)
              c.fillText(mark, tx, ty)
            }
          }
          c.restore()
        }
        const { label, w } = captions[i]!
        const tx = lane < 61 ? 43 : Math.max(w / 2 + 2, Math.min(x + size / 2, 358 - w / 2))
        const ty = y - lane + (lane < 61 ? (lane - 18) / 2 : 1)
        pill(c, tx - w / 2, ty, w, 18, 7, '#361d4c')
        pill(
          c,
          tx - w / 2 + 1.5,
          ty + 1.5,
          w - 3,
          15,
          5,
          (rank === 0 && p === 1) || dash
            ? '#ffe363'
            : trip
              ? '#ffb39f'
              : kind === 'tired'
                ? '#bbebff'
                : '#fffaf1',
        )
        c.textAlign = 'center'
        c.fillStyle = '#321839'
        c.fillText(label, tx, ty + 13, w - 8)
      }
      if (time === 0 && p > 0) {
        const beat = (p * seconds * 3) / countdown
        circle(c, 180, h / 2, 35 + (1 - (beat % 1)) * 8, '#351657ec')
        c.font = '900 46px sans-serif'
        c.fillStyle = '#ffe17a'
        c.fillText(String(Math.max(1, 3 - Math.floor(beat))), 180, h / 2 + 16)
      }
    },
  }
}
