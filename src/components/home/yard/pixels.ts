export type Period = 'morning' | 'day' | 'dusk' | 'night'
export const ink = '#251733',
  cream = '#fff3ba'
export const { round, sin, cos, abs, floor, PI } = Math
export function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export function pixels(c: CanvasRenderingContext2D) {
  const box = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color
    c.fillRect(round(x), round(y), round(w), round(h))
  }
  function oval(x: number, y: number, w: number, h: number, color: string) {
    for (let j = -h; j <= h; j++) {
      const dx = round(w * Math.sqrt(1 - (j * j) / (h + 0.4) ** 2))
      box(x - dx, y + j, dx * 2 + 1, 1, color)
    }
  }
  function line(x: number, y: number, u: number, v: number, color: string, size = 1) {
    const steps = Math.ceil(Math.max(abs(u - x), abs(v - y), 1))
    for (let i = 0; i <= steps; i++)
      box(x + ((u - x) * i) / steps, y + ((v - y) * i) / steps, size, size, color)
  }
  function glow(x: number, y: number, r: number, color: string) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color)
    g.addColorStop(1, color.slice(0, 7) + '00')
    c.fillStyle = g
    c.fillRect(x - r, y - r, r * 2, r * 2)
  }
  function star(x: number, y: number, r: number, color = cream) {
    box(x - r, y, 2 * r + 1, 1, color)
    box(x, y - r, 1, 2 * r + 1, color)
  }
  function frame(x: number, y: number, w: number, h: number, color: string, border = ink) {
    box(x, y, w, h, border)
    box(x + 1, y + 1, w - 2, h - 2, color)
  }
  function heart(x: number, y: number, color = '#ff6285') {
    const rows = [2, 3, 3, 2, 1, 0]
    rows.forEach((r, i) => box(x - r, y + i, r * 2 + 1, 1, color))
    box(x, y, 1, 1, ink)
    box(x - 2, y + 1, 1, 1, cream)
  }
  return { c, box, line, oval, glow, star, frame, heart }
}
export type Pen = ReturnType<typeof pixels>
export function layout(width: number, height: number) {
  const ratio = width / height,
    portrait = ratio < 0.93
  const w = round(Math.max(portrait ? 218 : 352, ratio * (portrait ? 334 : 246))),
    h = round(w / ratio)
  const base = round(h * 0.86),
    seat = round(w * (portrait ? 0.53 : 0.458)),
    houseX = round(w * (portrait ? 0.69 : 0.783))
  const houseY = round(h * (portrait ? 0.56 : 0.67)),
    skyX = round(w * (portrait ? 0.363 : 0.433)),
    skyY = round(h * (portrait ? 0.245 : 0.29))
  // Every actor uses a bottom centre origin. The same bounds drive keyboard and touch targets.
  const actor = (x: number, y: number, width: number, height: number, label: string) => ({
    x: round(x),
    y: round(y),
    width,
    height,
    label,
  })
  const actors = {
    sky: actor(skyX, skyY + 21, 44, 44, 'Đổi buổi trong ngày'),
    lamp: actor(portrait ? 19 : 32, round(h * 0.34) + 23, 28, 32, 'Đèn lồng'),
    house: actor(houseX, houseY, 126, 123, 'Nhà · Các dự án của Tú'),
    machine: actor(
      w * (portrait ? 0.18 : 0.174),
      h * (portrait ? 0.68 : 0.78),
      58,
      88,
      'Chơi game và mở ứng dụng',
    ),
    human: actor(seat, base, 42, 59, 'Hồ sơ Tú'),
    bag: actor(seat + 37, base - 5, 27, 35, 'Balo kỹ năng'),
    sign: actor(
      w * (portrait ? 0.88 : 0.866),
      h * (portrait ? 0.69 : 0.84),
      36,
      32,
      'Hướng dẫn và tri ân',
    ),
    dog: actor(seat - 39, base, 33, 37, 'Vuốt ve CT'),
  }
  return { w, h, portrait, actors, skyX, skyY, seat, base }
}
export type Scene = ReturnType<typeof layout>
export type Actor = keyof Scene['actors']
