<script setup lang="ts">
import { useMotion } from '@/composables/useMotion'
import { ref, computed, onBeforeUnmount, onMounted, watch } from 'vue'
import { useStorage } from '@vueuse/core'
import { tone, sound } from './play'
import { pick } from './engine'
import {
  advance,
  clamp,
  launch,
  project,
  floor,
  radius,
  releaseVelocity,
  span,
  step,
  type Sample,
} from './coinPhysics'
import { drawCoin, styles, type Pose } from './coinRender'

const emit = defineEmits<{ result: [string] }>()
const skin = useStorage('random.coin.style', 0)
if (!Number.isInteger(skin.value) || !styles[skin.value]) skin.value = 0
const defaults = ['Mặt ngửa', 'Mặt sấp']
const sides = ref(defaults.slice())
const counts = ref([0, 0])
const side = ref(0)
const phase = ref<'idle' | 'holding' | 'flying'>('idle')
const busy = computed(() => phase.value !== 'idle')
const label = (i: number) => sides.value[i]?.trim() || defaults[i]!
const { reduced } = useMotion()
const canvas = ref<HTMLCanvasElement>()
const grip = ref<HTMLElement>()
const texture = new Image()
const trail: { x: number; y: number; time: number }[] = []
const pose: Pose = { x: span / 2, y: floor, angle: 0, tilt: 0, scale: 1 }
let frame = 0
let drag: { id: number; dx: number; dy: number; origin: number; points: Sample[] } | undefined
function paint() {
  const c = canvas.value?.getContext('2d')
  if (!c) return
  c.setTransform(2.5, 0, 0, 2.5, 0, 0)
  drawCoin(c, texture, skin.value, pose, trail)
  if (grip.value && phase.value !== 'flying')
    grip.value.style.transform =
      'translate3d(' +
      ((pose.x - radius) * 100) / (radius * 2) +
      '%,' +
      ((pose.y - radius) * 100) / (radius * 2) +
      '%,0)'
}
onMounted(() => {
  texture.onload = paint
  texture.src = '/random/coins.webp'
  paint()
})
watch(skin, paint)
onBeforeUnmount(() => {
  texture.onload = null
  cancelAnimationFrame(frame)
})
function sample(e: PointerEvent, rect: DOMRect): Sample {
  return {
    x: ((e.clientX - rect.left) * span) / rect.width,
    y: ((e.clientY - rect.top) * span) / rect.height,
    t: e.timeStamp,
  }
}
function grab(e: PointerEvent) {
  if (busy.value || e.button !== 0 || !e.isPrimary) return
  const p = sample(e, canvas.value!.getBoundingClientRect())
  if (Math.hypot(p.x - pose.x, p.y - pose.y) > radius + 3) return
  grip.value!.setPointerCapture(e.pointerId)
  drag = { id: e.pointerId, dx: p.x - pose.x, dy: p.y - pose.y, origin: pose.x, points: [p] }
  phase.value = 'holding'
  tone(720, 0.05)
}
function move(e: PointerEvent) {
  if (!drag || drag.id !== e.pointerId) return
  const rect = canvas.value!.getBoundingClientRect()
  const { points, dx, dy } = drag
  for (const point of e.getCoalescedEvents?.() ?? []) points.push(sample(point, rect))
  const p = sample(e, rect)
  points.push(p)
  while (points.length > 2 && points[1]!.t < p.t - 100) points.shift()
  pose.x = clamp(p.x - dx, radius, span - radius)
  pose.y = clamp(p.y - dy, radius, span - radius)
  if (!frame)
    frame = requestAnimationFrame(() => {
      frame = 0
      paint()
    })
}
function settle(x: number) {
  trail.length = 0
  pose.x = x
  pose.y = floor
  pose.angle = side.value * Math.PI
  pose.scale = 1
  pose.tilt = 0
  phase.value = 'idle'
  paint()
}
function cancel(e: PointerEvent) {
  if (!drag || drag.id !== e.pointerId) return
  settle(drag.origin)
  drag = undefined
}
function release(e: PointerEvent) {
  if (!drag || drag.id !== e.pointerId) return
  move(e)
  const { points } = drag
  const { vx, vy } = releaseVelocity(points)
  drag = undefined
  if (Math.hypot(vx, vy) < 40 && pose.y >= floor - 6) {
    settle(pose.x)
    return
  }
  fly(vx, vy)
}
function fly(vx: number, vy: number) {
  if (phase.value === 'flying') return
  cancelAnimationFrame(frame)
  phase.value = 'flying'
  tone(460, 0.09)
  const releaseY = pose.y
  const ball = launch(pose.x, Math.min(releaseY, floor), pose.angle, vx, vy, pick(65536) / 65536)
  let last = performance.now(),
    carry = 0,
    elapsed = 0
  const quick = reduced.value
  function tick(now: number) {
    carry += quick ? 6 : clamp((now - last) / 1000, 0, 0.075)
    last = now
    let impact = 0
    while (carry >= step && !ball.rest) {
      impact = Math.max(impact, advance(ball))
      carry -= step
      elapsed += step
      if (
        !quick &&
        ball.y < floor - 15 &&
        Math.abs(ball.vy) > 340 &&
        (!trail.length || elapsed - trail[trail.length - 1]!.time > 0.014)
      ) {
        const p = project(ball.y, releaseY)
        trail.push({ x: ball.x, y: p.y, time: elapsed })
      }
      while (trail.length && elapsed - trail[0]!.time > 0.17) trail.shift()
    }
    if (impact > 160 && !quick) {
      tone(1110 + impact * 0.4, 0.14)
      tone(1780, 0.08)
      if (sound.value && impact > 570) navigator.vibrate?.(13)
    }
    if (ball.rest) {
      frame = 0
      side.value = Math.cos(ball.angle) < 0 ? 1 : 0
      counts.value[side.value]!++
      settle(ball.x)
      emit('result', label(side.value))
      tone(860, 0.24)
      return
    }
    const projected = project(ball.y, releaseY)
    // Let the player pull into the foreground without an abrupt jump at release.
    const blend = Math.min(1, elapsed * 8)
    pose.x = ball.x
    pose.y = projected.y + Math.max(0, releaseY - floor) * (1 - blend) ** 2
    pose.angle = ball.angle
    pose.scale = projected.scale
    pose.tilt = ball.tilt * blend
    paint()
    frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
}
function keyboard(e: KeyboardEvent) {
  if (!busy.value && !e.repeat) fly(pick(501) - 250, -(680 + pick(480)))
}
function icon(id: number) {
  return { backgroundPosition: ((id % 4) * 100) / 3 + '% ' + Math.floor(id / 4) * 50 + '%' }
}
</script>
<template>
  <div class="coin-scene">
    <canvas width="1000" height="1000" ref="canvas" aria-hidden="true" />
    <div
      class="handle"
      role="button"
      aria-label="Giữ và ném đồng xu, hoặc nhấn phím cách"
      tabindex="0"
      :aria-disabled="busy"
      :class="phase"
      ref="grip"
      @pointerdown.prevent="grab"
      @pointermove="move"
      @pointerup="release"
      @pointercancel="cancel"
      @lostpointercapture="cancel"
      @contextmenu.prevent
      @keydown.space.prevent="keyboard"
      @keydown.enter.prevent="keyboard"
    />
    <div class="sky-label" role="status">
      <template v-if="busy"></template>
      <template v-else-if="counts[0] || counts[1]"
        ><strong>{{ label(side) }}</strong></template
      >
      <template v-else>Giữ xu, kéo lấy đà rồi thả</template>
    </div>
    <div v-if="!busy && !counts[0] && !counts[1]" class="arrows" aria-hidden="true"><i /><i /></div>
  </div>
  <section class="collection">
    <div class="line">
      <h2>Chọn đồng xu</h2>
      <b>{{ styles[skin] }}</b>
    </div>
    <div class="skins">
      <button
        v-for="(name, i) in styles"
        :key="name"
        :aria-label="name"
        :title="name"
        :aria-pressed="skin === i"
        :disabled="busy"
        @click="skin = i"
      >
        <i :style="icon(i * 2)" />
      </button>
    </div>
  </section>
  <div class="tally">
    <label v-for="(name, i) in defaults" :key="i">
      <i :style="icon(skin * 2 + i)" />
      <input
        v-model="sides[i]"
        :aria-label="name"
        maxlength="36"
        :placeholder="name"
        :disabled="busy"
      />
      <strong>{{ counts[i] }}</strong>
    </label>
  </div>
</template>
<style scoped>
.random .coin-scene {
  aspect-ratio: 1;
  background: #252ab2 url(/random/twilight.webp) center/cover;
  user-select: none;
  -webkit-touch-callout: none;
}
.coin-scene canvas {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.handle {
  position: absolute;
  left: 0;
  top: 0;
  width: 30%;
  height: 30%;
  border-radius: 50%;
  touch-action: none;
  cursor: grab;
  -webkit-tap-highlight-color: transparent;
}
.handle.holding {
  cursor: grabbing;
}
.handle.flying {
  pointer-events: none;
}
.handle:focus-visible {
  outline: 3px dashed white;
  outline-offset: 4px;
}
.sky-label,
.arrows {
  position: absolute;
  left: 50%;
  translate: -50% 0;
  pointer-events: none;
  color: #fff;
  text-align: center;
}
.sky-label {
  top: 18%;
  width: 94%;
  font-weight: 750;
  text-shadow: 0 2px 4px #151958;
  font-size: clamp(16px, 4.5vw, 22px);
}
.sky-label strong {
  font-size: 1.28em;
  color: #fff2b8;
  line-height: 1.14;
  display: inline-block;
  animation: arc-in 0.35s;
}
.arrows {
  bottom: 45%;
  animation: hint 1.4s ease-in-out infinite;
}
.arrows i {
  display: block;
  width: 16px;
  height: 16px;
  rotate: 45deg;
  border-top: 4px solid;
  border-left: 4px solid;
  filter: drop-shadow(1px 1px 2px #48299266);
}
.arrows i + i {
  opacity: 0.6;
  margin-top: -6px;
}
@keyframes hint {
  50% {
    transform: translateY(-10px);
    opacity: 0.48;
  }
}
.collection b {
  color: #7039be;
  font-size: 14px;
}
.skins {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: clamp(2px, 1vw, 8px);
}
.skins button {
  padding: 5%;
  border: 2px solid transparent;
  background: #efeafb;
  border-radius: 14px;
  min-width: 0;
  aspect-ratio: 1;
}
.skins button[aria-pressed='true'] {
  border-color: #753cdd;
  background: #e3d6ff;
  box-shadow: 0 3px #6735c4;
}
.skins button:disabled {
  opacity: 0.9;
}
.skins i,
.tally i {
  display: block;
  aspect-ratio: 1;
  background: url(/random/coins.webp) 0 0/400% 300%;
  border-radius: 50%;
}
.tally {
  display: grid;
  gap: 8px;
  margin-top: 6px;
}
.tally label {
  display: flex;
  align-items: center;
  gap: 10px;
  background: white;
  border-radius: 16px;
  border: 1px solid #e0d4f4;
  padding: 6px 14px;
}
.tally i {
  width: 38px;
  flex: none;
}
.random .tally input:not([type='checkbox']) {
  margin: 0;
  min-width: 0;
  border: none;
  padding: 8px 0;
  color: #392656;
  outline-offset: 2px;
}
.tally strong {
  font-size: 22px;
  font-variant-numeric: tabular-nums;
}
</style>
