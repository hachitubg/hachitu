<script setup lang="ts">
import { computed, ref, watch, nextTick } from 'vue'
import { shuffled, rank, face, faces, suits } from './engine'
import { tone, usePlay } from './play'
import { usePreferredReducedMotion } from '@vueuse/core'
import { dealFrom, deckGesture } from './deckGesture'
import StepCount from './StepCount.vue'
const emit = defineEmits<{ result: [string] }>()
const { busy, play } = usePlay((s) => emit('result', s))
const mode = ref(0),
  amount = ref(1),
  people = ref(2),
  high = ref(true),
  compare = ref(false),
  joker = ref(false)
const size = computed(() => (joker.value ? 54 : 52))
const seats = computed(() => (mode.value ? people.value : 1))
const per = computed(() => (mode.value === 1 ? 1 : amount.value))
const max = computed(() => Math.floor(size.value / seats.value))
const pile = ref<number[]>([]),
  hands = ref<number[][]>([]),
  revealed = ref<number[]>([]),
  mixing = ref(false)
const cards = computed(() => hands.value.flat())
const result = computed(() => {
  if (!cards.value.length || revealed.value.length !== cards.value.length) return ''
  if (mode.value !== 1) return cards.value.map(face).join(' · ')
  const scores = cards.value.map((i) => rank(i, high.value, compare.value))
  const winners = scores.flatMap((s, i) => (s === Math.max(...scores) ? [i + 1] : []))
  return winners.length > 1 ? 'Hòa · ' + winners.join(', ') : 'Người ' + winners[0] + ' thắng!'
})

function reset() {
  pile.value = shuffled(Array.from({ length: size.value }, (_, i) => i))
  hands.value = []
  revealed.value = []
  amount.value = Math.min(amount.value, max.value)
}
watch([mode, people, joker, amount], reset, { immediate: true })
function shuffle() {
  reset()
  mixing.value = true
  play(
    650,
    () => {},
    () => {
      mixing.value = false
      return 'Đã xáo ' + size.value + ' lá'
    },
  )
}
const settings = ref<HTMLDialogElement>()
const fan = ref<HTMLElement>()
const table = ref<HTMLElement>()
const reduced = usePreferredReducedMotion()
const modes = ['Bốc tự do', 'So bài', 'Chia bài']
const count = computed(() => per.value * seats.value)
const fanSize = computed(() => Math.min(9, pile.value.length || size.value))
const hint = computed(() =>
  mixing.value
    ? 'Đang xáo bài…'
    : cards.value.length && !result.value
      ? 'Chạm để lật · Vuốt ngang để lật hết'
      : cards.value.length
        ? 'Chạm để bốc lại · Vuốt ngang để xáo'
        : 'Kéo lên để bốc · Vuốt ngang để xáo',
)
const round = ref(0)
const cascade = ref(false)
const held = ref(-1)
const dx = ref(0),
  dy = ref(0)
let drag: { id: number; x: number; y: number; index: number } | undefined
function clear() {
  drag = undefined
  held.value = -1
  dx.value = dy.value = 0
}
function start(e: PointerEvent) {
  if (!e.isPrimary || e.button !== 0 || busy.value || drag) return
  const card = (e.target as HTMLElement).closest<HTMLElement>('[data-index]')
  if (!card) return
  const index = Number(card.dataset.index)
  fan.value!.setPointerCapture(e.pointerId)
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, index }
  held.value = index
}
function move(e: PointerEvent) {
  if (e.pointerId !== drag?.id) return
  dx.value = e.clientX - drag.x
  dy.value = e.clientY - drag.y
}
function release(e: PointerEvent) {
  if (e.pointerId !== drag?.id) return
  const { index, x, y } = drag
  const gesture = deckGesture(e.clientX - x, e.clientY - y)
  clear()
  if (gesture === 'draw') void draw(index)
  if (gesture === 'shuffle') shuffle()
}
async function draw(index = 0) {
  if (busy.value || drag) return
  const origin = fan.value?.querySelectorAll('[data-index]')[index]?.getBoundingClientRect()
  if (pile.value.length < count.value) reset()
  cascade.value = false
  revealed.value = []
  hands.value = dealFrom(pile.value, index, seats.value, per.value)
  round.value++
  tone()
  await nextTick()
  const area = table.value
  if (!area) return
  area.scrollTop = 0
  if (!origin || reduced.value === 'reduce') return
  const bottom = area.getBoundingClientRect().bottom
  area.querySelectorAll<HTMLElement>('.playing').forEach((el, i) => {
    const box = el.getBoundingClientRect()
    if (box.top > bottom) return
    const x = origin.left + origin.width / 2 - box.left - box.width / 2
    const y = origin.top + origin.height / 2 - box.top - box.height / 2
    el.animate(
      [
        { transform: 'translate(' + x + 'px,' + y + 'px) scale(.7) rotate(-14deg)' },
        { transform: 'none' },
      ],
      {
        duration: 330,
        delay: Math.min(i, 12) * 38,
        easing: 'cubic-bezier(.2,.78,.24,1)',
        fill: 'backwards',
      },
    )
  })
}
function flip(id?: number) {
  if (!cards.value.length || result.value || drag) return
  if (id === undefined) {
    cascade.value = true
    revealed.value = cards.value.slice()
  } else if (!revealed.value.includes(id)) revealed.value.push(id)
  else return
  tone(670)
  if (result.value) emit('result', result.value)
}
let swipe: { id: number; x: number; y: number } | undefined
function beginSwipe(e: PointerEvent) {
  if (!e.isPrimary || e.button !== 0) return
  const target = e.target as HTMLElement
  target.setPointerCapture(e.pointerId)
  swipe = { id: e.pointerId, x: e.clientX, y: e.clientY }
}
function endSwipe(e: PointerEvent) {
  if (e.pointerId !== swipe?.id) return
  if (deckGesture(e.clientX - swipe.x, e.clientY - swipe.y) === 'shuffle') flip()
  swipe = undefined
}
</script>
<template>
  <div class="cardtable" :class="{ dealt: cards.length }">
    <div class="table-top">
      <button
        class="config"
        :disabled="busy || held >= 0"
        @click="settings?.showModal()"
        aria-haspopup="dialog"
        aria-label="Cài đặt bộ bài"
      >
        <svg
          viewBox="0 0 24 24"
          width="19"
          height="19"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <path d="M3 7h4m4 0h10M3 17h10m4 0h4" />
          <circle cx="9" cy="7" r="2.5" />
          <circle cx="15" cy="17" r="2.5" />
        </svg>
        {{ modes[mode] }} · {{ mode ? people + ' người' : amount + ' lá' }}
      </button>
      <small>{{ pile.length }} / {{ size }}</small>
    </div>
    <div
      v-if="cards.length"
      class="hands"
      :key="'round-' + round"
      ref="table"
      :class="{ single: cards.length === 1, cascade }"
      @pointerdown="beginSwipe"
      @pointerup="endSwipe"
      @pointercancel="swipe = undefined"
    >
      <div class="seat" v-for="(hand, j) in hands" :key="j">
        <b v-if="mode">Người {{ j + 1 }}</b>
        <div class="hand" :class="{ compact: hand.length >= 4 }">
          <button
            v-for="(id, k) in hand"
            :key="id"
            class="playing"
            :class="{ shown: revealed.includes(id), red: id >= 26 }"
            :style="{ '--delay': Math.min(12, j * per + k) * 36 + 'ms' }"
            :aria-label="revealed.includes(id) ? face(id) : 'Lật lá ' + (j * per + k + 1)"
            @click="flip(id)"
            @keydown.shift.enter.prevent="flip()"
          >
            <span class="back"><i class="loot item1" /></span>
            <span class="front" aria-hidden="true"
              ><b>{{ id >= 52 ? '★' : faces[id % 13] }}</b
              ><strong :class="{ joker: id >= 52 }">{{
                id >= 52 ? 'Joker' : suits[Math.floor(id / 13)]
              }}</strong
              ><b>{{ id >= 52 ? '★' : faces[id % 13] }}</b></span
            >
          </button>
        </div>
      </div>
    </div>
    <div v-else class="crest" aria-hidden="true">♠ ♥ ♦ ♣</div>
    <div
      class="fan"
      ref="fan"
      role="button"
      tabindex="0"
      aria-label="Bộ bài"
      aria-describedby="deck-hint"
      :aria-disabled="busy"
      :class="{ mixing }"
      @pointerdown="start"
      @pointermove="move"
      @pointerup="release"
      @pointercancel="clear"
      @lostpointercapture="clear"
      @dragstart.prevent
      @contextmenu.prevent
      @click="!$event.detail && draw()"
      @keydown.enter.prevent="!$event.repeat && draw()"
      @keydown.space.prevent="!$event.repeat && draw()"
      @keydown.s.prevent="!busy && !drag && !$event.repeat && shuffle()"
    >
      <div
        v-for="i in fanSize"
        :key="i"
        class="leaf"
        :data-index="i - 1"
        :class="{ held: held === i - 1 }"
        :style="{
          '--angle': (i - (fanSize + 1) / 2) * 11 + 'deg',
          '--x': held === i - 1 ? dx + 'px' : '0px',
          '--y': held === i - 1 ? dy + 'px' : '0px',
        }"
      >
        <span class="back"><i class="loot item1" /></span>
      </div>
    </div>
    <small v-if="pile.length < count" class="refill">Tự xáo ở lượt tới</small>
    <div class="guide" id="deck-hint">
      {{ hint
      }}<span class="sr-only">Enter để bốc, S để xáo, Shift và Enter trên lá bài để lật hết.</span>
    </div>
  </div>
  <div
    v-if="result"
    class="result card-result"
    :class="{ 'sr-only': cards.length === 1 }"
    aria-live="polite"
  >
    {{ result }}
  </div>
  <dialog ref="settings" aria-labelledby="card-title" @click.self="settings?.close()">
    <div class="line">
      <h2 id="card-title">Cài đặt bộ bài</h2>
      <button aria-label="Đóng" @click="settings?.close()">×</button>
    </div>
    <div class="segments">
      <button
        v-for="(m, i) in ['Bốc tự do', 'So bài', 'Chia bài']"
        :key="m"
        :disabled="busy"
        :aria-pressed="i === mode"
        @click="mode = i"
      >
        {{ m }}
      </button>
    </div>
    <fieldset :disabled="busy">
      <StepCount v-if="mode" label="Số người" v-model="people" :min="2" :max="12" />
      <StepCount
        v-if="mode !== 1"
        :label="mode ? 'Lá mỗi người' : 'Số lá'"
        v-model="amount"
        :max="max"
      />
      <template v-else>
        <label class="line">Át cao nhất<input type="checkbox" v-model="high" /></label>
        <label class="line">So chất (♠ ♣ ♦ ♥)<input type="checkbox" v-model="compare" /></label>
      </template>
      <label class="line">Thêm 2 Joker<input type="checkbox" v-model="joker" /></label>
    </fieldset>
    <small>Đổi chế độ, số lượng hoặc Joker sẽ xáo lại bài.</small>
  </dialog>
</template>
<style scoped>
.random .shell .cardtable {
  display: flex;
  flex-direction: column;
  align-items: center;
  container-type: inline-size;
  height: clamp(410px, calc(100dvh - 196px), 730px);
  max-height: 148vw;
  background:
    radial-gradient(ellipse at 50% 40%, #1c9380aa, #07303d99),
    repeating-linear-gradient(45deg, #176866 0 2px, #145e61 2px 4px);
  color: #fff9cf;
  margin: 0;
  user-select: none;
  -webkit-user-select: none;
}
.table-top {
  display: flex;
  width: 100%;
  justify-content: space-between;
  align-items: center;
  padding: 21px 22px 5px;
  gap: 5px;
}
.random .table-top small,
.random .refill {
  color: #fff8ca;
  font-size: 13px;
  font-weight: 700;
}
.random .config {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #ffeca1;
  background: #052a3c99;
  border-color: #9ee4bb77;
  font-size: clamp(12px, 3.7cqw, 17px);
  padding: 4px 9px;
}
.crest {
  position: absolute;
  top: 23%;
  color: #adffde66;
  font-size: 7cqw;
  word-spacing: 2cqw;
}
.fan {
  position: relative;
  display: grid;
  place-items: center;
  width: 96%;
  height: 64cqw;
  margin: auto;
  touch-action: none;
  cursor: grab;
  -webkit-touch-callout: none;
  outline-offset: -4px;
}
.dealt .fan {
  height: clamp(90px, 29cqw, 150px);
  margin: 0;
  flex: none;
}
.fan:active {
  cursor: grabbing;
}
.leaf {
  position: absolute;
  width: 27%;
  aspect-ratio: 0.69;
  transform-origin: 50% 145%;
  transform: translate(var(--x), var(--y)) rotate(var(--angle));
  transition: transform 0.24s ease-out;
  translate: 0 -14%;
}
.dealt .leaf {
  width: clamp(45px, 14cqw, 70px);
}
.leaf.held {
  transition: none;
  z-index: 6;
  transform: translate(var(--x), calc(var(--y) - 5%)) rotate(var(--angle)) scale(1.03);
  filter: drop-shadow(0 0 9px #ffe07f);
}
.back,
.front {
  position: absolute;
  inset: 0;
  border-radius: 9%;
  display: grid;
  place-items: center;
  backface-visibility: hidden;
  pointer-events: none;
  box-shadow: 0 3px 6px #00162f77;
}
.back {
  background:
    radial-gradient(ellipse, #8b53dbaa, #35145c66),
    repeating-conic-gradient(#693cc4 0 25%, #854fd5 0 50%) 0/12px 12px;
  border: 2px solid #ffefbe;
  box-shadow:
    inset 0 0 0 2px #40137b,
    0 3px 7px #00162f77;
}
.back:before {
  content: '';
  position: absolute;
  inset: 6%;
  border: 1px solid #ffd287;
  border-radius: 6%;
}
.back:after {
  content: '✦';
  position: absolute;
  top: 7%;
  left: 12%;
  color: #ffeb9e;
  font-size: clamp(9px, 3.3cqw, 19px);
}
.random .back .loot {
  width: 67%;
  filter: drop-shadow(0 2px 2px #300e73);
}
.mixing .leaf .back {
  animation: mix 0.63s;
}
.mixing .leaf:nth-child(even) .back {
  animation-direction: reverse;
}
@keyframes mix {
  28% {
    transform: translate(-52%, -9%) rotate(-18deg);
  }
  65% {
    transform: translate(52%, 6%) rotate(14deg);
  }
}
.guide {
  margin: 4px 17px 22px;
  text-align: center;
  font-size: clamp(12px, 3.7cqw, 17px);
  line-height: 1.4;
  color: #fff7d8;
  font-weight: 650;
}
.hands {
  flex: 1;
  min-height: 0;
  width: calc(100% - 34px);
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-content: safe center;
  gap: 12px;
  overflow: auto;
  overscroll-behavior: contain;
  touch-action: pan-y;
  scrollbar-width: thin;
  padding: 9px 0;
}
.seat {
  text-align: center;
  max-width: 100%;
}
.seat > b {
  display: block;
  margin-bottom: 5px;
  font-size: clamp(12px, 3.7cqw, 17px);
}
.hand {
  display: flex;
  gap: 7px;
  flex-wrap: wrap;
  justify-content: center;
}
.random .playing {
  position: relative;
  perspective: 700px;
  aspect-ratio: 0.69;
  width: clamp(58px, 21cqw, 100px);
  border: none;
  padding: 0;
  background: none;
  font-size: clamp(16px, 5cqw, 24px);
}
.random .compact .playing {
  width: clamp(46px, 18.5cqw, 88px);
  font-size: clamp(14px, 4.6cqw, 24px);
}
.random .single .playing {
  width: clamp(100px, min(44cqw, 28dvh), 178px);
  font-size: clamp(24px, 8cqw, 38px);
}
.playing span {
  transition: transform 0.48s cubic-bezier(0.21, 0.8, 0.35, 1);
}
.cascade .playing span {
  transition-delay: var(--delay);
}
.playing .front {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  line-height: 1;
  background: linear-gradient(135deg, #fff, #fff5db);
  color: #211739;
  transform: rotateY(-180deg);
  padding: 8%;
}
.front b:first-child {
  align-self: start;
}
.front b:last-child {
  align-self: end;
  rotate: 180deg;
}
.front strong {
  font-size: 1.45em;
}
.front .joker {
  font-size: 0.85em;
}
.red .front {
  color: #c32349;
}
.shown .front {
  transform: rotateY(0);
}
.shown .back {
  transform: rotateY(180deg);
}
.random .shell .card-result:not(.sr-only) {
  width: 100%;
  margin: 0;
  font-size: 18px;
  max-height: 76px;
}
.random dialog .segments {
  margin: 14px 0;
}
.random dialog .segments button {
  padding: 4px;
  font-size: 14px;
}
.random dialog fieldset {
  margin-bottom: 12px;
}
@media (hover: hover) {
  .leaf:not(.held):hover {
    transform: rotate(var(--angle)) translateY(-5%);
  }
}
</style>
