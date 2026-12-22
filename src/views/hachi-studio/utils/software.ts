import type { BackgroundEffect } from '../composables/useBackground'
import type { MakeupEffect } from '../composables/useMakeup'
import type { Look } from '../data/looks'
import { NEUTRAL_COLOR, type ColorAdjustments } from './color'
import type { LutTexture } from './lut'
import type { Frame } from './renderer'

type Source = HTMLImageElement | HTMLCanvasElement | HTMLVideoElement
const clamp = (v: number) => Math.min(1, Math.max(0, v))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const light = (r: number, g: number, b: number) => r * 0.2126 + g * 0.7152 + b * 0.0722
function smooth(v: number) {
  const t = clamp(v)
  return t * t * (3 - 2 * t)
}

function draw(ctx: CanvasRenderingContext2D, source: Source, frame: Frame) {
  const { width, height, cropX, cropY, offsetX, offsetY, mirror } = frame
  const { width: w, height: h } = ctx.canvas
  ctx.save()
  try {
    ctx.clearRect(0, 0, w, h)
    if (mirror) {
      ctx.translate(w, 0)
      ctx.scale(-1, 1)
    }
    ctx.drawImage(
      source,
      width * ((1 - cropX) / 2 + (mirror ? -offsetX : offsetX)),
      height * ((1 - cropY) / 2 + offsetY),
      width * cropX,
      height * cropY,
      0,
      0,
      w,
      h,
    )
  } finally {
    ctx.restore()
  }
}

function buffer(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('Không đủ bộ nhớ để xử lý ảnh.')
  return ctx
}

const cubes = new WeakMap<HTMLImageElement, Uint8ClampedArray>()
function readCube({ image }: LutTexture) {
  let data = cubes.get(image)
  if (!data) {
    const ctx = buffer(image.naturalWidth, image.naturalHeight)
    ctx.drawImage(image, 0, 0)
    data = ctx.getImageData(0, 0, image.naturalWidth, image.naturalHeight).data
    cubes.set(image, data)
  }
  return data
}

// Same red-fastest cube layout and trilinear interpolation as the shader.
function sample(
  data: Uint8ClampedArray,
  i: number,
  dx: number,
  dy: number,
  dz: number,
  x: number,
  y: number,
  z: number,
) {
  const k = i + dz
  return (
    mix(
      mix(mix(data[i]!, data[i + dx]!, x), mix(data[i + dy]!, data[i + dy + dx]!, x), y),
      mix(mix(data[k]!, data[k + dx]!, x), mix(data[k + dy]!, data[k + dy + dx]!, x), y),
      z,
    ) / 255
  )
}

function rgb(hex: string) {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
}

function maskPixels(mask: HTMLCanvasElement, frame: Frame, w: number, h: number) {
  const ctx = buffer(w, h)
  draw(ctx, mask, { ...frame, width: mask.width, height: mask.height })
  const pixels = ctx.getImageData(0, 0, w, h).data
  ctx.canvas.width = 0
  return pixels
}

// Cache one small square crop for the entire film strip. This avoids a
// second WebGL context and reading the original image back for each look.
export function thumbnailPainter(source: HTMLImageElement | HTMLCanvasElement, size: number) {
  const ctx = buffer(size, size)
  const w = source instanceof HTMLImageElement ? source.naturalWidth : source.width
  const h = source instanceof HTMLImageElement ? source.naturalHeight : source.height
  const edge = Math.min(w, h)
  ctx.drawImage(source, (w - edge) / 2, (h - edge) / 2, edge, edge, 0, 0, size, size)
  const image = ctx.getImageData(0, 0, size, size)
  const pixels = image.data.slice()
  return (look: Look, lut?: LutTexture) => {
    image.data.set(pixels)
    if (look.id !== 'original')
      gradePixels(image, look, 1, NEUTRAL_COLOR, lut && readCube(lut), lut?.grid)
    ctx.putImageData(image, 0, 0)
    return ctx.canvas.toDataURL('image/jpeg', 0.85)
  }
}

export function renderSoftware(
  ctx: CanvasRenderingContext2D,
  source: Source,
  frame: Frame,
  look: Look,
  strength: number,
  adjustments: ColorAdjustments,
  makeup?: MakeupEffect,
  background?: BackgroundEffect,
  lut?: LutTexture,
) {
  draw(ctx, source, frame)
  const { width: w, height: h } = ctx.canvas
  const amount = clamp(strength)
  const beauty = makeup?.settings.enabled ? makeup : undefined
  if (
    (amount === 0 || (look.id === 'original' && !lut)) &&
    !beauty &&
    !background &&
    Object.values(adjustments).every((value) => value === 0)
  )
    return

  const image = ctx.getImageData(0, 0, w, h)
  const face = beauty && maskPixels(beauty.face.mask, frame, w, h)
  const foreground = background && maskPixels(background.mask, frame, w, h)
  if (beauty && face) applyMakeup(image, frame, beauty, face)
  if (background?.blur && foreground) blurBackground(image, foreground, background.blur, frame)
  gradePixels(
    image,
    look,
    amount,
    adjustments,
    lut && readCube(lut),
    lut?.grid,
    foreground,
    background,
  )
  ctx.putImageData(image, 0, 0)
}

export function gradePixels(
  image: Pick<ImageData, 'data' | 'width' | 'height'>,
  preset: Look,
  amount: number,
  adjustments: ColorAdjustments,
  cube?: Uint8ClampedArray,
  grid = 0,
  foreground?: Uint8ClampedArray,
  background?: BackgroundEffect,
) {
  const { width: w, height: h, data } = image
  // Vue proxies are expensive inside a loop over millions of pixels. Capture
  // the settings once per frame, including when the source is a reactive preset.
  const look = { ...preset }
  const a = { ...adjustments }
  const useLook = amount > 0 && look.id !== 'original'
  const gain = 2 ** look.exposure
  const exposure = 2 ** a.exposure
  const original = a.sharpness ? data.slice() : undefined
  const onlyLook = !background && !foreground && Object.values(a).every((value) => value === 0)
  const color = background?.color && rgb(background.color)
  const blur = background?.blur !== undefined
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]! / 255,
      g = data[i + 1]! / 255,
      b = data[i + 2]! / 255
    let red = r,
      green = g,
      blue = b
    if (cube && amount) {
      const x = r * (grid - 1),
        y = g * (grid - 1),
        z = b * (grid - 1)
      const u = Math.floor(x),
        v = Math.floor(y),
        t = Math.floor(z)
      const index = 4 * (u + grid * (v + grid * t))
      const dx = u === grid - 1 ? 0 : 4,
        dy = v === grid - 1 ? 0 : 4 * grid,
        dz = t === grid - 1 ? 0 : 4 * grid * grid
      red = mix(r, sample(cube, index, dx, dy, dz, x - u, y - v, z - t), amount)
      green = mix(g, sample(cube, index + 1, dx, dy, dz, x - u, y - v, z - t), amount)
      blue = mix(b, sample(cube, index + 2, dx, dy, dz, x - u, y - v, z - t), amount)
    } else if (useLook) {
      red = (r * gain - 0.5) * look.contrast + 0.5
      green = (g * gain - 0.5) * look.contrast + 0.5
      blue = (b * gain - 0.5) * look.contrast + 0.5
      const l = light(red, green, blue)
      red = mix(
        r,
        clamp(
          mix(mix(l, red, look.saturation) + look.warmth * 0.12 + look.tint * 0.04, 0.5, look.fade),
        ),
        amount,
      )
      green = mix(
        g,
        clamp(mix(mix(l, green, look.saturation) - look.tint * 0.07, 0.5, look.fade)),
        amount,
      )
      blue = mix(
        b,
        clamp(
          mix(
            mix(l, blue, look.saturation) - look.warmth * 0.12 + look.tint * 0.04,
            0.5,
            look.fade,
          ),
        ),
        amount,
      )
    }
    if (onlyLook) {
      data[i] = red * 255
      data[i + 1] = green * 255
      data[i + 2] = blue * 255
      continue
    }
    red = (red * exposure - 0.5) * (1 + a.contrast / 100) + 0.5
    green = (green * exposure - 0.5) * (1 + a.contrast / 100) + 0.5
    blue = (blue * exposure - 0.5) * (1 + a.contrast / 100) + 0.5
    const gray = light(red, green, blue)
    red = mix(
      mix(gray, red, 1 + a.saturation / 100) + a.warmth * 0.0012 + a.tint * 0.0004,
      0.5,
      a.fade / 100,
    )
    green = mix(mix(gray, green, 1 + a.saturation / 100) - a.tint * 0.0007, 0.5, a.fade / 100)
    blue = mix(
      mix(gray, blue, 1 + a.saturation / 100) - a.warmth * 0.0012 + a.tint * 0.0004,
      0.5,
      a.fade / 100,
    )
    const l = light(red, green, blue)
    const tone =
      a.shadows * 0.0025 * (1 - smooth(l / 0.55)) + a.highlights * 0.002 * smooth((l - 0.45) / 0.55)
    const x = (i / 4) % w,
      y = Math.floor(i / 4 / w)
    const fg = foreground ? foreground[i]! / 255 : 1
    if (original) {
      const left = i - 4 * Math.min(2, x),
        right = i + 4 * Math.min(2, w - 1 - x)
      const top = i - 4 * w * Math.min(2, y),
        bottom = i + 4 * w * Math.min(2, h - 1 - y)
      const factor = (a.sharpness * 0.007 * (blur ? fg : 1)) / 255
      for (let c = 0; c < 3; c++) {
        const detail =
          (original[i + c]! -
            (original[left + c]! +
              original[right + c]! +
              original[top + c]! +
              original[bottom + c]!) *
              0.25) *
          factor
        if (c === 0) red += detail
        else if (c === 1) green += detail
        else blue += detail
      }
    }
    const edge = a.vignette
      ? 1 -
        0.0065 *
          a.vignette *
          smooth((Math.hypot((x + 0.5) / w - 0.5, (y + 0.5) / h - 0.5) - 0.22) / 0.5)
      : 1
    red = clamp((red + tone) * edge)
    green = clamp((green + tone) * edge)
    blue = clamp((blue + tone) * edge)
    const alpha = (data[i + 3]! / 255) * (blur ? 1 : fg)
    if (color && !blur) {
      red = mix(color[0]!, red, alpha)
      green = mix(color[1]!, green, alpha)
      blue = mix(color[2]!, blue, alpha)
      data[i + 3] = 255
    } else data[i + 3] = alpha * 255
    data[i] = red * 255
    data[i + 1] = green * 255
    data[i + 2] = blue * 255
  }
}

// Work in cropped output coordinates to bound temporary buffers on phones.
function indexAt(x: number, y: number, w: number, h: number) {
  return (
    4 *
    (Math.min(w - 1, Math.max(0, Math.round(x))) + w * Math.min(h - 1, Math.max(0, Math.round(y))))
  )
}

function blurBackground(image: ImageData, mask: Uint8ClampedArray, amount: number, frame: Frame) {
  const { width: w, height: h, data } = image
  const input = data.slice()
  const radius = (amount * 0.00035 * w) / frame.cropX
  const samples = Array.from({ length: 24 }, (_, i) => {
    const d = Math.sqrt((i + 0.5) / 24)
    return {
      x: Math.cos(i * 2.399963) * d * radius,
      y: Math.sin(i * 2.399963) * d * radius,
      weight: Math.exp(-d * d * 1.5),
    }
  })
  for (let i = 0; i < data.length; i += 4) {
    if (mask[i] === 255) continue
    const x = (i / 4) % w,
      y = Math.floor(i / 4 / w)
    let r = 0,
      g = 0,
      b = 0,
      sum = 0
    for (const s of samples) {
      const j = indexAt(x + s.x, y + s.y, w, h)
      const weight = (1 - mask[j]! / 255) * s.weight
      r += input[j]! * weight
      g += input[j + 1]! * weight
      b += input[j + 2]! * weight
      sum += weight
    }
    if (sum <= 0.001) continue
    const fg = mask[i]! / 255
    data[i] = mix(r / sum, input[i]!, fg)
    data[i + 1] = mix(g / sum, input[i + 1]!, fg)
    data[i + 2] = mix(b / sum, input[i + 2]!, fg)
  }
}

function applyMakeup(
  image: ImageData,
  frame: Frame,
  { face, settings: controls }: MakeupEffect,
  mask: Uint8ClampedArray,
) {
  const { width: w, height: h, data } = image
  const input = data.slice()
  const settings = { ...controls }
  const lip = rgb(settings.lipColor),
    blush = rgb(settings.blushColor)
  const [lx, ly, rx, ry] = face.cheeks
  const length = Math.max(0.001, Math.hypot(rx - lx, ry - ly))
  const radius = face.radius
  const direction = frame.mirror ? -1 : 1
  const distance = (Math.max(0.0008, radius * 0.025) * 2.5 * w) / frame.cropX
  const samples = Array.from(
    { length: 8 },
    (_, i) =>
      [Math.cos((i * Math.PI) / 4) * distance, Math.sin((i * Math.PI) / 4) * distance] as const,
  )
  for (let i = 0; i < data.length; i += 4) {
    let x = (i / 4) % w,
      y = Math.floor(i / 4 / w)
    if (settings.slim) {
      const u = 0.5 + direction * (((x + 0.5) / w - 0.5) * frame.cropX + frame.offsetX)
      const v = 0.5 - ((y + 0.5) / h - 0.5) * frame.cropY - frame.offsetY
      const left = Math.exp(-((u - lx) ** 2 + (v - ly) ** 2) / (radius * radius))
      const right = Math.exp(-((u - rx) ** 2 + (v - ry) ** 2) / (radius * radius))
      const shift = ((right - left) * radius * settings.slim * 0.0018) / length
      x += (direction * (rx - lx) * shift * w) / frame.cropX
      y -= ((ry - ly) * shift * h) / frame.cropY
    }
    const j = indexAt(x, y, w, h)
    const skin = mask[j]! / 255
    let r = input[j]!,
      g = input[j + 1]!,
      b = input[j + 2]!
    if (settings.smooth && skin) {
      let sum = 1,
        sr = r,
        sg = g,
        sb = b
      for (const [dx, dy] of samples) {
        const k = indexAt(x + dx, y + dy, w, h)
        const nr = input[k]!,
          ng = input[k + 1]!,
          nb = input[k + 2]!
        const weight = Math.exp((-35 * ((r - nr) ** 2 + (g - ng) ** 2 + (b - nb) ** 2)) / 65025)
        sr += nr * weight
        sg += ng * weight
        sb += nb * weight
        sum += weight
      }
      const smoothing = settings.smooth * skin * 0.0075
      r = mix(r, sr / sum, smoothing)
      g = mix(g, sg / sum, smoothing)
      b = mix(b, sb / sum, smoothing)
    }
    const brighten = settings.brighten * skin * 0.001
    const shine = 0.45 + (light(r, g, b) / 255 + brighten) * 0.75
    const lips = (settings.lipstick * 0.007 * mask[j + 1]!) / 255
    const cheeks = (settings.blush * 0.0028 * skin * mask[j + 2]!) / 255
    for (let c = 0; c < 3; c++) {
      const base = (c === 0 ? r : c === 1 ? g : b) / 255 + brighten
      data[i + c] = 255 * mix(mix(base, lip[c]! * shine, lips), blush[c]!, cheeks)
    }
    data[i + 3] = input[j + 3]!
  }
}
