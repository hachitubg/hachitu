import { computed, ref, watch, onScopeDispose, type Ref } from 'vue'
import { useEventListener } from '@vueuse/core'

type Point = { x: number; y: number }
const clamp = (v: number, limit: number) => Math.min(limit, Math.max(-limit, v))
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const center = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

// All coordinates here are screen pixels. Never modify the export framing.
export function usePhotoPreview(
  stage: Ref<HTMLElement | undefined>,
  enabled: Ref<boolean>,
  tap: (x: number, y: number) => void,
  slide: (delta: number) => void,
  allowSlide: Ref<boolean>,
) {
  const zoom = ref(1)
  const sliding = ref(false)
  const x = ref(0),
    y = ref(0),
    holding = ref(false)
  const transform = computed(() => `translate3d(${x.value}px,${y.value}px,0) scale(${zoom.value})`)
  const points = new Map<number, Point>()
  let timer: ReturnType<typeof setTimeout> | undefined
  let moved = false,
    multi = false
  let origin: Point = { x: 0, y: 0 }
  let lastDelta = 0
  let horizontal = false
  function release() {
    clearTimeout(timer)
    holding.value = false
  }
  function cancel() {
    release()
    sliding.value = false
    points.clear()
  }
  function reset() {
    cancel()
    zoom.value = 1
    x.value = y.value = 0
  }
  function move(from: Point, to: Point, scale: number) {
    const frame = stage.value?.querySelector<HTMLElement>('.media-frame')
    if (!frame) return
    const r = frame.getBoundingClientRect()
    const z = Math.min(5, Math.max(1, scale))
    const ratio = z / zoom.value
    const cx = r.left + r.width / 2,
      cy = r.top + r.height / 2
    x.value = clamp(
      x.value + to.x - cx - (from.x - cx) * ratio,
      ((r.width / zoom.value) * (z - 1)) / 2,
    )
    y.value = clamp(
      y.value + to.y - cy - (from.y - cy) * ratio,
      ((r.height / zoom.value) * (z - 1)) / 2,
    )
    zoom.value = z
  }
  function scaleBy(factor: number) {
    if (!stage.value) return
    const r = stage.value.getBoundingClientRect()
    const p = { x: r.left + r.width / 2, y: r.top + r.height / 2 }
    move(p, p, zoom.value * factor)
  }
  useEventListener(
    stage,
    'wheel',
    (e: WheelEvent) => {
      if (e.defaultPrevented || !enabled.value || e.ctrlKey || !e.deltaY) return
      e.preventDefault()
      const p = { x: e.clientX, y: e.clientY }
      move(p, p, zoom.value * Math.exp(clamp(-e.deltaY * 0.002, 0.32)))
    },
    { passive: false },
  )
  useEventListener(stage, 'pointerdown', (e: PointerEvent) => {
    if (
      !enabled.value ||
      e.defaultPrevented ||
      e.button !== 0 ||
      points.size >= 2 ||
      !(e.target instanceof Element) ||
      e.target.closest('button, input, a')
    )
      return
    const p = { x: e.clientX, y: e.clientY }
    points.set(e.pointerId, p)
    stage.value?.setPointerCapture(e.pointerId)
    release()
    multi = points.size > 1
    horizontal = false
    moved = false
    origin = p
    lastDelta = 0
    if (!multi && e.target.closest('.media-frame'))
      timer = setTimeout(() => {
        holding.value = true
      }, 290)
  })
  useEventListener(stage, 'pointermove', (e: PointerEvent) => {
    const old = points.get(e.pointerId)
    if (!old) return
    const p = { x: e.clientX, y: e.clientY }
    const other = [...points.entries()].find(([id]) => id !== e.pointerId)?.[1]
    if (other) {
      move(
        center(old, other),
        center(p, other),
        (zoom.value * distance(p, other)) / Math.max(1, distance(old, other)),
      )
    } else {
      if (holding.value || (!moved && distance(origin, p) < 7)) return
      release()
      if (!moved) {
        // Lock direction on the first deliberate motion. A vertical swipe
        // or the remaining finger of a pinch must not change exposure.
        horizontal = Math.abs(p.x - origin.x) > Math.abs(p.y - origin.y) * 1.35
      }
      moved = true
      if (zoom.value > 1) move(old, p, zoom.value)
      else if (
        horizontal &&
        !multi &&
        allowSlide.value &&
        e.pointerType !== 'mouse' &&
        stage.value
      ) {
        if (!sliding.value && Math.abs(p.x - origin.x) < 12) return
        const delta = (p.x - origin.x) / stage.value.clientWidth
        sliding.value = true
        slide(delta - lastDelta)
        lastDelta = delta
      }
    }
    points.set(e.pointerId, p)
  })
  useEventListener(
    stage,
    ['pointerup', 'pointercancel', 'lostpointercapture'],
    (e: PointerEvent) => {
      if (!points.delete(e.pointerId)) return
      const rect = stage.value?.querySelector('.media-frame')?.getBoundingClientRect()
      if (rect && !holding.value && !multi && !moved && e.type === 'pointerup') {
        const u = (e.clientX - rect.left) / rect.width,
          v = (e.clientY - rect.top) / rect.height
        if (u >= 0 && u <= 1 && v >= 0 && v <= 1) tap(u, v)
      }
      release()
      if (!points.size) sliding.value = false
      if (!points.size && zoom.value < 1.025) reset()
    },
  )
  // A temporary lock (e.g. saving) should not change the view.
  watch(enabled, cancel)
  useEventListener(window, 'blur', cancel)
  useEventListener(document, 'visibilitychange', cancel)
  useEventListener(window, 'resize', reset)
  onScopeDispose(cancel)
  return { zoom, transform, holding, sliding, reset, scaleBy }
}
