import { badgeRadius, fitLabel } from './wheelLabels'
import { turn } from './wheelMotion'
const paints = [
  ['#ffadc3', '#ff657f'],
  ['#99fff0', '#38d4c0'],
  ['#ffeaa0', '#ffbc42'],
  ['#dec6ff', '#aa80ff'],
  ['#ffcb8d', '#ff8c57'],
  ['#a7eaff', '#5cbaff'],
  ['#ffbeef', '#fc89d4'],
  ['#d4ffae', '#8edf68'],
]
export function paintFor(i: number, n: number) {
  return paints[i === n - 1 && i % paints.length === 0 ? 3 : i % paints.length]!
}
export const numberLimit = 24
export const floatingLimit = 10
// One high-resolution texture per roster. Only transforms change during a spin.
export function drawWheel(canvas: HTMLCanvasElement, names: string[]) {
  const c = canvas.getContext('2d')!
  const n = names.length,
    slice = turn / n
  c.setTransform(3, 0, 0, 3, 600, 600)
  c.clearRect(-200, -200, 400, 400)
  const disk = (r: number, fill: string | CanvasGradient, x = 0, y = 0) => {
    c.beginPath()
    c.arc(x, y, r, 0, turn)
    c.fillStyle = fill
    c.fill()
  }
  const brass = c.createLinearGradient(-110, -165, 90, 170)
  ;['#fff6ae', '#ffad2d', '#fff8c0', '#e97813', '#ffce40', '#fff4a3', '#dc630e'].forEach((v, i) =>
    brass.addColorStop(i / 6, v),
  )
  disk(197, '#250e38')
  disk(194, brass)
  disk(188, '#863a28')
  disk(186, '#54174c')
  disk(173, brass)
  disk(168, '#872a36')
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  for (let i = 0; i < n; i++) {
    c.save()
    c.rotate(i * slice - Math.PI / 2)
    const paint = paintFor(i, n)
    const g = c.createRadialGradient(0, 0, 28, 0, 0, 166)
    g.addColorStop(0, paint[1]!)
    g.addColorStop(0.68, paint[0]!)
    g.addColorStop(1, paint[1]!)
    c.beginPath()
    c.moveTo(0, 0)
    c.arc(0, 0, 166, -slice / 2, slice / 2)
    c.closePath()
    c.fillStyle = g
    c.fill()
    c.strokeStyle = '#fff4cd'
    c.lineWidth = n > 40 ? 0.65 : 2
    c.stroke()
    c.restore()
  }
  // Paint labels after all sectors so neighboring slices cannot cover a badge.
  for (let i = 0; i < n; i++) {
    c.save()
    c.rotate(i * slice - Math.PI / 2)
    if (n <= floatingLimit) {
      c.beginPath()
      c.arc(0, 0, 150, -slice * 0.43, slice * 0.43)
      c.strokeStyle = '#fff8df9c'
      c.lineWidth = 2
      c.stroke()
    } else {
      const numbered = n > numberLimit
      const x = numbered ? badgeRadius(i, n) : 108
      c.translate(x, 0)
      if (i > n / 2) c.rotate(Math.PI)
      const size = numbered ? (n > 60 ? 12 : 16) : n > 18 ? 15 : 17
      c.font = '800 ' + size + 'px system-ui'
      const text = numbered ? String(i + 1) : fitLabel(names[i]!, 99, (t) => c.measureText(t).width)
      if (numbered) {
        const width = c.measureText(text).width + 5
        c.fillStyle = '#fff9eacc'
        c.beginPath()
        c.roundRect(-width / 2, -size * 0.52, width, size * 1.04, 4)
        c.fill()
      }
      c.fillStyle = '#311238'
      c.fillText(text, 0, 0)
    }
    c.restore()
  }
  for (let i = 0; i < 40; i++) {
    const x = 179 * Math.cos((i * turn) / 40),
      y = 179 * Math.sin((i * turn) / 40)
    disk(5.8, '#f99613', x, y)
    disk(4.4, i % 2 ? '#ffe476' : '#fffad4', x, y)
    disk(1.8, '#fff', x - 1, y - 1)
  }
  const pegs = n > 48 ? 0 : n
  for (let i = 0; i < pegs; i++) {
    const a = (i + 0.5) * slice - Math.PI / 2
    const x = 165 * Math.cos(a),
      y = 165 * Math.sin(a)
    disk(4.4, '#762336', x, y)
    disk(3.2, '#ffde71', x, y)
    disk(1.6, '#fff9de', x - 0.6, y - 0.8)
  }
  disk(43, '#3f143a77', 0, 4)
  disk(41, brass)
  disk(36, '#63205c')
}
