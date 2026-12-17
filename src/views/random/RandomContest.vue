<script setup lang="ts">
import { computed, ref, watch, nextTick, onMounted } from 'vue'
import { useStorage } from '@vueuse/core'
import { lines, shuffled, color, pick } from './engine'
import { drop, race } from './arena'
import { tone, usePlay } from './play'
const sub = defineModel<string>({ required: true })
const emit = defineEmits<{ result: [string] }>()
const { play, busy, paused, skip, cancel } = usePlay((s) => emit('result', s))
const modes = ['Vòng quay', 'Đua thú', 'Lật ô', 'Thả bi']
const limits = [100, 12, 100, 48]
const mode = ref(1),
  text = useStorage('random.entries', 'Tú\nMinh\nLan\nHương')
const lists = useStorage<{ name: string; text: string }[]>('random.saved', [])
const names = computed(() => lines(text.value))
const message = ref('')
const exclude = ref(false)
const winners = ref<string[]>([])
const entrants = ref<string[]>([])
const canvas = ref<HTMLCanvasElement>()
const board = ref<HTMLCanvasElement>()
const outcome = ref<number[]>([])
const winner = computed(() => outcome.value[0])
const progress = ref<HTMLProgressElement>()
const panorama = ref<HTMLImageElement>()
const animals = new Image()
animals.src = '/random/runners.webp'
const ready = ref(false)
let staged: ReturnType<typeof drop> | undefined
const grid = ref<number[]>([])
const opened = ref(-1)
let angle = 0
const max = computed(() => limits[mode.value]!)
const spinning = computed(() => mode.value === 0)
const height = computed(() =>
  mode.value === 1 ? Math.min(420, entrants.value.length * 95) : mode.value === 3 ? 560 : 360,
)
const count = computed(() => names.value.length)
const active = ref(false)
function save() {
  if (!text.value.trim()) return
  const name = prompt('Tên danh sách')?.trim()
  if (!name) return
  lists.value = [{ name, text: text.value }, ...lists.value.filter((l) => l.name !== name)]
}
async function paste() {
  try {
    text.value = await navigator.clipboard.readText()
    message.value = ''
  } catch {
    message.value = 'Nhấn giữ ô nhập để dán danh sách.'
  }
}
function ctx() {
  const c = canvas.value!.getContext('2d')!
  c.setTransform(2, 0, 0, 2, 0, 0)
  return c
}
function wheel(finalAngle = 0) {
  const a = 0
  ctx().clearRect(0, 0, 360, 360)
  canvas.value!.style.transform = ''
  const c = ctx(),
    n = entrants.value.length,
    s = (Math.PI * 2) / n
  c.save()
  c.translate(180, 180)
  c.beginPath()
  c.arc(0, 0, 165, 0, 2 * Math.PI)
  c.fillStyle = '#9e4126'
  c.fill()
  c.beginPath()
  c.arc(0, 0, 162, 0, 2 * Math.PI)
  c.fillStyle = '#ffb326'
  c.fill()
  for (let i = 0; i < 36; i++) {
    c.beginPath()
    c.arc(155 * Math.cos(a + (i * Math.PI) / 18), 155 * Math.sin(a + (i * Math.PI) / 18), 4, 0, 7)
    c.fillStyle = i % 2 ? '#fff4bd' : 'white'
    c.fill()
  }
  c.rotate(a - Math.PI / 2 - s / 2)
  for (const [i, name] of entrants.value.entries()) {
    c.beginPath()
    c.moveTo(0, 0)
    c.arc(0, 0, 147, 0, s)
    c.closePath()
    c.fillStyle = color(i)
    c.fill()
    c.strokeStyle = '#60245188'
    c.stroke()
    c.save()
    c.rotate(s / 2)
    c.fillStyle = '#201331'
    c.textAlign = 'right'
    c.font = 'bold ' + Math.min(17, Math.max(8, 530 / n)) + 'px sans-serif'
    const upside = Math.sin(finalAngle + i * s) < 0
    if (upside) {
      c.rotate(Math.PI)
      c.textAlign = 'left'
    }
    c.fillText(n > 36 ? String(i + 1) : name, upside ? -131 : 131, 5, 100)
    c.restore()
    c.rotate(s)
  }
  c.restore()
}
function shuffle() {
  grid.value = shuffled(entrants.value.map((_, i) => i))
  opened.value = -1
  outcome.value = []
  tone()
}
function reshuffle() {
  if (exclude.value && winner.value !== undefined) entrants.value.splice(winner.value, 1)
  shuffle()
}
async function prepare() {
  ready.value = false
  outcome.value = []
  if (progress.value) progress.value.value = 0
  message.value = ''
  await nextTick()
  if (!sub.value) return
  if (mode.value === 2) shuffle()
  else if (spinning.value) {
    angle = 0
    wheel()
  } else if (mode.value === 1) {
    if (panorama.value) panorama.value.style.transform = ''
    try {
      await animals.decode()
    } catch {
      message.value = 'Không tải được hình thú. Hãy thử lại.'
      return
    }
    if (canvas.value && mode.value === 1) race(entrants.value, animals).paint(ctx(), 0)
  } else {
    try {
      staged = drop(entrants.value, board.value!)
      staged.paint(ctx(), 0)
    } catch (e) {
      message.value = (e as Error).message
      return
    }
  }
  ready.value = true
}
function enter() {
  window.scrollTo(0, 0)
  winners.value = []
  entrants.value = names.value.slice()
  sub.value = modes[mode.value]!
}
watch(
  sub,
  () => {
    if (sub.value) void prepare()
    else cancel()
  },
  { flush: 'post' },
)
onMounted(() => {
  if (sub.value) void prepare()
})
async function run(slot = -1) {
  if (busy.value || active.value || !ready.value) return
  active.value = true
  window.scrollTo(0, 0)
  try {
    if (winner.value !== undefined && exclude.value) {
      entrants.value.splice(winner.value, 1)
      await prepare()
    }
    if (!sub.value || !ready.value) return
    outcome.value = []
    if (progress.value) progress.value.value = 0
    const n = entrants.value.length
    let order: number[],
      duration = 0
    let paint: (p: number) => void
    if (mode.value === 2) {
      if (opened.value >= 0) shuffle()
      opened.value = slot < 0 ? pick(n) : slot
      order = [grid.value[opened.value]!]
      duration = 720
      await nextTick()
      if (!sub.value) return
      document.querySelector('.boxes .open')?.scrollIntoView({ block: 'nearest' })
      paint = () => {}
    } else if (spinning.value) {
      const i = pick(n),
        start = angle,
        full = Math.PI * 2
      const end = (Math.floor(start / full) + 7 - i / n) * full
      wheel(end)
      canvas.value!.style.transform = 'rotate(' + start + 'rad)'
      order = [i]
      duration = 4800
      paint = (p) => {
        angle = start + (end - start) * (1 - (1 - p) ** 4)
        canvas.value!.style.transform = 'rotate(' + angle + 'rad)'
      }
    } else {
      const scene =
        mode.value === 1
          ? race(entrants.value, animals)
          : (staged ?? drop(entrants.value, board.value!))
      staged = undefined
      order = scene.order
      duration = mode.value === 1 ? 8500 : 5300
      const c = ctx()
      paint = (p) => {
        scene.paint(c, p)
        if (panorama.value)
          panorama.value.style.transform =
            'translate3d(' + -18 * Math.max(0, (p - 0.2) / 0.8) + '%,0,0)'
      }
    }
    let last = 0
    play(
      duration,
      (p) => {
        if (progress.value) progress.value.value = p
        paint(p)
        const tick = Math.floor((spinning.value ? angle / Math.PI : p) * (spinning.value ? 3 : 18))
        if (tick !== last) {
          last = tick
          tone(265 + (tick % 4) * 75, 0.045)
        }
      },
      () => {
        outcome.value = order
        if (exclude.value) winners.value.push(entrants.value[order[0]!]!)
        return entrants.value[order[0]!]!
      },
    )
  } catch (e) {
    message.value = (e as Error).message
  } finally {
    active.value = false
  }
}
const action = computed(
  () => ['Quay', 'Đua', 'Lật', 'Thả'][mode.value] + (winner.value === undefined ? ' ngay' : ' lại'),
)
</script>
<template>
  <template v-if="!sub">
    <div class="panel entries">
      <div class="line">
        <b>Mỗi dòng một lựa chọn</b>
        <div>
          <button aria-label="Dán" @click="paste">Dán</button
          ><button @click="save" :disabled="!count">Lưu</button>
        </div>
      </div>
      <textarea
        v-model="text"
        rows="4"
        aria-label="Danh sách"
        placeholder="Nhập hoặc dán danh sách…"
      />
      <div class="line">
        <small>{{ count }} lựa chọn</small><button @click="text = ''">Xóa hết</button>
      </div>
      <details v-if="lists.length">
        <summary>Đã lưu ({{ lists.length }})</summary>
        <div v-for="(l, i) in lists" :key="l.name" class="line">
          <button @click="text = l.text">{{ l.name }}</button
          ><button aria-label="Xóa danh sách" @click="lists.splice(i, 1)">×</button>
        </div>
      </details>
    </div>
    <h2>Cách chọn</h2>
    <div class="modes">
      <button v-for="(m, i) in modes" :key="m" :aria-pressed="mode === i" @click="mode = i">
        <span aria-hidden="true" :class="['loot item3', 'animal', 'loot item6', 'orb'][i]" />{{ m }}
      </button>
    </div>
    <label class="line">Loại người đã trúng<input v-model="exclude" type="checkbox" /></label>
    <p v-if="count < 2 || count > max" role="alert">
      Nhập từ 2 đến {{ max }} dòng cho {{ modes[mode] }}.
    </p>
    <button class="go" :disabled="count < 2 || count > max" @click="enter">Tiếp tục</button>
  </template>
  <template v-else>
    <div v-if="mode === 2" class="boxes" :class="{ few: grid.length <= 4 }">
      <button
        v-for="(id, i) in grid"
        :key="id"
        :aria-label="'Ô ' + (i + 1)"
        :disabled="busy || winner !== undefined"
        :class="{ open: opened === i }"
        @click="run(i)"
      >
        <i aria-hidden="true" class="loot" :class="opened === i ? 'item7' : 'item6'" />
        <span>{{ opened === i ? entrants[id] : i + 1 }}</span>
      </button>
    </div>
    <div v-else class="arena" :class="['wheel', 'track', '', 'forest'][mode]">
      <div v-if="mode === 1" class="stadium">
        <img ref="panorama" src="/random/stands.webp" alt="" />
      </div>
      <template v-if="spinning"><i class="pointer" /><i class="loot item1 hub" /></template>
      <canvas
        v-if="mode === 3"
        class="board"
        aria-hidden="true"
        ref="board"
        width="720"
        height="1120"
      />
      <i v-if="mode === 3" class="loot item8 cup" />
      <canvas ref="canvas" width="720" :height="2 * height" :aria-label="sub" />
      <img v-if="mode === 1" src="/random/fence.webp" class="stands" alt="" />
      <div
        v-if="winner !== undefined && mode === 3"
        class="reveal"
        :style="{ '--ball': color(winner) }"
      >
        <i /><strong>{{ entrants[winner] }}</strong
        ><i />
      </div>
      <div v-if="winner !== undefined" class="confetti" aria-hidden="true">
        <i
          v-for="j in 38"
          :key="j"
          :style="{
            left: ((j * 47) % 100) + '%',
            background: color(j),
            animationDelay: (j % 9) * 0.08 + 's',
            animationDuration: 1 + (j % 7) * 0.16 + 's',
          }"
        />
      </div>
      <div v-if="winner !== undefined && mode === 1" class="podium">
        <h2><i class="loot item8" aria-hidden="true" /> {{ entrants[winner] }} về nhất!</h2>
        <div class="winners">
          <div v-for="(id, i) in outcome.slice(0, 3)" :key="id" :style="{ order: [2, 1, 3][i] }">
            <span
              class="animal"
              :style="{ backgroundPosition: '0 ' + ((id % 4) * 100) / 3 + '%' }"
            />
            <b>{{ i + 1 }} · {{ entrants[id] }}</b>
          </div>
        </div>
      </div>
    </div>
    <div v-if="mode === 3 || (spinning && entrants.length > 36)" class="legend">
      <span v-for="(s, i) in entrants" :key="i"
        ><i :style="{ background: color(i) }" />{{ entrants.length > 8 ? i + 1 + '. ' : ''
        }}{{ s }}</span
      >
    </div>
    <template v-if="busy"
      ><progress ref="progress" value="0" max="1" />
      <div class="actions">
        <button @click="paused = !paused">{{ paused ? 'Tiếp tục' : 'Tạm dừng' }}</button
        ><button @click="skip">Xem kết quả</button>
      </div></template
    >
    <template v-else>
      <div v-if="winner !== undefined" class="result" role="status">
        <i class="loot item8" aria-hidden="true" /> {{ entrants[winner] }}
        <details v-if="mode === 1 && outcome.length > 3">
          <summary>Xếp hạng</summary>
          <p v-for="(id, i) in outcome" :key="id">{{ i + 1 }}. {{ entrants[id] }}</p>
        </details>
      </div>
      <div v-if="winner !== undefined && exclude && entrants.length <= 2" class="panel">
        Còn lại {{ entrants[1 - winner] }}
      </div>
      <div v-else class="actions">
        <button v-if="mode === 2" @click="reshuffle">Xáo lại</button>
        <button class="go" :disabled="!ready" @click="run()">
          {{ mode === 2 ? 'Ngẫu nhiên' : action }}
        </button>
      </div>
      <details v-if="winners.length">
        <summary>Đã chọn ({{ winners.length }})</summary>
        <p v-for="(v, i) in winners" :key="i">{{ i + 1 }}. {{ v }}</p>
      </details>
      <button @click="sub = ''">Đổi danh sách</button>
    </template>
  </template>
  <p v-if="message" role="alert">{{ message }}</p>
</template>
