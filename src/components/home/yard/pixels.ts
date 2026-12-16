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
    portrait = ratio < 1.08
  const w = round(Math.max(252, ratio * 246)),
    h = round(w / ratio)
  const base = round(h * 0.905),
    seat = round(w * (portrait ? 0.344 : 0.36))
  const skyX = round(w * (portrait ? 0.3 : 0.37)),
    skyY = round(h * (portrait ? 0.25 : 0.3))
  const houseY = round(h * (portrait ? 0.643 : 0.704)),
    size = Math.min(166, round(w * 0.54))
  const actor = (x: number, y: number, width: number, height: number, label: string) => ({
    x: round(x),
    y: round(y),
    width,
    height,
    label,
  })
  const actors = {
    sign: actor(w * 0.105, h * 0.165 + 16, 38, 32, 'Hướng dẫn và tri ân'),
    sky: actor(skyX, skyY + round(h * 0.093), 44, round(h * 0.186), 'Đổi buổi trong ngày'),
    house: actor(w - size / 2 - 1, houseY, size, round(size * 0.89), 'Nhà · Các dự án của Tú'),
    machine: actor(
      w * (portrait ? 0.16 : 0.114),
      h * (portrait ? 0.661 : 0.745),
      54,
      76,
      'Chơi game và mở ứng dụng',
    ),
    human: actor(seat, base, 53, 82, 'Hồ sơ Tú'),
    bag: actor(seat - 38, base - 17, 29, 31, 'Balo kỹ năng'),
    dog: actor(w * (portrait ? 0.73 : 0.58), h * 0.88, 48, 38, 'Vuốt ve CT'),
    lamp: actor(w - size * 0.602, houseY - size * 0.444 + 10, 21, 22, 'Đèn lồng'),
  }
  return { w, h, portrait, actors, skyX, skyY, seat, base }
}
export type Scene = ReturnType<typeof layout>
export type Actor = keyof Scene['actors']
