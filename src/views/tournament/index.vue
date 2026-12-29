<script setup lang="ts">
import { ask, tell } from '@/composables/usePrompt'
import SiteBrand from '@/components/SiteBrand.vue'
import ToolHeading from '@/components/ToolHeading.vue'
import SaveNotice from '@/components/SaveNotice.vue'
import { useEventListener } from '@vueuse/core'
import { onMounted, ref } from 'vue'

import type { TournamentFormat } from './types'
import TournamentCreate from './components/TournamentCreate.vue'
import TournamentDetail from './components/TournamentDetail.vue'
import TournamentList from './components/TournamentList.vue'
import { readTournament } from './composables/useShare'
import { useTournament } from './composables/useTournament'

const {
  saveWarning,
  retrySave,
  tournaments,
  currentView,
  currentTournament,
  navigateTo,
  createTournament,
  deleteTournament,
  addParticipant,
  addMosconiParticipant,
  addParticipantsBulk,
  removeParticipant,
  editParticipant,
  renameMosconiTeam,
  configureMosconiMatch,
  startTournament,
  submitMatchResult,
  startKnockoutStage,
  getMosconiScore,
} = useTournament()

const importError = ref('')
async function openShared(value: string) {
  const shared = readTournament(value)
  if (!shared) {
    importError.value = 'Mã giải không hợp lệ. Hãy sao chép đầy đủ mã hoặc liên kết rồi thử lại.'
    return
  }
  importError.value = ''
  const index = tournaments.value.findIndex((t) => t.id === shared.id)
  const existing = tournaments.value[index]
  if (!existing) tournaments.value.push(shared)
  else if (
    JSON.stringify(existing) !== JSON.stringify(shared) &&
    (await ask(
      'Đã có giải đấu này trên thiết bị. Thay bằng bản được chia sẻ? Chọn Hủy để giữ kết quả hiện tại.',
    ))
  ) {
    tournaments.value[index] = shared
  }
  navigateTo('detail', shared.id)
}

function openHash() {
  if (!location.hash.startsWith('#share=')) return
  openShared(location.hash)
  history.replaceState(history.state, '', location.pathname + location.search)
  if (importError.value) navigateTo('list')
}
onMounted(openHash)
useEventListener(window, 'hashchange', openHash)

function handleCreate(name: string, sport: string, format: TournamentFormat) {
  const result = createTournament(name, sport, format)
  if (!result.ok) {
    tell(result.error ?? 'Không thể cập nhật giải đấu. Vui lòng kiểm tra lại.')
  }
}

async function handleDelete(id: string) {
  if (await ask('Bạn có chắc muốn xóa giải đấu này?')) {
    deleteTournament(id)
  }
}

function handleAddParticipant(name: string) {
  if (!currentTournament.value) return
  const result = addParticipant(currentTournament.value.id, name)
  if (!result.ok) tell(result.error ?? 'Không thể cập nhật giải đấu. Vui lòng kiểm tra lại.')
}

function handleAddMosconiParticipant(teamId: 'A' | 'B', name: string) {
  if (!currentTournament.value) return
  const result = addMosconiParticipant(currentTournament.value.id, teamId, name)
  if (!result.ok) tell(result.error ?? 'Không thể cập nhật giải đấu. Vui lòng kiểm tra lại.')
}

function handleAddBulk(text: string) {
  if (!currentTournament.value) return
  const result = addParticipantsBulk(currentTournament.value.id, text)
  if (result.errors.length > 0) {
    tell(`Đã thêm ${result.added} người.\nLỗi:\n${result.errors.join('\n')}`)
  }
}

function handleRemoveParticipant(id: string) {
  if (!currentTournament.value) return
  removeParticipant(currentTournament.value.id, id)
}

function handleEditParticipant(id: string, name: string) {
  if (!currentTournament.value) return
  const result = editParticipant(currentTournament.value.id, id, name)
  if (!result.ok) tell(result.error ?? 'Không thể cập nhật giải đấu. Vui lòng kiểm tra lại.')
}

function handleRenameMosconiTeam(teamId: 'A' | 'B', name: string) {
  if (!currentTournament.value) return
  const result = renameMosconiTeam(currentTournament.value.id, teamId, name)
  if (!result.ok) tell(result.error ?? 'Không thể cập nhật giải đấu. Vui lòng kiểm tra lại.')
}

function handleStart(randomize: boolean) {
  if (!currentTournament.value) return
  const result = startTournament(currentTournament.value.id, randomize)
  if (!result.ok) tell(result.error ?? 'Không thể cập nhật giải đấu. Vui lòng kiểm tra lại.')
}

function handleSubmitResult(matchId: string, scoreA: number, scoreB: number) {
  if (!currentTournament.value) return
  const result = submitMatchResult(currentTournament.value.id, matchId, scoreA, scoreB)
  if (!result.ok) tell(result.error ?? 'Không thể cập nhật giải đấu. Vui lòng kiểm tra lại.')
}

function handleConfigureMosconiMatch(matchId: string, lineupA: string[], lineupB: string[]) {
  if (!currentTournament.value) return
  const result = configureMosconiMatch(currentTournament.value.id, matchId, lineupA, lineupB)
  if (!result.ok) tell(result.error ?? 'Không thể cập nhật giải đấu. Vui lòng kiểm tra lại.')
}

function handleStartKnockout() {
  if (!currentTournament.value) return
  const result = startKnockoutStage(currentTournament.value.id)
  if (!result.ok) tell(result.error ?? 'Không thể cập nhật giải đấu. Vui lòng kiểm tra lại.')
}

function handleSetLegs(legs: 1 | 2) {
  if (!currentTournament.value || currentTournament.value.status !== 'setup') return
  currentTournament.value.roundRobinLegs = legs
}

function handleSetGroupCount(count: number | null) {
  if (!currentTournament.value || currentTournament.value.status !== 'setup') return
  currentTournament.value.groupCount = count
}

function handleSetAdvancePerGroup(count: number) {
  if (!currentTournament.value || currentTournament.value.status !== 'setup') return
  currentTournament.value.advancePerGroup = count
}
</script>

<template>
  <div class="workbench min-h-screen bg-bg-deep">
    <SaveNotice v-if="saveWarning" :message="saveWarning" :retry="retrySave" />
    <div class="mx-auto max-w-5xl px-4 py-5">
      <ToolHeading
        v-if="currentView === 'list'"
        icon="cup"
        title="Quản lý giải đấu"
        description="Chia bảng, nhập kết quả và theo dõi từng vòng đấu."
      />
      <SiteBrand v-else arcade grid-icon compact class="mb-3" />
      <div
        class="tournament-content"
        :class="{
          'mx-auto max-w-2xl rounded-2xl bg-bg-surface p-4 sm:p-7': currentView === 'create',
        }"
      >
        <TournamentList
          v-if="currentView === 'list'"
          :tournaments="tournaments"
          :import-error="importError"
          @import-code="openShared"
          @clear-error="importError = ''"
          @navigate="navigateTo"
          @delete="handleDelete"
        />

        <TournamentCreate
          v-else-if="currentView === 'create'"
          @create="handleCreate"
          @cancel="navigateTo('list')"
        />

        <TournamentDetail
          v-else-if="currentView === 'detail' && currentTournament"
          :tournament="currentTournament"
          @back="navigateTo('list')"
          @add-participant="handleAddParticipant"
          @add-mosconi-participant="handleAddMosconiParticipant"
          @add-participants-bulk="handleAddBulk"
          @remove-participant="handleRemoveParticipant"
          @edit-participant="handleEditParticipant"
          @rename-mosconi-team="handleRenameMosconiTeam"
          @start="handleStart"
          @configure-mosconi-match="handleConfigureMosconiMatch"
          @submit-result="handleSubmitResult"
          @start-knockout="handleStartKnockout"
          @set-round-robin-legs="handleSetLegs"
          @set-group-count="handleSetGroupCount"
          @set-advance-per-group="handleSetAdvancePerGroup"
          :mosconi-score="currentTournament ? getMosconiScore(currentTournament) : { A: 0, B: 0 }"
        />
      </div>
    </div>
  </div>
</template>
