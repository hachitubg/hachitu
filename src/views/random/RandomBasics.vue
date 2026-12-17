<script setup lang="ts">
import { computed, ref } from 'vue'
import { useStorage } from '@vueuse/core'
import { pick } from './engine'
import { tone, usePlay } from './play'
import { lift, placement, score, type Point } from './dice'
import DiceLid from './DiceLid.vue'
const emit = defineEmits<{ result: [string] }>()
const cover = useStorage('random.dice.cover', true)
const coveredRoll = ref(false)
const phase = ref<'ready' | 'rolling' | 'covered' | 'opening' | 'shown'>('ready')
const dice = ref([5, 4, 3])
const outcome = computed(() => score(dice.value))
const shown = computed(() => phase.value === 'shown')
const locked = computed(() => !shown.value && phase.value !== 'ready')
const dots = [[5], [1, 9], [1, 5, 9], [1, 3, 7, 9], [1, 3, 5, 7, 9], [1, 3, 4, 6, 7, 9]]
const rotations = [
  [0, 0],
  [0, 90],
  [90, 0],
  [-90, 0],
  [0, -90],
  [180, 0],
] as const
const progress = ref(1)
let prior = dice.value.slice()
function count(n: number) {
  if (locked.value || n === dice.value.length) return
  dice.value = Array.from({ length: n }, (_, i) => [5, 4, 3, 1, 2, 6][i]!)
  prior = dice.value.slice()
  phase.value = 'ready'
}
function orientation(i: number, value: number) {
  const p = Math.min(1, progress.value * (1.21 - i * 0.04))
  const ease = 1 - (1 - p) ** 2
  const [x, y] = rotations[value - 1]!,
    [a, b] = rotations[prior[i]! - 1]!
  const [t, h] =
    p < 0.52 ? [p / 0.52, 1] : p < 0.83 ? [(p - 0.52) / 0.31, 0.42] : [(p - 0.83) / 0.17, 0.13]
  const jump = 4 * t * (1 - t) * h
  const dir = i % 2 ? -1 : 1
  return {
    transform:
      'translate3d(' +
      dir * Math.sin(p * Math.PI * 2) * 13 +
      '%,' +
      -jump * 32 +
      '%,' +
      jump * 14 +
      'px) scale(' +
      (1 + jump * 0.09) +
      ') rotateZ(' +
      dir * (10 + 360 * ease) +
      'deg) rotateX(-14deg) rotateY(12deg) rotateX(' +
      (a + (x - a + 720) * ease) +
      'deg) rotateY(' +
      (b + (y - b + 360 * dir) * ease) +
      'deg)',
  }
}
const dish = ref<HTMLElement>()
const offset = ref<Point>({ x: 0, y: 0 })
const held = ref(false)
const { play, busy } = usePlay((text) => {
  if (text) emit('result', text)
})
function roll() {
  if (locked.value || busy.value) return
  offset.value = { x: 0, y: 0 }
  coveredRoll.value = cover.value
  phase.value = 'rolling'
  prior = dice.value.slice()
  dice.value = dice.value.map(() => pick(6) + 1)
  progress.value = 0
  let beat = 0
  play(
    1500,
    (p) => {
      progress.value = p
      if (p > beat / 8 && beat < 8) {
        tone(140 + (beat % 3) * 58, 0.055)
        beat++
      }
    },
    () => {
      phase.value = coveredRoll.value ? 'covered' : 'shown'
      return coveredRoll.value ? '' : outcome.value.text
    },
  )
}
function open() {
  if (phase.value !== 'covered' || busy.value) return
  const { x, y } = offset.value
  const distance = Math.hypot(x, y)
  const direction = distance ? { x: x / distance, y: y / distance } : { x: 0, y: -1 }
  const range = (dish.value?.clientWidth ?? 300) * 1.35
  phase.value = 'opening'
  held.value = false
  drag = undefined
  play(
    330,
    (p) => {
      const r = distance + (range - distance) * (1 - (1 - p) ** 3)
      offset.value = { x: direction.x * r, y: direction.y * r }
    },
    () => {
      phase.value = 'shown'
      return outcome.value.text
    },
  )
}
const hint = computed(() => {
  switch (phase.value) {
    case 'ready':
      return 'Chạm đĩa để lắc'
    case 'rolling':
      return 'Đang lắc…'
    case 'covered':
      return 'Kéo hé hoặc vuốt nắp để mở'
    case 'opening':
      return 'Đang mở…'
    default:
      return 'Chạm đĩa để lắc lại'
  }
})
let drag: { id: number; x: number; y: number; t: number; v: Point } | undefined
// A release can also generate a click after a fast reveal.
let pressedToRoll = false
function start(e: PointerEvent) {
  if (e.isPrimary) pressedToRoll = !locked.value
  if (!e.isPrimary || e.button !== 0 || phase.value !== 'covered' || drag) return
  dish.value!.setPointerCapture(e.pointerId)
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, v: { x: 0, y: 0 } }
  held.value = true
}
function move(e: PointerEvent) {
  if (e.pointerId !== drag?.id) return
  const x = e.clientX - drag.x,
    y = e.clientY - drag.y
  const dt = Math.max(1, e.timeStamp - drag.t)
  drag.v = { x: (x - offset.value.x) / dt, y: (y - offset.value.y) / dt }
  drag.t = e.timeStamp
  offset.value = { x, y }
}
function cancel() {
  if (!drag) return
  drag = undefined
  held.value = false
  offset.value = { x: 0, y: 0 }
}
function end(e: PointerEvent) {
  if (e.pointerId !== drag?.id) return
  const velocity = e.timeStamp - drag.t > 85 ? { x: 0, y: 0 } : drag.v
  const last = { x: e.clientX - drag.x, y: e.clientY - drag.y }
  offset.value = last
  if (lift(last, velocity, dish.value!.clientWidth)) open()
  else cancel()
}
function activate() {
  if (phase.value === 'covered') open()
  else roll()
}
</script>
<template>
  <div class="dice-game">
    <div class="stage">
      <div class="badges" v-if="dice.length === 3" aria-hidden="true">
        <span
          v-for="label in ['Tài', 'Xỉu']"
          :key="label"
          :class="{ lit: shown && outcome.label === label }"
          >{{ label }}</span
        >
      </div>
      <div v-else class="badges">
        <span>{{ dice.length }} viên</span>
      </div>
      <div
        ref="dish"
        class="dish"
        role="button"
        tabindex="0"
        :aria-label="phase === 'covered' ? 'Mở nắp' : 'Lắc xúc xắc'"
        :aria-disabled="busy"
        :class="{ shake: coveredRoll && phase === 'rolling', pending: phase === 'covered' }"
        @click="!$event.detail ? activate() : pressedToRoll &amp;&amp; roll()"
        @keydown.enter.prevent="!$event.repeat && activate()"
        @keydown.space.prevent="!$event.repeat && activate()"
        @pointerdown="start"
        @pointermove="move"
        @pointerup="end"
        @pointercancel="cancel"
        @lostpointercapture="cancel"
        @contextmenu.prevent
      >
        <div class="felt" />
        <i
          class="stud"
          v-for="n in 32"
          :key="n"
          :style="{ transform: 'rotate(' + n * 11.25 + 'deg)' }"
        />
        <div
          v-for="(value, i) in dice"
          :key="i"
          class="slot"
          v-show="!(coveredRoll && phase === 'rolling')"
          :style="placement(dice.length, i)"
          aria-hidden="true"
        >
          <div class="cube" :style="orientation(i, value)">
            <div
              class="facet"
              v-for="(r, j) in rotations"
              :key="j"
              :class="{ ruby: j === 0 || j === 3 }"
              :style="{
                transform: 'rotateY(' + -r[1] + 'deg) rotateX(' + -r[0] + 'deg) translateZ(50cqw)',
              }"
            >
              <i
                v-for="dot in dots[j]"
                :key="dot"
                :style="{ gridColumn: ((dot - 1) % 3) + 1, gridRow: Math.ceil(dot / 3) }"
              />
            </div>
          </div>
        </div>
        <div
          v-if="coveredRoll && locked"
          class="lid"
          :class="{ returning: !held && phase === 'covered', closing: phase === 'rolling' }"
          :style="{ transform: 'translate3d(' + offset.x + 'px,' + offset.y + 'px,0)' }"
        >
          <DiceLid />
        </div>
      </div>
      <div class="read" aria-live="polite">
        <strong v-if="shown"
          >{{ outcome.label ? outcome.label + ' · ' : '' }}Tổng {{ outcome.sum }}</strong
        >
        <span v-if="shown" class="sr-only">{{ dice.join(' + ') }}</span>
        <span>{{ hint }}</span>
      </div>
    </div>
    <div class="option">
      <b>Số xúc xắc</b
      ><label
        >Đậy nắp<input v-model="cover" type="checkbox" role="switch" :disabled="locked"
      /></label>
    </div>
    <div class="dots">
      <button
        v-for="n in 6"
        :key="n"
        :aria-label="n + ' viên'"
        :aria-pressed="n === dice.length"
        :disabled="locked"
        @click="count(n)"
      >
        {{ n }}
      </button>
    </div>
  </div>
</template>
<style scoped>
.random .shell .dice-game {
  width: min(100%, max(245px, calc((100dvh - 228px) * 0.77)));
  margin: 0 auto;
  display: grid;
  gap: 12px;
  container-type: inline-size;
}
.stage {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  border-radius: 22px;
  padding: 4.5% 0 3%;
  background: radial-gradient(ellipse at 50% 45%, #992548, #470e2e 70%, #200c27), #491431;
  box-shadow:
    inset 0 0 0 3px #360f31,
    inset 0 0 0 5px #d9944f,
    inset 0 0 25px #0c061b;
}
.stage:before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  background: repeating-conic-gradient(from 45deg, #ffd58d0a 0 25%, transparent 0 50%) 0 0/22px 22px;
  transform: rotate(45deg) scale(1.8);
}
.badges {
  display: flex;
  justify-content: center;
  gap: 4cqw;
  position: relative;
  z-index: -1;
}
.badges span {
  min-width: 27%;
  padding: 1% 3%;
  border: 2px solid #edb464;
  border-radius: 40px;
  box-shadow:
    inset 0 0 0 2px #54182c,
    0 3px #1a0928;
  background: linear-gradient(#bb3947, #7a1332);
  color: #fff0b5;
  text-align: center;
  font-weight: 900;
  text-shadow: 0 2px #4b1531;
  font-size: 5cqw;
  letter-spacing: 1px;
  text-transform: uppercase;
}
.badges span + span {
  background: linear-gradient(#287675, #0d394b);
}
.badges .lit {
  color: #4d1724;
  text-shadow: none;
  background: linear-gradient(#fff6bd, #ffba30);
  box-shadow: 0 0 14px #ffbd55;
}
.dish {
  width: 89%;
  aspect-ratio: 1;
  position: relative;
  margin: 4.5% auto 2.5%;
  border-radius: 50%;
  background: conic-gradient(
    #f4af45,
    #fff6c2,
    #c66a27,
    #ffeb8c,
    #a44c1f,
    #fff5b0,
    #cd7525,
    #ffec93,
    #f4af45
  );
  box-shadow:
    0 1.4cqw #7d2e1c,
    0 2cqw #350e26,
    0 4cqw 6cqw #15051cba,
    inset 0 0 0 0.6cqw #ffdfa3;
  cursor: pointer;
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}
.dish.pending {
  touch-action: none;
  cursor: grab;
}
.dish.pending:active {
  cursor: grabbing;
}
.dish:focus-visible {
  outline: 3px solid white;
  outline-offset: 3px;
}
.felt {
  position: absolute;
  inset: 6%;
  border-radius: 50%;
  background:
    radial-gradient(ellipse at 50% 50%, #20917566 30%, #064942cc 75%),
    repeating-linear-gradient(45deg, #13624f 0 1px, #14705a 1px 3px);
  box-shadow:
    0 0 0 1cqw #efbf59,
    0 0 0 3.6cqw #421d38,
    inset 0 0 0 0.7cqw #99512b,
    inset 0 2cqw 5cqw #002434;
}
.felt:after {
  content: '';
  position: absolute;
  inset: 5%;
  border: 1px solid #ffebaa55;
  border-radius: 50%;
  outline: 1px dashed #ffd57942;
  outline-offset: 1.5cqw;
}
.stud {
  position: absolute;
  inset: 3.7%;
  pointer-events: none;
}
.stud:before {
  content: '';
  position: absolute;
  left: 49%;
  width: 1.7%;
  aspect-ratio: 1;
  top: -0.7%;
  border-radius: 50%;
  background: radial-gradient(at 30% 25%, #fffef0, #ffc94f 45%, #b75129);
  box-shadow: 0 0 1.4cqw #ffa557;
}
.slot {
  position: absolute;
  aspect-ratio: 1;
  translate: -50% -50%;
  container-type: inline-size;
  pointer-events: none;
}
.slot:before {
  content: '';
  position: absolute;
  inset: 12% -4% -18%;
  border-radius: 24%;
  background: #02151e99;
  filter: blur(1.4cqw);
}
.cube {
  position: absolute;
  inset: 0;
  transform-style: preserve-3d;
}
.facet {
  position: absolute;
  inset: 0;
  display: grid;
  grid-template: repeat(3, 1fr) / repeat(3, 1fr);
  padding: 10%;
  gap: 7%;
  border-radius: 13%;
  background: linear-gradient(145deg, #fff, #fff7df);
  box-shadow: inset 0 0 4cqw #a25b37aa;
  backface-visibility: hidden;
}
.facet:nth-child(even) {
  background: linear-gradient(#fff5db, #ffe1b7);
}
.facet i {
  border-radius: 50%;
  background: radial-gradient(ellipse at 60% 80%, #41324f, #100c1d);
  box-shadow:
    inset 0 2cqw 3cqw #0007,
    0 1cqw white;
}
.facet.ruby i {
  background: radial-gradient(ellipse at 60% 80%, #ff4647, #b00021);
}
.facet:first-child i {
  transform: scale(1.6);
}
.lid {
  position: absolute;
  inset: 9%;
  z-index: 3;
  pointer-events: none;
  border-radius: 50%;
  background: #660b21;
  box-shadow:
    0 2cqw #481420,
    0 4cqw 5cqw #100518b5;
}
.lacquer {
  width: 100%;
  height: 100%;
  display: block;
}
.returning {
  transition: transform 0.35s cubic-bezier(0.18, 0.75, 0.28, 1.12);
}
.closing .lacquer {
  animation: seal 0.25s ease-out backwards;
}
.shake {
  animation: rattle 0.19s 0.2s 6 alternate ease-in-out;
}
@keyframes seal {
  from {
    transform: scale(1.3);
  }
}
@keyframes rattle {
  0%,
  100% {
    transform: none;
  }
  28% {
    transform: translate(3%, 1%) rotate(5deg);
  }
  76% {
    transform: translate(-3%, -1%) rotate(-5deg);
  }
}
.read {
  min-height: 15cqw;
  display: grid;
  align-content: center;
  justify-items: center;
  color: #ffefd0;
  font-weight: 600;
  font-size: clamp(13px, 4cqw, 18px);
  position: relative;
  pointer-events: none;
}
.read strong {
  color: #ffdf76;
  line-height: 1.25;
  font-size: 6cqw;
  animation: arc-in 0.25s both;
}
.option,
.option label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.option {
  font-size: clamp(14px, 4cqw, 17px);
}
.random .option input {
  appearance: none;
  width: 46px;
  height: 27px;
  border-radius: 20px;
  background: #9888b0;
  padding: 3px;
  cursor: pointer;
}
.option input:before {
  content: '';
  display: block;
  width: 21px;
  height: 21px;
  border-radius: 50%;
  background: white;
  box-shadow: 0 1px 3px #2e114666;
  transition: translate 0.2s;
}
.option input:checked:before {
  translate: 19px;
}
.random .option input:checked {
  background: #7738dd;
}
.random .dots button {
  padding: 0;
}
</style>
