<script setup lang="ts">
import { computed, onMounted, ref, nextTick } from 'vue'
import { usePreferredReducedMotion } from '@vueuse/core'
import { tone, usePlay } from './play'
import { pick, color } from './engine'
import { fitLabel, searchKey } from './wheelLabels'
import { turn, delta, velocity, coast, selected, type Sample } from './wheelMotion'
import { drawWheel, floatingLimit, numberLimit, paintFor } from './wheelArt'
const props = defineProps<{ entries: string[]; exclude: boolean }>()
const emit = defineEmits<{ result: [string]; back: [] }>()
const names = ref(props.entries.slice())
const n = computed(() => names.value.length)
const wins = ref<{ name: string; slot: number }[]>([])
const shortNames = computed(() =>
  names.value.map((name) =>
    fitLabel(name, n.value <= 5 ? 14 : n.value <= 8 ? 10 : 6, (s) => Array.from(s).length),
  ),
)
const showing = ref(false)
const popup = ref<HTMLDialogElement>()
const view = ref<'Danh sách' | 'Đã chọn' | 'Kết quả'>('Danh sách')
const query = ref('')
const rows = computed(() => {
  const list =
    view.value === 'Đã chọn'
      ? wins.value.map((row, i) => ({ ...row, order: i + 1 })).reverse()
      : names.value.map((name, i) => ({ name, slot: i, order: i + 1 }))
  const key = searchKey(query.value)
  return key
    ? list.filter((row) => searchKey(row.name).includes(key) || String(row.order) === key)
    : list
})
async function open(which: typeof view.value) {
  view.value = which
  query.value = ''
  showing.value = true
  await nextTick()
  popup.value?.showModal()
}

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
      names.value.splice(previous, 0, wins.value[wins.value.length - 1]!.name)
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
      wins.value.push({ name, slot: winner.value })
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
          v-for="(name, i) in shortNames"
          :key="i"
          :style="{ width: n <= 5 ? '25%' : n <= 8 ? '17%' : '12%' }"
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
  <div class="wheel-panel">
    <div role="status">
      <button
        v-if="winner !== undefined"
        class="readout result"
        aria-haspopup="dialog"
        @click="open('Kết quả')"
      >
        <i class="loot item8" aria-hidden="true" /><span
          >{{ n > numberLimit ? winner + 1 + '. ' : '' }}{{ names[winner] }}</span
        ><b aria-hidden="true">›</b>
      </button>
      <div v-else class="readout">
        <span v-if="busy || held" aria-hidden="true"
          >{{ n > numberLimit ? current + 1 + '. ' : '' }}{{ names[current] }}</span
        >
        <span v-else>↻ Giữ và vuốt theo vành để xoay</span>
      </div>
    </div>
    <div v-if="busy" class="actions">
      <button @click="paused = !paused">{{ paused ? 'Tiếp tục' : 'Tạm dừng' }}</button>
      <button @click="skip">Xem kết quả</button>
    </div>
    <div v-else class="actions tools">
      <button aria-haspopup="dialog" @click="open('Danh sách')">
        Danh sách <b>{{ n }}</b>
      </button>
      <button aria-haspopup="dialog" @click="open('Đã chọn')">
        Đã chọn <b>{{ wins.length }}</b>
      </button>
    </div>
    <small v-if="done">Đã hết lượt. Xem mục còn lại trong Danh sách.</small>
  </div>
  <dialog
    class="wheel-dialog"
    @close="showing = false"
    ref="popup"
    aria-labelledby="wheel-heading"
    @click.self="popup?.close()"
  >
    <div v-if="showing" class="dialog-body">
      <div class="line">
        <h2 id="wheel-heading">{{ view }}</h2>
        <button aria-label="Đóng" @click="popup?.close()">×</button>
      </div>
      <template v-if="view === 'Kết quả'">
        <p class="full">{{ winner === undefined ? '' : names[winner] }}</p>
      </template>
      <template v-else>
        <input
          type="search"
          v-if="(view === 'Danh sách' ? n : wins.length) > 6"
          v-model="query"
          placeholder="Tìm theo tên hoặc số thứ tự"
          aria-label="Tìm kiếm"
        />
        <div class="entries-scroll" :key="view + query">
          <p v-if="!rows.length">
            {{ query ? 'Không tìm thấy kết quả.' : 'Chưa có lượt quay nào.' }}
          </p>
          <div
            v-for="row in rows"
            :key="row.order"
            class="entry"
            :class="{ highlight: view === 'Danh sách' && winner === row.slot }"
          >
            <b :style="view === 'Danh sách' ? { background: paintFor(row.slot, n)[0] } : {}">{{
              row.order
            }}</b>
            <div>
              {{ row.name
              }}<small v-if="view === 'Danh sách' && winner === row.slot">Vừa trúng</small
              ><small v-else-if="view === 'Danh sách' && done">Còn lại</small>
            </div>
          </div>
        </div>
        <button v-if="view === 'Danh sách'" class="go" @click="emit('back')">Đổi danh sách</button>
      </template>
    </div>
  </dialog>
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
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow-wrap: anywhere;
  color: #361432;
  line-height: 1.2;
  text-align: center;
  font-weight: 900;
  font-size: clamp(11px, 4cqw, 21px);
  overflow: hidden;
  text-overflow: ellipsis;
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

.wheel-panel {
  display: grid;
  gap: 10px;
  min-width: 0;
  grid-template-columns: minmax(0, 1fr);
}
.wheel-panel > div {
  min-width: 0;
}
.random .wheel-panel .readout {
  width: 100%;
  height: 64px;
  min-width: 0;
  font-size: clamp(14px, 4vw, 18px);
  padding: 6px 10px;
}
.readout span {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  overflow-wrap: anywhere;
  line-height: 1.25;
  min-width: 0;
}
.readout b {
  font-size: 23px;
}
.random .tools button {
  background: white;
  padding: 5px 2px;
  font-size: clamp(13px, 3.7vw, 16px);
}
.tools b {
  display: inline-block;
  border-radius: 20px;
  padding: 2px 7px;
  background: #f0e7ff;
  color: #6433ac;
  font-size: 13px;
}
.random dialog.wheel-dialog {
  padding: 0;
  max-height: 88dvh;
  overflow: hidden;
  text-align: left;
}
.dialog-body {
  display: flex;
  flex-direction: column;
  max-height: 86dvh;
  padding: 16px;
  gap: 10px;
}
.dialog-body .line button {
  font-size: 22px;
}
.entries-scroll,
.full {
  overflow: auto;
  overscroll-behavior: contain;
  overflow-wrap: anywhere;
}
.entry {
  display: flex;
  gap: 10px;
  align-items: start;
  padding: 11px 6px;
  border-top: 1px solid #ede6f7;
}
.entry b {
  min-width: 34px;
  text-align: center;
  background: #ede3ff;
  border-radius: 10px;
  font-size: 14px;
  padding: 3px;
}
.entry div {
  min-width: 0;
  flex: 1;
  white-space: pre-wrap;
}
.entry small {
  display: block;
  color: #6729ae;
  font-weight: 700;
}
.highlight {
  background: #fff6d7;
}
.full {
  font-size: 20px;
  line-height: 1.5;
  padding: 12px;
  background: #fff5d3;
  border-radius: 10px;
  white-space: pre-wrap;
}
</style>
