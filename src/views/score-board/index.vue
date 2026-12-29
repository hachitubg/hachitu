<script setup lang="ts">
import { ask } from '@/composables/usePrompt'
import { focusName, nextName } from '@/utils/nameInput'
import SiteBrand from '@/components/SiteBrand.vue'
import ToolSwitch from '@/components/ToolSwitch.vue'
import ToolSheet from '@/components/ToolSheet.vue'
import ToolHeading from '@/components/ToolHeading.vue'
import { ref, computed, watch, watchEffect, nextTick } from 'vue'
import { Icon } from '@iconify/vue'
import { useSavedData } from '@/composables/useSavedData'
import SaveNotice from '@/components/SaveNotice.vue'
import { toPng } from 'html-to-image'

// ─── Types ────────────────────────────────────────────────────────────────────

interface Player {
  id: string
  name: string
  color: string
}

interface GameConfig {
  autoSort: boolean
  balanceCheck: boolean
}

interface GameSession {
  name: string
  players: Player[]
  rounds: Record<string, number>[]
  draft?: Record<string, string>
  config: GameConfig
  phase: 'setup' | 'playing' | 'ended'
}

// ─── Constants ────────────────────────────────────────────────────────────────

const PALETTE: readonly [
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
] = [
  '#d9654f', // coral
  '#c88b18', // amber
  '#3f7ea6', // sky
  '#0f766e', // teal
  '#7c3aed', // violet
  '#e11d48', // rose
  '#65a30d', // lime
  '#ea580c', // orange
  '#0891b2', // cyan
  '#4338ca', // indigo
]

const DEFAULT_SESSION: GameSession = {
  name: '',
  players: [],
  rounds: [],
  config: { autoSort: false, balanceCheck: false },
  phase: 'setup',
}

// ─── Persistent state ─────────────────────────────────────────────────────────

const {
  data: session,
  saveWarning,
  retrySave,
} = useSavedData<GameSession>('hachitu-score-board', structuredClone(DEFAULT_SESSION))

// ─── Setup screen state ───────────────────────────────────────────────────────

const setupName = ref(session.value.phase === 'setup' ? session.value.name : '')
const setupConfig = ref<GameConfig>({ ...session.value.config })

function nextColor(usedColors: string[]): string {
  return PALETTE.find((c) => !usedColors.includes(c)) ?? PALETTE[0]
}

const setupPlayers = ref<Player[]>(
  session.value.phase === 'setup' && session.value.players.length >= 2
    ? session.value.players
    : [
        { id: crypto.randomUUID(), name: '', color: PALETTE[0] },
        { id: crypto.randomUUID(), name: '', color: PALETTE[1] },
      ],
)

// sync setup state back to session while still in setup
watch(
  [setupName, setupPlayers, setupConfig],
  () => {
    if (session.value.phase !== 'setup') return
    session.value.name = setupName.value
    session.value.players = setupPlayers.value
    session.value.config = { ...setupConfig.value }
  },
  { deep: true },
)

function addSetupPlayer() {
  if (setupPlayers.value.length >= 10) return
  const used = setupPlayers.value.map((p) => p.color)
  setupPlayers.value.push({ id: crypto.randomUUID(), name: '', color: nextColor(used) })
  focusName(setupPlayers.value.length - 1)
}

function removeSetupPlayer(id: string) {
  if (setupPlayers.value.length <= 2) return
  setupPlayers.value = setupPlayers.value.filter((p) => p.id !== id)
}

function setSetupColor(id: string, hex: string) {
  const p = setupPlayers.value.find((p) => p.id === id)
  if (p) p.color = hex
}

function selectSetupColor(id: string, hex: string) {
  setSetupColor(id, hex)
  colorPickerOpen.value = null
}

function closeConfigAndEndGame() {
  showConfigSheet.value = false
  endGame()
}

function selectNewPlayerColor(hex: string) {
  preferredColor.value = hex
  colorPickerOpen.value = null
}

const canStart = computed(() => setupPlayers.value.filter((p) => p.name.trim()).length >= 2)

function startGame() {
  if (!canStart.value) return
  const validPlayers = setupPlayers.value
    .filter((p) => p.name.trim())
    .map((p) => ({ ...p, name: p.name.trim() }))
  session.value = {
    name: setupName.value.trim() || 'Tính điểm',
    players: validPlayers,
    rounds: [],
    config: { ...setupConfig.value },
    phase: 'playing',
  }
  initInputs()
}

// ─── Play screen state ────────────────────────────────────────────────────────

const currentInputs = ref<Record<string, number>>({})
const currentInputTexts = ref<Record<string, string>>({})
const editedInputs = ref<Record<string, boolean>>({})
const deltaFlash = ref<Record<string, number>>({})
const showHistory = ref(false)
const activeRow = ref('')
const editingRound = ref<number>()
const correction = ref<Record<string, string>>({})
const correctedSum = computed(() =>
  session.value.players.reduce((n, p) => n + Number(correction.value[p.id]), 0),
)
const validEdit = computed(
  () =>
    session.value.players.every(
      (p) =>
        /^-?\d+$/.test(correction.value[p.id] ?? '') &&
        Number.isSafeInteger(Number(correction.value[p.id])),
    ) &&
    (!session.value.config.balanceCheck || correctedSum.value === 0),
)
function editRound(index: number) {
  const round = session.value.rounds[index]
  if (!round) return
  correction.value = Object.fromEntries(
    session.value.players.map((p) => [p.id, String(round[p.id] ?? 0)]),
  )
  editingRound.value = index
}
function updateRound() {
  const index = editingRound.value
  if (index === undefined || !validEdit.value || !session.value.rounds[index]) return
  session.value.rounds[index] = Object.fromEntries(
    session.value.players.map((p) => [p.id, Number(correction.value[p.id])]),
  )
  editingRound.value = undefined
  deltaFlash.value = {}
}
let swipeStart: Touch | undefined
function swipeScore(id: string, e: TouchEvent) {
  const end = e.changedTouches[0]
  if (!swipeStart || !end) return
  const dx = end.clientX - swipeStart.clientX
  if (Math.abs(dx) > 56 && Math.abs(end.clientY - swipeStart.clientY) < 32) {
    changeInput(id, dx > 0 ? 1 : -1)
    activeRow.value = id
  }
  swipeStart = undefined
}
function activate(id: string) {
  activeRow.value = activeRow.value === id ? '' : id
}
watch(showHistory, () => {
  editingRound.value = undefined
})
const showConfigSheet = ref(false)
const showManagePlayers = ref(false)

// inline color picker per player
const colorPickerOpen = ref<string | null>(null)

// inline name editor per player (during game)
const editingPlayerId = ref<string | null>(null)
const editingPlayerName = ref('')

// add player during game
const newPlayerName = ref('')
const preferredColor = ref('')
const newPlayerColor = computed(() => {
  const used = session.value.players.map((p) => p.color)
  return preferredColor.value && !used.includes(preferredColor.value)
    ? preferredColor.value
    : nextColor(used)
})

function initInputs() {
  activeRow.value = ''
  editedInputs.value = {}
  const inputs: Record<string, number> = {}
  const inputTexts: Record<string, string> = {}
  session.value.players.forEach((p) => {
    inputs[p.id] = 0
    inputTexts[p.id] = '0'
  })
  currentInputs.value = inputs
  currentInputTexts.value = inputTexts
}

// ensure inputs are in sync when players change during game
watch(
  () => session.value.players.map((p) => p.id).join(','),
  () => {
    session.value.players.forEach((p) => {
      if (!(p.id in currentInputs.value)) {
        currentInputs.value[p.id] = 0
        currentInputTexts.value[p.id] = '0'
      }
    })
  },
)

// init inputs when entering play from a fresh start
watch(
  () => session.value.phase,
  (phase) => {
    if (phase === 'playing' && Object.keys(currentInputs.value).length === 0) {
      initInputs()
      for (const p of session.value.players) {
        const saved = session.value.draft?.[p.id]
        if (typeof saved === 'string') setInput(p.id, saved)
      }
    }
  },
  { immediate: true },
)

watch(
  [currentInputTexts, editedInputs],
  () => {
    if (session.value.phase !== 'playing') return
    session.value.draft = Object.fromEntries(
      session.value.players
        .filter((p) => editedInputs.value[p.id])
        .map((p) => [p.id, currentInputTexts.value[p.id] ?? '0']),
    )
  },
  { deep: true },
)
const totalScore = (playerId: string) =>
  session.value.rounds.reduce((s, r) => s + (r[playerId] ?? 0), 0)

const displayPlayers = computed(() => {
  const ps = [...session.value.players]
  if (session.value.config.autoSort) {
    ps.sort((a, b) => totalScore(b.id) - totalScore(a.id))
  }
  return ps.map((p) => ({ ...p, scoreText: totalScore(p.id).toLocaleString('vi-VN') }))
})

const roundSum = computed(() =>
  session.value.players.reduce((s, p) => s + (currentInputs.value[p.id] ?? 0), 0),
)

const isBalanced = computed(() => !session.value.config.balanceCheck || roundSum.value === 0)

const allInputsZero = computed(() =>
  session.value.players.every((p) => (currentInputs.value[p.id] ?? 0) === 0),
)

const canConfirm = computed(() => isBalanced.value && !allInputsZero.value)

// Default zero is not an entered score. Once edited, even an auto-filled field
// belongs to the user and must not be overwritten again during this round.
const balancePlayerId = computed(() => {
  if (!session.value.config.balanceCheck) return undefined
  const remaining = session.value.players.filter((player) => !editedInputs.value[player.id])
  if (remaining.length !== 1) return undefined
  const allOthersValid = session.value.players.every(
    (player) =>
      !editedInputs.value[player.id] || /^-?\d+$/.test(currentInputTexts.value[player.id] ?? ''),
  )
  return allOthersValid ? remaining[0]?.id : undefined
})

watchEffect(() => {
  const playerId = balancePlayerId.value
  if (!playerId) return

  const otherTotal = session.value.players.reduce(
    (sum, player) => sum + (player.id === playerId ? 0 : (currentInputs.value[player.id] ?? 0)),
    0,
  )
  const score = otherTotal === 0 ? 0 : -otherTotal
  currentInputs.value[playerId] = score
  currentInputTexts.value[playerId] = String(score)
})

function changeInput(playerId: string, delta: number) {
  editedInputs.value[playerId] = true
  const nextValue = (currentInputs.value[playerId] ?? 0) + delta
  currentInputs.value[playerId] = nextValue
  currentInputTexts.value[playerId] = String(nextValue)
}

function setInput(playerId: string, val: string) {
  editedInputs.value[playerId] = true
  const normalized = val.replace(/[−–—]/g, '-')
  const hasMinus = normalized.includes('-')
  const digits = normalized.replace(/\D/g, '')
  const nextText = `${hasMinus ? '-' : ''}${digits}`

  currentInputTexts.value[playerId] = nextText

  if (nextText === '' || nextText === '-') {
    currentInputs.value[playerId] = 0
    return
  }

  const n = parseInt(nextText, 10)
  currentInputs.value[playerId] = isNaN(n) ? 0 : n
}

function toggleSign(playerId: string, event: MouseEvent) {
  const input = (event.currentTarget as HTMLElement).closest('.player-row')?.querySelector('input')
  const text = currentInputTexts.value[playerId] ?? ''
  const negative = text.startsWith('-')
  const magnitude = text.replace(/^-?0*/, '')
  setInput(playerId, negative ? magnitude || '0' : '-' + magnitude)
  // iOS needs focus inside the tap handler. Move the caret after Vue updates the value.
  input?.focus()
  nextTick(() => {
    if (!input || document.activeElement !== input) return
    if (input.value === '0') input.select()
    else input.setSelectionRange(input.value.length, input.value.length)
  })
}

function commitInput(playerId: string) {
  currentInputTexts.value[playerId] = String(currentInputs.value[playerId] ?? 0)
}

function confirmRound() {
  if (!canConfirm.value) return
  const round: Record<string, number> = {}
  session.value.players.forEach((p) => {
    round[p.id] = currentInputs.value[p.id] ?? 0
  })
  session.value.rounds.push(round)
  deltaFlash.value = { ...round }
  setTimeout(() => {
    deltaFlash.value = {}
  }, 1600)
  initInputs()
}

function undoLastRound() {
  if (session.value.rounds.length === 0) return
  session.value.rounds.pop()
  deltaFlash.value = {}
}

// ─── Player management during game ───────────────────────────────────────────

function openEditPlayer(p: Player) {
  editingPlayerId.value = p.id
  editingPlayerName.value = p.name
}

function saveEditPlayer() {
  const id = editingPlayerId.value
  if (!id || !editingPlayerName.value.trim()) return
  const p = session.value.players.find((p) => p.id === id)
  if (p) p.name = editingPlayerName.value.trim()
  editingPlayerId.value = null
}

function setPlayerColor(id: string, hex: string) {
  const p = session.value.players.find((p) => p.id === id)
  if (p) p.color = hex
  colorPickerOpen.value = null
}

async function removePlayer(id: string) {
  if (session.value.players.length <= 2) return
  if (!(await ask('Xóa người chơi và điểm của họ trong tất cả các ván?'))) return
  session.value.players = session.value.players.filter((p) => p.id !== id)
  session.value.rounds.forEach((r) => delete r[id])
  delete currentInputs.value[id]
  delete currentInputTexts.value[id]
  delete editedInputs.value[id]
}

function openAddPlayer() {
  preferredColor.value = ''
  colorPickerOpen.value = null
  newPlayerName.value = ''
  showManagePlayers.value = true
}

function addPlayerDuringGame() {
  if (!newPlayerName.value.trim() || session.value.players.length >= 10) return
  const p: Player = {
    id: crypto.randomUUID(),
    name: newPlayerName.value.trim(),
    color: newPlayerColor.value,
  }
  session.value.players.push(p)
  preferredColor.value = ''
  colorPickerOpen.value = null
  session.value.rounds.forEach((r) => {
    r[p.id] = 0
  })
  currentInputs.value[p.id] = 0
  currentInputTexts.value[p.id] = '0'
  newPlayerName.value = ''
}

// ─── End screen ───────────────────────────────────────────────────────────────

const endCardRef = ref<HTMLElement | null>(null)
const exporting = ref(false)
const exportError = ref('')

const finalRanking = computed(() =>
  [...session.value.players].sort((a, b) => totalScore(b.id) - totalScore(a.id)),
)

function endGame() {
  session.value.phase = 'ended'
}

function resumeGame() {
  session.value.phase = 'playing'
}

async function playAgain() {
  if (
    session.value.rounds.length &&
    !(await ask('Chơi lại sẽ xóa điểm các ván vừa chơi. Tiếp tục?'))
  )
    return
  session.value.rounds = []
  session.value.phase = 'playing'
  initInputs()
}

async function newGame() {
  if (!(await ask('Tạo phiên mới sẽ xóa điểm và danh sách người chơi. Tiếp tục?'))) return
  session.value = structuredClone(DEFAULT_SESSION)
  setupName.value = ''
  setupConfig.value = { autoSort: false, balanceCheck: false }
  setupPlayers.value = [
    { id: crypto.randomUUID(), name: '', color: PALETTE[0] },
    { id: crypto.randomUUID(), name: '', color: PALETTE[1] },
  ]
}

async function exportImage() {
  if (!endCardRef.value) return
  exportError.value = ''
  exporting.value = true
  try {
    const dataUrl = await toPng(endCardRef.value, {
      cacheBust: true,
      backgroundColor: '#f6efe6',
      pixelRatio: 2,
    })
    const link = document.createElement('a')
    link.download = `${session.value.name || 'bang-diem'}.png`
    link.href = dataUrl
    link.click()
  } catch {
    exportError.value = 'Chưa xuất được ảnh. Dữ liệu vẫn còn trên màn hình, hãy thử lại.'
  } finally {
    exporting.value = false
  }
}

// ─── Grid layout & responsive sizing ─────────────────────────────────────────

const playerCount = computed(() => session.value.players.length)

// tier 0 = 2–3p (largest) → tier 3 = 9–10p (smallest)
const sizeTier = computed(() => {
  const n = playerCount.value
  if (n <= 3) return 0
  if (n <= 5) return 1
  if (n <= 7) return 2
  return 3
})

const nameSizeClass = computed(
  () => ['text-2xl', 'text-xl', 'text-base', 'text-sm'][sizeTier.value],
)
const scoreSizeClass = computed(
  () => ['text-4xl', 'text-3xl', 'text-2xl', 'text-xl'][sizeTier.value],
)
const deltaSizeClass = computed(
  () => ['text-sm', 'text-xs', 'text-xs', 'text-[10px]'][sizeTier.value],
)
const btnSizeClass = computed(() => ['size-10', 'size-9', 'size-8', 'size-7'][sizeTier.value])
const iconSizeClass = computed(() => ['size-5', 'size-4', 'size-3.5', 'size-3'][sizeTier.value])
const inputWidthClass = computed(
  () => ['w-16 text-base', 'w-14 text-sm', 'w-12 text-sm', 'w-10 text-xs'][sizeTier.value],
)

// ─── Helpers ──────────────────────────────────────────────────────────────────

function colorHex(hex: string, alpha = 1) {
  // convert #rrggbb to rgba for bg tints
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgba(${r},${g},${b},${alpha})`
}

function deltaValue(playerId: string): number {
  return deltaFlash.value[playerId] ?? 0
}

const MEDAL = ['🥇', '🥈', '🥉']
</script>

<template>
  <div class="workbench min-h-screen bg-bg-deep text-text-primary font-body">
    <SaveNotice v-if="saveWarning" :message="saveWarning" :retry="retrySave" />
    <!-- ══════════════════════════════════════════════════════════════
         SETUP SCREEN
    ════════════════════════════════════════════════════════════════ -->
    <div v-if="session.phase === 'setup'" class="tool-start">
      <ToolHeading
        icon="score"
        title="Tính điểm"
        description="Thêm người chơi rồi ghi điểm theo từng ván."
      />

      <!-- Session name -->
      <div class="mb-6">
        <label
          for="session-name"
          class="block text-text-dim text-xs mb-1 font-display tracking-wide"
          >Tên phiên (tùy chọn)</label
        >
        <input
          id="session-name"
          v-model="setupName"
          type="text"
          placeholder="VD: Tiến Lên tối thứ 6..."
          class="w-full border border-border-default bg-bg-surface px-3 py-2.5 text-sm text-text-primary placeholder:text-text-dim focus:border-accent-coral focus:outline-none transition"
        />
      </div>

      <!-- Players -->
      <div class="mb-6">
        <div class="flex items-center justify-between mb-3">
          <label class="text-text-dim text-xs font-display tracking-wide"
            >Người chơi ({{ setupPlayers.length }}/10)</label
          >
          <button
            v-if="setupPlayers.length < 10"
            class="flex items-center gap-1 min-h-10 px-3 bg-bg-elevated text-sm font-semibold text-accent-coral"
            @click="addSetupPlayer"
          >
            <Icon icon="lucide:plus" class="size-3.5" />
            Thêm
          </button>
        </div>

        <div class="space-y-2">
          <div
            v-for="(p, index) in setupPlayers"
            :key="p.id"
            class="border border-border-default bg-bg-surface"
            :class="colorPickerOpen === p.id ? 'border-accent-coral' : ''"
          >
            <!-- Main row -->
            <div class="flex items-center gap-2 px-3 py-2">
              <button
                class="size-10 rounded-full border-[6px] border-white shadow-sm shrink-0 transition hover:scale-110 ring-offset-1"
                :class="colorPickerOpen === p.id ? 'ring-2 ring-accent-coral' : ''"
                :aria-label="'Chọn màu người chơi ' + (index + 1)"
                :style="{ backgroundColor: p.color }"
                @click="colorPickerOpen = colorPickerOpen === p.id ? null : p.id"
              />
              <input
                v-model="p.name"
                :id="'setup-name-' + index"
                :enterkeyhint="index + 1 < setupPlayers.length ? 'next' : 'done'"
                autocomplete="off"
                @keydown.enter.prevent="nextName($event, index, setupPlayers.length)"
                :aria-label="'Người chơi ' + (index + 1)"
                type="text"
                :placeholder="`Người chơi ${index + 1}`"
                class="min-w-0 flex-1 bg-transparent text-sm text-text-primary placeholder:text-text-dim focus:outline-none"
              />
              <button
                v-if="setupPlayers.length > 2"
                class="grid place-items-center size-10 text-text-dim hover:text-accent-coral transition shrink-0"
                :aria-label="'Xóa người chơi ' + (index + 1)"
                @click="removeSetupPlayer(p.id)"
              >
                <Icon icon="lucide:x" class="size-4" />
              </button>
            </div>
            <!-- Inline color palette -->
            <div
              v-if="colorPickerOpen === p.id"
              class="flex flex-wrap gap-2 px-3 py-2.5 border-t border-border-default bg-bg-elevated"
            >
              <button
                v-for="hex in PALETTE"
                :aria-label="`Màu ${hex}`"
                :key="hex"
                class="size-7 rounded-full border-2 transition hover:scale-110 focus:outline-none"
                :class="
                  setupPlayers.some((sp) => sp.id !== p.id && sp.color === hex)
                    ? 'opacity-25 cursor-not-allowed'
                    : 'cursor-pointer hover:scale-125'
                "
                :style="{
                  backgroundColor: hex,
                  borderColor: p.color === hex ? '#2f241f' : 'white',
                }"
                :disabled="setupPlayers.some((sp) => sp.id !== p.id && sp.color === hex)"
                @click="selectSetupColor(p.id, hex)"
              />
            </div>
          </div>
        </div>
      </div>

      <!-- Config -->
      <div class="mb-8 border border-border-default bg-bg-surface p-4">
        <p class="text-text-dim text-xs font-display tracking-wide mb-3">Cài đặt</p>
        <ToolSwitch v-model="setupConfig.autoSort"
          >Tự động sắp xếp theo hạng<small>Người dẫn đầu luôn ở trên cùng.</small></ToolSwitch
        >
        <ToolSwitch v-model="setupConfig.balanceCheck"
          >Tự điền điểm cân bằng<small
            >Tự tính điểm người cuối để tổng bằng 0. Bạn vẫn có thể sửa.</small
          ></ToolSwitch
        >
      </div>

      <div class="start-bar">
        <button
          class="w-full border border-accent-coral bg-accent-coral py-3.5 font-display font-semibold text-bg-surface transition hover:brightness-95 disabled:opacity-40 disabled:cursor-not-allowed"
          :disabled="!canStart"
          @click="startGame"
        >
          Bắt đầu chơi
        </button>
      </div>
    </div>

    <!-- ══════════════════════════════════════════════════════════════
         PLAY SCREEN
    ════════════════════════════════════════════════════════════════ -->
    <div
      v-else-if="session.phase === 'playing'"
      class="score-session flex flex-col h-dvh max-w-3xl mx-auto"
    >
      <!-- Header -->
      <header
        class="flex items-center justify-between px-4 py-3 border-b border-border-default bg-bg-surface shrink-0"
      >
        <div class="flex items-center gap-2 min-w-0">
          <SiteBrand arcade icon-only />
          <div class="min-w-0">
            <h1 class="font-display font-bold text-text-primary leading-tight truncate">
              {{ session.name }}
            </h1>
            <p class="text-text-dim text-xs">Ván {{ session.rounds.length + 1 }}</p>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <button
            class="size-8 flex items-center justify-center text-text-dim hover:text-accent-sky transition border border-border-default bg-bg-surface"
            title="Lịch sử ván"
            @click="showHistory = true"
          >
            <Icon icon="lucide:clock" class="size-4" />
          </button>
          <button
            class="size-8 flex items-center justify-center text-text-dim hover:text-accent-amber transition border border-border-default bg-bg-surface"
            title="Quản lý người chơi"
            @click="openAddPlayer"
          >
            <Icon icon="lucide:users" class="size-4" />
          </button>
          <button
            class="size-8 flex items-center justify-center text-text-dim hover:text-text-primary transition border border-border-default bg-bg-surface"
            title="Cài đặt"
            @click="showConfigSheet = true"
          >
            <Icon icon="lucide:settings" class="size-4" />
          </button>
        </div>
      </header>

      <div class="score-head">
        <span>Người chơi</span><span>Tổng điểm</span><span>Điểm ván này</span>
      </div>
      <div class="flex-1 overflow-y-auto flex flex-col">
        <div
          v-for="p in displayPlayers"
          :key="p.id"
          class="player-row flex flex-col border-b border-border-default"
          :class="{ 'active-row': activeRow === p.id }"
          @touchstart.passive="
            swipeStart = $event.touches.length === 1 ? $event.touches[0] : undefined
          "
          @touchend.passive="swipeScore(p.id, $event)"
          @touchcancel="swipeStart = undefined"
          :style="{
            borderLeftColor: p.color,
            borderLeftWidth: '4px',
            backgroundColor: colorHex(p.color, 0.05),
          }"
        >
          <!-- Hàng trên: tên | điểm | [-/input/+] -->
          <div class="score-line" :class="{ wide: p.scoreText.length > 8 }">
            <!-- Trái: tên -->
            <button
              class="min-w-0 flex flex-col justify-center px-3 py-1 text-left"
              :aria-expanded="activeRow === p.id"
              :aria-label="'Nhập nhanh cho ' + p.name"
              @click="activate(p.id)"
            >
              <span
                class="font-display font-bold leading-tight truncate"
                :class="nameSizeClass"
                :style="{ color: 'color-mix(in srgb, ' + p.color + ' 54%, #211932)' }"
              >
                {{ p.name }}
              </span>
              <span v-if="p.id === balancePlayerId" class="mt-1 text-xs text-accent-sky">
                Đã tự điền · có thể sửa
              </span>
            </button>

            <!-- Giữa: điểm + delta -->
            <div
              @click="activate(p.id)"
              class="score-cell flex flex-col items-center justify-center px-1"
              :class="scoreSizeClass"
            >
              <span
                class="score-total font-display font-black tabular-nums leading-none"
                :style="{
                  '--digits': p.scoreText.length,
                  color: 'color-mix(in srgb, ' + p.color + ' 54%, #211932)',
                }"
              >
                {{ p.scoreText }}
              </span>
              <Transition name="delta">
                <span
                  v-if="deltaValue(p.id) !== 0"
                  class="font-display font-semibold px-1 rounded mt-0.5"
                  :class="[
                    deltaSizeClass,
                    deltaValue(p.id) > 0
                      ? 'text-green-600 bg-green-100'
                      : 'text-red-600 bg-red-100',
                  ]"
                >
                  {{ deltaValue(p.id) > 0 ? '+' : '' }}{{ deltaValue(p.id) }}
                </span>
              </Transition>
            </div>

            <!-- Phải: [-] input [+] -->
            <div class="flex items-center gap-1 shrink-0 px-3">
              <button
                class="border border-border-default bg-bg-surface flex items-center justify-center text-text-secondary hover:border-accent-coral hover:text-accent-coral transition active:scale-95 select-none"
                :class="btnSizeClass"
                :aria-label="'Giảm điểm của ' + p.name"
                @click="changeInput(p.id, -1)"
              >
                <Icon icon="lucide:minus" :class="iconSizeClass" />
              </button>
              <input
                type="text"
                inputmode="numeric"
                enterkeyhint="done"
                @keydown.enter.prevent="($event.target as HTMLInputElement).blur()"
                pattern="-?[0-9]*"
                autocomplete="off"
                autocorrect="off"
                :value="currentInputTexts[p.id] ?? '0'"
                :aria-label="`Điểm ván của ${p.name}`"
                class="border border-border-default bg-bg-elevated text-center font-display font-semibold text-text-primary focus:border-accent-coral focus:outline-none py-1 transition"
                :class="inputWidthClass"
                @input="(e) => setInput(p.id, (e.target as HTMLInputElement).value)"
                @focus="
                  (e) => {
                    activeRow = p.id
                    ;(e.target as HTMLInputElement).select()
                  }
                "
                @blur="commitInput(p.id)"
              />
              <button
                class="border border-border-default bg-bg-surface flex items-center justify-center text-text-secondary hover:border-accent-sky hover:text-accent-sky transition active:scale-95 select-none"
                :class="btnSizeClass"
                :aria-label="'Tăng điểm của ' + p.name"
                @click="changeInput(p.id, 1)"
              >
                <Icon icon="lucide:plus" :class="iconSizeClass" />
              </button>
            </div>
          </div>

          <!-- Hàng dưới: quick buttons full-width -->
          <div v-show="activeRow === p.id" class="grid grid-cols-7 gap-1.5 px-3 pb-2.5 pt-0.5">
            <template v-for="delta in [-10, -5, -3, 0, 3, 5, 10]" :key="delta">
              <button
                v-if="delta === 0"
                type="button"
                class="sign-toggle"
                :aria-label="'Đổi dấu điểm của ' + p.name"
                :aria-pressed="currentInputTexts[p.id]?.startsWith('-') ?? false"
                @pointerdown.prevent
                @click="toggleSign(p.id, $event)"
              >
                ±
              </button>
              <button
                v-else
                class="py-1.5 font-display font-bold text-xs tracking-wide border bg-bg-surface transition active:scale-95 select-none"
                :class="
                  delta < 0
                    ? 'border-border-default text-accent-coral hover:border-accent-coral hover:bg-accent-coral/5'
                    : 'border-border-default text-accent-sky hover:border-accent-sky hover:bg-accent-sky/5'
                "
                @click="changeInput(p.id, delta)"
              >
                {{ delta > 0 ? '+' : '' }}{{ delta }}
              </button>
            </template>
          </div>
        </div>
      </div>

      <p v-if="!session.rounds.length && !activeRow" class="score-hint">
        Chạm tên để nhập nhanh · Vuốt trái −1, phải +1
      </p>
      <div
        v-if="session.config.balanceCheck"
        class="px-4 py-2 border-t text-xs font-display flex items-center gap-2 shrink-0"
        :class="
          isBalanced
            ? 'border-green-300 bg-green-50 text-green-700'
            : 'border-amber-300 bg-amber-50 text-amber-700'
        "
      >
        <Icon
          :icon="isBalanced ? 'lucide:check-circle' : 'lucide:alert-circle'"
          class="size-4 shrink-0"
        />
        <span v-if="isBalanced">Điểm cân bằng</span>
        <span v-else
          >Chưa cân bằng — tổng hiện tại:
          <strong>{{ roundSum > 0 ? '+' : '' }}{{ roundSum }}</strong> (cần = 0)</span
        >
      </div>

      <!-- Footer actions -->
      <div
        class="round-actions flex items-center gap-2 px-4 py-3 border-t border-border-default bg-bg-surface shrink-0"
      >
        <button
          class="flex items-center gap-1.5 border border-border-default bg-bg-surface px-3 py-2.5 text-sm text-text-secondary hover:border-accent-amber hover:text-accent-amber transition disabled:opacity-40 disabled:cursor-not-allowed"
          :disabled="session.rounds.length === 0"
          @click="undoLastRound"
        >
          <Icon icon="lucide:undo-2" class="size-4" />
          Hoàn tác
        </button>

        <button
          class="flex-1 border py-2.5 font-display font-semibold text-sm transition"
          :class="
            canConfirm
              ? 'border-accent-coral bg-accent-coral text-bg-surface hover:brightness-95'
              : 'border-border-default bg-bg-elevated text-text-dim cursor-not-allowed'
          "
          :disabled="!canConfirm"
          @click="confirmRound"
        >
          Xác nhận ván {{ session.rounds.length + 1 }}
        </button>

        <button
          class="flex items-center gap-1.5 border border-border-default bg-bg-surface px-3 py-2.5 text-sm text-text-secondary hover:border-accent-sky hover:text-accent-sky transition"
          @click="endGame"
        >
          <Icon icon="lucide:flag" class="size-4" />
          Kết thúc
        </button>
      </div>
    </div>

    <!-- ══════════════════════════════════════════════════════════════
         END SCREEN
    ════════════════════════════════════════════════════════════════ -->
    <div v-else-if="session.phase === 'ended'" class="max-w-lg mx-auto px-4 py-10">
      <button
        type="button"
        class="mb-5 inline-flex min-h-11 items-center gap-2 border border-border-default bg-bg-surface px-4 py-2 text-sm text-text-secondary transition hover:border-accent-coral hover:text-accent-coral"
        @click="resumeGame"
      >
        <Icon icon="lucide:arrow-left" class="size-4" />
        Quay lại chơi
      </button>
      <SiteBrand arcade grid-icon icon-only class="float-right" /><!-- Exportable card -->
      <div ref="endCardRef" class="podium bg-bg-surface border border-border-default p-6 mb-6">
        <div class="flex items-center justify-between mb-6">
          <div>
            <h2 class="font-display text-2xl font-bold text-text-primary">{{ session.name }}</h2>
            <p class="text-text-dim text-xs">{{ session.rounds.length }} ván · HACHITU</p>
          </div>
          <Icon icon="lucide:trophy" class="size-8 text-accent-amber" />
        </div>

        <!-- Podium top 3 -->
        <div class="flex items-end justify-center gap-3 mb-6" v-if="finalRanking.length >= 2">
          <!-- 2nd -->
          <div class="flex flex-col items-center gap-1" v-if="finalRanking[1]">
            <div
              class="w-12 h-12 rounded-full flex items-center justify-center font-display font-bold text-lg text-white"
              :style="{ backgroundColor: finalRanking[1].color }"
            >
              {{ finalRanking[1].name.charAt(0).toUpperCase() }}
            </div>
            <span
              class="font-display text-xs font-semibold truncate max-w-16 text-center"
              :style="{ color: finalRanking[1].color }"
              >{{ finalRanking[1].name }}</span
            >
            <span class="font-display font-bold text-sm text-text-primary">{{
              totalScore(finalRanking[1].id).toLocaleString('vi-VN')
            }}</span>
            <div
              class="w-14 h-12 flex items-center justify-center text-2xl border-t-4"
              :style="{ borderColor: finalRanking[1].color }"
            >
              🥈
            </div>
          </div>
          <!-- 1st -->
          <div class="flex flex-col items-center gap-1" v-if="finalRanking[0]">
            <div
              class="w-14 h-14 rounded-full flex items-center justify-center font-display font-bold text-xl text-white"
              :style="{ backgroundColor: finalRanking[0].color }"
            >
              {{ finalRanking[0].name.charAt(0).toUpperCase() }}
            </div>
            <span
              class="font-display text-xs font-semibold truncate max-w-20 text-center"
              :style="{ color: finalRanking[0].color }"
              >{{ finalRanking[0].name }}</span
            >
            <span class="font-display font-bold text-base text-text-primary">{{
              totalScore(finalRanking[0].id).toLocaleString('vi-VN')
            }}</span>
            <div
              class="w-16 h-16 flex items-center justify-center text-3xl border-t-4"
              :style="{ borderColor: finalRanking[0].color }"
            >
              🥇
            </div>
          </div>
          <!-- 3rd -->
          <div class="flex flex-col items-center gap-1" v-if="finalRanking[2]">
            <div
              class="w-12 h-12 rounded-full flex items-center justify-center font-display font-bold text-lg text-white"
              :style="{ backgroundColor: finalRanking[2].color }"
            >
              {{ finalRanking[2].name.charAt(0).toUpperCase() }}
            </div>
            <span
              class="font-display text-xs font-semibold truncate max-w-16 text-center"
              :style="{ color: finalRanking[2].color }"
              >{{ finalRanking[2].name }}</span
            >
            <span class="font-display font-bold text-sm text-text-primary">{{
              totalScore(finalRanking[2].id).toLocaleString('vi-VN')
            }}</span>
            <div
              class="w-14 h-10 flex items-center justify-center text-2xl border-t-4"
              :style="{ borderColor: finalRanking[2].color }"
            >
              🥉
            </div>
          </div>
        </div>

        <!-- Full ranking table -->
        <div class="border border-border-default">
          <div
            v-for="(p, i) in finalRanking"
            :key="p.id"
            class="flex items-center gap-3 px-3 py-2.5 border-b border-border-default last:border-b-0"
            :style="{ borderLeftColor: p.color, borderLeftWidth: '3px' }"
          >
            <span
              class="font-display text-sm w-6 text-center shrink-0"
              :style="{ color: 'color-mix(in srgb, ' + p.color + ' 54%, #211932)' }"
            >
              {{ i < 3 ? MEDAL[i] : i + 1 }}
            </span>
            <span
              class="flex-1 font-display font-semibold text-sm truncate"
              :style="{ color: 'color-mix(in srgb, ' + p.color + ' 54%, #211932)' }"
              >{{ p.name }}</span
            >
            <span
              class="font-display font-bold text-base"
              :style="{ color: 'color-mix(in srgb, ' + p.color + ' 54%, #211932)' }"
            >
              {{ totalScore(p.id).toLocaleString('vi-VN') }}
            </span>
          </div>
        </div>
      </div>

      <!-- Actions -->
      <div class="flex flex-col gap-3">
        <button
          class="w-full flex items-center justify-center gap-2 border border-accent-coral bg-accent-coral py-3 font-display font-semibold text-bg-surface transition hover:brightness-95 disabled:opacity-50"
          :disabled="exporting"
          @click="exportImage"
        >
          <Icon
            :icon="exporting ? 'lucide:loader-circle' : 'lucide:image'"
            class="size-4"
            :class="exporting ? 'animate-spin' : ''"
          />
          {{ exporting ? 'Đang xuất...' : 'Xuất ảnh bảng điểm' }}
        </button>
        <p v-if="exportError" role="alert" class="text-sm text-red-800">{{ exportError }}</p>
        <div class="flex gap-3">
          <button
            class="flex-1 border border-border-default bg-bg-surface py-3 font-display font-semibold text-sm text-text-secondary transition hover:border-accent-sky hover:text-accent-sky"
            @click="playAgain"
          >
            Chơi lại
          </button>
          <button
            class="flex-1 border border-border-default bg-bg-surface py-3 font-display font-semibold text-sm text-text-secondary transition hover:border-accent-coral hover:text-accent-coral"
            @click="newGame"
          >
            Phiên mới
          </button>
        </div>
        <button
          class="w-full flex items-center justify-center gap-2 text-sm text-text-dim hover:text-accent-sky transition py-1"
          @click="showHistory = true"
        >
          <Icon icon="lucide:clock" class="size-3.5" />
          Xem lịch sử các ván
        </button>
      </div>
    </div>

    <!-- ══════════════════════════════════════════════════════════════
         HISTORY DRAWER
    ════════════════════════════════════════════════════════════════ -->
    <Teleport to="body">
      <ToolSheet v-if="showHistory" label="Lịch sử ván" @close="showHistory = false">
        <div
          class="bg-bg-deep border-t border-border-default max-h-[85vh] flex flex-col max-w-lg mx-auto w-full"
        >
          <div
            class="flex items-center justify-between px-4 py-3 border-b border-border-default shrink-0"
          >
            <h2 class="font-display font-bold text-text-primary">Lịch sử ván</h2>
            <button
              class="text-text-dim hover:text-text-primary transition"
              aria-label="Đóng"
              @click="showHistory = false"
            >
              <span aria-hidden="true">×</span>
            </button>
          </div>
          <div class="overflow-auto flex-1">
            <form
              v-if="editingRound !== undefined"
              class="correction"
              @submit.prevent="updateRound"
            >
              <h3>Sửa ván {{ editingRound + 1 }}</h3>
              <label v-for="p in session.players" :key="p.id"
                ><span>{{ p.name }}</span>
                <button
                  type="button"
                  :aria-label="'Đổi dấu của ' + p.name"
                  @click="correction[p.id] = String(-Number(correction[p.id] || 0))"
                >
                  ±
                </button>
                <input
                  v-model="correction[p.id]"
                  inputmode="numeric"
                  :aria-label="'Điểm cũ của ' + p.name"
                  maxlength="12"
              /></label>
              <p v-if="!validEdit" role="alert">
                {{
                  session.config.balanceCheck
                    ? 'Cần nhập số nguyên và cân bằng tổng về 0.'
                    : 'Hãy nhập điểm bằng số nguyên.'
                }}
              </p>
              <div>
                <button type="button" @click="editingRound = undefined">Hủy</button
                ><button :disabled="!validEdit">Lưu điểm</button>
              </div>
            </form>
            <div
              v-else-if="session.rounds.length === 0"
              class="py-12 text-center text-text-dim text-sm"
            >
              Chưa có ván nào được ghi nhận
            </div>
            <table v-else class="w-full text-sm border-collapse">
              <thead>
                <tr class="border-b border-border-default bg-bg-surface sticky top-0">
                  <th class="px-3 py-2 text-left text-text-dim font-display text-xs w-14">VÁN</th>
                  <th
                    v-for="p in session.players"
                    :key="p.id"
                    class="px-3 py-2 text-right font-display text-xs font-semibold"
                    :style="{ color: 'color-mix(in srgb, ' + p.color + ' 54%, #211932)' }"
                  >
                    {{ p.name }}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="(round, i) in session.rounds"
                  :key="i"
                  class="border-b border-border-default hover:bg-bg-elevated transition"
                >
                  <td class="px-2 py-1 sticky left-0 bg-white">
                    <button
                      class="edit-round"
                      :aria-label="'Sửa ván ' + (i + 1)"
                      @click="editRound(i)"
                    >
                      {{ i + 1 }} ✎
                    </button>
                  </td>
                  <td
                    v-for="p in session.players"
                    :key="p.id"
                    class="px-3 py-2.5 text-right font-display font-semibold text-sm"
                    :class="
                      (round[p.id] ?? 0) > 0
                        ? 'text-green-600'
                        : (round[p.id] ?? 0) < 0
                          ? 'text-red-600'
                          : 'text-text-dim'
                    "
                  >
                    {{ (round[p.id] ?? 0) > 0 ? '+' : '' }}{{ round[p.id] ?? 0 }}
                  </td>
                </tr>
              </tbody>
              <tfoot>
                <tr class="border-t-2 border-border-default bg-bg-surface sticky bottom-0">
                  <td class="px-3 py-2.5 text-text-dim font-display text-xs font-semibold">TỔNG</td>
                  <td
                    v-for="p in session.players"
                    :key="p.id"
                    class="px-3 py-2.5 text-right font-display font-bold text-base"
                    :style="{ color: 'color-mix(in srgb, ' + p.color + ' 54%, #211932)' }"
                  >
                    {{ totalScore(p.id).toLocaleString('vi-VN') }}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </ToolSheet>
    </Teleport>

    <!-- ══════════════════════════════════════════════════════════════
         CONFIG SHEET (during game)
    ════════════════════════════════════════════════════════════════ -->
    <Teleport to="body">
      <ToolSheet v-if="showConfigSheet" label="Cài đặt" @close="showConfigSheet = false">
        <div class="bg-bg-deep border-t border-border-default max-w-lg mx-auto w-full">
          <div class="flex items-center justify-between px-4 py-3 border-b border-border-default">
            <h2 class="flex items-center gap-2 font-bold">
              <Icon icon="lucide:settings" class="text-accent-coral size-5" /> Cài đặt
            </h2>
            <button
              class="text-text-dim hover:text-text-primary transition"
              aria-label="Đóng"
              @click="showConfigSheet = false"
            >
              <span aria-hidden="true">×</span>
            </button>
          </div>
          <div class="px-4 py-3 score-settings">
            <ToolSwitch v-model="session.config.autoSort"
              >Tự động sắp xếp theo hạng<small>Người dẫn đầu luôn ở trên cùng.</small></ToolSwitch
            >
            <ToolSwitch v-model="session.config.balanceCheck"
              >Tự điền điểm cân bằng<small
                >Tự tính điểm người cuối để tổng bằng 0. Bạn vẫn có thể sửa.</small
              ></ToolSwitch
            >
            <div class="py-3">
              <button
                class="w-full min-h-12 text-sm font-semibold text-rose-800 bg-rose-50 hover:bg-rose-100"
                @click="closeConfigAndEndGame"
              >
                Kết thúc phiên chơi
              </button>
            </div>
          </div>
        </div>
      </ToolSheet>
    </Teleport>

    <!-- ══════════════════════════════════════════════════════════════
         MANAGE PLAYERS SHEET (during game)
    ════════════════════════════════════════════════════════════════ -->
    <Teleport to="body">
      <ToolSheet
        v-if="showManagePlayers"
        label="Quản lý người chơi"
        @close="showManagePlayers = false"
      >
        <div
          class="bg-bg-deep border-t border-border-default max-h-[80vh] flex flex-col max-w-lg mx-auto w-full"
        >
          <div
            class="flex items-center justify-between px-4 py-3 border-b border-border-default shrink-0"
          >
            <h2 class="font-display font-bold text-text-primary">Quản lý người chơi</h2>
            <button
              class="text-text-dim hover:text-text-primary transition"
              aria-label="Đóng"
              @click="showManagePlayers = false"
            >
              <span aria-hidden="true">×</span>
            </button>
          </div>
          <div class="overflow-y-auto flex-1 px-4 py-3 space-y-2">
            <div
              v-for="p in session.players"
              :key="p.id"
              class="border border-border-default bg-bg-surface"
              :class="colorPickerOpen === p.id ? 'border-accent-coral' : ''"
            >
              <!-- Main row -->
              <div class="flex items-center gap-2 px-3 py-2">
                <button
                  class="size-7 rounded-full border-2 border-white shadow-sm shrink-0 transition hover:scale-110 ring-offset-1"
                  :class="colorPickerOpen === p.id ? 'ring-2 ring-accent-coral' : ''"
                  :style="{ backgroundColor: p.color }"
                  @click="colorPickerOpen = colorPickerOpen === p.id ? null : p.id"
                />

                <!-- Name (editable) -->
                <div v-if="editingPlayerId === p.id" class="flex-1 flex items-center gap-1">
                  <input
                    v-model="editingPlayerName"
                    type="text"
                    class="flex-1 bg-bg-elevated border border-accent-coral px-2 py-1 text-sm text-text-primary focus:outline-none"
                    @keyup.enter="saveEditPlayer"
                    @keyup.escape="editingPlayerId = null"
                  />
                  <button
                    class="text-accent-coral hover:text-text-primary transition shrink-0"
                    @click="saveEditPlayer"
                  >
                    <Icon icon="lucide:check" class="size-4" />
                  </button>
                </div>
                <span
                  v-else
                  class="flex-1 font-display font-semibold text-sm cursor-pointer hover:underline"
                  :style="{ color: 'color-mix(in srgb, ' + p.color + ' 54%, #211932)' }"
                  @click="openEditPlayer(p)"
                >
                  {{ p.name }}
                </span>

                <span class="text-text-dim text-xs font-display w-10 text-right shrink-0">
                  {{ totalScore(p.id) }}
                </span>

                <button
                  v-if="session.players.length > 2"
                  class="text-text-dim hover:text-accent-coral transition shrink-0"
                  @click="removePlayer(p.id)"
                >
                  <Icon icon="lucide:user-minus" class="size-4" />
                </button>
              </div>
              <!-- Inline color palette -->
              <div
                v-if="colorPickerOpen === p.id"
                class="flex flex-wrap gap-2 px-3 py-2.5 border-t border-border-default bg-bg-elevated"
              >
                <button
                  v-for="hex in PALETTE"
                  :key="hex"
                  :aria-pressed="p.color === hex"
                  class="size-9 rounded-full border-2 transition"
                  :class="
                    session.players.some((sp) => sp.id !== p.id && sp.color === hex)
                      ? 'opacity-25 cursor-not-allowed'
                      : 'cursor-pointer hover:scale-125'
                  "
                  :style="{
                    backgroundColor: hex,
                    borderColor: p.color === hex ? '#2f241f' : 'white',
                  }"
                  :disabled="session.players.some((sp) => sp.id !== p.id && sp.color === hex)"
                  @click="setPlayerColor(p.id, hex)"
                />
              </div>
            </div>
          </div>

          <!-- Add new player -->
          <div
            v-if="session.players.length < 10"
            class="px-4 py-3 border-t border-border-default shrink-0"
          >
            <p class="text-text-dim text-xs font-display tracking-wide mb-2">THÊM NGƯỜI CHƠI MỚI</p>
            <!-- Color picker for new player -->
            <div class="mb-2">
              <div class="flex items-center gap-2 mb-1.5">
                <button
                  class="size-7 rounded-full border-2 border-white shadow-sm shrink-0 transition hover:scale-110 ring-offset-1"
                  :class="colorPickerOpen === 'new' ? 'ring-2 ring-accent-coral' : ''"
                  aria-label="Chọn màu người chơi mới"
                  :style="{ backgroundColor: newPlayerColor }"
                  @click="colorPickerOpen = colorPickerOpen === 'new' ? null : 'new'"
                />
                <span class="text-text-dim text-xs">Chọn màu</span>
              </div>
              <div
                v-if="colorPickerOpen === 'new'"
                class="flex flex-wrap gap-2 p-2.5 border border-border-default bg-bg-elevated mb-2"
              >
                <button
                  v-for="hex in PALETTE"
                  :key="hex"
                  class="size-7 rounded-full border-2 transition focus:outline-none"
                  :class="
                    session.players.some((sp) => sp.color === hex)
                      ? 'opacity-25 cursor-not-allowed'
                      : 'cursor-pointer hover:scale-125'
                  "
                  :style="{
                    backgroundColor: hex,
                    borderColor: newPlayerColor === hex ? '#2f241f' : 'white',
                  }"
                  :disabled="session.players.some((sp) => sp.color === hex)"
                  @click="selectNewPlayerColor(hex)"
                />
              </div>
            </div>
            <div class="flex items-center gap-2">
              <input
                v-model="newPlayerName"
                type="text"
                placeholder="Tên người chơi mới..."
                class="flex-1 border border-border-default bg-bg-surface px-3 py-2 text-sm text-text-primary placeholder:text-text-dim focus:border-accent-coral focus:outline-none transition"
                @keyup.enter="addPlayerDuringGame"
              />
              <button
                class="border border-accent-coral bg-accent-coral px-3 py-2 text-sm font-display font-semibold text-bg-surface transition hover:brightness-95 disabled:opacity-40"
                aria-label="Thêm người chơi mới"
                :disabled="!newPlayerName.trim()"
                @click="addPlayerDuringGame"
              >
                <Icon icon="lucide:user-plus" class="size-4" />
              </button>
            </div>
          </div>
        </div>
      </ToolSheet>
    </Teleport>
  </div>
</template>

<style scoped>
.start-bar {
  position: sticky;
  bottom: 0;
  background: white;
  padding: 10px 0 max(10px, env(safe-area-inset-bottom));
  z-index: 1;
}
.start-bar button:disabled {
  opacity: 1;
  background: #e6ddf6;
  color: #766790;
  border-color: #e6ddf6;
}
.score-head {
  display: grid;
  grid-template-columns: 1fr 1fr minmax(145px, 25%);
  text-align: center;
  font-size: 12px;
  font-weight: 600;
  color: #625678;
  background: #f7f4fe;
  padding: 8px 0;
}
.score-head span:first-child {
  text-align: left;
  padding-left: 14px;
}
.score-session .player-row {
  flex: 1 0 auto;
  max-height: 130px;
  touch-action: pan-y pinch-zoom;
}
.score-session .score-line {
  min-height: 58px;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(145px, 25%);
}
.score-session .score-line > div:last-child {
  justify-content: center;
  padding: 0 4px;
}
.score-session .score-line button span {
  max-width: 100%;
}
.score-session .score-line input {
  width: clamp(50px, 8vw, 88px);
  max-width: calc(100% - 80px);
  background: white;
}
.score-session .active-row {
  box-shadow: inset 0 0 0 2px #7048b84f;
  max-height: 184px;
}
.score-cell {
  cursor: pointer;
}
.score-hint {
  text-align: center;
  color: #665778;
  font-size: 12px;
  padding: 9px;
}
.podium {
  background: linear-gradient(white, #f8f4ff 230px, white);
  border-radius: 22px;
}
.podium > div:nth-child(2) > div > div:last-child {
  background: linear-gradient(#eadfff, #f6f2ff);
  border-radius: 9px 9px 0 0;
}
.podium > div:nth-child(2) > div:nth-child(2) > div:last-child {
  background: linear-gradient(#ffe69f, #fff5de);
}
.correction {
  padding: 12px 18px 18px;
}
.correction h3 {
  font-weight: 700;
}
.correction label,
.correction div {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
}
.correction span {
  flex: 1;
  overflow-wrap: anywhere;
}
.correction input,
.correction button,
.edit-round {
  min-height: 42px;
  min-width: 44px;
  background: #f0ebff;
  color: #6035a7;
  text-align: center;
  font-weight: 600;
  border-radius: 9px;
}
.correction input {
  width: 90px;
  border: 1px solid #cdbfea;
  background: white;
}
.correction div button {
  flex: 1;
}
.correction div button:last-child {
  background: #6341ac;
  color: white;
}
.correction button:disabled {
  opacity: 0.45;
}
.correction p {
  font-size: 14px;
  color: #a33;
}
@media (max-width: 520px) {
  .score-session .score-line.wide {
    grid-template-columns: minmax(0, 1fr) auto;
  }
}
.delta-enter-active,
.delta-leave-active {
  transition: all 0.3s ease;
}
.delta-enter-from {
  opacity: 0;
  transform: translateY(-6px) scale(0.8);
}
.delta-leave-to {
  opacity: 0;
  transform: translateY(6px) scale(0.8);
}

.score-session {
  background: white;
  border-inline: 1px solid var(--color-border-default);
}
.round-actions {
  padding-bottom: max(12px, env(safe-area-inset-bottom));
}
.round-actions button {
  min-height: 44px;
}
@media (max-width: 480px) {
  .round-actions {
    display: grid;
    grid-template-columns: 1fr 1fr;
    padding-inline: 10px;
  }
  .round-actions button {
    justify-content: center;
  }
  .round-actions button:nth-child(2) {
    grid-row: 1;
    grid-column: 1/-1;
  }
  .score-session header {
    padding-inline: 8px;
  }
  .score-session header :is(button, a) {
    width: 44px;
    height: 44px;
  }
}
input[type='number']::-webkit-inner-spin-button,
input[type='number']::-webkit-outer-spin-button {
  -webkit-appearance: none;
  margin: 0;
}
input[type='number'] {
  appearance: textfield;
}
.score-session header {
  gap: 6px;
  padding-block: 8px;
}
.score-session header > div:last-child {
  gap: 4px;
  flex: none;
}
.score-session header button {
  width: 44px;
  height: 44px;
  border: 0;
  background: var(--color-bg-deep);
  color: var(--color-accent-coral);
}
.score-session header button svg {
  width: 20px;
  height: 20px;
}
.score-session header button:hover {
  background: var(--color-bg-elevated);
}
.score-settings .setting,
.tool-start .setting {
  padding-block: 13px;
}
.setting + .setting {
  border-top: 1px solid var(--color-border-default);
}
.player-row {
  flex: 1 0 auto;
}
.score-line {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
  flex: 1 0 auto;
  min-height: 58px;
}
.score-cell {
  container-type: inline-size;
  min-width: 0;
  white-space: nowrap;
}
.score-total {
  /* Reserve space for the sign and grouping dots in the formatted total. */
  font-size: min(1em, calc(135cqi / var(--digits)));
}
.player-row button,
.player-row input {
  min-height: 40px;
}
.player-row button {
  min-width: 36px;
}
.player-row .grid button {
  font-size: 14px;
  letter-spacing: 0;
}
.player-row input {
  font-size: 16px;
}
.player-row .grid .sign-toggle {
  background: var(--color-bg-elevated);
  color: var(--color-accent-coral);
  font-size: 20px;
  font-weight: 700;
  touch-action: manipulation;
}
.player-row .grid .sign-toggle[aria-pressed='true'] {
  background: var(--color-accent-coral);
  color: white;
}
.player-row .grid button:nth-child(n + 5) {
  background: #effbfa;
  border-color: #b6dfdb;
}
@media (max-width: 520px) {
  .score-line.wide {
    grid-template-columns: minmax(0, 1fr) auto;
    padding-block: 4px;
  }
  .score-line.wide .score-cell {
    grid-row: 2;
    align-items: flex-start;
    padding-left: 12px;
  }
  .score-line.wide > div:last-child {
    grid-column: 2;
    grid-row: 1/3;
  }
}
@media (max-width: 400px) {
  .player-row > div:first-child > div {
    padding-inline: 5px;
  }
  .player-row .grid {
    padding-inline: 7px;
    gap: 4px;
  }
  .player-row input {
    max-width: 46px;
  }
}
@media (max-height: 660px) and (max-width: 480px) {
  .score-line {
    min-height: 52px;
  }
  .round-actions {
    display: flex;
    padding: 5px;
    gap: 4px;
  }
  .round-actions button {
    padding: 4px;
    font-size: 13px;
  }
  .round-actions svg {
    display: none;
  }
}
</style>
