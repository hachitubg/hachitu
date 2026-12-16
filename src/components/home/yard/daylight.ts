import type { Period } from './pixels'

// Keep the original atlas coordinates so the hit areas don't move with the light.
const regions = {
  house: [1046, 90, 626, 584],
  machine: [86, 411, 211, 295],
} as const
type Prop = keyof typeof regions
const cache = new WeakMap<HTMLImageElement, Map<string, HTMLCanvasElement>>()

export function daylight(img: HTMLImageElement, prop: Prop, period: Period) {
  const [x, y, w, h] = regions[prop]
  const key = prop + period
  let variants = cache.get(img)
  if (!variants) {
    variants = new Map()
    cache.set(img, variants)
  }
  const cached = variants.get(key)
  if (cached) return { image: cached, x, y }
  const image = document.createElement('canvas')
  image.width = w
  image.height = h
  const c = image.getContext('2d')
  if (!c) return { image: img, x: 0, y: 0 }
  c.drawImage(img, -x, -y)
  const pixels = c.getImageData(0, 0, w, h)
  const data = pixels.data
  const night = period === 'night'
  const morning = period === 'morning'
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]!,
      g = data[i + 1]!,
      b = data[i + 2]!
    const px = x + ((i / 4) % w),
      py = y + Math.floor(i / 4 / w)
    if (prop === 'house') {
      const glass =
        (py >= 381 && py <= 458 && px >= 1180 && px <= 1264) ||
        (py >= 395 && py <= 494 && px >= 1550 && px <= 1638)
      const doorway = px >= 1330 && px <= 1440 && py >= 376 && py <= 578
      if ((glass || doorway) && r > g && g > b && r > 115) {
        if (night) continue
        if (glass) {
          data[i] = morning ? g : g * 0.63
          data[i + 1] = g * 0.94
          data[i + 2] = r * (morning ? 0.85 : 1)
          continue
        }
      }
    } else if (b > 135 && (g > 160 || r > 175)) {
      // Emissive trim and CRT stay bright after dark.
      if (night) {
        data[i] = r * 0.64
        data[i + 1] = g + r * 0.22
        continue
      }
      data[i] = morning ? r : g * 0.36
      data[i + 1] = morning ? 0.55 * g + 0.45 * r : 0.62 * r + 0.38 * g
      data[i + 2] = morning ? 0.66 * b : b
      continue
    }
    if (night) {
      data[i] = r * 0.46 + b * 0.12
      data[i + 1] = g * 0.64 + b * 0.12
      data[i + 2] = b * 0.88 + r * 0.28 + 14
    } else if (morning) {
      data[i] = r * 1.09 + 8
      data[i + 1] = g * 1.12 + 6
      data[i + 2] = b * 0.95 + 8
    } else {
      data[i] = r * 0.92 + 4
      data[i + 1] = g * 1.26 + 10
      data[i + 2] = b * 1.15 + 14
    }
  }
  c.putImageData(pixels, 0, 0)
  variants.set(key, image)
  return { image, x, y }
}
