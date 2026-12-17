<script setup lang="ts">
import { computed, ref } from 'vue'
import StepCount from './StepCount.vue'
import { pick } from './engine'
import { usePlay, tone } from './play'
const emit = defineEmits<{ result: [string] }>()
const { busy, play } = usePlay((s) => emit('result', s))
const dice = ref([5, 4, 3])
const sum = computed(() => dice.value.reduce((a, b) => a + b, 0))
const amount = computed({
  get: () => dice.value.length,
  set: (n: number) => {
    dice.value = Array.from({ length: n }, (_, i) => dice.value[i] ?? 1)
  },
})
const dots = [[5], [1, 9], [1, 5, 9], [1, 3, 7, 9], [1, 3, 5, 7, 9], [1, 3, 4, 6, 7, 9]]
const rotations = [
  [0, 0],
  [0, 90],
  [90, 0],
  [-90, 0],
  [0, -90],
  [180, 0],
]
const rollFrame = ref(1),
  prior = ref<number[]>([])
function orientation(i: number, value: number) {
  const p = Math.min(1, rollFrame.value * (1.28 - i * 0.05))
  const f = 1 - (1 - p) ** 2
  const [x = 0, y = 0] = rotations[value - 1]!,
    [a = 0, b = 0] = rotations[(prior.value[i] ?? value) - 1]!
  // Ballistic arcs become shorter and lower after each impact.
  const bounce =
    p < 0.52
      ? (4 * p * (0.52 - p)) / 0.52 ** 2
      : p < 0.82
        ? (4 * (p - 0.52) * (0.82 - p)) / 0.52 ** 2
        : (4 * (p - 0.82) * (1 - p)) / 0.52 ** 2
  return {
    transform:
      'translateX(' +
      (i % 2 ? -1 : 1) * Math.sin(p * Math.PI) * 12 +
      '%) translateY(' +
      -48 * bounce +
      '%) rotateZ(' +
      ((i % 2 ? 18 : -17) + f * 360) +
      'deg) rotateX(' +
      (-24 + a + (x - a + 720) * f) +
      'deg) rotateY(' +
      (22 + b + (y - b + 360 * (1 + (i % 2))) * f) +
      'deg)',
  }
}
function roll() {
  rollFrame.value = 0
  prior.value = dice.value.slice()
  dice.value = dice.value.map(() => pick(6) + 1)
  let hits = 0
  play(
    1560,
    (p) => {
      rollFrame.value = p
      if (p * 4 > hits) {
        tone(180 + hits * 20)
        hits++
      }
    },
    () => dice.value.join(' + ') + ' = ' + sum.value,
  )
}
</script>
<template>
  <div class="tray" :class="{ many: amount > 4, rolling: busy }">
    <div class="landing" v-for="(value, i) in dice" :key="i">
      <div class="die" :style="orientation(i, value)" :aria-label="String(value)">
        <div
          v-for="(rot, j) in rotations"
          :key="j"
          class="face"
          :style="{
            transform:
              'rotateY(' +
              -rot[1]! +
              'deg) rotateX(' +
              -rot[0]! +
              'deg) translateZ(calc(var(--d) / 2))',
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
  </div>
  <div class="result" aria-live="polite">{{ busy ? 'Đang tung…' : 'Tổng ' + sum }}</div>
  <fieldset :disabled="busy">
    <StepCount label="Số xúc xắc" v-model="amount" :max="6" />
    <div class="dots">
      <button
        v-for="n in 6"
        :key="n"
        :aria-label="n + ' viên'"
        :aria-pressed="amount === n"
        @click="amount = n"
      >
        {{ n }}
      </button>
    </div>
  </fieldset>
  <button class="go" :disabled="busy" @click="roll">Tung xúc xắc</button>
</template>
