import { computed, ref, watch, onScopeDispose } from 'vue'
import type { Ref } from 'vue'
import { useEventListener } from '@vueuse/core'
import { contains, type Layer, type TextBounds } from '../utils/decorations'

export const clampTextSize = (size: number) => Math.max(1, Math.min(40, size))
type Point = { x: number; y: number }
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const angle = (a: Point, b: Point) => (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
const midpoint = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
export const alignCenter = (position: number, size: number) =>
  Math.abs(position - 0.5) * size < 5 ? 0.5 : unit(position)
const unit = (n: number) => Math.max(0, Math.min(1, n))

export function useTextTransform(
  canvas: Ref<HTMLCanvasElement | undefined>,
  bounds: Ref<TextBounds[]>,
  layers: Ref<Layer[]>,
  active: Ref<number>,
  editable: Ref<boolean>,
  edit: (layer: Layer) => void,
) {
  const selected = ref(false)
  const moving = ref(false)
  const current = computed(() => layers.value.find((l) => l.id === active.value))
  const box = computed(() => bounds.value.find((b) => b.id === active.value))
  const pointers = new Map<number, Point>()
  let handle = false,
    moved = false
  let endWheel: ReturnType<typeof setTimeout> | undefined
  const selectionStyle = computed(() => {
    const b = box.value,
      el = canvas.value
    if (!b || !el) return {}
    return {
      left: (100 * b.x) / el.width + '%',
      top: (100 * b.y) / el.height + '%',
      width: (100 * b.width) / el.width + '%',
      height: (100 * b.height) / el.height + '%',
      transform: 'rotate(' + b.angle + 'deg)',
    }
  })
  function hit(event: PointerEvent | WheelEvent) {
    const el = canvas.value
    if (!el) return
    const rect = el.getBoundingClientRect()
    const scale = el.width / rect.width
    const x = (event.clientX - rect.left) * scale,
      y = ((event.clientY - rect.top) * el.height) / rect.height
    for (let i = bounds.value.length - 1; i >= 0; i--) {
      const b = bounds.value[i]!
      if (contains(b, x, y, 5 * scale)) return b.id
    }
  }
  function base() {
    const el = canvas.value,
      b = box.value,
      layer = current.value
    const [a, c] = pointers.values()
    if (!el || !layer || !b || !a) return
    const rect = el.getBoundingClientRect()
    const x = (b.x + b.width / 2) / el.width,
      y = (b.y + b.height / 2) / el.height
    const center = { x: rect.left + x * rect.width, y: rect.top + y * rect.height }
    return {
      rect,
      center,
      point: c ? midpoint(a, c) : a,
      x: moved && !handle ? layer.x : x,
      y: moved && !handle ? layer.y : y,
      size: layer.size,
      rotation: layer.angle,
      distance: Math.max(8, c ? distance(a, c) : distance(center, a)),
      angle: c ? angle(a, c) : angle(center, a),
    }
  }
  let origin: ReturnType<typeof base>
  function start(e: PointerEvent, resize = false) {
    const el = canvas.value
    if (!editable.value || !el || e.button !== 0 || pointers.size >= 2) return
    if (!pointers.size) {
      const id = resize ? active.value : hit(e)
      if (id === undefined) {
        selected.value = false
        return
      }
      active.value = id
      handle = resize
      moved = resize
    } else {
      moved = true
      handle = false
    }
    clearTimeout(endWheel)
    selected.value = true
    moving.value = true
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    el.setPointerCapture(e.pointerId)
    origin = base()
    e.preventDefault()
  }
  useEventListener(canvas, 'pointerdown', (e) => start(e))
  useEventListener(canvas, 'pointermove', (e: PointerEvent) => {
    const layer = current.value
    if (!layer || !origin || !pointers.has(e.pointerId)) return
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const [a, b] = pointers.values()
    if (!a) return
    if (!moved && distance(a, origin.point) < 3) return
    moved = true
    if (handle || b) {
      const dist = b ? distance(a, b) : distance(origin.center, a)
      const rotation = origin.rotation + (b ? angle(a, b) : angle(origin.center, a)) - origin.angle
      layer.size = clampTextSize((origin.size * dist) / origin.distance)
      const snap = Math.round(rotation / 90) * 90
      layer.angle = (((Math.abs(rotation - snap) < 2 ? snap : rotation) + 540) % 360) - 180
    }
    if (!handle) {
      const point = b ? midpoint(a, b) : a
      layer.x = alignCenter(
        origin.x + (point.x - origin.point.x) / origin.rect.width,
        origin.rect.width,
      )
      layer.y = alignCenter(
        origin.y + (point.y - origin.point.y) / origin.rect.height,
        origin.rect.height,
      )
    }
    e.preventDefault()
  })
  useEventListener(
    canvas,
    ['pointerup', 'pointercancel', 'lostpointercapture'],
    (event: PointerEvent) => {
      if (!pointers.delete(event.pointerId)) return
      origin = base()
      if (pointers.size) return
      moving.value = false
      if (event.type === 'pointerup' && !moved && current.value) edit(current.value)
    },
  )
  function resizeBy(factor: number) {
    const layer = current.value
    if (layer) layer.size = clampTextSize(layer.size * factor)
  }
  useEventListener(
    canvas,
    'wheel',
    (e: WheelEvent) => {
      if (!editable.value || pointers.size) return
      const id = hit(e)
      if (id === undefined) return
      active.value = id
      selected.value = true
      moving.value = true
      clearTimeout(endWheel)
      endWheel = setTimeout(() => {
        moving.value = false
      }, 180)
      resizeBy(Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * 0.003))
      e.preventDefault()
    },
    { passive: false },
  )
  function reset() {
    clearTimeout(endWheel)
    pointers.clear()
    origin = undefined
    moving.value = false
    selected.value = false
  }
  watch(editable, (v) => {
    if (!v) reset()
  })
  useEventListener(window, 'blur', reset)
  onScopeDispose(reset)
  return {
    selected,
    box,
    moving,
    selectionStyle,
    startResize: (e: PointerEvent) => start(e, true),
    resizeBy,
    reset,
  }
}
