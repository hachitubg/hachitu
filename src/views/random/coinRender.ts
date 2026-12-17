import { radius, floor, span, clamp } from './coinPhysics'
type Pen = CanvasRenderingContext2D
export const styles = ['Vàng CT', 'Ánh trăng', 'Bitcoin', 'Ngọc rồng', 'Neon', 'Pixel']
const metals = ['#ffb522', '#cfdbff', '#fe8625', '#ffca44', '#51eaff', '#ffc424']
export type Pose = { x: number; y: number; angle: number; tilt: number; scale: number }
export function drawCoin(
  c: Pen,
  image: HTMLImageElement,
  skin: number,
  pose: Pose,
  trail: { x: number; y: number }[],
) {
  const { x, y, angle, tilt, scale } = pose
  c.clearRect(0, 0, span, span)
  const height = clamp((floor - y) / floor, 0, 1)
  c.save()
  c.translate(x, 360)
  c.scale(1 - 0.46 * height, 0.19)
  const shade = c.createRadialGradient(0, 0, 0, 0, 0, 71)
  shade.addColorStop(0, '#2e0c31')
  shade.addColorStop(1, '#3f0d3400')
  c.fillStyle = shade
  c.globalAlpha = 0.93 - 0.73 * height
  c.fillRect(-72, -72, 144, 144)
  c.restore()
  const metal = metals[skin]!
  if (trail.length > 1) {
    c.save()
    c.lineCap = 'round'
    c.strokeStyle = metal
    for (let j = 1; j < trail.length; j++) {
      const p = trail[j - 1]!,
        q = trail[j]!
      const t = j / trail.length
      c.globalAlpha = 0.38 * t
      c.lineWidth = 25 * t
      c.beginPath()
      c.moveTo(p.x, p.y)
      c.lineTo(q.x, q.y)
      c.stroke()
      c.fillStyle = '#fff7ce'
      c.globalAlpha = 0.9 * t
      c.fillRect(q.x + Math.sin(j * 4) * 12, q.y, 3, 3)
    }
    c.restore()
  }
  const normal = Math.cos(angle)
  const depth = Math.sin(angle)
  const minor = radius * Math.abs(normal)
  const half = 6 * Math.abs(depth)
  c.save()
  c.translate(x, y)
  c.scale(scale, scale)
  c.rotate(tilt)
  // The two arcs are separated by the projected thickness of the milled rim.
  const rim = c.createLinearGradient(-radius, 0, radius, 0)
  for (const [i, color] of [
    '#603025',
    metal,
    '#fffbdc',
    metal,
    '#642542',
    metal,
    '#fffbdc',
    metal,
    '#552344',
  ].entries())
    rim.addColorStop(i / 8, color)
  c.beginPath()
  c.ellipse(0, -half, radius, minor, 0, Math.PI, Math.PI * 2)
  c.ellipse(0, half, radius, minor, 0, 0, Math.PI)
  c.closePath()
  c.fillStyle = rim
  c.strokeStyle = '#45204b'
  c.lineWidth = 1.6
  c.stroke()
  c.fill()
  if (half > 1) {
    c.beginPath()
    for (let j = -28; j <= 28; j++) {
      const u = (j * Math.PI) / 58
      const edge = minor * Math.cos(u) * Math.sign(depth * normal)
      c.moveTo(radius * Math.sin(u), edge - half)
      c.lineTo(radius * Math.sin(u), edge + half)
    }
    c.lineWidth = 1.3
    c.strokeStyle = '#46133377'
    c.stroke()
  }
  if (minor > 0.5) {
    c.translate(0, -half * Math.sign(depth * normal))
    c.scale(1, Math.abs(normal))
    c.beginPath()
    c.arc(0, 0, radius, 0, Math.PI * 2)
    c.clip()
    c.rotate(-tilt)
    const cell = skin * 2 + Number(normal < 0)
    if (image.naturalWidth)
      c.drawImage(
        image,
        (cell % 4) * 256 + 5,
        Math.floor(cell / 4) * 256 + 5,
        246,
        246,
        -radius,
        -radius,
        120,
        120,
      )
    else {
      c.fillStyle = metal
      c.fillRect(-60, -60, 120, 120)
      c.fillStyle = '#46203a'
      c.font = 'bold 38px sans-serif'
      c.textAlign = 'center'
      c.fillText(normal < 0 ? '★' : 'CT', 0, 13)
    }
    const glint = depth * 96
    const light = c.createLinearGradient(glint - 32, -16, glint + 32, 16)
    light.addColorStop(0, '#ffffff00')
    light.addColorStop(0.5, '#fffcd79c')
    light.addColorStop(1, '#ffffff00')
    c.globalAlpha = Math.min(1, Math.abs(depth) * 2)
    c.fillStyle = light
    c.fillRect(-60, -60, 120, 120)
  }
  c.restore()
}
