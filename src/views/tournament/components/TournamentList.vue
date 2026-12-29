<script setup lang="ts">
import { ref } from 'vue'
import { Icon } from '@iconify/vue'
import type { Tournament, TournamentView } from '../types'
import { FORMAT_LABELS, STATUS_LABELS } from '../types'

defineProps<{
  tournaments: Tournament[]
  importError: string
}>()

const emit = defineEmits<{
  navigate: [view: TournamentView, id?: string]
  delete: [id: string]
  importCode: [code: string]
  clearError: []
}>()

const entering = ref(false)
const code = ref('')
function toggleImport(open: boolean) {
  entering.value = open
  emit('clearError')
}
function statusColor(status: string): string {
  if (status === 'setup') return 'text-accent-amber'
  if (status === 'in-progress') return 'text-accent-sky'
  return 'text-text-dim'
}

function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString('vi-VN')
}
</script>

<template>
  <div>
    <div
      class="mb-4 flex flex-wrap gap-3 items-center justify-between max-sm:flex-col max-sm:items-stretch"
    >
      <div class="flex items-center gap-2">
        <h2 class="font-display text-lg font-semibold text-text-primary">Các giải đấu</h2>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <button
          class="min-h-12 flex-1 whitespace-nowrap border border-border-default bg-white px-3 text-sm font-semibold text-accent-coral"
          :aria-expanded="entering || !!importError"
          @click="toggleImport(!entering && !importError)"
        >
          Nhập mã giải
        </button>
        <button
          class="inline-flex flex-1 whitespace-nowrap justify-center items-center gap-2 border border-accent-coral bg-accent-coral px-4 py-3 text-sm font-semibold text-white transition hover:brightness-95"
          @click="emit('navigate', 'create')"
        >
          <Icon icon="lucide:plus" class="size-4" />
          Tạo giải đấu
        </button>
      </div>
    </div>
    <form
      v-if="entering || importError"
      class="mb-4 rounded-2xl border border-border-default bg-bg-surface p-4"
      @submit.prevent="emit('importCode', code)"
    >
      <label class="font-semibold" for="share-code">Mã hoặc liên kết giải đấu</label>
      <p class="my-2 text-sm text-text-secondary">Bản sao chỉ có kết quả tại thời điểm gửi.</p>
      <textarea
        id="share-code"
        v-model="code"
        rows="3"
        autocapitalize="off"
        autocorrect="off"
        :spellcheck="false"
        class="w-full resize-y break-all border border-border-default bg-bg-deep p-3"
        placeholder="Dán mã hoặc liên kết tại đây"
        @input="toggleImport(true)"
      />
      <p v-if="importError" role="alert" class="mt-2 text-sm text-red-800">{{ importError }}</p>
      <div class="mt-3 flex justify-end gap-2">
        <button type="button" class="min-h-11 px-4 text-sm" @click="toggleImport(false)">
          Hủy
        </button>
        <button class="min-h-11 bg-accent-coral px-4 text-sm" :disabled="!code.trim()">
          Mở giải đấu
        </button>
      </div>
    </form>

    <div
      v-if="tournaments.length === 0"
      class="border border-border-default bg-bg-surface px-4 py-10 text-center"
    >
      <Icon icon="lucide:trophy" class="mx-auto mb-4 size-12 text-text-dim" />
      <p class="text-text-secondary">Chưa có giải đấu nào</p>
      <p class="mt-1 text-sm text-text-dim">Thêm người chơi, chọn thể thức và bắt đầu thi đấu.</p>
    </div>

    <div v-else class="grid gap-4">
      <div
        v-for="t in tournaments"
        :key="t.id"
        class="relative cursor-pointer border border-border-default bg-bg-surface p-5 transition hover:-translate-y-0.5 hover:border-accent-coral hover:bg-bg-elevated hover:shadow-lg hover:shadow-accent-coral/5"
        @click="emit('navigate', 'detail', t.id)"
      >
        <div class="flex items-start justify-between gap-4">
          <div class="min-w-0 flex-1">
            <h3 class="font-display text-lg font-semibold text-text-primary">
              <button
                class="text-left [overflow-wrap:anywhere] after:absolute after:inset-0"
                @click.stop="emit('navigate', 'detail', t.id)"
              >
                {{ t.name }}
              </button>
            </h3>
            <div class="mt-2 flex flex-wrap items-center gap-3 text-xs text-text-dim">
              <span class="inline-flex items-center gap-1">
                <Icon icon="lucide:gamepad-2" class="size-3.5" />
                {{ t.sport }}
              </span>
              <span class="inline-flex items-center gap-1">
                <Icon icon="lucide:git-branch" class="size-3.5" />
                {{ FORMAT_LABELS[t.format] }}
              </span>
              <span class="inline-flex items-center gap-1">
                <Icon icon="lucide:users" class="size-3.5" />
                {{ t.participants.length }} người tham gia
              </span>
              <span class="inline-flex items-center gap-1">
                <Icon icon="lucide:calendar" class="size-3.5" />
                {{ formatDate(t.createdAt) }}
              </span>
            </div>
          </div>
          <div class="flex items-center gap-2">
            <span :class="['text-xs font-semibold', statusColor(t.status)]">
              {{ STATUS_LABELS[t.status] }}
            </span>
            <button
              :aria-label="'Xóa giải ' + t.name"
              class="relative grid size-11 place-items-center text-text-dim transition hover:bg-red-50 hover:text-red-800"
              title="Xóa giải đấu"
              @click.stop="emit('delete', t.id)"
            >
              <Icon icon="lucide:trash-2" class="size-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
