<script setup lang="ts">
import { computed, ref } from 'vue'
import { Icon } from '@iconify/vue'
import { botNames, skills } from './club'
import { colors, titles, type Seat, type Game, type Skill } from './engine'
const props = defineProps<{ mode: Game; replace: boolean }>()
const emit = defineEmits<{ start: [game: Game, quick: boolean, skill: Skill, players: Seat[]] }>()
const quick = ref(true),
  count = ref(2),
  color = ref(0),
  skill = ref<Skill>('normal')
const participants = ref(botNames.map((name, i) => ({ bot: i !== 0, name })))
const players = computed(() =>
  participants.value.slice(0, count.value).map((p, i) => ({
    ...p,
    color: (color.value + i * (count.value === 2 ? 2 : 1)) % 4,
    name: p.name.trim() || (p.bot ? botNames[i]! : 'Người ' + (i + 1)),
  })),
)
const duplicate = computed(
  () => new Set(players.value.map((p) => p.name.toLowerCase())).size !== count.value,
)
function change(id: number) {
  const p = participants.value[id]!
  p.bot = !p.bot
  if (p.name === botNames[id] || p.name === 'Người ' + (id + 1))
    p.name = p.bot ? botNames[id]! : 'Người ' + (id + 1)
}
function submit() {
  if (!duplicate.value) emit('start', props.mode, quick.value, skill.value, players.value)
}
</script>
<template>
  <form class="setup-club" @submit.prevent="submit">
    <h2>{{ titles[mode] }}</h2>
    <div class="choices">
      <button
        v-for="v of [true, false]"
        :key="String(v)"
        type="button"
        :aria-pressed="quick === v"
        @click="quick = v"
      >
        <Icon :icon="v ? 'lucide:zap' : 'lucide:trophy'" />{{
          v ? 'Ván nhanh' : mode === 'horse' ? 'Truyền thống' : 'Ván dài'
        }}<small>{{
          mode === 'horse'
            ? v
              ? '2 ngựa · 70 vòng'
              : '4 ngựa · 160 vòng'
            : v
              ? '12 vòng'
              : '28 vòng'
        }}</small>
      </button>
    </div>
    <div class="option-line">
      Số người chơi
      <div class="choices">
        <button
          v-for="n of [2, 3, 4]"
          :key="n"
          type="button"
          :aria-pressed="count === n"
          @click="count = n"
        >
          {{ n }}
        </button>
      </div>
    </div>
    <div class="option-line">
      Màu của bạn
      <div class="chips">
        <button
          v-for="(c, i) of colors"
          :key="i"
          type="button"
          :style="{ background: c.main }"
          :aria-label="c.label"
          :aria-pressed="color === i"
          @click="color = i"
        >
          <Icon v-if="color === i" icon="lucide:check" />
        </button>
      </div>
    </div>
    <div v-for="(p, i) of players" :key="i" class="seat-config">
      <b :style="{ background: colors[p.color]!.main }">{{ i + 1 }}</b>
      <input
        v-model="participants[i]!.name"
        maxlength="12"
        :aria-label="'Tên người chơi ' + (i + 1)"
        :placeholder="p.name"
        autocomplete="off"
      />
      <button type="button" class="sub-act" :disabled="!i" @click="change(i)">
        <Icon :icon="p.bot ? 'lucide:bot' : 'lucide:user'" />{{ p.bot ? 'Máy' : i ? 'Người' : 'Bạn'
        }}<Icon v-if="i" icon="lucide:arrow-left-right" />
      </button>
    </div>
    <p v-if="duplicate" class="notice">Đặt tên khác nhau để dễ phân biệt lượt nhé.</p>
    <p v-else>Chạm vào “Máy” để đổi sang bạn chơi cùng màn hình.</p>
    <div v-if="players.some((p) => p.bot)" class="option-line">
      Độ khó
      <div class="choices">
        <button
          v-for="(s, k) of skills"
          :key="k"
          type="button"
          :aria-pressed="skill === k"
          @click="skill = k"
        >
          {{ s }}
        </button>
      </div>
    </div>
    <p v-if="replace" class="notice">Ván mới sẽ thay thế ván đang lưu của {{ titles[mode] }}.</p>
    <button type="submit" class="gloss" :disabled="duplicate">
      <Icon icon="lucide:play" />{{ replace ? 'Thay ván cũ và chơi' : 'Bắt đầu' }}
    </button>
  </form>
</template>
