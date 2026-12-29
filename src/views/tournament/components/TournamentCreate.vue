<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { ref } from 'vue'
import type { TournamentFormat } from '../types'
import { FORMAT_LABELS } from '../types'

const emit = defineEmits<{
  create: [name: string, sport: string, format: TournamentFormat]
  cancel: []
}>()

const name = ref('')
const sport = ref('')
const format = ref<TournamentFormat>('single-elimination')
const error = ref('')
const diagrams: Record<TournamentFormat, string> = {
  'single-elimination': 'M2 4H14V14H2M14 9H25V23H14M2 18H14V28H2M25 16H38',
  'double-elimination': 'M2 4H13V16H2M13 10H26V22H13V28H2M26 16H38M2 22H13',
  'round-robin': 'M20 3L37 16 20 29 3 16ZM20 3V29M3 16H37',
  'group-knockout': 'M2 4H12V12H2ZM2 19H12V27H2ZM12 8H24V23H12M24 16H38',
  'mosconi-cup': 'M3 7H17M23 7H37M3 14H17M23 14H37M3 21H17M23 21H37M3 28H17M23 28H37',
}

const formats: TournamentFormat[] = [
  'single-elimination',
  'double-elimination',
  'group-knockout',
  'round-robin',
  'mosconi-cup',
]

const formatDescriptions: Record<TournamentFormat, string> = {
  'single-elimination': 'Thua một trận là bị loại. Phù hợp với giải nhỏ.',
  'double-elimination': 'Phải thua 2 trận mới bị loại. Có nhánh thắng và nhánh thua.',
  'group-knockout': 'Chia bảng đấu vòng tròn, sau đó top mỗi bảng vào vòng loại trực tiếp.',
  'round-robin': 'Tất cả đấu với nhau, tính điểm để xếp hạng.',
  'mosconi-cup':
    'Biến thể Mosconi cho 2 đội 5 người: hệ thống tự chia ngẫu nhiên 20 game, mỗi người 3 trận đơn và 2 trận đôi.',
}

function handleSubmit() {
  error.value = ''
  if (!name.value.trim()) {
    error.value = 'Tên giải đấu không được để trống'
    return
  }
  if (!sport.value.trim()) {
    error.value = 'Tên bộ môn không được để trống'
    return
  }
  emit('create', name.value, sport.value, format.value)
}
</script>

<template>
  <div>
    <button
      class="mb-4 min-h-11 inline-flex items-center gap-2 text-sm text-text-secondary transition hover:text-text-primary"
      @click="emit('cancel')"
    >
      <Icon icon="lucide:arrow-left" class="size-4" />
      Quay lại
    </button>

    <div class="mb-8">
      <h2 class="font-display text-2xl font-semibold text-text-primary">Tạo giải đấu mới</h2>
    </div>

    <form class="w-full space-y-6" @submit.prevent="handleSubmit">
      <div>
        <label class="mb-2 block text-sm font-semibold text-text-primary">Tên giải đấu *</label>
        <input
          v-model="name"
          type="text"
          placeholder="VD: Giải Bóng Đá Mùa Xuân 2026"
          class="w-full border border-border-default bg-bg-surface px-4 py-3 text-sm text-text-primary placeholder-text-dim outline-none transition focus:border-accent-coral"
        />
      </div>

      <div>
        <label class="mb-2 block text-sm font-semibold text-text-primary">Bộ môn *</label>
        <input
          v-model="sport"
          type="text"
          placeholder="VD: Bóng đá, Cầu lông, Liên Minh Huyền Thoại..."
          class="w-full border border-border-default bg-bg-surface px-4 py-3 text-sm text-text-primary placeholder-text-dim outline-none transition focus:border-accent-coral"
        />
      </div>

      <div>
        <label class="mb-3 block text-sm font-semibold text-text-primary">Thể thức thi đấu *</label>
        <div class="grid gap-3 sm:grid-cols-2">
          <button
            v-for="f in formats"
            :key="f"
            type="button"
            :class="[
              'border p-4 text-left transition',
              format === f
                ? 'border-accent-coral bg-accent-coral/10'
                : 'border-border-default bg-bg-surface hover:border-accent-coral/50 hover:bg-bg-elevated',
            ]"
            :aria-pressed="format === f"
            @click="format = f"
          >
            <div class="text-sm font-semibold text-text-primary">
              <svg
                class="inline-block mr-2"
                width="38"
                height="30"
                viewBox="0 0 40 32"
                aria-hidden="true"
              >
                <path
                  :d="diagrams[f]"
                  stroke="#7040bc"
                  stroke-width="2.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  fill="none"
                /></svg
              >{{ FORMAT_LABELS[f] }}
            </div>
            <div class="mt-1 text-xs text-text-dim">
              {{ formatDescriptions[f] }}
            </div>
          </button>
        </div>
      </div>

      <div
        v-if="error"
        class="border border-accent-coral/30 bg-accent-coral/5 px-4 py-3 text-sm text-accent-coral"
      >
        {{ error }}
      </div>

      <button
        type="submit"
        style="position: sticky; bottom: 10px; width: 100%; justify-content: center"
        class="inline-flex items-center gap-2 border border-accent-coral bg-accent-coral px-6 py-3 text-sm font-semibold text-white transition hover:bg-accent-coral/90"
      >
        <Icon icon="lucide:plus" class="size-4" />
        Tạo giải đấu
      </button>
    </form>
  </div>
</template>
