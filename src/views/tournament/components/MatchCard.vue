<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { ref } from 'vue'
import type { Match } from '../types'

const props = defineProps<{
  match: Match
  nameA: string
  nameB: string
  editable: boolean
  allowDraw: boolean
  upcoming?: boolean
}>()

const emit = defineEmits<{
  submit: [matchId: string, scoreA: number, scoreB: number]
}>()

const isEditing = ref(false)
const scoreA = ref(props.match.scoreA ?? 0)
const scoreB = ref(props.match.scoreB ?? 0)
const error = ref('')

function badge(id: string) {
  let hue = 0
  for (const ch of id) hue = (hue * 31 + ch.charCodeAt(0)) % 360
  return 'hsl(' + hue + ' 60% 46%)'
}
function openEdit() {
  scoreA.value = props.match.scoreA ?? 0
  scoreB.value = props.match.scoreB ?? 0
  isEditing.value = true
  error.value = ''
}

function submit() {
  error.value = ''
  if (
    !Number.isSafeInteger(scoreA.value) ||
    !Number.isSafeInteger(scoreB.value) ||
    scoreA.value < 0 ||
    scoreB.value < 0
  ) {
    error.value = 'Nhập điểm nguyên từ 0 cho cả hai bên.'
    return
  }
  if (!props.allowDraw && scoreA.value === scoreB.value) {
    error.value = 'Không được hòa'
    return
  }
  emit('submit', props.match.id, scoreA.value, scoreB.value)
  isEditing.value = false
}

function cancel() {
  isEditing.value = false
}
</script>

<template>
  <div
    :class="[
      'match-tile border bg-bg-surface p-3 transition',
      { upcoming: upcoming && editable },
      match.isBye
        ? 'border-border-default opacity-50'
        : 'border-border-default hover:border-accent-coral/50',
    ]"
  >
    <div v-if="match.isBye" class="text-center text-xs text-text-dim">{{ nameA }} · Miễn đấu</div>
    <template v-else>
      <div v-if="!isEditing" class="space-y-1.5">
        <div class="flex items-center justify-between gap-2">
          <span
            :class="[
              'flex-1 truncate text-sm',
              match.winner && match.winner === match.participantA
                ? 'font-semibold text-accent-coral'
                : 'text-text-primary',
            ]"
          >
            <i v-if="match.participantA" :style="{ background: badge(match.participantA) }"></i
            >{{ nameA }}
          </span>
          <span
            v-if="match.status === 'done'"
            class="min-w-[2rem] text-center font-display text-sm font-semibold text-text-primary"
          >
            {{ match.scoreA }}
          </span>
        </div>
        <div class="flex items-center justify-between gap-2">
          <span
            :class="[
              'flex-1 truncate text-sm',
              match.winner && match.winner === match.participantB
                ? 'font-semibold text-accent-coral'
                : 'text-text-primary',
            ]"
          >
            <i v-if="match.participantB" :style="{ background: badge(match.participantB) }"></i
            >{{ nameB }}
          </span>
          <span
            v-if="match.status === 'done'"
            class="min-w-[2rem] text-center font-display text-sm font-semibold text-text-primary"
          >
            {{ match.scoreB }}
          </span>
        </div>
        <div class="flex items-center justify-between pt-1">
          <span v-if="match.status === 'done' && !match.winner" class="text-xs text-accent-amber"
            >Hòa</span
          >
          <span v-else-if="match.status === 'pending'" class="text-xs text-text-dim">{{
            upcoming ? 'Tiếp theo' : match.participantA && match.participantB ? 'Chưa đấu' : ''
          }}</span>
          <span v-else />
          <button
            v-if="editable && match.participantA && match.participantB"
            class="inline-flex min-h-11 items-center gap-1 rounded-lg bg-bg-deep px-3 text-sm text-accent-sky transition hover:text-accent-sky/80"
            @click="openEdit"
          >
            <Icon icon="lucide:edit-3" class="size-3" />
            {{ match.status === 'done' ? 'Sửa' : 'Nhập điểm' }}
          </button>
        </div>
      </div>

      <div v-else class="space-y-2">
        <div class="flex items-center gap-2">
          <span class="flex-1 truncate text-xs text-text-secondary">{{ nameA }}</span>
          <input
            v-model.number="scoreA"
            inputmode="numeric"
            :aria-label="'Điểm của ' + nameA"
            @focus="($event.target as HTMLInputElement).select()"
            type="number"
            min="0"
            class="w-20 min-h-11 border border-border-default bg-bg-deep px-2 py-1 text-center text-sm text-text-primary outline-none focus:border-accent-coral"
          />
        </div>
        <div class="flex items-center gap-2">
          <span class="flex-1 truncate text-xs text-text-secondary">{{ nameB }}</span>
          <input
            v-model.number="scoreB"
            inputmode="numeric"
            :aria-label="'Điểm của ' + nameB"
            @focus="($event.target as HTMLInputElement).select()"
            type="number"
            min="0"
            class="w-20 min-h-11 border border-border-default bg-bg-deep px-2 py-1 text-center text-sm text-text-primary outline-none focus:border-accent-coral"
          />
        </div>
        <p v-if="error" role="alert" class="text-xs text-accent-coral">
          {{ error }}
        </p>
        <div class="flex gap-2">
          <button
            class="flex-1 min-h-11 border border-accent-coral bg-accent-coral/10 py-1.5 text-xs font-semibold text-accent-coral transition hover:bg-accent-coral/20"
            @click="submit"
          >
            Lưu
          </button>
          <button
            class="flex-1 min-h-11 border border-border-default py-1.5 text-xs text-text-dim transition hover:bg-bg-elevated"
            @click="cancel"
          >
            Hủy
          </button>
        </div>
      </div>
    </template>
  </div>
</template>
<style scoped>
.match-tile {
  border-radius: 14px;
  min-width: 0;
}
.match-tile.upcoming {
  border-color: #7144c6;
  box-shadow: inset 0 0 0 1px #7144c6;
  background: linear-gradient(110deg, #f5f0ff, white);
}
.match-tile.upcoming button {
  background: #6442b5;
  color: white;
}
.match-tile i {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  margin-right: 7px;
}
</style>
