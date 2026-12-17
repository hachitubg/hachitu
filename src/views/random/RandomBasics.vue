<script setup lang="ts">
import { computed, ref } from 'vue'
import StepCount from './StepCount.vue'
import { numbers, pick } from './engine'
import { usePlay, tone } from './play'
defineProps<{ mode: number }>()
const emit = defineEmits<{ result: [string] }>()
const { busy, play } = usePlay((s) => emit('result', s))
const sides = ref(['Mặt ngửa', 'Mặt sấp']),
  counts = ref([0, 0]),
  side = ref(0),
  angle = ref(0),
  lift = ref(0)
const touchStart = ref(0)
function swipe(e: TouchEvent) {
  if (touchStart.value - (e.changedTouches[0]?.clientY ?? touchStart.value) > 36) toss()
}
function toss() {
  if (busy.value || sides.value.some((s) => !s.trim())) return
  const next = pick(2),
    from = angle.value,
    end = (Math.floor(from / 360) + 7) * 360 + 180 * next
  play(
    1650,
    (p) => {
      angle.value = from + (end - from) * (1 - (1 - p) ** 1.4)
      lift.value = Math.abs(Math.sin(p * Math.PI * 2.5)) * (1 - p) ** 1.3 * 124
    },
    () => {
      side.value = next
      counts.value[next]!++
      return sides.value[next]!
    },
  )
}
const lo = ref(1),
  hi = ref(100),
  quantity = ref(1),
  unique = ref(true)
const values = ref<number[]>([]),
  display = ref('047'),
  warning = ref('')
function generate() {
  warning.value = ''
  try {
    const next = numbers(lo.value, hi.value, quantity.value, unique.value)
    const target = String(next[0])
    values.value = []
    let tick = -1
    play(
      1900,
      (p) => {
        const k = Math.floor(p * 24)
        if (k === tick) return
        tick = k
        tone(255 + k * 10, 0.035)
        display.value = target
          .split('')
          .map((v, i) => (p >= 0.45 + (0.55 * (i + 1)) / target.length ? v : pick(10)))
          .join('')
      },
      () => {
        display.value = String(next[0])
        values.value = next
        return next.join(', ')
      },
    )
  } catch {
    warning.value =
      'Dùng số nguyên từ −999999 đến 999999, cận dưới không lớn hơn cận trên. Nếu không trùng, số lượng không được vượt khoảng chọn.'
  }
}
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
      'translateY(' +
      -58 * bounce +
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
  <template v-if="mode === 0">
    <div
      class="coin-scene"
      @touchstart="touchStart = $event.touches[0]?.clientY ?? 0"
      @touchend="swipe"
      @click="!busy && toss()"
    >
      <div
        class="coin"
        :style="{ transform: 'translateY(-' + lift + 'px) rotateX(' + angle + 'deg)' }"
      >
        <div />
        <div>★</div>
      </div>
    </div>
    <div class="result" aria-live="polite">
      {{ busy ? 'Đang tung…' : counts[0] || counts[1] ? sides[side] : 'Chạm để tung xu' }}
    </div>
    <div class="actions">
      <label v-for="(_, i) in sides" :key="i" class="panel"
        ><input
          v-model="sides[i]"
          maxlength="36"
          :aria-label="i ? 'Mặt sấp' : 'Mặt ngửa'"
          :disabled="busy"
        /><strong>{{ counts[i] }}</strong></label
      >
    </div>
    <button class="go" :disabled="busy || sides.some((s) => !s.trim())" @click="toss">
      {{ counts[0] || counts[1] ? 'Tung lại' : 'Tung xu' }}
    </button>
  </template>
  <template v-else-if="mode === 1">
    <div class="machine">
      <output :class="{ long: display.length > 3 }">{{ display }}</output>
    </div>
    <div class="result" v-if="values.length" aria-live="polite">{{ values.join(' · ') }}</div>
    <fieldset :disabled="busy">
      <div class="actions">
        <label>Từ<input v-model.number="lo" type="number" /></label
        ><label>Đến<input v-model.number="hi" type="number" /></label>
      </div>
      <StepCount v-model="quantity" label="Số lượng" :max="100" />
      <label class="line">Không trùng<input type="checkbox" v-model="unique" /></label>
    </fieldset>
    <p role="alert" v-if="warning">{{ warning }}</p>
    <button class="go" :disabled="busy" @click="generate">Quay số</button>
  </template>
  <template v-else>
    <div class="tray" :class="{ many: amount > 4 }">
      <div
        class="die"
        v-for="(value, i) in dice"
        :key="i"
        :style="orientation(i, value)"
        :aria-label="String(value)"
      >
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
        />
      </div>
    </fieldset>
    <button class="go" :disabled="busy" @click="roll">Tung lại</button>
  </template>
</template>
