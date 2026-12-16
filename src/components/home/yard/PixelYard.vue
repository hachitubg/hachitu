<script setup lang="ts">
import { ref, computed, watch, onBeforeUnmount, onMounted } from 'vue'
import {
  useImage,
  useElementSize,
  usePreferredReducedMotion,
  useDocumentVisibility,
} from '@vueuse/core'
import { finishSplash, failSplash } from '@/utils/splash'
import { layout, pixels, round, sin, PI, abs, cream, type Actor, type Period } from './pixels'
import { landscape, breeze, cottage, cabinet, pack, butterfly } from './illustration'
import { bench, puppy, tu } from './friends'
const props = defineProps<{ period: Period; paused: boolean; speech: string }>()
const emit = defineEmits<{ ready: []; quiet: []; activate: [key: Exclude<Actor, 'lamp'>] }>()
const stage = ref<HTMLDivElement>(),
  surface = ref<HTMLCanvasElement>()
const { width, height } = useElementSize(stage)
const scene = computed(() => layout(width.value || 960, height.value || 600))
// Only request the backdrop for the current time. Keep the last frame during a switch.
const backdropUrl = computed(() =>
  props.period === 'dusk' ? '/world/sunset.webp' : '/world/sky.webp',
)
const { state: background, error: backgroundError } = useImage(() => ({ src: backdropUrl.value }), {
  resetOnExecute: false,
})
const { state: objects, error: objectsError } = useImage({ src: '/world/village.webp' })
const { state: friends, error: friendsError } = useImage({ src: '/world/actors.webp' })

let mx = 0,
  my = 0,
  dx = 0,
  dy = 0,
  chase = 0
function look(e: PointerEvent) {
  if (e.pointerType !== 'mouse' || reduced.value) return
  mx = (e.clientX / width.value - 0.5) * 4
  my = (e.clientY / height.value - 0.5) * 4
}
const visible = useDocumentVisibility(),
  motion = usePreferredReducedMotion()
const reduced = computed(() => motion.value === 'reduce')
const lit = ref(false)
watch(
  () => props.period,
  (period) => {
    lit.value = period === 'dusk' || period === 'night'
  },
  { immediate: true },
)
let struck = -10
let hover: Actor | undefined
let petting = false
let elapsed = 0,
  start = 0,
  frame = 0,
  last = 0
let toss: { x: number; y: number; time: number } | undefined
const dogButton = ref<HTMLButtonElement>()
function point(key?: Actor) {
  hover = key
  if (reduced.value) paint()
}
function activate(key: Actor) {
  if (key === 'lamp') {
    lit.value = !lit.value
    struck = elapsed
    if (reduced.value) paint()
    return
  }
  if (key === 'dog') {
    toss = undefined
    petting = !reduced.value
    start = elapsed
  }
  emit('activate', key)
}
function fetchBall(event: MouseEvent) {
  if (!stage.value) return
  const bounds = stage.value.getBoundingClientRect(),
    s = scene.value
  const x = ((event.clientX - bounds.left) * s.w) / bounds.width,
    y = ((event.clientY - bounds.top) * s.h) / bounds.height
  if (y > s.h * 0.6 && !reduced.value && !toss) {
    emit('quiet')
    toss = { x: Math.min(s.w - 15, Math.max(15, x)), y: Math.min(s.h - 6, y), time: elapsed }
  } else if (y < s.h * 0.38) activate('sky')
}
function paint(step = 0) {
  const c = surface.value?.getContext('2d')
  if (!c) return
  const s = scene.value,
    { w, h, actors } = s
  const density = Math.min(
    5,
    Math.max(2, Math.ceil((width.value * Math.min(2, window.devicePixelRatio)) / w)),
  )
  if (c.canvas.width !== w * density || c.canvas.height !== h * density) {
    c.canvas.width = w * density
    c.canvas.height = h * density
  }
  c.setTransform(density, 0, 0, density, 0, 0)
  c.imageSmoothingEnabled = false
  if (!background.value || !background.value.src.endsWith(backdropUrl.value)) return
  const p = pixels(c),
    t = reduced.value ? 2 : elapsed
  dx = reduced.value ? 0 : dx + (mx - dx) * 0.12
  dy = reduced.value ? 0 : dy + (my - dy) * 0.12
  landscape(p, s, props.period, background.value, t, dx, dy)
  const at = (x: number, y: number, draw: () => void) => {
    c.save()
    c.translate(round(x), round(y))
    draw()
    c.restore()
  }
  function hot(id: Actor) {
    return hover === id || (id === 'dog' && petting)
  }
  const age = elapsed - start
  const { house, machine, sign, bag } = actors
  if (objects.value) {
    const img = objects.value
    at(house.x, house.y, () =>
      cottage(p, img, house.width, t, hot('house'), lit.value, props.period),
    )
    at(machine.x, machine.y, () => cabinet(p, img, t, hot('machine'), props.period))
  }
  if (!reduced.value && elapsed - struck < 0.5)
    p.glow(actors.lamp.x, actors.lamp.y - 10, 30, '#ffec9b88')
  // A small paper plane in the canopy opens the guide.
  at(sign.x, sign.y - 16 + sin(t * 2) * 2, () => {
    p.glow(0, 0, hot('sign') ? 23 : 13, '#ffbb4599')
    for (let i = 0; i < 17; i++)
      p.line(i - 8, -round(i * 0.35), i - 8, round(3 - i * 0.5), '#fff5c2')
    p.line(-3, 4, 8, -6, '#d88e53', 2)
    p.line(-3, 4, -2, 7, '#ffcd73', 2)
  })
  at(s.seat, s.base, () => {
    bench(p)
    if (friends.value) tu(p, friends.value, t, hot('human'))
  })
  if (objects.value) {
    const img = objects.value
    at(bag.x, bag.y, () => pack(p, img, hot('bag'), t))
  }
  if (!reduced.value && !hot('dog') && !props.speech && !toss) chase += step
  const phase = chase % 8
  const travel = Math.min(w * 0.13, 65)
  const progress = Math.min(1, phase / 2.5, Math.max(0, (6.5 - phase) / 2.5))
  const offset = travel * (1 - Math.cos(progress * PI)) * 0.5
  let x = actors.dog.x + offset,
    y = actors.dog.y - offset * 0.12
  const dog = dogButton.value
  const left = phase >= 4 && phase < 7
  const running = phase < 2.5 || (phase >= 4 && phase < 6.5)
  const bx = actors.dog.x + travel * 0.5 + (travel * 0.5 + 24) * sin(((chase - 1) * PI) / 4)
  butterfly(p, bx, actors.dog.y - 52 + sin(t * 3) * 6, t)
  if (toss) {
    const k = Math.min(1, (elapsed - toss.time) / 2.6)
    const distance = Math.min(1, Math.max(0, (k - 0.06) * 2.3), (1 - k) * 2.3)
    x += (toss.x - x) * distance
    y += (toss.y - y) * distance
    y -= abs(sin(k * PI * 10)) * 4
    const progress = Math.min(1, k * 3)
    const bx = k < 0.5 ? s.seat + (toss.x - s.seat) * progress : x + 1
    const by =
      k < 0.5 ? s.base - 20 + (toss.y - s.base + 17) * progress - 35 * sin(progress * PI) : y - 14
    if (k < 0.5) p.oval(bx, by, 3, 3, '#fb495f')
    if (k < 0.5) p.box(bx - 2, by - 1, 5, 1, cream)
    if (k === 1) toss = undefined
  }
  if (dog) {
    const room = (1 - x / w) * width.value
    dog.style.setProperty(
      '--shift',
      Math.max(0, Math.min(98, width.value * 0.26) + 6 - room) + 'px',
    )
    dog.style.transform =
      'translate(' +
      ((x - actors.dog.x) / w) * width.value +
      'px,' +
      ((y - actors.dog.y) / h) * height.value +
      'px)'
  }
  at(x, y, () => {
    p.oval(0, 0, 20, 3, '#170e3855')
    const leap = petting ? abs(sin(age * PI * 2)) * 8 : 0
    c.translate(0, -round(leap))
    const back = toss && t - toss.time >= 1.3
    if (friends.value)
      puppy(
        p,
        friends.value,
        t,
        !!toss || (!props.speech && !hot('dog') && running),
        toss ? toss.x < actors.dog.x + offset !== back : left,
      )
    if (back) p.oval(toss && toss.x < actors.dog.x + offset ? 20 : -20, -19, 3, 3, '#fb495f')
    if (hot('dog') && !props.speech) p.heart(0, -44 + sin(t * 5) * 2)
  })
  breeze(p, s, t, props.period === 'night')
  for (const [id, u, v, i] of [
    ['machine', machine.x + 13, machine.y - 72, 0],
    ['house', house.x - 9, house.y - 39, 1],
    ['bag', bag.x + 9, bag.y - 25, 2],
    ['sign', sign.x + 11, sign.y - 23, 3],
    ['sky', s.skyX, s.skyY, 4],
  ] as const) {
    const r = hot(id) ? 3 : round(Math.max(0, sin(t * 2 + i * 1.7)) * 2)
    if (r) {
      p.star(u, v, r)
      p.glow(u, v, 7, '#fff68895')
    }
  }
  if (age >= 1) petting = false
}
function tick(now: number) {
  if (now - last >= 1000 / 24) {
    const step = Math.min(0.08, (now - last) / 1000)
    elapsed += step
    last = now
    paint(step)
  }
  frame = requestAnimationFrame(tick)
}
function refresh() {
  cancelAnimationFrame(frame)
  if (props.paused || visible.value === 'hidden') {
    petting = false
    hover = undefined
    return
  }
  if (reduced.value) {
    toss = undefined
    petting = false
  }
  last = performance.now()
  paint()
  if (!reduced.value) frame = requestAnimationFrame(tick)
}
watch(
  [scene, () => props.period, () => props.paused, visible, reduced],
  () => {
    toss = undefined
    refresh()
  },
  { flush: 'post' },
)
watch([background, friends, objects, () => props.speech], () => {
  if (!props.paused && reduced.value) paint()
})
let firstFrame = true
watch(
  [background, friends, objects, width, height],
  () => {
    if (!background.value || !objects.value || !friends.value || !width.value || !height.value)
      return
    if (firstFrame || props.paused) paint()
    if (firstFrame) {
      firstFrame = false
      finishSplash()
      emit('ready')
    }
  },
  { flush: 'post' },
)
watch([backgroundError, objectsError, friendsError], (errors) => {
  if (errors.some(Boolean)) failSplash()
})
onMounted(refresh)
onBeforeUnmount(() => cancelAnimationFrame(frame))
</script>
<template>
  <div ref="stage" class="stage" @pointermove="look" @click.self="fetchBall">
    <canvas ref="surface" aria-hidden="true" />
    <button
      v-for="(a, id) in scene.actors"
      :key="id"
      :ref="
        (el) => {
          if (id === 'dog') dogButton = el as HTMLButtonElement
        }
      "
      :class="id"
      :aria-label="a.label"
      :aria-pressed="id === 'lamp' ? lit : undefined"
      :style="{
        left: ((a.x - a.width / 2) * 100) / scene.w + '%',
        top: ((a.y - a.height) * 100) / scene.h + '%',
        width: (a.width * 100) / scene.w + '%',
        height: (a.height * 100) / scene.h + '%',
      }"
      @pointerenter="point(id)"
      @pointerleave="point()"
      @focus="point(id)"
      @blur="point()"
      @click="activate(id)"
      @pointerup="
        (e) => {
          if (e.pointerType === 'touch') point()
        }
      "
    >
      <span v-if="id === 'dog'" class="speech" role="status" aria-live="polite"
        ><span v-if="speech">{{ speech }}</span></span
      >
    </button>
  </div>
</template>
<style scoped>
.stage,
canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  touch-action: manipulation;
}
canvas {
  image-rendering: pixelated;
  pointer-events: none;
}
button {
  position: absolute;
  border-radius: 0;
  -webkit-tap-highlight-color: transparent;
}
button:focus-visible {
  outline: 2px dashed #fff7ad;
}
.speech {
  position: absolute;
  left: calc(50% - var(--shift, 0px));
  bottom: 125%;
  pointer-events: none;
  translate: -50% 0;
  z-index: 1;
}
.speech span {
  position: relative;
  display: block;
  width: max-content;
  max-width: min(195px, 52vw);
  padding: 8px 12px;
  background: var(--color-bg-surface);
  color: var(--color-text-primary);
  font: 600 clamp(14px, 1.15vw, 16px)/1.45 var(--font-body);
  border: 2px solid var(--color-accent-coral);
  border-radius: 12px;
  box-shadow: 0 3px 0 #30152f66;
}
.speech span:after {
  content: '';
  position: absolute;
  left: min(calc(100% - 21px), 50% + var(--shift, 0px));
  bottom: -8px;
  background: var(--color-bg-surface);
  width: 13px;
  height: 13px;
  transform: translateX(-50%) rotate(45deg);
  border-right: 2px solid var(--color-accent-coral);
  border-bottom: 2px solid var(--color-accent-coral);
}
@media (prefers-reduced-motion: no-preference) {
  .speech span {
    animation: pop 0.2s ease-out;
    transform-origin: bottom;
  }
}
@keyframes pop {
  from {
    opacity: 0;
    scale: 0.75;
  }
}
</style>
