export const textFonts = [
  { id: 'classic', name: 'Classic', family: '"Be Vietnam Pro", sans-serif', weight: 600 },
  { id: 'editorial', name: 'Lora', family: '"Studio Lora", "Be Vietnam Pro", serif', weight: 400 },
  {
    id: 'typewriter',
    name: 'Mono',
    family: '"Studio Mono", "Be Vietnam Pro", monospace',
    weight: 600,
  },
  { id: 'bold', name: 'Bold', family: '"Anybody", sans-serif', weight: 800 },
  { id: 'modern', name: 'Modern', family: '"Be Vietnam Pro", sans-serif', weight: 400 },
  {
    id: 'script',
    name: 'Viết tay',
    family: '"Studio Script", "Be Vietnam Pro", cursive',
    weight: 600,
  },
  {
    id: 'poster',
    name: 'Poster',
    family: '"Studio Condensed", "Be Vietnam Pro", sans-serif',
    weight: 700,
  },
] as const

export async function loadTextFont(id: string) {
  const font = textFonts.find((item) => item.id === id) ?? textFonts[0]
  await document.fonts.load(`${font.weight} 32px ${font.family}`, 'Ảnh đẹp Việt Nam – Đặng Thị Tú')
}

export type LayerKind = 'text' | 'time' | 'place' | 'weather' | 'emoji'
export const themes = ['Sáng', 'Tối', 'Trong'] as const
export interface Layer {
  id: number
  kind: LayerKind
  text: string
  icon: string
  color: string
  font: (typeof textFonts)[number]['id']
  style: 'plain' | 'label' | 'outline'
  align: 'left' | 'center' | 'right'
  backgroundColor: string | null
  backgroundOpacity: number
  theme: number
  size: number
  x: number
  y: number
  angle: number
}
export interface TextBounds {
  id: number
  x: number
  y: number
  width: number
  height: number
  angle: number
}
export function newLayer(id: number, kind: LayerKind, text = '', icon = ''): Layer {
  return {
    id,
    kind,
    text,
    icon,
    color: '#ffffff',
    font: kind === 'time' ? 'poster' : 'classic',
    style: 'plain',
    align: 'center',
    backgroundColor: null,
    backgroundOpacity: 48,
    theme: kind === 'time' ? 2 : 0,
    size: { text: 7, time: 16, place: 5, weather: 8, emoji: 16 }[kind],
    x: 0.5,
    y: 0.5,
    angle: 0,
  }
}
export function clock(date = new Date()) {
  return [date.getHours(), date.getMinutes()].map((n) => String(n).padStart(2, '0')).join(':')
}
export const radians = (degrees: number) => (degrees * Math.PI) / 180
export function contains(box: TextBounds, x: number, y: number, margin = 0) {
  const a = radians(box.angle),
    dx = x - box.x - box.width / 2,
    dy = y - box.y - box.height / 2
  return (
    Math.abs(dx * Math.cos(a) + dy * Math.sin(a)) <= box.width / 2 + margin &&
    Math.abs(dy * Math.cos(a) - dx * Math.sin(a)) <= box.height / 2 + margin
  )
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const lines: string[] = []
  for (const paragraph of text.split('\n')) {
    let line = ''
    for (const word of paragraph.split(/(\s+)/)) {
      if (line && ctx.measureText(line + word).width > max) {
        lines.push(line.trimEnd())
        line = ''
      }
      if (!line && !word.trim()) continue
      if (ctx.measureText(word).width <= max) line += word
      else
        for (const char of word) {
          if (line && ctx.measureText(line + char).width > max) {
            lines.push(line)
            line = ''
          }
          line += char
        }
    }
    lines.push(line.trimEnd())
  }
  return lines
}

function pill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath()
  if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, r)
  else ctx.rect(x, y, w, h)
  ctx.fill()
}
function pin(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size, size)
  ctx.beginPath()
  ctx.moveTo(0, 0.56)
  ctx.bezierCurveTo(-0.14, 0.4, -0.43, 0.08, -0.43, -0.12)
  ctx.arc(0, -0.12, 0.43, Math.PI, Math.PI * 2)
  ctx.bezierCurveTo(0.43, 0.08, 0.14, 0.4, 0, 0.56)
  ctx.closePath()
  ctx.moveTo(0.155, -0.12)
  ctx.arc(0, -0.12, 0.155, 0, Math.PI * 2)
  ctx.fill('evenodd')
  ctx.restore()
}
export function textContrast(color: string) {
  return parseInt(color.slice(1, 3), 16) * 0.299 +
    parseInt(color.slice(3, 5), 16) * 0.587 +
    parseInt(color.slice(5, 7), 16) * 0.114 >
    148
    ? '#12111c'
    : '#ffffff'
}

function renderLayer(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  layer: Layer,
): TextBounds {
  ctx.save()
  const { kind, theme, angle } = layer
  const text = kind === 'text',
    emoji = kind === 'emoji',
    place = kind === 'place',
    weather = kind === 'weather'
  const face = textFonts.find((f) => f.id === layer.font) ?? textFonts[0]
  const size = (width * layer.size) / 100
  ctx.font = emoji
    ? `${size}px "Apple Color Emoji", "Noto Color Emoji", sans-serif`
    : `${face.weight} ${size}px ${face.family}`
  ctx.textBaseline = 'middle'
  const pad = size * (text ? 0.3 : emoji ? 0.08 : place ? 0.52 : 0.32)
  const iconWidth = place || weather ? size * 1.32 : 0
  const lines = text ? wrap(ctx, layer.text, Math.max(size, width * 0.92 - pad * 2)) : [layer.text]
  const lengths = lines.map((l) => ctx.measureText(l).width)
  const longest = Math.max(...lengths)
  const step = size * (text ? 1.34 : 1.18)
  const boxWidth = longest + pad * 2 + iconWidth,
    boxHeight = step * lines.length + size * (text ? 0.3 : place ? 0.56 : 0.22)
  const rad = radians(angle),
    cos = Math.abs(Math.cos(rad)),
    sin = Math.abs(Math.sin(rad))
  const rw = boxWidth * cos + boxHeight * sin,
    rh = boxWidth * sin + boxHeight * cos
  const scale = Math.min(1, (width * 0.97) / rw, (height * 0.97) / rh)
  const edgeX = (rw * scale) / 2,
    edgeY = (rh * scale) / 2
  const x = Math.max(edgeX, Math.min(width - edgeX, layer.x * width))
  const y = Math.max(edgeY, Math.min(height - edgeY, layer.y * height))
  ctx.translate(x, y)
  ctx.rotate(rad)
  ctx.scale(scale, scale)
  const contrast = textContrast(layer.color)
  const start = -boxWidth / 2 + pad
  let ink = layer.color
  if (!text && !emoji) {
    ink = theme === 0 ? '#221936' : '#ffffff'
    if (theme !== 2) {
      ctx.fillStyle = theme === 0 ? 'rgba(255,255,255,.94)' : 'rgba(20,18,31,.76)'
      pill(ctx, -boxWidth / 2, -boxHeight / 2, boxWidth, boxHeight, size * (place ? 0.82 : 0.38))
    }
    if (place) {
      const gradient = ctx.createLinearGradient(start, -size * 0.5, start + size, size * 0.5)
      gradient.addColorStop(0, '#fd6d56')
      gradient.addColorStop(1, '#a739e7')
      ctx.fillStyle = theme === 2 ? 'white' : gradient
      pin(ctx, start + size * 0.49, 0, size)
    }
    if (weather) {
      ctx.save()
      ctx.font = `${size}px "Apple Color Emoji", "Noto Color Emoji", sans-serif`
      ctx.fillText(layer.icon, start, 0, size * 1.16)
      ctx.restore()
    }
  }
  ctx.textAlign = text ? layer.align : 'left'
  const anchor = !text
    ? start + iconWidth
    : layer.align === 'center'
      ? 0
      : layer.align === 'left'
        ? start
        : -start
  if (text && layer.style === 'label') {
    ctx.save()
    ctx.globalAlpha = layer.backgroundOpacity / 100
    ctx.fillStyle = layer.backgroundColor ?? contrast
    for (const [i, l] of lengths.entries()) {
      if (!l) continue
      const left = layer.align === 'center' ? -l / 2 : layer.align === 'left' ? start : -start - l
      pill(ctx, left - pad, (i - lines.length / 2) * step, l + 2 * pad, step, size * 0.2)
    }
    ctx.restore()
  }
  if (text ? layer.style === 'plain' : theme === 2 || emoji) {
    ctx.shadowColor = 'rgba(10,6,22,.52)'
    ctx.shadowBlur = size * 0.12 * scale
    ctx.shadowOffsetY = size * 0.045 * scale
  }
  ctx.fillStyle = ink
  ctx.strokeStyle = contrast
  ctx.lineWidth = size * 0.085
  ctx.lineJoin = 'round'
  for (const [i, line] of lines.entries()) {
    const baseline = (i - (lines.length - 1) / 2) * step + size * 0.04
    if (text && layer.style === 'outline') ctx.strokeText(line, anchor, baseline)
    ctx.fillText(line, anchor, baseline)
  }
  ctx.restore()
  return {
    id: layer.id,
    x: x - (boxWidth * scale) / 2,
    y: y - (boxHeight * scale) / 2,
    width: boxWidth * scale,
    height: boxHeight * scale,
    angle,
  }
}

export function decorate(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  layers: Layer[],
): TextBounds[] {
  if (canvas.width !== width) canvas.width = width
  if (canvas.height !== height) canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error('Không thể tạo lớp chữ và sticker.')
  ctx.clearRect(0, 0, width, height)
  return layers
    .filter((layer) => layer.text.trim())
    .map((layer) => renderLayer(ctx, width, height, layer))
}
