<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import DrawDialog from './DrawDialog.vue'
import { color, shuffled, pick } from './engine'
import { tone, usePlay } from './play'
import { drop } from './arena'

const props = defineProps<{ entries: string[]; exclude: boolean; flip: boolean }>()
const emit = defineEmits<{ result: [string]; back: [] }>()
const { play, busy, paused, skip } = usePlay((s) => emit('result', s))
const names = ref(props.entries.slice())
const wins = ref<{ name: string; slot: number }[]>([])
const winner = ref<number>()
const done = computed(() => props.exclude && winner.value !== undefined && names.value.length === 2)
const dialog = ref<InstanceType<typeof DrawDialog>>()
const board = ref<HTMLCanvasElement>(),
  canvas = ref<HTMLCanvasElement>()
const error = ref('')
const bar = ref<HTMLElement>()
const page = ref(0),
  turn = ref(0),
  lit = ref(-1),
  opened = ref(-1)
const perPage = 12
const deck = ref<number[]>([])
const pages = computed(() => Math.ceil(deck.value.length / perPage))
const tiles = computed(() => deck.value.slice(page.value * perPage, (page.value + 1) * perPage))
const columns = computed(() => (deck.value.length <= 4 ? 2 : deck.value.length <= 9 ? 3 : 4))
let staged: ReturnType<typeof drop> | undefined
function prepare() {
  if (busy.value || done.value) return
  if (props.exclude && winner.value !== undefined) names.value.splice(winner.value, 1)
  winner.value = undefined
  turn.value++
  error.value = ''
  if (props.flip) {
    opened.value = lit.value = -1
    page.value = 0
    deck.value = shuffled(names.value.map((_, i) => i))
  } else {
    staged = undefined
    try {
      const c = canvas.value!.getContext('2d')!
      c.setTransform(2, 0, 0, 2, 0, 0)
      staged = drop(names.value, board.value!)
      staged.paint(c, 0)
    } catch {
      error.value = 'Bi bị kẹt. Chạm để thử lại.'
    }
  }
}
onMounted(prepare)
function reshuffle() {
  prepare()
  tone()
}
function finish(slot: number) {
  winner.value = slot
  const name = names.value[slot]!
  wins.value.push({ name, slot })
  return name
}
function flipTile(index?: number) {
  if (busy.value || done.value) return
  if (winner.value !== undefined) prepare()
  const slot = index ?? pick(deck.value.length)
  page.value = Math.floor(slot / perPage)
  const stop = slot % perPage
  const auto = index === undefined
  const delay = auto ? 1350 : 0
  const length = tiles.value.length
  const steps = length + 4
  play(
    delay + 740,
    (p) => {
      const t = p * (delay + 740)
      if (t < delay) {
        const tick = Math.floor(steps * (1 - (1 - t / delay) ** 1.65))
        const next = (stop + length * steps - steps + tick) % length
        if (next !== lit.value) tone(350 + tick * 24, 0.04)
        lit.value = next
      } else if (opened.value < 0) {
        lit.value = -1
        opened.value = stop
        tone(720, 0.12)
      }
    },
    () => finish(deck.value[slot]!),
  )
}
function release() {
  if (busy.value || done.value) return
  if (winner.value !== undefined || !staged) prepare()
  const scene = staged
  if (!scene) return
  const c = canvas.value!.getContext('2d')!
  let beat = -1
  play(
    5600,
    (p) => {
      const impact = scene.paint(c, p)
      const tick = Math.floor(p * 28)
      if (impact && tick !== beat) {
        tone(435 + impact * 45, 0.045)
        beat = tick
      }
      bar.value!.style.transform = 'scaleX(' + p + ')'
    },
    () => finish(scene.order[0]!),
  )
}
</script>
<template>
  <div class="arena forest prize-game" :class="{ vault: flip }">
    <template v-if="flip">
      <div class="pager">
        <button
          v-if="pages > 1"
          aria-label="Trang trước"
          :disabled="busy || winner !== undefined || !page"
          @click="page--"
        >
          ‹
        </button>
        <span>{{ pages > 1 ? 'Trang ' + (page + 1) + ' / ' + pages : 'Chạm vào một rương' }}</span>
        <button
          v-if="pages > 1"
          aria-label="Trang sau"
          :disabled="busy || winner !== undefined || page === pages - 1"
          @click="page++"
        >
          ›
        </button>
      </div>
      <div
        class="tiles"
        :class="{ dense: columns === 4 }"
        :style="{ '--cols': columns }"
        :key="turn + '-' + page"
      >
        <button
          v-for="(id, i) in tiles"
          :key="id"
          class="tile"
          :aria-label="'Ô ' + (page * perPage + i + 1)"
          :style="{
            '--i': i,
            '--dx': ((columns - 1) / 2 - (i % columns)) * 100 + '%',
            '--dy':
              ((Math.ceil(tiles.length / columns) - 1) / 2 - Math.floor(i / columns)) * 100 + '%',
          }"
          :class="{ hot: lit === i, flipped: opened === i }"
          :disabled="busy || winner !== undefined"
          @click="flipTile(page * perPage + i)"
        >
          <span class="gem"
            ><span class="side"
              ><i class="loot item6" /><b>{{ page * perPage + i + 1 }}</b></span
            ><span class="side gold"><i class="loot item7" /></span
          ></span>
        </button>
      </div>
    </template>
    <template v-else>
      <canvas class="board" ref="board" aria-hidden="true" />
      <i class="loot item8 cup" aria-hidden="true" />
      <canvas
        ref="canvas"
        width="720"
        height="1120"
        aria-label="Thả bi"
        role="button"
        :tabindex="busy || winner !== undefined ? -1 : 0"
        :aria-disabled="busy || winner !== undefined"
        @click="winner === undefined && release()"
        @keydown.enter.prevent="winner === undefined && release()"
        @keydown.space.prevent="winner === undefined && release()"
      />
      <span class="launch" v-if="!busy && winner === undefined">{{
        error || 'Chạm để thả bi'
      }}</span>
      <div class="meter" v-show="busy"><i ref="bar" /></div>
    </template>
    <template v-if="winner !== undefined">
      <div class="reveal" :style="{ '--ball': color(winner) }" :key="wins.length">
        <span v-if="flip" class="loot item7" /><i v-else />
        <button aria-haspopup="dialog" class="reward" @click="dialog?.open('Kết quả')">
          <small
            >{{ flip ? 'Rương ' + (page * perPage + opened + 1) : 'Bi số ' + (winner + 1) }} · Xem
            chi tiết ›</small
          >
          <span>{{ names[winner] }}</span>
        </button>
        <i v-if="!flip" />
      </div>
      <div class="confetti" aria-hidden="true" :key="'win' + wins.length">
        <i
          v-for="j in 32"
          :key="j"
          :style="{
            left: ((j * 47) % 100) + '%',
            background: color(j),
            animationDelay: (j % 7) * 0.07 + 's',
            animationDuration: 1 + (j % 5) * 0.2 + 's',
          }"
        />
      </div>
    </template>
  </div>
  <div class="wheel-panel prize-controls">
    <div role="status" class="sr-only">{{ winner !== undefined ? names[winner] : '' }}</div>
    <div v-if="busy" class="actions">
      <button @click="paused = !paused">{{ paused ? 'Tiếp tục' : 'Tạm dừng' }}</button>
      <button @click="skip">Xem kết quả</button>
    </div>
    <template v-else>
      <button v-if="done" class="go" @click="emit('back')">Đổi danh sách</button>
      <div v-else-if="flip" class="actions">
        <button @click="reshuffle">Xáo lại</button>
        <button class="go" @click="flipTile()">Ngẫu nhiên</button>
      </div>
      <button v-else-if="winner !== undefined" class="go" @click="release">Thả lại</button>
      <div class="actions tools">
        <button aria-haspopup="dialog" @click="dialog?.open('Danh sách')">
          Danh sách <b>{{ names.length }}</b>
        </button>
        <button aria-haspopup="dialog" @click="dialog?.open('Đã chọn')">
          Đã chọn <b>{{ wins.length }}</b>
        </button>
      </div>
      <small v-if="done">Đã hết lượt. Xem mục còn lại trong Danh sách.</small>
    </template>
  </div>
  <DrawDialog
    ref="dialog"
    :names="names"
    :wins="wins"
    :winner="winner"
    :done="done"
    :tint="flip ? undefined : color"
    @back="emit('back')"
  />
</template>
<style scoped>
.random .shell .prize-game {
  container-type: inline-size;
  width: min(100%, max(230px, calc((100dvh - 234px) * 0.643)));
  margin: 0 auto;
}
.random .shell .vault {
  width: min(100%, max(254px, calc((100dvh - 234px) * 0.88)));
  aspect-ratio: 0.88;
  display: flex;
  flex-direction: column;
  background:
    radial-gradient(ellipse, #8543e555, transparent 76%),
    url(/random/forest.webp) center/100% 100%,
    #190d37;
}
.pager {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 3cqw;
  margin: 4cqw 0 1cqw;
  color: #fff0ae;
  font-size: clamp(14px, 4.6cqw, 21px);
  font-weight: 800;
  text-shadow: 0 2px #5a2245;
}
.random .pager button {
  width: 44px;
  background: #3b2068;
  color: #fff3c8;
  border-color: #ffcd7b;
  font-size: 24px;
  padding: 0;
}
.tiles {
  flex: 1;
  min-height: 0;
  display: grid;
  place-content: center;
  grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
  gap: 2.5cqw;
  padding: 0 5cqw 6cqw;
}
.random .tile {
  position: relative;
  aspect-ratio: 1;
  width: 100%;
  perspective: 700px;
  background: none;
  border: none;
  opacity: 1;
  padding: 0;
  animation: deal 0.38s calc(var(--i) * 0.032s) backwards;
}
.gem,
.side {
  position: absolute;
  inset: 0;
  border-radius: 14%;
  display: grid;
  place-items: center;
}
.gem {
  transform-style: preserve-3d;
  transition: transform 0.62s cubic-bezier(0.28, 0.1, 0.16, 1.27);
}
.side {
  backface-visibility: hidden;
  background: linear-gradient(150deg, #9d68f6, #6038bc 45%, #381c79);
  border: 0.55cqw solid #edc4ff;
  box-shadow:
    inset 0 0 0 0.75cqw #411978,
    inset 0 1.6cqw #b391fc,
    0 1cqw #220b42;
}
.side:before,
.side:after {
  content: '✦';
  position: absolute;
  top: 3%;
  left: 9%;
  color: #ffe897;
  font-size: 3cqw;
}
.side:after {
  left: auto;
  right: 9%;
  top: 8%;
}
.random .side .loot {
  width: 65%;
  margin-bottom: 14%;
  filter: drop-shadow(0 1cqw 0.2cqw #31154788);
}
.dense .tile {
  aspect-ratio: 0.84;
}
.dense .side .loot {
  width: 74%;
  margin-bottom: 19%;
}
.side b {
  position: absolute;
  bottom: 5%;
  line-height: 1.2;
  border-radius: 20px;
  border: 1px solid #eab763;
  background: #39194e;
  color: #fff1ae;
  font-size: clamp(12px, 4cqw, 20px);
  min-width: 45%;
  padding: 0 3%;
}
.gold {
  transform: rotateY(180deg);
  background: radial-gradient(#fffbd3, #ffab21);
  border-color: #fff8aa;
}
.hot .side,
.flipped .gold {
  box-shadow:
    0 0 4cqw #ffc052,
    inset 0 0 2cqw #fff690;
  border-color: #fff6ae;
}
.flipped .gem {
  transform: rotateY(180deg) scale(1.08);
}
.tile:enabled:is(:hover, :focus-visible) .gem {
  transform: translateY(-5%) rotateY(9deg);
}
canvas[role='button'] {
  cursor: pointer;
  touch-action: manipulation;
}
.launch {
  position: absolute;
  left: 50%;
  top: 77%;
  translate: -50%;
  padding: 2cqw 5cqw;
  white-space: nowrap;
  color: #fff8ce;
  background: linear-gradient(#6838b7, #43217c);
  border: 2px solid #ffdb79;
  border-radius: 20px;
  box-shadow:
    0 4px #321344,
    0 0 20px #ffbe5166;
  font-size: 4.6cqw;
  font-weight: 800;
  pointer-events: none;
  animation: pulse 1.5s ease-in-out alternate infinite;
}
.meter {
  position: absolute;
  inset: auto 0 0;
  height: 5px;
  background: #210945;
}
.meter i {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, #ff973d, #ffed90);
  transform-origin: left;
}
.random .reward {
  max-width: 90%;
  width: max-content;
  min-width: 52%;
  padding: 3cqw 5cqw;
  box-shadow:
    0 4px #934f2a,
    0 0 32px #ffd44799;
  background: linear-gradient(#fffde6, #ffdf86);
  border: 3px solid #ffba32;
  animation: arc-in 0.34s 0.48s backwards;
  z-index: 1;
}
.reward span {
  font-size: clamp(17px, 6cqw, 30px);
  line-height: 1.3;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
.random .reward small {
  font-size: clamp(11px, 3.5cqw, 16px);
  color: #7a3f34;
}
.random .reveal i {
  width: 36cqw;
  height: 18cqw;
}
.random .vault .reveal .loot {
  width: 34cqw;
  animation: arc-in 0.36s backwards;
  filter: drop-shadow(0 0 18px #ffc431);
}
.random .vault .reward {
  animation-delay: 0.14s;
}
.prize-controls {
  display: grid;
  gap: 10px;
}
.random .prize-controls button {
  padding: 5px;
  font-size: clamp(14px, 3.8vw, 17px);
}
.random .tools button {
  background: white;
  font-size: clamp(13px, 3.7vw, 16px);
}
.tools b {
  border-radius: 20px;
  padding: 2px 7px;
  background: #f0e7ff;
  color: #6433ac;
  font-size: 13px;
}
@keyframes deal {
  from {
    transform: translate(var(--dx), var(--dy)) rotate(-12deg) scale(0.6);
    opacity: 0;
  }
}
@keyframes pulse {
  to {
    transform: translateY(-5px);
    box-shadow:
      0 4px #321344,
      0 0 24px #ffbe51ac;
  }
}
@media (prefers-reduced-motion: reduce) {
  .prize-game * {
    animation: none !important;
    transition: none !important;
  }
}
</style>
