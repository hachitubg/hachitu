<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useStorage } from '@vueuse/core'
import StepCount from './StepCount.vue'
import { nextDraw, reelOffset } from './numberSeries'
import { tone, usePlay } from './play'
const emit = defineEmits<{ result: [string] }>()
const { busy, play } = usePlay((s) => emit('result', s))
const lo = ref(1),
  hi = ref(100),
  quantity = ref(1),
  unique = ref(true)
const single = useStorage('random.numbers.single', true)
const warning = ref(''),
  values = ref<number[]>([]),
  remaining = ref<number[]>([])
const width = computed(() =>
  Math.min(6, Math.max(3, String(Math.abs(lo.value)).length, String(Math.abs(hi.value)).length)),
)
const signed = computed(() => lo.value < 0)
const screen = ref<HTMLElement>()
const machine = ref<HTMLElement>()
const handle = ref<HTMLElement>()
let position = 0
function setLever(value: number) {
  if (value === position) return
  position = value
  handle.value?.style.setProperty('--pull', String(value))
}
const holding = ref(false)
const series = computed(() => single.value && quantity.value > 1)
const current = computed(() => quantity.value - remaining.value.length)
const digits = (n: number) => String(Math.abs(n)).padStart(width.value, '0')
const status = computed(() => {
  if (warning.value) return warning.value
  if (busy.value) return 'Đang quay…'
  if (!values.value.length) return 'Chạm vào máy hoặc kéo cần xuống'
  if (series.value)
    return remaining.value.length
      ? 'Lượt ' + current.value + ' / ' + quantity.value
      : 'Đã đủ ' + quantity.value + ' số · Quay tiếp để bắt đầu lại'
  return 'Quay tiếp bằng cách chạm vào máy'
})
watch([lo, hi, unique, single, quantity], () => {
  remaining.value = []
  values.value = []
  warning.value = ''
  for (const strip of screen.value?.querySelectorAll<HTMLElement>('.strip') ?? [])
    strip.style.transform = ''
})
function spin() {
  if (busy.value || holding.value) return
  let draw: ReturnType<typeof nextDraw>
  try {
    draw = nextDraw(lo.value, hi.value, quantity.value, unique.value, single.value, remaining.value)
  } catch {
    warning.value =
      unique.value && hi.value >= lo.value && hi.value - lo.value + 1 < quantity.value
        ? 'Khoảng này không đủ số khác nhau. Giảm số lượng hoặc tắt “Không trùng”.'
        : 'Nhập số nguyên từ −999999 đến 999999. Số đầu phải nhỏ hơn hoặc bằng số cuối.'
    return
  }
  const from = digits(values.value[0] ?? 0)
  const target = digits(draw.shown[0]!)
  const strips = screen.value!.querySelectorAll<HTMLElement>('.strip')
  let tick = 0
  const start = position
  play(
    2200,
    (p) => {
      const pull =
        start > 0 ? start * Math.max(0, 1 - p * 5) : p >= 0.25 ? 0 : Math.sin(Math.PI * p * 4)
      setLever(pull)
      const k = Math.floor(25 * (1 - (1 - p) ** 1.5))
      if (k !== tick) {
        tick = k
        tone(340 + k * 9, 0.042)
      }
      for (const [i, strip] of strips.entries()) {
        const y = reelOffset(p, i, width.value, Number(from[i]), Number(target[i]))
        strip.style.transform = 'translate3d(0,' + -100 * y + '%,0)'
      }
    },
    () => {
      setLever(0)
      remaining.value = draw.remaining
      values.value = draw.shown
      return draw.shown.join(', ')
    },
  )
}
let drag: { id: number; start: number; range: number; max: number } | undefined
function grab(e: PointerEvent) {
  if (!e.isPrimary || busy.value || holding.value || e.button !== 0) return
  const lever = e.currentTarget as HTMLElement
  lever.setPointerCapture(e.pointerId)
  drag = { id: e.pointerId, start: e.clientY, range: machine.value!.clientWidth * 0.34, max: 0 }
  holding.value = true
}
function move(e: PointerEvent) {
  if (!drag || e.pointerId !== drag.id) return
  const distance = e.clientY - drag.start
  drag.max = Math.max(drag.max, Math.abs(distance))
  setLever(Math.min(1, Math.max(0, distance / drag.range)))
}
function release(e: PointerEvent, cancel = false) {
  if (!drag || drag.id !== e.pointerId) return
  move(e)
  const trigger = !cancel && (position >= 0.55 || drag.max < 5)
  drag = undefined
  holding.value = false
  if (trigger) spin()
  if (!busy.value) setLever(0)
}
</script>
<template>
  <div class="machine" :class="{ spinning: busy, pulled: holding, won: !busy && values.length }">
    <div class="stage" ref="machine">
      <div
        class="cabinet"
        role="button"
        tabindex="0"
        aria-label="Quay số"
        :aria-disabled="busy || holding"
        @click="spin"
        @keydown.enter.prevent="!$event.repeat && spin()"
        @keydown.space.prevent="!$event.repeat && spin()"
      >
        <svg viewBox="0 0 400 320" aria-hidden="true">
          <defs>
            <linearGradient id="nm-brass" x2="0" y2="1">
              <stop stop-color="#fff7ad" />
              <stop offset=".18" stop-color="#ffc03c" />
              <stop offset=".45" stop-color="#ba5016" />
              <stop offset=".65" stop-color="#fff583" />
              <stop offset="1" stop-color="#de691b" />
            </linearGradient>
            <linearGradient id="nm-enamel" x2="0" y2="1">
              <stop stop-color="#ffacfb" />
              <stop offset=".12" stop-color="#af64ff" />
              <stop offset=".55" stop-color="#7330be" />
              <stop offset="1" stop-color="#401477" />
            </linearGradient>
            <linearGradient id="nm-berry" x2="0" y2="1">
              <stop stop-color="#ff8e93" />
              <stop offset=".35" stop-color="#fa385c" />
              <stop offset="1" stop-color="#930f54" />
            </linearGradient>
            <path id="nm-star" d="M0-16 5-5 17-4 8 4 10 16 0 10 -10 16 -8 4 -17-4 -5-5Z" />
          </defs>
          <ellipse cx="181" cy="291" rx="169" ry="16" fill="#0d0429" opacity=".7" />
          <g stroke="#280c3f" stroke-width="5" stroke-linejoin="round">
            <rect x="37" y="259" width="285" height="34" rx="9" fill="url(#nm-brass)" />
            <rect x="313" y="146" width="50" height="59" rx="12" fill="url(#nm-brass)" />
            <path d="M60 117Q57 53 112 58Q180-8 248 58Q303 53 300 117Z" fill="url(#nm-brass)" />
            <path
              d="M72 106Q70 65 117 69Q180 10 243 69Q290 65 288 106Z"
              fill="url(#nm-berry)"
              stroke="#8b2949"
              stroke-width="3"
            />
            <rect x="26" y="84" width="308" height="190" rx="28" fill="url(#nm-enamel)" />
            <rect
              x="36"
              y="95"
              width="288"
              height="134"
              rx="20"
              fill="url(#nm-brass)"
              stroke-width="3"
            />
            <rect
              x="49"
              y="109"
              width="262"
              height="106"
              rx="13"
              fill="#2b123e"
              stroke="#9e4116"
              stroke-width="3"
            />
            <rect x="14" y="256" width="332" height="27" rx="10" fill="url(#nm-berry)" />
            <path d="M24 262H336" stroke="#ffb196" stroke-linecap="round" stroke-width="3" />
            <rect
              x="109"
              y="237"
              width="142"
              height="32"
              rx="13"
              fill="#471967"
              stroke="url(#nm-brass)"
              stroke-width="4"
            />
          </g>
          <text
            x="181"
            y="259"
            text-anchor="middle"
            font-weight="900"
            font-size="17"
            letter-spacing="3"
            fill="#fff4b4"
          >
            HACHITU
          </text>
          <g fill="url(#nm-brass)" stroke="#87244b" stroke-width="1.6">
            <use href="#nm-star" transform="translate(113 77) rotate(-12) scale(.75)" />
            <use href="#nm-star" transform="translate(247 77) rotate(12) scale(.75)" />
          </g>
          <g v-for="j in 2" :key="j">
            <circle
              v-for="i in 15"
              :key="i"
              class="lamp"
              :style="{ '--phase': (i + j) * -0.11 + 's' }"
              :cx="61 + 17 * (i - 1)"
              :cy="j === 1 ? 102 : 222"
              r="3.5"
              fill="#fffde6"
            />
            <circle
              v-for="i in 3"
              :key="'l' + i"
              class="lamp"
              :cx="(j === 1 ? 30 : 243) + i * 18"
              cy="243"
              r="4.6"
              fill="#fff29c"
            />
          </g>
        </svg>
        <i class="mascot" />
        <div
          ref="screen"
          class="screen"
          aria-hidden="true"
          :style="{ '--columns': width + Number(signed) }"
        >
          <span v-if="signed" class="sign">{{ !busy && (values[0] ?? 0) < 0 ? '−' : '' }}</span>
          <span v-for="i in width" :key="i"
            ><i class="strip"
              ><b v-for="n in 40" :key="n">{{ (n - 1) % 10 }}</b></i
            ></span
          >
        </div>
      </div>
      <div
        class="lever"
        aria-hidden="true"
        ref="handle"
        @pointerdown.prevent="grab"
        @pointermove="move"
        @pointerup="release($event)"
        @lostpointercapture="release($event, true)"
        @pointercancel="release($event, true)"
        @contextmenu.prevent
      >
        <i class="shaft" /><i class="pivot" /><i class="knob" />
      </div>
    </div>
    <div class="hint" :role="warning ? 'alert' : 'status'">{{ status }}</div>
  </div>
  <div v-if="values.length && !busy" class="result" role="status">{{ values.join(' · ') }}</div>
  <fieldset :disabled="busy || holding">
    <div class="actions">
      <label>Từ<input v-model.number="lo" type="number" /></label
      ><label>Đến<input v-model.number="hi" type="number" /></label>
    </div>
    <StepCount v-model="quantity" label="Số lượng" :max="100" />
    <label class="line">Không trùng<input v-model="unique" type="checkbox" /></label>
    <label class="line">Mỗi lần một số<input v-model="single" type="checkbox" /></label>
    <small v-if="series"
      >Quay {{ quantity }} lần để lấy đủ {{ quantity }} số{{ unique ? ' khác nhau' : '' }}.</small
    >
  </fieldset>
</template>
<style scoped>
.random .machine {
  container-type: inline-size;
  background:
    radial-gradient(ellipse at 46% 47%, #9933dbaa, transparent 68%),
    url(/random/forest.webp) center/100% 100% #160c39;
  user-select: none;
  -webkit-touch-callout: none;
  color: #fff;
  padding-bottom: 12px;
}
.machine:before {
  content: '';
  position: absolute;
  inset: -45%;
  background: repeating-conic-gradient(#d475ff12 0deg 10deg, transparent 10deg 22deg);
  animation: arc-spin 60s linear infinite;
  pointer-events: none;
}
.stage {
  width: 100%;
  aspect-ratio: 5/4;
  position: relative;
}
.cabinet {
  position: absolute;
  inset: 0;
  cursor: pointer;
  touch-action: manipulation;
  border-radius: 18px;
  -webkit-tap-highlight-color: transparent;
}
.cabinet:focus-visible {
  outline: 3px solid #ffed75;
  outline-offset: -6px;
}
.cabinet svg {
  width: 100%;
  height: 100%;
  display: block;
}
.mascot {
  position: absolute;
  left: 35.75%;
  top: 6%;
  width: 18.5%;
  aspect-ratio: 1;
  background: url(/random/coins.webp) 0 0/400% 300%;
  border-radius: 50%;
  filter: drop-shadow(0 1cqw 0.3cqw #4a1242);
}
.lamp {
  animation: chase 1.2s var(--phase, 0s) infinite alternate;
}
.spinning .lamp {
  animation-duration: 0.2s;
}
.spinning .mascot {
  animation: arc-hop 0.65s infinite;
}
.spinning .cabinet {
  cursor: wait;
}
.won .mascot {
  animation: arc-hop 0.65s;
}
.screen {
  position: absolute;
  left: 13.6%;
  width: 62.8%;
  top: 35.8%;
  height: 29.8%;
  border-radius: 2cqw;
  display: flex;
  gap: 0.72cqw;
  overflow: hidden;
  isolation: isolate;
  pointer-events: none;
}
.screen span {
  flex: 1;
  min-width: 0;
  position: relative;
  overflow: hidden;
  background: linear-gradient(#c0885b, #ffecb6 14%, #fffcea 35%, #fffceb 60%, #ffe4b6 84%, #bf704c);
  border-radius: 1cqw;
  color: #361343;
  font:
    900 min(19cqw, calc(75cqw / var(--columns)))/1 system-ui,
    sans-serif;
  font-variant-numeric: tabular-nums;
  text-shadow: 0 0.6cqw 0 #f0b462;
}
.screen b,
.sign {
  height: 100%;
  display: grid;
  place-items: center;
  font-weight: 900;
}
.strip {
  display: block;
  height: 100%;
  font-style: normal;
}
.spinning .strip {
  will-change: transform;
}
.screen:after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(165deg, #ffffff40 35%, transparent 36%);
  pointer-events: none;
}
.won .screen:before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 1;
  background: linear-gradient(115deg, transparent 32%, #fffc 48%, transparent 62%);
  animation: gloss 0.75s both;
}
.lever {
  --pull: 0;
  position: absolute;
  left: 82%;
  width: 18%;
  height: 64%;
  top: 18%;
  touch-action: none;
  cursor: grab;
  pointer-events: none;
}
.lever i {
  display: block;
  position: absolute;
  pointer-events: auto;
}
.knob {
  width: 72%;
  aspect-ratio: 1;
  left: 14%;
  top: calc(4% + var(--pull) * 66%);
  border-radius: 50%;
  background: radial-gradient(
    ellipse at 33% 24%,
    white 6%,
    #ffb4ab 9%,
    #ff4766 23%,
    #e1144d 53%,
    #830e50 72%,
    #ff617b
  );
  border: 1cqw solid #320d42;
  box-shadow:
    inset 0 -1.4cqw 0.3cqw #60094666,
    0 1.2cqw 1cqw #16023188;
  transition: top 0.34s cubic-bezier(0.2, 1.5, 0.5, 1);
}
.knob:after {
  content: '';
  position: absolute;
  inset: -10%;
  border: 2px solid #ffca74;
  border-radius: 50%;
  animation: pulse 2s infinite;
}
.pulled .knob:after,
.spinning .knob:after {
  display: none;
}
.shaft {
  left: 38%;
  width: 24%;
  top: 16%;
  height: 41%;
  border-radius: 2cqw;
  background: linear-gradient(90deg, #a34623, #ffe276 24%, #fff8de 46%, #ffba30 60%, #b2460a);
  border: 0.6cqw solid #46173d;
  transform-origin: bottom;
  transform: scaleY(calc(1 - var(--pull) * 1.6));
  transition: transform 0.34s cubic-bezier(0.2, 1.5, 0.5, 1);
}
.pivot {
  left: 20%;
  width: 60%;
  top: 46%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: radial-gradient(circle, #ffd755 20%, #b24d17 22% 33%, #ffe578 36%, #c45815 63%);
  border: 0.9cqw solid #351136;
}
.pulled .lever,
.spinning .lever {
  cursor: grabbing;
}
.pulled .lever i,
.spinning .lever i {
  transition: none;
}
.hint {
  position: relative;
  text-align: center;
  padding: 0 10px 4px;
  font-size: clamp(13px, 4cqw, 17px);
  font-weight: 700;
  color: #fff2ce;
  min-height: 1.6em;
}
.random .hint[role='alert'] {
  color: #ffe6dc;
}
fieldset label.line + label.line {
  border-top: 1px solid #e8def4;
  padding-top: 6px;
}
@keyframes chase {
  from {
    opacity: 0.45;
  }
  to {
    opacity: 1;
  }
}
@keyframes pulse {
  0% {
    opacity: 0;
  }
  45% {
    opacity: 0.7;
  }
  100% {
    opacity: 0;
    transform: scale(1.38);
  }
}
@keyframes gloss {
  from {
    transform: translateX(-100%);
  }
  to {
    transform: translateX(100%);
  }
}
</style>
