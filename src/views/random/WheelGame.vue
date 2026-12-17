<script setup lang="ts">
import { computed, onMounted, ref, nextTick } from 'vue'
import { usePreferredReducedMotion } from '@vueuse/core'
import { tone, usePlay } from './play'
import { pick, color } from './engine'
import { turn, delta, velocity, coast, selected, type Sample } from './wheelMotion'
import { drawWheel, floatingLimit, numberLimit, paintFor } from './wheelArt'
const props = defineProps<{ entries: string[]; exclude: boolean }>()
const emit = defineEmits<{ result: [string]; back: [] }>()
const names = ref(props.entries.slice())
const n = computed(() => names.value.length)
const wins = ref<string[]>([])
const winner = ref<number>()
const done = computed(() => props.exclude && winner.value !== undefined && n.value === 2)
const { busy, paused, skip, play } = usePlay((name) => emit('result', name))
const reduced = usePreferredReducedMotion()
const surface = ref<HTMLElement>()
const disc = ref<HTMLCanvasElement>()
const needle = ref<HTMLElement>()
const labels = ref<HTMLElement>()
const held = ref(false)
const current = ref(0)
let angle = 0,
  lastClick = 0
let drag:
  | {
      id: number
      cx: number
      cy: number
      radius: number
      last?: number
      distance: number
      start: number
      priorWinner: number | undefined
      samples: Sample[]
    }
  | undefined
function render(a: number) {
  const step = turn / n.value
  const crossed = Math.round(a / step) - Math.round(angle / step)
  const time = performance.now()
  if (crossed && time - lastClick > 56) {
    lastClick = time
    tone(625, 0.038)
    if (reduced.value !== 'reduce')
      needle.value?.animate(
        [
          { transform: 'rotate(' + -Math.sign(crossed) * 19 + 'deg)' },
          { transform: 'rotate(0deg)' },
        ],
        { duration: 105, easing: 'ease-out' },
      )
  }
  angle = a
  disc.value!.style.transform = 'rotate(' + a + 'rad)'
  if (labels.value) {
    const children = labels.value.children
    for (let i = 0; i < children.length; i++) {
      const t = a + step * i
      const el = children[i] as HTMLElement
      el.style.transform =
        'translate(-50%,-50%) translate(' +
        24.4 * Math.sin(t) +
        'cqw,' +
        -24.4 * Math.cos(t) +
        'cqw)'
    }
  }
  const idx = selected(angle, n.value)
  if (idx !== current.value) current.value = idx
}
onMounted(() => {
  drawWheel(disc.value!, names.value)
  render(0)
})
function prepare() {
  if (winner.value === undefined) return
  if (props.exclude) {
    names.value.splice(winner.value, 1)
    drawWheel(disc.value!, names.value)
    // The label layer mounts when the remaining roster shrinks to ten.
    void nextTick(() => {
      if (disc.value) render(angle)
    })
  }
  winner.value = undefined
}
function grab(e: PointerEvent) {
  if (!e.isPrimary || e.button !== 0 || busy.value || drag || done.value) return
  const rect = surface.value!.getBoundingClientRect()
  const cx = rect.left + rect.width / 2,
    cy = rect.top + rect.height / 2
  const radius = rect.width / 2
  const dx = e.clientX - cx,
    dy = e.clientY - cy
  if (Math.hypot(dx, dy) < radius * 0.19) return
  surface.value!.setPointerCapture(e.pointerId)
  drag = {
    id: e.pointerId,
    cx,
    cy,
    radius,
    last: Math.atan2(dy, dx),
    distance: 0,
    start: angle,
    priorWinner: winner.value,
    samples: [{ angle, time: e.timeStamp }],
  }
  tone(430, 0.04)
}
function track(e: PointerEvent) {
  if (!drag || drag.id !== e.pointerId) return
  const d = drag
  let next = d.samples[d.samples.length - 1]!.angle
  for (const p of [...(e.getCoalescedEvents?.() ?? []), e]) {
    const x = p.clientX - d.cx,
      y = p.clientY - d.cy
    if (Math.hypot(x, y) < d.radius * 0.17) {
      d.last = undefined
      d.samples = [{ time: p.timeStamp, angle: next }]
      continue
    }
    const heading = Math.atan2(y, x)
    const change = d.last === undefined ? 0 : delta(d.last, heading)
    next += change
    d.distance += Math.abs(change)
    d.last = heading
    d.samples.push({ angle: next, time: p.timeStamp })
    while (d.samples.length > 2 && d.samples[1]!.time < p.timeStamp - 110) d.samples.shift()
  }
  if (!held.value && d.distance > 0.035) {
    prepare()
    held.value = true
  }
  if (held.value) render(next)
}
function release(e: PointerEvent) {
  if (!drag || drag.id !== e.pointerId) return
  track(e)
  const speed = velocity(drag.samples)
  drag = undefined
  if (held.value) spin(speed)
}
function cancel(e: PointerEvent) {
  if (!drag || drag.id !== e.pointerId) return
  if (held.value) {
    const previous = drag.priorWinner
    if (previous !== undefined && props.exclude) {
      names.value.splice(previous, 0, wins.value[wins.value.length - 1]!)
      drawWheel(disc.value!, names.value)
    }
    winner.value = previous
    render(drag.start)
    void nextTick(() => {
      if (disc.value) render(angle)
    })
  }
  drag = undefined
  held.value = false
}
function spin(speed: number) {
  held.value = false
  const motion = coast(angle, speed, n.value)
  play(
    motion.duration * 1000,
    (p) => render(motion.at(p)),
    () => {
      angle = motion.end % turn
      winner.value = selected(angle, n.value)
      const name = names.value[winner.value]!
      if (props.exclude) wins.value.push(name)
      return name
    },
  )
}
function keyboard(e: KeyboardEvent) {
  if (e.repeat || busy.value || drag || done.value) return
  prepare()
  spin((e.key === 'ArrowLeft' ? -1 : 1) * (10 + pick(1200) / 100))
}
</script>
<template>
  <div class="arena fortune" :class="{ won: winner !== undefined, active: held || busy }">
    <div
      class="turntable"
      ref="surface"
      role="button"
      tabindex="0"
      aria-label="Kéo để xoay vòng quay hoặc nhấn phím cách"
      :aria-disabled="busy || done"
      @pointerdown.prevent="grab"
      @pointermove="track"
      @pointerup="release"
      @lostpointercapture="cancel"
      @pointercancel="cancel"
      @contextmenu.prevent
      @keydown.space.prevent="keyboard"
      @keydown.enter.prevent="keyboard"
      @keydown.left.prevent="keyboard"
      @keydown.right.prevent="keyboard"
    >
      <canvas ref="disc" width="1200" height="1200" aria-hidden="true" />
      <i v-if="winner !== undefined" class="spotlight" :style="{ '--half': 180 / n + 'deg' }" />
      <div v-if="n <= floatingLimit" class="names" ref="labels" aria-hidden="true">
        <b
          v-for="(name, i) in names"
          :key="i"
          :style="{ width: n <= 5 ? '23%' : n <= 8 ? '17%' : '13%' }"
          >{{ name }}</b
        >
      </div>
      <i class="medal" />
      <svg class="needle" ref="needle" viewBox="0 0 60 80" aria-hidden="true">
        <path
          d="M30 76 6 32Q-4 5 30 3Q64 5 54 32Z"
          fill="#ffdc68"
          stroke="#5d1c44"
          stroke-width="4"
        />
        <path d="M30 65 11 29Q4 9 30 8Q56 9 49 29Z" fill="#ff4660" />
        <path d="M30 65V8Q56 9 49 29Z" fill="#bd144b" />
        <circle cx="30" cy="23" r="12" fill="#ffcd47" stroke="#72213a" stroke-width="2" />
        <circle cx="27" cy="20" r="5" fill="#fffadb" />
      </svg>
    </div>
    <div v-if="winner !== undefined" class="confetti" aria-hidden="true">
      <i
        v-for="j in 32"
        :key="j"
        :style="{
          left: ((j * 47) % 100) + '%',
          background: color(j),
          animationDelay: (j % 7) * 0.075 + 's',
          animationDuration: 1 + (j % 6) * 0.15 + 's',
        }"
      />
    </div>
  </div>
  <div class="readout" :class="{ result: winner !== undefined }" role="status">
    <template v-if="winner !== undefined"
      ><i class="loot item8" aria-hidden="true" /> {{ n > numberLimit ? winner + 1 + '. ' : ''
      }}{{ names[winner] }}</template
    >
    <template v-else-if="busy || held"
      ><span aria-hidden="true"
        >{{ n > numberLimit ? current + 1 + '. ' : '' }}{{ names[current] }}</span
      ></template
    >
    <template v-else>↻ Giữ và vuốt theo vành để xoay</template>
  </div>
  <div v-if="busy" class="actions">
    <button @click="paused = !paused">{{ paused ? 'Tiếp tục' : 'Tạm dừng' }}</button
    ><button @click="skip">Xem kết quả</button>
  </div>
  <div v-if="done" class="panel">Còn lại {{ names[1 - winner!] }}</div>
  <div class="legend roster" v-memo="[n, winner]">
    <span v-for="(name, i) in names" :key="i" :class="{ selected: winner === i }"
      ><i :style="{ background: paintFor(i, n)[1] }" />{{ n > numberLimit ? i + 1 + '. ' : ''
      }}{{ name }}</span
    >
  </div>
  <details v-if="wins.length">
    <summary>Đã chọn ({{ wins.length }})</summary>
    <p v-for="(s, i) in wins" :key="i">{{ i + 1 }}. {{ s }}</p>
  </details>
  <button @click="emit('back')">Đổi danh sách</button>
</template>
<style scoped>
.random .fortune {
  background:
    radial-gradient(ellipse at 50% 51%, #fc9bfe 0%, #852ae5aa 47%, #260e6344 71%),
    url(/random/forest.webp) center/100% 100% #201046;
  padding: 7% 4% 4%;
  isolation: isolate;
  -webkit-user-select: none;
  user-select: none;
  -webkit-touch-callout: none;
}
.fortune:before {
  content: '';
  position: absolute;
  inset: -38%;
  background: repeating-conic-gradient(#ffdaae18 0deg 9deg, transparent 9deg 18deg);
  pointer-events: none;
}
.turntable {
  position: relative;
  container-type: inline-size;
  aspect-ratio: 1;
  cursor: grab;
  touch-action: none;
  border-radius: 50%;
  background: #4a1a64;
  box-shadow:
    0 6px #431553,
    0 10px 16px #170836aa,
    0 0 24px #ffc0fe80;
  -webkit-tap-highlight-color: transparent;
}
.turntable:focus-visible {
  outline: 3px solid #fff4cb;
}
.turntable > * {
  pointer-events: none;
}
.turntable[aria-disabled='true'] {
  cursor: default;
}
.turntable:active {
  cursor: grabbing;
}
.turntable canvas {
  width: 100%;
  height: 100%;
  display: block;
}
.active canvas,
.active .names b {
  will-change: transform;
}
.names b {
  position: absolute;
  left: 50%;
  top: 50%;
  display: block;
  color: #361432;
  line-height: 1.2;
  text-align: center;
  font-weight: 900;
  font-size: clamp(12px, 4.7cqw, 23px);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-shadow: 0 1px #fff9;
}
.medal {
  position: absolute;
  width: 17%;
  left: 41.5%;
  top: 41.5%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: url(/random/coins.webp) left top/400% 300%;
  box-shadow: 0 3px 5px #43153380;
}
.needle {
  position: absolute;
  width: 14%;
  left: 43%;
  top: -6%;
  transform-origin: 50% 29%;
  filter: drop-shadow(0 3px 1px #58172e70);
}
.spotlight {
  position: absolute;
  inset: 8.4%;
  border-radius: 50%;
  background: conic-gradient(
    from calc(0deg - var(--half)),
    #fffbd633 0deg calc(2 * var(--half)),
    #20094d38 calc(2 * var(--half)) 360deg
  );
  animation: arc-fade 0.32s both;
}
.active .turntable:after {
  content: '';
  position: absolute;
  inset: 1%;
  border-radius: 50%;
  background: conic-gradient(
    transparent,
    #fff9,
    transparent 16%,
    transparent 48%,
    #fff8,
    transparent 65%
  );
  mask: radial-gradient(closest-side, transparent 83%, black 88%);
  animation: arc-spin 2s linear infinite;
  pointer-events: none;
}
.won .medal {
  animation: arc-hop 0.7s;
}
.won .turntable {
  box-shadow:
    0 5px #551e35,
    0 0 26px #ffd952;
}
.readout {
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 8px;
  min-height: 58px;
  padding: 10px;
  background: #f0e6ff;
  color: #6024ad;
  border-radius: 16px;
  font-size: clamp(15px, 4.6vw, 20px);
  font-weight: 800;
}
.readout span {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.roster {
  justify-content: flex-start;
  gap: 6px;
}
.roster span {
  border: 1px solid #e1d5f0;
  border-radius: 12px;
  background: white;
  padding: 5px 9px;
}
.roster .selected {
  background: #fff4bd;
  border-color: #ffd259;
}
</style>
