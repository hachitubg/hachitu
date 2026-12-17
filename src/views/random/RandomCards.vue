<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { shuffled, rank, face, faces, suits } from './engine'
import { tone, usePlay } from './play'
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
watch(result, (s) => {
  if (s && !busy.value) emit('result', s)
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
function draw() {
  if (pile.value.length < seats.value * per.value) reset()
  revealed.value = []
  hands.value = Array.from({ length: seats.value }, () => pile.value.splice(0, per.value))
  tone()
}
function flip(id: number) {
  if (!revealed.value.includes(id)) {
    revealed.value.push(id)
    tone(670)
  }
}
</script>
<template>
  <div class="cardtable">
    <img class="stands" src="/random/cottage.webp" alt="" />
    <div v-if="!cards.length" class="fan" :class="{ mixing }">
      <i v-for="i in 9" :key="i" :style="{ transform: 'rotate(' + (i - 5) * 11 + 'deg)' }">🐾</i>
    </div>
    <div v-else class="hands">
      <div v-for="(hand, j) in hands" :key="j">
        <b v-if="mode">Người {{ j + 1 }}</b>
        <div class="hand">
          <button
            v-for="id in hand"
            :key="id"
            :class="{ shown: revealed.includes(id), red: id >= 26 }"
            @click="flip(id)"
          >
            <template v-if="revealed.includes(id)"
              >{{ id >= 52 ? '★' : faces[id % 13]
              }}<strong>{{ id >= 52 ? 'Joker' : suits[Math.floor(id / 13)] }}</strong></template
            ><template v-else>🐾</template>
          </button>
        </div>
      </div>
    </div>
  </div>
  <div v-if="result" class="result" aria-live="polite">{{ result }}</div>
  <button v-else-if="cards.length" @click="revealed = cards.slice()">Lật tất cả</button>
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
  <small
    >Còn {{ pile.length }} lá {{ pile.length < seats * per ? '· Tự xáo ở lượt tới' : '' }}</small
  >
  <div class="actions">
    <button :disabled="busy" @click="shuffle">Xáo bài</button
    ><button class="go" :disabled="busy" @click="draw">
      {{ cards.length ? 'Bốc lại' : mode === 2 ? 'Chia bài' : 'Bốc ' + seats * per + ' lá' }}
    </button>
  </div>
</template>
