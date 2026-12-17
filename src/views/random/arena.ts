import { racePlan, countdown, finishLine } from './raceMotion'
import { sprite } from './runners'
import { fitLabel } from './wheelLabels'
import { color } from './engine'
import { pegs, gears, rails, rotor, step, simulate, playback } from './marbles'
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
  const wash = bg.createLinearGradient(0, 0, 0, 480)
  wash.addColorStop(0, '#814af53d')
  wash.addColorStop(0.65, '#482b9b44')
  wash.addColorStop(1, '#1cc7fe28')
  bg.fillStyle = wash
  bg.fillRect(0, 0, 360, 560)
  for (const v of pegs) {
    circle(bg, v.x, v.y, 10, '#fead3426')
    orb(bg, v.x, v.y, 5, '#ffb539')
  }
  for (const line of rails) {
    stroke(bg, line, 15, '#7023ff66')
    stroke(bg, line, 10, '#aa41ff')
    stroke(bg, line, 4, '#fff3ff')
  }
  for (const g of gears) {
    circle(bg, g.x, g.y, 50, '#29134d')
    circle(bg, g.x, g.y, 47, '#6847a4')
    circle(bg, g.x, g.y, 45, '#180e38')
    for (let i = 0; i < 24; i++) {
      const t = (tau * i) / 24
      circle(
        bg,
        g.x + 39 * Math.cos(t),
        g.y + 39 * Math.sin(t),
        i % 3 ? 1.25 : 2.5,
        i % 3 ? '#ad9aff' : '#ffd064',
      )
    }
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
    const glow = pen.createRadialGradient(
      28,
      28,
      radius,
      28,
      28,
      balls.length > 12 ? radius + 6 : 28,
    )
    glow.addColorStop(0, color(i) + (balls.length > 12 ? '80' : 'bb'))
    glow.addColorStop(1, color(i) + '00')
    circle(pen, 28, 28, 28, glow)
    orb(pen, 28, 28, radius, color(i))
    return image
  })
  return {
    order: [winner],
    paint(c: C, p: number) {
      c.clearRect(0, 0, 360, 560)
      const time = playback(p) * (frames.length - 1)
      let impact = 0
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
      for (const [x, y, u, v] of rails) {
        for (let j = 0; j < 6; j++) {
          const t = (p * 3 + j / 6) % 1
          circle(c, x! + (u! - x!) * t, y! + (v! - y!) * t, 2.6, '#ffd55a')
        }
      }
      for (const g of gears) {
        for (let j = 0; j < 4; j++) {
          const line = rotor(g, time * step, j)
          stroke(c, line, 15, '#ae5aff42')
          stroke(c, line, 12, '#341546')
          stroke(c, line, 9, g.d === 1 ? '#a667ff' : '#15bfcc')
          stroke(c, line, 3, '#fff3db')
          orb(c, line[2]!, line[3]!, 4, '#ffb845')
        }
        orb(c, g.x, g.y, 13, '#ff9d32')
        circle(c, g.x, g.y, 7, '#562364')
        c.beginPath()
        for (let i = 0; i < 8; i++) {
          const t = time * step * g.d * 2.2 + (i * tau) / 8,
            r = i % 2 ? 3 : 7
          c.lineTo(g.x + r * Math.cos(t), g.y + r * Math.sin(t))
        }
        c.fillStyle = '#fff893'
        c.fill()
      }
      c.textAlign = 'center'
      if (p === 0) {
        stroke(c, [17, 68, 343, 68], 5, '#5a2ba1')
        stroke(c, [17, 67, 343, 67], 2, '#74ffff')
      }
      for (let j = 0; j < 2; j++) {
        const phase = (p * 7 + j / 2) % 1
        c.beginPath()
        c.ellipse(180, 503, 25 + phase * 16, 5 + phase * 7, 0, 0, tau)
        c.strokeStyle = 'rgba(255,240,150,' + (1 - phase) + ')'
        c.lineWidth = 2
        c.stroke()
      }
      stroke(c, [156, 505, 204, 505], 4, '#fff4ae')
      for (const [i, b] of balls.entries()) {
        const start = frames[k]![i]!
        const end = frames[k + 1]?.[i] ?? start
        const pos = {
          x: start.x + (end.x - start.x) * fraction,
          y: start.y + (end.y - start.y) * fraction,
        }
        const hue = color(b.id)
        if (p > 0.86 && b.id === winner)
          circle(c, pos.x, pos.y, radius + 4 + Math.sin(p * 60) * 2, '#fff8becc')
        if (k > 1 && k + 1 < frames.length) {
          const a = frames[k - 1]![i]!,
            b = frames[k + 1]![i]!
          if (Math.hypot(a.x + b.x - 2 * start.x, a.y + b.y - 2 * start.y) > 1.55)
            impact = (i % 8) + 1
        }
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
        const font = radius === 6 ? 7 : 11
        c.fillStyle = '#1d1039'
        c.font = '900 ' + font + 'px sans-serif'
        c.lineWidth = 1.5
        c.strokeStyle = '#ffffffc9'
        c.strokeText(String(b.id + 1), pos.x, pos.y + font * 0.35)
        c.fillText(String(b.id + 1), pos.x, pos.y + font * 0.35)
      }
      return impact
    },
  }
}
function makeTrack(h: number, context: C) {
  const tile = context.canvas.ownerDocument.createElement('canvas')
  tile.width = 720
  tile.height = h * 2
  const c = tile.getContext('2d')!
  c.scale(2, 2)
  c.fillStyle = '#ffbd7e'
  c.fillRect(0, 0, 360, h)
  for (let j = 0; j < 180; j++) {
    const x = (j * 79) % 360,
      y = (j * 137 + j * j * 11) % h
    c.fillStyle = ['#fff1bc91', '#c7684538', '#ffda9466'][j % 3]!
    c.fillRect(x, y, 3 + (j % 11), 2)
    if (j % 7 === 0) c.fillRect(x + 10, y + 3, 4, 2)
  }
  for (const y of [0, h - 6]) {
    c.fillStyle = '#cf744e'
    c.fillRect(0, y, 360, 6)
    c.fillStyle = '#ffeca2'
    for (let i = 0; i < 6; i++) c.fillRect(60 * i, y, 30, 5)
  }
  return tile
}
export function race(names: string[], sheets: HTMLImageElement[], ids: number[], seconds: number) {
  const plan = racePlan(names.length, seconds)
  const { height: h, size, spacing } = plan
  const art = ids.map(sprite)
  let track: HTMLCanvasElement | undefined
  let captions: { label: string; w: number }[] | undefined
  return {
    order: plan.order,
    paint(c: C, p: number) {
      const time = Math.max(0, p * seconds - countdown)
      const distance = 135 * Math.min(time, plan.duration - plan.sprint)
      const finish = finishLine - 9 + Math.max(0, plan.duration - plan.sprint - time) * 135
      c.font = 'bold 13px sans-serif'
      c.textAlign = 'center'
      captions ??= names.map((name, i) => {
        const measure = (s: string) => c.measureText(s).width
        const prefix =
          measure(name) > spacing - 14 || names.indexOf(name) !== names.lastIndexOf(name)
            ? i + 1 + ' '
            : ''
        const label = prefix + fitLabel(name, spacing - 14 - measure(prefix), measure)
        return { label, w: Math.min(spacing - 4, measure(label) + 10) }
      })
      const offset = distance % 360
      if (!track) track = makeTrack(h, c)
      c.drawImage(track, -offset, 0, 360, h)
      c.drawImage(track, 360 - offset, 0, 360, h)

      if (finish < 360)
        for (let j = 0; j < h / 9; j++) {
          c.fillStyle = j % 2 ? '#302341' : '#fffbe3'
          c.fillRect(finish, j * 9, 9, 9)
          c.fillStyle = j % 2 ? '#fffbe3' : '#302341'
          c.fillRect(finish + 9, j * 9, 9, 9)
        }
      const positions = art.map((_, i) => plan.sample(i, time))
      for (const [i, artwork] of art.entries()) {
        const { x: cx, y: cy, distance: travel, phase, kind, f } = positions[i]!
        const x = cx - size / 2
        const y = cy + size / 2 + 12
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
      }
      // Paint labels last so particles from nearby runners stay behind them.
      for (const [i, { x: tx, y, kind, rank, crossed }] of positions.entries()) {
        if (tx > 360 + spacing / 2) continue
        const { label, w } = captions[i]!
        const ty = y - size / 2 - 13
        const trip = kind === 'trip',
          dash = kind === 'dash'
        pill(c, tx - w / 2, ty, w, 18, 7, '#361d4c')
        pill(
          c,
          tx - w / 2 + 1.5,
          ty + 1.5,
          w - 3,
          15,
          5,
          (rank === 0 && crossed) || dash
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
      return positions.filter((r) => r.crossed).length
    },
  }
}
