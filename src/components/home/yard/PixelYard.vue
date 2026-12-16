<script setup lang="ts">
import { ref, computed, watch, onBeforeUnmount, onMounted } from 'vue'
import { useElementSize, usePreferredReducedMotion, useDocumentVisibility } from '@vueuse/core'
import { layout, pixels, round, sin, PI, abs, cream, type Actor, type Period } from './pixels'
import { valley, air, breeze } from './valley'
import { cabin, arcade } from './buildings'
import { tu, puppy, run, bench, pack, board } from './friends'

const props = defineProps<{ period: Period; paused: boolean }>()
const emit = defineEmits<{ activate: [key: Exclude<Actor, 'lamp'>] }>()
const stage = ref<HTMLDivElement>(),
  surface = ref<HTMLCanvasElement>()
const { width, height } = useElementSize(stage)
const scene = computed(() => layout(width.value || 960, height.value || 600))
const background = computed(() => valley(scene.value, props.period))
const visible = useDocumentVisibility(),
  motion = usePreferredReducedMotion()
const reduced = computed(() => motion.value === 'reduce')
const lit = ref(true)
let struck = -10
let hover: Actor | undefined, active: Exclude<Actor, 'lamp'> | undefined
let elapsed = 0,
  start = 0,
  frame = 0,
  last = 0,
  door = 0
let toss: { x: number; y: number; time: number } | undefined
const dogButton = ref<HTMLButtonElement>()
function point(key?: Actor) {
  hover = key
  if (reduced.value) paint()
}
function activate(key: Actor) {
  if (active && active !== 'dog') return
  if (key === 'lamp') {
    lit.value = !lit.value
    struck = elapsed
    if (reduced.value) paint()
    return
  }
  if (key === 'sky' || reduced.value) {
    emit('activate', key)
    return
  }
  active = key
  start = elapsed
  if (key === 'dog') {
    toss = undefined
    emit('activate', key)
  }
}
function fetchBall(event: MouseEvent) {
  if (!stage.value) return
  const bounds = stage.value.getBoundingClientRect(),
    s = scene.value
  const x = ((event.clientX - bounds.left) * s.w) / bounds.width,
    y = ((event.clientY - bounds.top) * s.h) / bounds.height
  if (y > s.h * 0.6 && !reduced.value && !active && !toss)
    toss = { x: Math.min(s.w - 15, Math.max(15, x)), y: Math.min(s.h - 6, y), time: elapsed }
  else if (y < s.h * 0.38) activate('sky')
}
function paint() {
  const c = surface.value?.getContext('2d')
  if (!c) return
  const s = scene.value,
    { w, h, actors } = s
  if (c.canvas.width !== w || c.canvas.height !== h) {
    c.canvas.width = w
    c.canvas.height = h
  }
  const p = pixels(c),
    t = reduced.value ? 2 : elapsed
  c.drawImage(background.value, 0, 0)
  const at = (x: number, y: number, draw: () => void) => {
    c.save()
    c.translate(round(x), round(y))
    draw()
    c.restore()
  }
  function hot(id: Actor) {
    return hover === id || active === id
  }
  const age = elapsed - start
  const since = elapsed - struck
  const swing = reduced.value ? 0 : sin(since * 9) * Math.exp(-since * 1.7) * 12
  air(p, s, props.period, t, hot('sky'), lit.value, swing)
  const target = active === 'house' ? 1 : hover === 'house' ? 0.42 : 0
  door = reduced.value
    ? target
    : door + Math.sign(target - door) * Math.min(0.16, abs(target - door))
  at(actors.house.x, actors.house.y, () => cabin(p, t, door, props.period === 'night'))
  at(actors.machine.x, actors.machine.y, () =>
    arcade(p, t, hot('machine'), active === 'machine' ? 1 : 0),
  )
  at(actors.sign.x, actors.sign.y, () => {
    if (hot('sign')) c.translate(round(2 * sin(t * 9)), -2)
    board(p, hot('sign'))
  })
  at(s.seat, s.base, () => {
    bench(p)
    tu(p, t, hot('human'))
  })
  at(actors.bag.x, actors.bag.y, () => pack(p, hot('bag'), t))
  let x = actors.dog.x,
    y = actors.dog.y
  const dog = dogButton.value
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
  if (dog && (toss || dog.style.transform))
    dog.style.transform = !toss
      ? ''
      : 'translate(' +
        ((x - actors.dog.x) / w) * width.value +
        'px,' +
        ((y - actors.dog.y) / h) * height.value +
        'px)'
  at(x, y, () => {
    p.oval(0, 0, 11, 2, '#170e384f')
    const leap = active === 'dog' ? abs(sin(age * PI * 2)) * 11 : 0
    c.translate(0, -round(leap))
    if (toss) {
      const back = t - toss.time >= 1.3
      if (toss.x < actors.dog.x !== back) c.scale(-1, 1)
      run(p, t, back)
    } else puppy(p, t, hot('dog'))
    if (hot('dog')) p.heart(1, -43 + sin(t * 5) * 2)
  })
  breeze(p, s, props.period, t)
  // Brief glints at the interactive parts, never permanent captions.
  for (const [id, u, v, i] of [
    ['machine', actors.machine.x + 22, actors.machine.y - 78, 0],
    ['house', actors.house.x - 10, actors.house.y - 47, 1],
    ['bag', actors.bag.x + 9, actors.bag.y - 21, 2],
    ['sign', actors.sign.x + 12, actors.sign.y - 24, 3],
  ] as const) {
    const r = hot(id) ? 3 : round(Math.max(0, sin(t * 2 + i * 1.7)) * 2)
    if (r) {
      p.star(u, v, r)
      p.glow(u, v, 7, '#fff68895')
    }
  }
  if (active && age >= (active === 'dog' ? 1 : active === 'human' ? 0.55 : 0.36)) {
    const key = active
    active = undefined
    if (key !== 'dog') {
      hover = undefined
      emit('activate', key)
    }
  }
}
function tick(now: number) {
  if (now - last >= 1000 / 24) {
    elapsed += Math.min(0.08, (now - last) / 1000)
    last = now
    paint()
  }
  frame = requestAnimationFrame(tick)
}
function refresh() {
  cancelAnimationFrame(frame)
  if (props.paused || visible.value === 'hidden') {
    active = undefined
    hover = undefined
    door = 0
    return
  }
  if (reduced.value) {
    toss = undefined
    active = undefined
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
onMounted(refresh)
onBeforeUnmount(() => cancelAnimationFrame(frame))
</script>
<template>
  <div ref="stage" class="stage" @click.self="fetchBall">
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
    />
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
  border-radius: 12px;
  -webkit-tap-highlight-color: transparent;
}
button:focus-visible {
  outline: 2px dashed #fff7ad;
}
</style>
