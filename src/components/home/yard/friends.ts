import { likeness } from './likeness'
import { sin, abs, round, type Pen } from './pixels'

// Atlas bounds measured in the 670px design preview, bottom-centred at the feet.
const frames = [
  [50, 5, 145, 150],
  [211, 5, 306, 150],
  [372, 5, 468, 150],
  [529, 5, 631, 150],
  [39, 160, 138, 305],
  [227, 160, 294, 305],
  [368, 160, 469, 305],
  [549, 160, 621, 305],
  [38, 328, 143, 402],
  [203, 333, 305, 406],
  [366, 336, 470, 412],
  [532, 328, 624, 412],
] as const
export function sprite(p: Pen, img: HTMLImageElement, index: number, scale: number, flip = false) {
  const frame = frames[index]
  if (!frame) return
  const [x, y, r, b] = frame,
    k = img.width / 670,
    w = (r - x) * scale,
    h = (b - y) * scale
  const c = p.c
  c.save()
  if (flip) c.scale(-1, 1)
  c.drawImage(likeness(img), x * k, y * k, (r - x) * k, (b - y) * k, -w / 2, -h, w, h)
  c.restore()
}
export function tu(p: Pen, img: HTMLImageElement, t: number, hot: boolean) {
  const pose = hot ? 3 : t % 11 > 9 ? 2 : t % 3.6 > 3.42 ? 1 : 0
  p.c.translate(0, round(sin(t * 3) * 0.72))
  sprite(p, img, pose, 0.56)
  p.glow(9, -39, 19, '#84d8ff35')
}
export function puppy(p: Pen, img: HTMLImageElement, t: number, running: boolean, left: boolean) {
  p.c.translate(0, running ? -abs(sin(t * 10)) * 2 : sin(t * 4) * 0.5)
  sprite(p, img, running ? 8 + (Math.floor(t * 9) % 3) : 11, 0.46, left)
}
export function bench(p: Pen) {
  const { line, box, oval } = p
  oval(-8, 1, 60, 6, '#1d11318a')
  for (const x of [-58, -42, 21, 36]) {
    const y = round(-0.15 * (x + 42)) - (x === -58 || x === 21 ? 6 : 0)
    box(x, y - 16, 6, 19, '#331729')
    box(x + 1, y - 13, 3, 15, '#70352f')
    box(x + 4, y - 12, 1, 14, '#b56233')
  }
  for (let i = 0; i < 3; i++) {
    const y = -43 + i * 7
    line(-62, y, 16, y - 8, '#2f1526', 7)
    line(-61, y, 16, y - 8, '#713234', 5)
    line(-61, y, 16, y - 8, '#d77a3e')
    box(-57, y + 2, 2, 2, '#ffb564')
  }
  for (let i = 0; i < 5; i++) {
    const x = -62 + i * 4,
      y = -22 + i * 2
    line(x, y, x + 90, y - 13, '#351727', 6)
    line(x, y, x + 90, y - 13, '#9a4a31', 4)
    line(x, y, x + 90, y - 13, '#f5a658')
    for (let j = 1; j < 11; j++) box(x + j * 8, y - j + 1, 3, 1, '#57222e88')
  }
}
