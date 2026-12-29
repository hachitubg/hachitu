<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { computed, ref } from 'vue'
import type { Tournament, TournamentFormat } from '../types'
import { FORMAT_LABELS, STATUS_LABELS } from '../types'
import ShareFeedback from '@/components/ShareFeedback.vue'
import { useShareCopy } from '@/composables/useShareCopy'
import { sharePayload, useShare } from '../composables/useShare'
import BracketView from './BracketView.vue'
import GroupStageView from './GroupStageView.vue'
import MosconiCupView from './MosconiCupView.vue'
import MosconiTeamManager from './MosconiTeamManager.vue'
import ParticipantManager from './ParticipantManager.vue'
import RoundRobinView from './RoundRobinView.vue'

const props = defineProps<{
  tournament: Tournament
  mosconiScore: { A: number; B: number }
}>()

const emit = defineEmits<{
  back: []
  addParticipant: [name: string]
  addMosconiParticipant: [teamId: 'A' | 'B', name: string]
  addParticipantsBulk: [text: string]
  removeParticipant: [id: string]
  editParticipant: [id: string, name: string]
  renameMosconiTeam: [teamId: 'A' | 'B', name: string]
  start: [randomize: boolean]
  configureMosconiMatch: [matchId: string, lineupA: string[], lineupB: string[]]
  submitResult: [matchId: string, scoreA: number, scoreB: number]
  startKnockout: []
  updateTournament: [data: { name?: string; sport?: string; format?: TournamentFormat }]
  setRoundRobinLegs: [legs: 1 | 2]
  setGroupCount: [count: number | null]
  setAdvancePerGroup: [count: number]
}>()

const { exporting, exportImage } = useShare()

const isSetup = computed(() => props.tournament.status === 'setup')
const isInProgress = computed(() => props.tournament.status === 'in-progress')
const isFinished = computed(() => props.tournament.status === 'finished')

const randomize = ref(true)
const error = ref('')
const { copying: sharing, message: shareMsg, manualCopy, clearCopy, copyShare } = useShareCopy()

const showSettings = ref(false)
const tournamentContentRef = ref<HTMLElement | null>(null)

const wbMatches = computed(() =>
  props.tournament.matches.filter((match) => match.bracket === 'winners'),
)
const lbMatches = computed(() =>
  props.tournament.matches.filter((match) => match.bracket === 'losers'),
)
const gfMatches = computed(() =>
  props.tournament.matches.filter((match) => match.bracket === 'grand-final'),
)

function statusColor(status: string): string {
  if (status === 'setup') return 'text-accent-amber'
  if (status === 'in-progress') return 'text-accent-sky'
  return 'text-text-dim'
}

function handleStart() {
  error.value = ''
  emit('start', randomize.value)
}

async function handleExportImage() {
  if (!tournamentContentRef.value) return
  try {
    await exportImage(tournamentContentRef.value, props.tournament.name)
  } catch {
    clearCopy()
    shareMsg.value = 'Không xuất được ảnh. Vui lòng thử lại.'
  }
}

async function handleCopyShareLink() {
  clearCopy()
  try {
    const { text, isUrl } = sharePayload(props.tournament)
    await copyShare(
      text,
      isUrl
        ? 'Đã sao chép liên kết. Người nhận sẽ thấy kết quả tại thời điểm gửi.'
        : 'Đã sao chép mã. Người nhận chọn “Nhập mã giải” trong Quản lý giải đấu rồi dán mã.',
    )
  } catch {
    shareMsg.value = 'Không tạo được mã cho giải này. Hãy thử xuất ảnh kết quả.'
  }
}

function getChampionName(): string {
  if (props.tournament.status !== 'finished') return ''

  if (props.tournament.format === 'mosconi-cup') {
    if (props.mosconiScore.A === props.mosconiScore.B) return ''
    const winnerId = props.mosconiScore.A > props.mosconiScore.B ? 'A' : 'B'
    return props.tournament.mosconiTeams.find((team) => team.id === winnerId)?.name ?? ''
  }

  const matches = props.tournament.knockoutStage
    ? props.tournament.knockoutStage.matches
    : props.tournament.matches
  const nonByeMatches = matches.filter((match) => !match.isBye)
  if (nonByeMatches.length === 0 || props.tournament.format === 'round-robin') return ''

  const finalMatch = nonByeMatches.reduce((current, next) =>
    current.roundIndex > next.roundIndex ? current : next,
  )

  return (
    props.tournament.participants.find((participant) => participant.id === finalMatch.winner)
      ?.name ?? ''
  )
}

function getMosconiTeamCount(teamId: 'A' | 'B'): number {
  return props.tournament.participants.filter((participant) => participant.teamId === teamId).length
}
</script>

<template>
  <div>
    <button
      class="mb-3 min-h-11 inline-flex items-center gap-2 text-sm text-text-secondary transition hover:text-text-primary"
      @click="emit('back')"
    >
      <Icon icon="lucide:arrow-left" class="size-4" />
      Quay lại danh sách
    </button>

    <div class="mb-5 border border-border-default bg-bg-surface p-4 sm:p-6">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0 [overflow-wrap:anywhere]">
          <h2 class="font-display text-2xl font-bold text-text-primary">
            {{ tournament.name }}
          </h2>
          <div class="mt-2 flex flex-wrap items-center gap-3 text-xs text-text-dim">
            <span class="inline-flex items-center gap-1">
              <Icon icon="lucide:gamepad-2" class="size-3.5" />
              {{ tournament.sport }}
            </span>
            <span class="inline-flex items-center gap-1">
              <Icon icon="lucide:git-branch" class="size-3.5" />
              {{ FORMAT_LABELS[tournament.format] }}
            </span>
            <span class="inline-flex items-center gap-1">
              <Icon icon="lucide:users" class="size-3.5" />
              {{ tournament.participants.length }} người tham gia
            </span>
          </div>
        </div>
        <span
          :class="[
            'shrink-0 rounded-full bg-bg-deep px-2.5 py-1.5 text-xs font-semibold',
            statusColor(tournament.status),
          ]"
        >
          {{ STATUS_LABELS[tournament.status] }}
        </span>
      </div>

      <div v-if="isInProgress || isFinished" class="mt-4 flex flex-wrap items-center gap-2">
        <button
          class="inline-flex min-h-11 items-center gap-1.5 border border-border-default px-3 py-1.5 text-sm text-text-dim transition hover:border-accent-sky hover:text-accent-sky disabled:opacity-50"
          :disabled="exporting"
          @click="handleExportImage"
        >
          <Icon icon="lucide:image-down" class="size-3.5" />
          {{ exporting ? 'Đang xuất...' : 'Xuất ảnh' }}
        </button>
        <button
          class="inline-flex min-h-11 items-center gap-1.5 border border-border-default px-3 py-1.5 text-sm text-text-dim transition hover:border-accent-amber hover:text-accent-amber disabled:opacity-50"
          :disabled="sharing"
          @click="handleCopyShareLink"
        >
          <Icon icon="lucide:share-2" class="size-3.5" />
          {{ sharing ? 'Đang sao chép…' : 'Chia sẻ' }}
        </button>
      </div>
      <ShareFeedback :message="shareMsg" :manual-copy="manualCopy" @close="clearCopy" />

      <div
        v-if="isFinished && getChampionName()"
        class="mt-4 border border-accent-amber/30 bg-accent-amber/5 p-4 text-center"
      >
        <Icon icon="lucide:trophy" class="mx-auto mb-2 size-8 text-accent-amber" />
        <p class="font-display text-lg font-bold text-accent-amber">Nhà vô địch</p>
        <p class="mt-1 font-display text-2xl font-bold text-text-primary">
          {{ getChampionName() }}
        </p>
      </div>
    </div>

    <div v-if="isSetup" class="space-y-6">
      <MosconiTeamManager
        v-if="tournament.format === 'mosconi-cup'"
        :participants="tournament.participants"
        :teams="tournament.mosconiTeams"
        @add="(teamId, name) => emit('addMosconiParticipant', teamId, name)"
        @remove="(id) => emit('removeParticipant', id)"
        @edit="(id, name) => emit('editParticipant', id, name)"
        @rename-team="(teamId, name) => emit('renameMosconiTeam', teamId, name)"
      />

      <ParticipantManager
        v-else
        :participants="tournament.participants"
        :is-setup="true"
        @add="(name) => emit('addParticipant', name)"
        @add-bulk="(text) => emit('addParticipantsBulk', text)"
        @remove="(id) => emit('removeParticipant', id)"
        @edit="(id, name) => emit('editParticipant', id, name)"
      />

      <div
        v-if="
          tournament.format === 'round-robin' ||
          tournament.format === 'group-knockout' ||
          tournament.format === 'mosconi-cup'
        "
      >
        <button
          class="mb-3 inline-flex items-center gap-2 text-sm text-accent-sky transition hover:text-accent-sky/80"
          @click="showSettings = !showSettings"
        >
          <Icon icon="lucide:settings" class="size-4" />
          Cài đặt thêm
          <Icon
            :icon="showSettings ? 'lucide:chevron-up' : 'lucide:chevron-down'"
            class="size-3.5"
          />
        </button>

        <div v-if="showSettings" class="space-y-4 border border-border-default bg-bg-surface p-4">
          <div v-if="tournament.format === 'round-robin'">
            <label class="mb-2 block text-sm text-text-secondary">Số lượt đấu</label>
            <div class="flex gap-2">
              <button
                :class="[
                  'border px-4 py-2 text-sm transition',
                  tournament.roundRobinLegs === 1
                    ? 'border-accent-coral bg-accent-coral/10 text-accent-coral'
                    : 'border-border-default text-text-dim hover:bg-bg-elevated',
                ]"
                @click="emit('setRoundRobinLegs', 1)"
              >
                1 lượt
              </button>
              <button
                :class="[
                  'border px-4 py-2 text-sm transition',
                  tournament.roundRobinLegs === 2
                    ? 'border-accent-coral bg-accent-coral/10 text-accent-coral'
                    : 'border-border-default text-text-dim hover:bg-bg-elevated',
                ]"
                @click="emit('setRoundRobinLegs', 2)"
              >
                2 lượt
              </button>
            </div>
          </div>

          <div v-if="tournament.format === 'group-knockout'">
            <label class="mb-2 block text-sm text-text-secondary">Số bảng</label>
            <input
              :value="tournament.groupCount"
              type="number"
              min="2"
              class="w-24 border border-border-default bg-bg-deep px-3 py-2 text-sm text-text-primary outline-none focus:border-accent-coral"
              placeholder="Tự động"
              @input="
                emit(
                  'setGroupCount',
                  ($event.target as HTMLInputElement).value
                    ? Number(($event.target as HTMLInputElement).value)
                    : null,
                )
              "
            />
            <p class="mt-1 text-xs text-text-dim">Để trống để tự động tính</p>
          </div>

          <div v-if="tournament.format === 'group-knockout'">
            <label class="mb-2 block text-sm text-text-secondary">Số đội đi tiếp mỗi bảng</label>
            <input
              :value="tournament.advancePerGroup"
              type="number"
              min="1"
              max="4"
              class="w-24 border border-border-default bg-bg-deep px-3 py-2 text-sm text-text-primary outline-none focus:border-accent-coral"
              @input="
                emit('setAdvancePerGroup', Number(($event.target as HTMLInputElement).value) || 2)
              "
            />
          </div>

          <div v-if="tournament.format === 'mosconi-cup'" class="space-y-2">
            <p class="text-sm text-text-secondary">
              Đây là biến thể Mosconi theo luật riêng của bạn: 2 đội, mỗi đội 5 người, tổng cộng 20
              game cố định.
            </p>
            <p class="text-xs text-text-dim">
              Hệ thống sẽ tự chia ngẫu nhiên để mỗi người có đúng 3 trận đơn và 2 trận đôi.
            </p>
          </div>
        </div>
      </div>

      <div class="border border-border-default bg-bg-surface p-6">
        <div v-if="tournament.format !== 'mosconi-cup'" class="mb-4 flex items-center gap-3">
          <label class="flex cursor-pointer items-center gap-2 text-sm text-text-secondary">
            <input v-model="randomize" type="checkbox" class="accent-accent-coral" />
            Bốc thăm ngẫu nhiên
          </label>
        </div>
        <button
          class="inline-flex items-center gap-2 border border-accent-coral bg-accent-coral px-6 py-3 text-sm font-semibold text-bg-deep transition hover:bg-accent-coral/90 disabled:cursor-not-allowed disabled:opacity-50"
          :disabled="
            tournament.format === 'mosconi-cup'
              ? getMosconiTeamCount('A') !== 5 || getMosconiTeamCount('B') !== 5
              : tournament.participants.length < 2
          "
          @click="handleStart"
        >
          <Icon icon="lucide:play" class="size-4" />
          Bắt đầu giải đấu
        </button>
        <p v-if="error" class="mt-2 text-xs text-accent-coral">{{ error }}</p>
        <p
          v-if="tournament.format !== 'mosconi-cup' && tournament.participants.length < 2"
          class="mt-2 text-xs text-text-dim"
        >
          Cần ít nhất 2 người tham gia.
        </p>
        <p
          v-if="
            tournament.format === 'mosconi-cup' &&
            (getMosconiTeamCount('A') !== 5 || getMosconiTeamCount('B') !== 5)
          "
          class="mt-2 text-xs text-text-dim"
        >
          Cần đúng 5 người cho mỗi đội để hệ thống chia đủ 20 game theo luật custom này.
        </p>
      </div>
    </div>

    <div v-if="isInProgress || isFinished" ref="tournamentContentRef">
      <BracketView
        v-if="tournament.format === 'single-elimination'"
        :tournament="tournament"
        :matches="tournament.matches"
        :editable="isInProgress"
        @submit-result="(id, a, b) => emit('submitResult', id, a, b)"
      />

      <div v-else-if="tournament.format === 'double-elimination'" class="space-y-8">
        <BracketView
          :tournament="tournament"
          :matches="wbMatches"
          :editable="isInProgress"
          bracket-label="WINNERS BRACKET"
          @submit-result="(id, a, b) => emit('submitResult', id, a, b)"
        />
        <BracketView
          :tournament="tournament"
          :matches="lbMatches"
          :editable="isInProgress"
          bracket-label="LOSERS BRACKET"
          @submit-result="(id, a, b) => emit('submitResult', id, a, b)"
        />
        <BracketView
          v-if="gfMatches.length > 0"
          :tournament="tournament"
          :matches="gfMatches"
          :editable="isInProgress"
          bracket-label="GRAND FINAL"
          @submit-result="(id, a, b) => emit('submitResult', id, a, b)"
        />
      </div>

      <GroupStageView
        v-else-if="tournament.format === 'group-knockout'"
        :tournament="tournament"
        :editable="isInProgress"
        @submit-result="(id, a, b) => emit('submitResult', id, a, b)"
        @start-knockout="emit('startKnockout')"
      />

      <RoundRobinView
        v-else-if="tournament.format === 'round-robin'"
        :tournament="tournament"
        :editable="isInProgress"
        @submit-result="(id, a, b) => emit('submitResult', id, a, b)"
      />

      <MosconiCupView
        v-else-if="tournament.format === 'mosconi-cup'"
        :tournament="tournament"
        :editable="isInProgress"
        :score-a="mosconiScore.A"
        :score-b="mosconiScore.B"
        @submit-result="(id, a, b) => emit('submitResult', id, a, b)"
      />
    </div>
  </div>
</template>
