<script setup lang="ts">
import { ask } from '@/composables/usePrompt'
import { preparePhoto } from './photos'
import { wholeDong } from './settlement'
import { handleVNDInput, parseVNDInput } from '@/utils/moneyInput'
import { focusName, nextName } from '@/utils/nameInput'
import SiteBrand from '@/components/SiteBrand.vue'
import ToolSwitch from '@/components/ToolSwitch.vue'
import ToolSheet from '@/components/ToolSheet.vue'
import ToolHeading from '@/components/ToolHeading.vue'
import { ref, computed, watch } from 'vue'
import { Icon } from '@iconify/vue'
import { useSavedData } from '@/composables/useSavedData'
import SaveNotice from '@/components/SaveNotice.vue'
import { toPng } from 'html-to-image'

// ─── Types ────────────────────────────────────────────────────────────────────

interface Member {
  id: string
  name: string
  color: string
  /** base64 data URL (photo) or single emoji character */
  avatar?: string
}

interface Expense {
  id: string
  title: string
  amount: number
  paidBy: string
  splitAmong: string[]
  createdAt: number
}

interface Loan {
  id: string
  lender: string
  borrower: string
  amount: number
  note: string
}

interface Book extends BillSession {
  history?: (BillSession & { savedAt: number })[]
}
interface BillSession {
  payments?: Transfer[]
  name: string
  members: Member[]
  fundAmount: number
  fundContributors: string[]
  expenses: Expense[]
  loans: Loan[]
  phase: 'setup' | 'active'
  qrDataUrl: string
}

// ─── Constants ────────────────────────────────────────────────────────────────

const PALETTE = [
  '#d9654f',
  '#c88b18',
  '#3f7ea6',
  '#0f766e',
  '#7c3aed',
  '#e11d48',
  '#65a30d',
  '#ea580c',
  '#0891b2',
  '#4338ca',
]

const DEFAULT_MEMBER_COLORS = [PALETTE[0] ?? '#d9654f', PALETTE[1] ?? '#c88b18'] as const

const AVATAR_EMOJIS = [
  '😀',
  '😎',
  '🤩',
  '🥳',
  '😍',
  '🤓',
  '🧑',
  '👦',
  '👧',
  '🧔',
  '💁',
  '🙋',
  '🤷',
  '💪',
  '🦸',
  '🦊',
  '🐯',
  '🐻',
  '🐼',
  '🦁',
  '🐸',
  '🐧',
  '🦋',
  '🌟',
  '⚡',
  '🎉',
  '🎮',
  '🎨',
  '🏆',
  '🍀',
  '🌈',
  '🔥',
  '🌙',
  '👑',
  '🎸',
  '🚀',
  '🦄',
  '🌸',
  '🍣',
  '🧋',
]

const DEFAULT_SESSION: BillSession = {
  name: '',
  members: [],
  fundAmount: 0,
  fundContributors: [],
  expenses: [],
  loans: [],
  phase: 'setup',
  qrDataUrl: '',
}

// ─── VND number formatting ────────────────────────────────────────────────────

/** Format raw number → "1.000.000" (vi-VN dot thousands) */
function formatVND(n: number): string {
  if (!n) return ''
  return n.toLocaleString('vi-VN')
}

// ─── Persistence ──────────────────────────────────────────────────────────────

const {
  data: session,
  saveWarning,
  retrySave,
} = useSavedData<Book>('hachitu-bill-splitter', structuredClone(DEFAULT_SESSION), (bill) => ({
  ...bill,
  history: bill.history?.map((b) => ({
    ...b,
    qrDataUrl: '',
    members: b.members.map((m) => (isPhoto(m.avatar) ? { ...m, avatar: undefined } : m)),
  })),
  qrDataUrl: '',
  members: bill.members.map((m) => (isPhoto(m.avatar) ? { ...m, avatar: undefined } : m)),
}))

// ─── Setup ────────────────────────────────────────────────────────────────────

const setupName = ref(session.value.phase === 'setup' ? session.value.name : '')
const setupFundEnabled = ref(session.value.fundAmount > 0)
const setupFundDisplay = ref(
  session.value.fundAmount > 0 ? formatVND(session.value.fundAmount) : '',
)
const colorPickerOpen = ref<string | null>(null)
const avatarPickerOpen = ref<string | null>(null)

function nextColor(used: string[]) {
  return PALETTE.find((c) => !used.includes(c)) ?? DEFAULT_MEMBER_COLORS[0]
}

const setupMembers = ref<Member[]>(
  session.value.phase === 'setup' && session.value.members.length >= 2
    ? session.value.members
    : [
        { id: crypto.randomUUID(), name: '', color: DEFAULT_MEMBER_COLORS[0] },
        { id: crypto.randomUUID(), name: '', color: DEFAULT_MEMBER_COLORS[1] },
      ],
)

watch(
  [setupName, setupMembers, setupFundEnabled, setupFundDisplay],
  () => {
    if (session.value.phase !== 'setup') return
    session.value.name = setupName.value
    session.value.members = setupMembers.value
    session.value.fundAmount = setupFundEnabled.value ? parseVNDInput(setupFundDisplay.value) : 0
  },
  { deep: true },
)

function addSetupMember() {
  if (setupMembers.value.length >= 20) return
  const used = setupMembers.value.map((m) => m.color)
  setupMembers.value.push({ id: crypto.randomUUID(), name: '', color: nextColor(used) })
  focusName(setupMembers.value.length - 1)
}

function removeSetupMember(id: string) {
  if (setupMembers.value.length <= 2) return
  setupMembers.value = setupMembers.value.filter((m) => m.id !== id)
}

function setSetupColor(id: string, hex: string) {
  const m = setupMembers.value.find((m) => m.id === id)
  if (m) m.color = hex
}

function toggleSetupAvatarPicker(id: string) {
  avatarPickerOpen.value = avatarPickerOpen.value === id ? null : id
  colorPickerOpen.value = null
}

function toggleSetupColorPicker(id: string) {
  colorPickerOpen.value = colorPickerOpen.value === id ? null : id
  avatarPickerOpen.value = null
}

function selectSetupColor(id: string, hex: string) {
  setSetupColor(id, hex)
  colorPickerOpen.value = null
}

function setSetupEmoji(id: string, emoji: string) {
  const m = setupMembers.value.find((m) => m.id === id)
  if (m) {
    m.avatar = emoji
    avatarPickerOpen.value = null
  }
}

const processing = ref(false)
const photoError = ref('')
async function uploadPhoto(event: Event, member: Member | undefined | null) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file || processing.value || member === undefined) return
  input.value = ''
  photoError.value = ''
  processing.value = true
  const current = session.value
  const previous = member?.avatar
  try {
    const photo = await preparePhoto(file, member ? 'avatar' : 'qr')
    if (current !== session.value) return
    if (member) {
      if (member.avatar !== previous) return
      member.avatar = photo
      avatarPickerOpen.value = null
      editAvatarId.value = null
    } else {
      current.qrDataUrl = photo
    }
  } catch {
    photoError.value = 'Không đọc được ảnh. Hãy chọn ảnh khác dạng JPG, PNG hoặc WebP.'
  } finally {
    processing.value = false
  }
}

function removeSetupAvatar(id: string) {
  const m = setupMembers.value.find((m) => m.id === id)
  if (m) m.avatar = undefined
}

const canStart = computed(
  () =>
    !processing.value &&
    setupMembers.value.filter((m) => m.name.trim()).length >= 2 &&
    (!setupFundEnabled.value || parseVNDInput(setupFundDisplay.value) > 0),
)

function startSession() {
  if (!canStart.value) return
  const members = setupMembers.value
    .filter((m) => m.name.trim())
    .map((m) => ({ ...m, name: m.name.trim() }))
  session.value = {
    history: session.value.history,
    name: setupName.value.trim() || 'Chi phí nhóm',
    members,
    fundAmount: setupFundEnabled.value ? parseVNDInput(setupFundDisplay.value) : 0,
    fundContributors: setupFundEnabled.value ? members.map((m) => m.id) : [],
    expenses: [],
    loans: [],
    phase: 'active',
    qrDataUrl: '',
  }
  activeTab.value = 'expenses'
}

// ─── Avatar management during active session ──────────────────────────────────

const editAvatarId = ref<string | null>(null)

function setActiveEmoji(id: string, emoji: string) {
  const m = session.value.members.find((m) => m.id === id)
  if (m) {
    m.avatar = emoji
    editAvatarId.value = null
  }
}

function removeActiveAvatar(id: string) {
  const m = session.value.members.find((m) => m.id === id)
  if (m) m.avatar = undefined
}

// ─── Active — tabs ────────────────────────────────────────────────────────────

const activeTab = ref<'expenses' | 'loans' | 'settlement'>('expenses')

// ─── Balance calculation ──────────────────────────────────────────────────────

const balances = computed(() => {
  const bal: Record<string, number> = {}
  session.value.members.forEach((m) => {
    bal[m.id] = 0
  })

  if (session.value.fundAmount > 0 && session.value.fundContributors.length > 0) {
    const total = session.value.fundContributors.length * session.value.fundAmount
    const share = total / session.value.members.length
    session.value.fundContributors.forEach((id) => {
      bal[id] = (bal[id] ?? 0) + session.value.fundAmount
    })
    session.value.members.forEach((m) => {
      bal[m.id] = (bal[m.id] ?? 0) - share
    })
  }

  session.value.expenses.forEach((exp) => {
    if (!exp.splitAmong.length) return
    const share = exp.amount / exp.splitAmong.length
    bal[exp.paidBy] = (bal[exp.paidBy] ?? 0) + exp.amount
    exp.splitAmong.forEach((id) => {
      bal[id] = (bal[id] ?? 0) - share
    })
  })

  session.value.loans.forEach((loan) => {
    bal[loan.lender] = (bal[loan.lender] ?? 0) + loan.amount
    bal[loan.borrower] = (bal[loan.borrower] ?? 0) - loan.amount
  })

  // Apply completed transfers to the rounded balances so paying never moves a đồng to another person.
  const due = wholeDong(bal)
  for (const transfer of session.value.payments ?? []) {
    due[transfer.from] = (due[transfer.from] ?? 0) + transfer.amount
    due[transfer.to] = (due[transfer.to] ?? 0) - transfer.amount
  }
  return due
})

// ─── Settlement algorithm (minimize transactions — greedy) ────────────────────

interface Transfer {
  from: string
  to: string
  amount: number
}

const transfers = computed((): Transfer[] => {
  const debtors: { id: string; amount: number }[] = []
  const creditors: { id: string; amount: number }[] = []

  Object.entries(balances.value).forEach(([id, bal]) => {
    if (bal < 0) debtors.push({ id, amount: -bal })
    else if (bal > 0) creditors.push({ id, amount: bal })
  })

  const result: Transfer[] = []
  while (debtors.length > 0 && creditors.length > 0) {
    debtors.sort((a, b) => b.amount - a.amount)
    creditors.sort((a, b) => b.amount - a.amount)
    const debtor = debtors[0]!
    const creditor = creditors[0]!
    const amount = Math.min(debtor.amount, creditor.amount)
    result.push({ from: debtor.id, to: creditor.id, amount })
    debtor.amount -= amount
    creditor.amount -= amount
    if (debtor.amount < 1) debtors.shift()
    if (creditor.amount < 1) creditors.shift()
  }
  return result
})

const totalExpenses = computed(() => session.value.expenses.reduce((s, e) => s + e.amount, 0))
const totalFund = computed(() => session.value.fundContributors.length * session.value.fundAmount)

// ─── Expenses CRUD ────────────────────────────────────────────────────────────

const showExpenseSheet = ref(false)
const editingExpense = ref<Expense | null>(null)
const expForm = ref({ title: '', amountDisplay: '', paidBy: '', splitAmong: [] as string[] })

function openAddExpense() {
  editingExpense.value = null
  expForm.value = {
    title: '',
    amountDisplay: '',
    paidBy: session.value.members[0]?.id ?? '',
    splitAmong: session.value.members.map((m) => m.id),
  }
  showExpenseSheet.value = true
}

function openEditExpense(exp: Expense) {
  editingExpense.value = exp
  expForm.value = {
    title: exp.title,
    amountDisplay: formatVND(exp.amount),
    paidBy: exp.paidBy,
    splitAmong: [...exp.splitAmong],
  }
  showExpenseSheet.value = true
}

function toggleSplitMember(id: string) {
  const idx = expForm.value.splitAmong.indexOf(id)
  if (idx === -1) expForm.value.splitAmong.push(id)
  else expForm.value.splitAmong.splice(idx, 1)
}

const expAmount = computed(() => parseVNDInput(expForm.value.amountDisplay))

const expSharePerPerson = computed(() => {
  if (!expAmount.value || expForm.value.splitAmong.length === 0) return 0
  return expAmount.value / expForm.value.splitAmong.length
})

const canSaveExpense = computed(
  () =>
    expForm.value.title.trim() &&
    expAmount.value > 0 &&
    expForm.value.paidBy &&
    expForm.value.splitAmong.length > 0,
)

function saveExpense() {
  if (!canSaveExpense.value) return
  if (editingExpense.value) {
    const idx = session.value.expenses.findIndex((e) => e.id === editingExpense.value!.id)
    if (idx !== -1)
      session.value.expenses[idx] = {
        ...editingExpense.value,
        title: expForm.value.title.trim(),
        amount: expAmount.value,
        paidBy: expForm.value.paidBy,
        splitAmong: expForm.value.splitAmong,
      }
  } else {
    session.value.expenses.push({
      id: crypto.randomUUID(),
      title: expForm.value.title.trim(),
      amount: expAmount.value,
      paidBy: expForm.value.paidBy,
      splitAmong: expForm.value.splitAmong,
      createdAt: Date.now(),
    })
  }
  showExpenseSheet.value = false
}

async function deleteExpense(id: string) {
  if (!(await ask('Xóa khoản chi này?'))) return
  session.value.expenses = session.value.expenses.filter((e) => e.id !== id)
}

// ─── Loans CRUD ───────────────────────────────────────────────────────────────

const showLoanSheet = ref(false)
const editingLoan = ref<Loan | null>(null)
const loanForm = ref({ lender: '', borrower: '', amountDisplay: '', note: '' })

function openAddLoan() {
  editingLoan.value = null
  loanForm.value = {
    lender: session.value.members[0]?.id ?? '',
    borrower: session.value.members[1]?.id ?? '',
    amountDisplay: '',
    note: '',
  }
  showLoanSheet.value = true
}

function openEditLoan(loan: Loan) {
  editingLoan.value = loan
  loanForm.value = {
    lender: loan.lender,
    borrower: loan.borrower,
    amountDisplay: formatVND(loan.amount),
    note: loan.note,
  }
  showLoanSheet.value = true
}

const loanAmount = computed(() => parseVNDInput(loanForm.value.amountDisplay))

const canSaveLoan = computed(
  () =>
    loanAmount.value > 0 &&
    loanForm.value.lender &&
    loanForm.value.borrower &&
    loanForm.value.lender !== loanForm.value.borrower,
)

function saveLoan() {
  if (!canSaveLoan.value) return
  if (editingLoan.value) {
    const idx = session.value.loans.findIndex((l) => l.id === editingLoan.value!.id)
    if (idx !== -1)
      session.value.loans[idx] = {
        ...editingLoan.value,
        lender: loanForm.value.lender,
        borrower: loanForm.value.borrower,
        amount: loanAmount.value,
        note: loanForm.value.note.trim(),
      }
  } else {
    session.value.loans.push({
      id: crypto.randomUUID(),
      lender: loanForm.value.lender,
      borrower: loanForm.value.borrower,
      amount: loanAmount.value,
      note: loanForm.value.note.trim(),
    })
  }
  showLoanSheet.value = false
}

async function deleteLoan(id: string) {
  if (!(await ask('Xóa khoản vay này?'))) return
  session.value.loans = session.value.loans.filter((l) => l.id !== id)
}

// ─── Fund contributors toggle ─────────────────────────────────────────────────

function toggleFundContributor(id: string) {
  const idx = session.value.fundContributors.indexOf(id)
  if (idx === -1) session.value.fundContributors.push(id)
  else session.value.fundContributors.splice(idx, 1)
}

// ─── QR code ─────────────────────────────────────────────────────────────────

const qrInputRef = ref<HTMLInputElement | null>(null)

function removeQR() {
  session.value.qrDataUrl = ''
  if (qrInputRef.value) qrInputRef.value.value = ''
}

// ─── Export ───────────────────────────────────────────────────────────────────

const settlementCardRef = ref<HTMLElement | null>(null)
const exporting = ref(false)
const exportError = ref('')

async function exportImage() {
  if (!settlementCardRef.value) return
  exportError.value = ''
  exporting.value = true
  try {
    const dataUrl = await toPng(settlementCardRef.value, {
      cacheBust: true,
      backgroundColor: '#f6efe6',
      pixelRatio: 2,
    })
    const a = document.createElement('a')
    a.download = `${session.value.name || 'chi-phi-nhom'}.png`
    a.href = dataUrl
    a.click()
  } catch {
    exportError.value = 'Chưa xuất được ảnh. Dữ liệu vẫn còn trên màn hình, hãy thử lại.'
  } finally {
    exporting.value = false
  }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const booksOpen = ref(false)
const membersOpen = ref(false)
const memberDraft = ref<Member[]>([])
const billTitle = ref('')
const namesOk = computed(
  () =>
    memberDraft.value.every((m) => m.name.trim()) &&
    new Set(memberDraft.value.map((m) => m.name.trim().toLowerCase())).size ===
      memberDraft.value.length,
)
function editMembers() {
  memberDraft.value = session.value.members.map((m) => ({ ...m }))
  billTitle.value = session.value.name
  membersOpen.value = true
}
function saveMembers() {
  if (!namesOk.value) return
  session.value.name = billTitle.value.trim() || 'Chi phí nhóm'
  session.value.members = memberDraft.value.map((m) => ({ ...m, name: m.name.trim() }))
  membersOpen.value = false
}
function appendMember() {
  if (memberDraft.value.length >= 20) return
  memberDraft.value.push({
    name: '',
    id: crypto.randomUUID(),
    color: nextColor(memberDraft.value.map((m) => m.color)),
  })
}
function archive() {
  const { history, ...current } = session.value
  const other = [...(history ?? [])]
  if (
    current.phase === 'active' ||
    current.name ||
    current.members.some((m) => m.name.trim()) ||
    current.fundAmount
  )
    other.unshift({ ...current, savedAt: Date.now() })
  return other
}
function resume(index: number) {
  const old = session.value.history?.[index]
  if (!old || saveWarning.value) return
  const books = archive().filter((b) => b !== old)
  const next = { ...old, history: books }
  session.value = next
  activeTab.value = 'expenses'
  editAvatarId.value = null
  if (next.phase === 'setup') {
    setupName.value = next.name
    setupMembers.value = next.members
    setupFundEnabled.value = next.fundAmount > 0
    setupFundDisplay.value = formatVND(next.fundAmount)
  }
  booksOpen.value = false
}
async function deleteBook(index: number) {
  const old = session.value.history?.[index]
  if (old && (await ask('Xóa sổ “' + (old.name || 'Bản nháp') + '” khỏi thiết bị?'))) {
    session.value.history = session.value.history?.filter((b) => b !== old)
  }
}
function markPaid(t: Transfer) {
  if (!transfers.value.includes(t)) return
  session.value.payments ??= []
  session.value.payments.push({ ...t })
}
function newSession() {
  if (saveWarning.value) return
  booksOpen.value = false
  editAvatarId.value = null
  session.value = { ...structuredClone(DEFAULT_SESSION), history: archive() }
  setupName.value = ''
  setupFundEnabled.value = false
  setupFundDisplay.value = ''
  setupMembers.value = [
    { id: crypto.randomUUID(), name: '', color: DEFAULT_MEMBER_COLORS[0] },
    { id: crypto.randomUUID(), name: '', color: DEFAULT_MEMBER_COLORS[1] },
  ]
}

function memberById(id: string) {
  return session.value.members.find((m) => m.id === id)
}

function fmtVND(n: number) {
  return Math.round(n).toLocaleString('vi-VN') + '₫'
}

function fmtDate(ts: number) {
  return new Date(ts).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })
}

/** True if avatar is a photo (data URL), false if emoji or undefined */
function isPhoto(avatar?: string) {
  return avatar?.startsWith('data:') ?? false
}
</script>

<template>
  <div class="workbench min-h-screen bg-bg-deep text-text-primary font-body">
    <ToolSheet v-if="booksOpen" label="Sổ chi" @close="booksOpen = false">
      <div class="book-sheet">
        <header>
          <h2>Sổ chi trên máy này</h2>
          <button aria-label="Đóng" @click="booksOpen = false">×</button>
        </header>
        <p v-if="saveWarning">{{ saveWarning }}</p>
        <template v-if="session.phase === 'active'">
          <button class="purple" :disabled="!!saveWarning || processing" @click="newSession">
            ＋ Tạo phiên mới
          </button>
          <p>Phiên hiện tại sẽ được lưu lại để mở sau.</p></template
        >
        <div v-for="(book, i) in session.history" :key="book.savedAt" class="book-row">
          <button :disabled="!!saveWarning" @click="resume(i)">
            <strong>{{ book.name || 'Bản nháp' }}</strong
            ><small
              >{{ new Date(book.savedAt).toLocaleDateString('vi-VN') }} ·
              {{ book.members.length }} người ·
              {{ fmtVND(book.expenses.reduce((sum, x) => sum + x.amount, 0)) }}</small
            >
          </button>
          <button :aria-label="'Xóa sổ ' + book.name" @click="deleteBook(i)">
            <Icon icon="lucide:trash-2" class="size-4" />
          </button>
        </div>
      </div>
    </ToolSheet>
    <ToolSheet v-if="membersOpen" label="Thành viên" @close="membersOpen = false">
      <div class="book-sheet">
        <header>
          <h2>Thành viên</h2>
          <button aria-label="Đóng" @click="membersOpen = false">×</button>
        </header>
        <input v-model="billTitle" aria-label="Tên sổ" placeholder="Tên sổ" maxlength="72" />
        <label v-for="(m, i) in memberDraft" :key="m.id" class="book-row">
          <span :style="{ background: m.color }">{{ i + 1 }}</span>
          <input
            v-model="m.name"
            :aria-label="'Tên thành viên ' + (i + 1)"
            placeholder="Tên thành viên"
            maxlength="40"
          />
          <button
            v-if="i >= session.members.length"
            aria-label="Bỏ thành viên mới"
            @click="memberDraft.splice(i, 1)"
          >
            ×
          </button>
        </label>
        <button class="book-link" v-if="memberDraft.length < 20" @click="appendMember">
          ＋ Thêm thành viên
        </button>
        <p v-if="!namesOk">Điền đủ tên và dùng tên khác nhau để dễ nhận biết.</p>
        <p>
          Khoản chi đã nhập giữ nguyên người chia.
          {{ session.fundAmount ? 'Quỹ chung sẽ chia lại cho cả nhóm.' : '' }}
        </p>
        <button class="purple" :disabled="!namesOk" @click="saveMembers">Lưu thay đổi</button>
      </div>
    </ToolSheet>
    <SaveNotice v-if="saveWarning" :message="saveWarning" :retry="retrySave" />
    <p
      v-if="processing || photoError"
      role="status"
      class="photo-status sticky top-0 z-30 flex items-center justify-center gap-3 bg-bg-elevated px-4 py-2 text-sm"
    >
      {{ processing ? 'Đang xử lý ảnh…' : photoError }}
      <button
        v-if="photoError"
        class="min-h-11 px-2 font-semibold text-accent-coral"
        @click="photoError = ''"
      >
        Đóng
      </button>
    </p>
    <!-- ══════════════════════════════════════════════════════════════
         SETUP SCREEN
    ════════════════════════════════════════════════════════════════ -->
    <div v-if="session.phase === 'setup'" class="tool-start">
      <ToolHeading
        icon="wallet"
        title="Tính tiền"
        description="Thêm thành viên và các khoản chi để tính phần của mỗi người."
      />

      <button v-if="session.history?.length" class="book-link mb-3" @click="booksOpen = true">
        Mở sổ đã lưu · {{ session.history.length }}
      </button>
      <!-- Session name -->
      <div class="mb-6">
        <label
          for="session-name"
          class="block text-text-dim text-xs font-display tracking-wide mb-1.5"
          >Tên chuyến đi hoặc sự kiện (tùy chọn)</label
        >
        <input
          id="session-name"
          v-model="setupName"
          type="text"
          placeholder="VD: Du lịch Đà Lạt tháng 5..."
          class="w-full border border-border-default bg-bg-surface px-3 py-2.5 text-sm text-text-primary placeholder:text-text-dim focus:border-accent-coral focus:outline-none transition"
        />
      </div>

      <!-- Fund -->
      <div class="mb-6 border border-border-default bg-bg-surface">
        <ToolSwitch v-model="setupFundEnabled" class="px-4 py-3"
          >Đóng quỹ chung<small>Mỗi người đóng một khoản vào quỹ trước.</small></ToolSwitch
        >
        <div v-if="setupFundEnabled" class="border-t border-border-default px-4 py-3">
          <label class="block text-text-dim text-xs mb-1.5">SỐ TIỀN MỖI NGƯỜI ĐÓNG</label>
          <div class="relative">
            <input
              type="text"
              inputmode="numeric"
              placeholder="100.000"
              :value="setupFundDisplay"
              class="w-full border border-border-default bg-bg-elevated px-3 py-2 pr-6 text-sm text-text-primary placeholder:text-text-dim focus:border-accent-coral focus:outline-none transition"
              @input="setupFundDisplay = handleVNDInput($event)"
            />
            <span class="absolute right-3 top-1/2 -translate-y-1/2 text-text-dim text-xs">₫</span>
          </div>
          <p
            v-if="
              parseVNDInput(setupFundDisplay) > 0 &&
              setupMembers.filter((m) => m.name.trim()).length >= 2
            "
            class="text-text-dim text-xs mt-1.5"
          >
            Tổng quỹ dự kiến:
            <span class="text-accent-amber font-semibold">{{
              fmtVND(
                parseVNDInput(setupFundDisplay) * setupMembers.filter((m) => m.name.trim()).length,
              )
            }}</span>
          </p>
          <p v-if="!parseVNDInput(setupFundDisplay)" class="mt-2 text-sm text-text-secondary">
            Nhập số tiền mỗi người đóng để bắt đầu.
          </p>
        </div>
      </div>

      <!-- Members -->
      <div class="mb-8">
        <div class="flex items-center justify-between mb-3">
          <label class="text-text-dim text-xs font-display tracking-wide"
            >Thành viên ({{ setupMembers.length }}/20)</label
          >
          <button
            class="flex items-center gap-1 min-h-10 px-3 bg-bg-elevated text-sm font-semibold text-accent-coral"
            v-if="setupMembers.length < 20"
            @click="addSetupMember"
          >
            <Icon icon="lucide:plus" class="size-3.5" />Thêm
          </button>
        </div>

        <div class="space-y-2">
          <div
            v-for="(m, index) in setupMembers"
            :key="m.id"
            class="border border-border-default bg-bg-surface"
            :class="
              colorPickerOpen === m.id || avatarPickerOpen === m.id ? 'border-accent-coral' : ''
            "
          >
            <!-- Main row -->
            <div class="flex items-center gap-2 px-3 py-2">
              <!-- Avatar trigger -->
              <button
                class="size-10 rounded-full shrink-0 overflow-hidden border-2 border-white shadow-sm transition hover:scale-110 ring-offset-1 relative"
                :class="avatarPickerOpen === m.id ? 'ring-2 ring-accent-coral' : ''"
                :style="!m.avatar || !isPhoto(m.avatar) ? { backgroundColor: m.color } : {}"
                :aria-label="'Chọn ảnh thành viên ' + (index + 1)"
                @click="toggleSetupAvatarPicker(m.id)"
              >
                <img
                  v-if="isPhoto(m.avatar)"
                  :src="m.avatar"
                  alt=""
                  class="size-full object-cover"
                />
                <span v-else-if="m.avatar" class="text-lg leading-none">{{ m.avatar }}</span>
                <span v-else class="text-sm font-bold text-white">{{
                  m.name.charAt(0).toUpperCase() || '?'
                }}</span>
              </button>

              <!-- Color dot -->
              <button
                class="size-10 rounded-full shrink-0 border-[8px] border-white shadow-sm transition hover:scale-110 ring-offset-1"
                :class="colorPickerOpen === m.id ? 'ring-2 ring-accent-coral' : ''"
                :aria-label="'Chọn màu thành viên ' + (index + 1)"
                :style="{ backgroundColor: m.color }"
                @click="toggleSetupColorPicker(m.id)"
              />

              <input
                v-model="m.name"
                :id="'setup-name-' + index"
                :enterkeyhint="index + 1 < setupMembers.length ? 'next' : 'done'"
                autocomplete="off"
                @keydown.enter.prevent="nextName($event, index, setupMembers.length)"
                :aria-label="'Thành viên ' + (index + 1)"
                type="text"
                :placeholder="`Thành viên ${index + 1}`"
                class="min-w-0 flex-1 bg-transparent text-sm text-text-primary placeholder:text-text-dim focus:outline-none"
              />
              <button
                v-if="setupMembers.length > 2"
                class="grid place-items-center size-10 text-text-dim hover:text-accent-coral transition shrink-0"
                :aria-label="'Xóa thành viên ' + (index + 1)"
                @click="removeSetupMember(m.id)"
              >
                <Icon icon="lucide:x" class="size-4" />
              </button>
            </div>

            <!-- Avatar picker -->
            <div
              v-if="avatarPickerOpen === m.id"
              class="border-t border-border-default bg-bg-elevated px-3 py-3"
            >
              <div class="flex items-center justify-between mb-2">
                <span class="text-text-dim text-xs font-display tracking-wide">CHỌN AVATAR</span>
                <div class="flex items-center gap-2">
                  <button
                    v-if="m.avatar"
                    class="min-h-11 text-sm text-text-dim hover:text-accent-coral transition flex items-center gap-1"
                    @click="removeSetupAvatar(m.id)"
                  >
                    <Icon icon="lucide:trash-2" class="size-3" />Xóa
                  </button>
                  <label
                    class="min-h-11 cursor-pointer text-sm text-accent-sky hover:text-text-primary transition flex items-center gap-1"
                  >
                    <Icon icon="lucide:upload" class="size-3" />Tải ảnh
                    <input
                      type="file"
                      accept="image/*"
                      class="hidden"
                      :disabled="processing"
                      @change="uploadPhoto($event, m)"
                    />
                  </label>
                </div>
              </div>
              <div class="grid grid-cols-[repeat(auto-fit,minmax(40px,1fr))] gap-1">
                <button
                  v-for="emoji in AVATAR_EMOJIS"
                  :key="emoji"
                  class="text-xl leading-none min-h-11 flex items-center justify-center rounded hover:bg-bg-surface transition border-2"
                  :class="
                    m.avatar === emoji ? 'border-accent-coral bg-bg-surface' : 'border-transparent'
                  "
                  @click="setSetupEmoji(m.id, emoji)"
                >
                  {{ emoji }}
                </button>
              </div>
            </div>

            <!-- Color palette -->
            <div
              v-if="colorPickerOpen === m.id"
              class="flex flex-wrap gap-2 px-3 py-2.5 border-t border-border-default bg-bg-elevated"
            >
              <button
                v-for="hex in PALETTE"
                :aria-label="`Màu ${hex}`"
                :key="hex"
                :aria-pressed="m.color === hex"
                class="size-9 rounded-full border-2 transition"
                :class="
                  setupMembers.some((sp) => sp.id !== m.id && sp.color === hex)
                    ? 'opacity-25 cursor-not-allowed'
                    : 'cursor-pointer hover:scale-125'
                "
                :style="{
                  backgroundColor: hex,
                  borderColor: m.color === hex ? '#2f241f' : 'white',
                }"
                :disabled="setupMembers.some((sp) => sp.id !== m.id && sp.color === hex)"
                @click="selectSetupColor(m.id, hex)"
              />
            </div>
          </div>
        </div>
      </div>

      <div class="start-bill">
        <button
          class="w-full border border-accent-coral bg-accent-coral py-3.5 font-display font-semibold text-bg-surface transition hover:brightness-95 disabled:opacity-40 disabled:cursor-not-allowed"
          :disabled="!canStart"
          @click="startSession"
        >
          Bắt đầu tính tiền
        </button>
      </div>
    </div>

    <!-- ══════════════════════════════════════════════════════════════
         ACTIVE SCREEN
    ════════════════════════════════════════════════════════════════ -->
    <div v-else class="bill-shell flex flex-col h-dvh max-w-4xl mx-auto">
      <!-- Header -->
      <header
        class="shrink-0 border-b border-border-default bg-bg-surface px-4 py-3 flex items-center gap-3"
      >
        <SiteBrand arcade icon-only />
        <div class="flex-1 min-w-0">
          <h1 class="font-display font-bold text-text-primary leading-tight truncate">
            {{ session.name }}
          </h1>
          <p class="text-text-dim text-xs">
            {{ session.members.length }} người ·
            <span class="text-accent-amber font-semibold">{{ fmtVND(totalExpenses) }}</span>
            <span v-if="totalFund > 0">
              · Quỹ <span class="text-accent-sky font-semibold">{{ fmtVND(totalFund) }}</span></span
            >
          </p>
        </div>
        <button class="book-link" aria-label="Quản lý thành viên" @click="editMembers">
          <Icon icon="lucide:users" class="size-5" />
        </button>
        <button class="book-link" @click="booksOpen = true">Sổ chi</button>
      </header>

      <!-- Fund contributors row -->
      <div
        v-if="session.fundAmount > 0"
        class="shrink-0 border-b border-border-default bg-bg-elevated px-4 py-2.5"
      >
        <div class="flex items-center gap-2 flex-wrap max-h-[22dvh] overflow-auto">
          <span class="text-text-dim text-xs font-display tracking-wide shrink-0"
            >QUỸ {{ fmtVND(session.fundAmount) }}/người:</span
          >
          <button
            v-for="m in session.members"
            :key="m.id"
            :aria-pressed="session.fundContributors.includes(m.id)"
            class="flex items-center min-h-10 gap-1.5 px-2 py-0.5 border text-xs font-display font-semibold transition"
            :class="
              session.fundContributors.includes(m.id)
                ? 'text-white'
                : 'border-border-default text-text-dim bg-bg-surface'
            "
            :style="
              session.fundContributors.includes(m.id)
                ? { backgroundColor: m.color, borderColor: m.color }
                : {}
            "
            @click="toggleFundContributor(m.id)"
          >
            <!-- mini avatar -->
            <span
              class="size-4 rounded-full overflow-hidden shrink-0 flex items-center justify-center"
              :style="!isPhoto(m.avatar) ? { backgroundColor: m.color } : {}"
            >
              <img v-if="isPhoto(m.avatar)" :src="m.avatar" alt="" class="size-full object-cover" />
              <span v-else-if="m.avatar" class="text-[10px] leading-none">{{ m.avatar }}</span>
              <span v-else class="text-[9px] font-bold text-white">{{ m.name.charAt(0) }}</span>
            </span>
            {{ m.name }}
          </button>
        </div>
        <p class="text-text-dim text-xs mt-1">
          Đã đóng:
          <span class="font-semibold text-accent-sky"
            >{{ session.fundContributors.length }}/{{ session.members.length }}</span
          >
          · Tổng <span class="font-semibold text-accent-amber">{{ fmtVND(totalFund) }}</span>
        </p>
      </div>

      <!-- Tab content -->
      <div class="flex-1 overflow-y-auto">
        <!-- ── EXPENSES TAB ── -->
        <div v-if="activeTab === 'expenses'">
          <div
            v-if="session.expenses.length === 0"
            class="flex flex-col items-center justify-center gap-4 py-20 text-center px-4"
          >
            <div class="size-16 rounded-full bg-bg-elevated flex items-center justify-center">
              <Icon icon="lucide:receipt" class="size-8 text-accent-coral/50" />
            </div>
            <p class="font-display text-lg font-semibold text-text-primary">
              Chưa có khoản chi nào
            </p>
            <p class="text-text-dim text-sm">Thêm khoản chi đầu tiên để bắt đầu tính tiền</p>
          </div>
          <div v-else class="divide-y divide-border-default">
            <div
              v-for="exp in [...session.expenses].reverse()"
              :key="exp.id"
              class="flex items-start gap-3 px-4 py-3.5 hover:bg-bg-elevated transition"
              :style="{ borderLeftColor: memberById(exp.paidBy)?.color, borderLeftWidth: '3px' }"
            >
              <div class="flex-1 min-w-0">
                <p class="font-semibold text-sm text-text-primary truncate">{{ exp.title }}</p>
                <div class="flex items-center gap-1.5 mt-0.5 flex-wrap">
                  <span
                    class="size-5 rounded-full overflow-hidden shrink-0 flex items-center justify-center"
                    :style="
                      !isPhoto(memberById(exp.paidBy)?.avatar)
                        ? { backgroundColor: memberById(exp.paidBy)?.color }
                        : {}
                    "
                  >
                    <img
                      v-if="isPhoto(memberById(exp.paidBy)?.avatar)"
                      :src="memberById(exp.paidBy)?.avatar"
                      alt=""
                      class="size-full object-cover"
                    />
                    <span
                      v-else-if="memberById(exp.paidBy)?.avatar"
                      class="text-[10px] leading-none"
                      >{{ memberById(exp.paidBy)?.avatar }}</span
                    >
                    <span v-else class="text-[9px] font-bold text-white">{{
                      memberById(exp.paidBy)?.name.charAt(0)
                    }}</span>
                  </span>
                  <span
                    class="text-xs font-display font-semibold"
                    :style="{ color: memberById(exp.paidBy)?.color }"
                    >{{ memberById(exp.paidBy)?.name }}</span
                  >
                  <span class="text-text-dim text-xs">trả ·</span>
                  <div class="flex items-center -space-x-1">
                    <span
                      v-for="id in exp.splitAmong.slice(0, 5)"
                      :key="id"
                      class="size-5 rounded-full overflow-hidden border border-white flex items-center justify-center"
                      :style="
                        !isPhoto(memberById(id)?.avatar)
                          ? { backgroundColor: memberById(id)?.color }
                          : {}
                      "
                      :title="memberById(id)?.name"
                    >
                      <img
                        v-if="isPhoto(memberById(id)?.avatar)"
                        :src="memberById(id)?.avatar"
                        alt=""
                        class="size-full object-cover"
                      />
                      <span v-else-if="memberById(id)?.avatar" class="text-[10px] leading-none">{{
                        memberById(id)?.avatar
                      }}</span>
                      <span v-else class="text-[9px] font-bold text-white">{{
                        memberById(id)?.name.charAt(0)
                      }}</span>
                    </span>
                    <span
                      v-if="exp.splitAmong.length > 5"
                      class="size-5 rounded-full bg-bg-elevated border border-white flex items-center justify-center text-[9px] text-text-dim font-bold"
                      >+{{ exp.splitAmong.length - 5 }}</span
                    >
                  </div>
                  <span class="text-text-dim text-xs">· {{ fmtDate(exp.createdAt) }}</span>
                </div>
                <p class="text-text-dim text-xs mt-0.5">
                  {{ exp.amount % exp.splitAmong.length ? 'Trung bình mỗi người' : 'Mỗi người' }}:
                  <span class="text-text-secondary font-semibold">{{
                    fmtVND(exp.amount / exp.splitAmong.length)
                  }}</span>
                </p>
              </div>
              <div class="shrink-0 text-right">
                <p class="font-display font-bold text-base text-text-primary">
                  {{ fmtVND(exp.amount) }}
                </p>
                <div class="flex items-center gap-1 mt-1 justify-end">
                  <button
                    class="size-10 inline-grid place-items-center text-text-dim hover:text-accent-amber transition"
                    aria-label="Sửa khoản chi"
                    @click="openEditExpense(exp)"
                  >
                    <Icon icon="lucide:pencil" class="size-3.5" />
                  </button>
                  <button
                    class="size-10 inline-grid place-items-center text-text-dim hover:text-accent-coral transition"
                    aria-label="Xóa khoản chi"
                    @click="deleteExpense(exp.id)"
                  >
                    <Icon icon="lucide:trash-2" class="size-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div
            v-if="session.expenses.length > 0"
            class="border-t border-border-default bg-bg-surface px-4 py-3 flex items-center justify-between sticky bottom-0"
          >
            <span class="text-text-dim text-sm">{{ session.expenses.length }} khoản chi</span>
            <span class="font-display font-bold text-lg text-accent-coral">{{
              fmtVND(totalExpenses)
            }}</span>
          </div>
        </div>

        <!-- ── LOANS TAB ── -->
        <div v-else-if="activeTab === 'loans'">
          <div
            v-if="session.loans.length === 0"
            class="flex flex-col items-center justify-center gap-4 py-20 text-center px-4"
          >
            <div class="size-16 rounded-full bg-bg-elevated flex items-center justify-center">
              <Icon icon="lucide:handshake" class="size-8 text-accent-sky/50" />
            </div>
            <p class="font-display text-lg font-semibold text-text-primary">
              Chưa có khoản vay nào
            </p>
            <p class="text-text-dim text-sm">Ghi lại khi ai đó cho ai vay tiền mặt</p>
          </div>
          <div v-else class="divide-y divide-border-default">
            <div
              v-for="loan in session.loans"
              :key="loan.id"
              class="flex items-center gap-3 px-4 py-3.5 hover:bg-bg-elevated transition"
            >
              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span
                    class="inline-flex items-center gap-1 text-xs font-display font-semibold"
                    :style="{ color: memberById(loan.lender)?.color }"
                  >
                    <span
                      class="size-5 rounded-full overflow-hidden shrink-0 flex items-center justify-center"
                      :style="
                        !isPhoto(memberById(loan.lender)?.avatar)
                          ? { backgroundColor: memberById(loan.lender)?.color }
                          : {}
                      "
                    >
                      <img
                        v-if="isPhoto(memberById(loan.lender)?.avatar)"
                        :src="memberById(loan.lender)?.avatar"
                        alt=""
                        class="size-full object-cover"
                      />
                      <span
                        v-else-if="memberById(loan.lender)?.avatar"
                        class="text-[10px] leading-none"
                        >{{ memberById(loan.lender)?.avatar }}</span
                      >
                      <span v-else class="text-[9px] font-bold text-white">{{
                        memberById(loan.lender)?.name.charAt(0)
                      }}</span>
                    </span>
                    {{ memberById(loan.lender)?.name }}
                  </span>
                  <Icon icon="lucide:arrow-right" class="size-3.5 text-text-dim shrink-0" />
                  <span
                    class="inline-flex items-center gap-1 text-xs font-display font-semibold"
                    :style="{ color: memberById(loan.borrower)?.color }"
                  >
                    <span
                      class="size-5 rounded-full overflow-hidden shrink-0 flex items-center justify-center"
                      :style="
                        !isPhoto(memberById(loan.borrower)?.avatar)
                          ? { backgroundColor: memberById(loan.borrower)?.color }
                          : {}
                      "
                    >
                      <img
                        v-if="isPhoto(memberById(loan.borrower)?.avatar)"
                        :src="memberById(loan.borrower)?.avatar"
                        alt=""
                        class="size-full object-cover"
                      />
                      <span
                        v-else-if="memberById(loan.borrower)?.avatar"
                        class="text-[10px] leading-none"
                        >{{ memberById(loan.borrower)?.avatar }}</span
                      >
                      <span v-else class="text-[9px] font-bold text-white">{{
                        memberById(loan.borrower)?.name.charAt(0)
                      }}</span>
                    </span>
                    {{ memberById(loan.borrower)?.name }}
                  </span>
                </div>
                <p v-if="loan.note" class="text-text-dim text-xs mt-0.5 truncate">
                  {{ loan.note }}
                </p>
              </div>
              <div class="shrink-0 text-right">
                <p class="font-display font-bold text-base text-accent-sky">
                  {{ fmtVND(loan.amount) }}
                </p>
                <div class="flex items-center gap-1 mt-1 justify-end">
                  <button
                    class="size-10 inline-grid place-items-center text-text-dim hover:text-accent-amber transition"
                    aria-label="Sửa khoản vay"
                    @click="openEditLoan(loan)"
                  >
                    <Icon icon="lucide:pencil" class="size-3.5" />
                  </button>
                  <button
                    class="size-10 inline-grid place-items-center text-text-dim hover:text-accent-coral transition"
                    aria-label="Xóa khoản vay"
                    @click="deleteLoan(loan.id)"
                  >
                    <Icon icon="lucide:trash-2" class="size-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- ── SETTLEMENT TAB ── -->
        <div v-else-if="activeTab === 'settlement'" class="settlement px-4 py-4">
          <!-- Balance grid -->
          <div>
            <h2 class="font-display text-xs font-semibold text-text-dim tracking-wide mb-2">
              SỐ DƯ MỖI NGƯỜI
            </h2>
            <div class="balances grid gap-2">
              <div
                v-for="m in session.members"
                :key="m.id"
                class="balance-card border border-border-default bg-bg-surface"
                :style="{ borderLeftColor: m.color, borderLeftWidth: '3px' }"
              >
                <!-- Avatar -->
                <div
                  class="size-9 rounded-full overflow-hidden shrink-0 border-2 border-white shadow-sm flex items-center justify-center"
                  :style="!isPhoto(m.avatar) ? { backgroundColor: m.color } : {}"
                >
                  <img
                    v-if="isPhoto(m.avatar)"
                    :src="m.avatar"
                    alt=""
                    class="size-full object-cover"
                  />
                  <span v-else-if="m.avatar" class="text-lg leading-none">{{ m.avatar }}</span>
                  <span v-else class="text-sm font-bold text-white">{{ m.name.charAt(0) }}</span>
                </div>
                <div class="min-w-0">
                  <p
                    class="font-display font-semibold text-sm truncate"
                    :style="{ color: m.color }"
                  >
                    {{ m.name }}
                  </p>
                  <p
                    class="font-display font-black text-base leading-tight"
                    :class="(balances[m.id] ?? 0) >= 0 ? 'text-green-600' : 'text-red-600'"
                  >
                    {{ (balances[m.id] ?? 0) >= 0 ? '+' : '' }}{{ fmtVND(balances[m.id] ?? 0) }}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <!-- Transfers -->
          <div class="pay-list">
            <h2>Cần chuyển · {{ transfers.length }} khoản</h2>
            <div
              v-if="transfers.length === 0"
              class="border border-border-default bg-bg-surface p-4 text-center"
            >
              <Icon icon="lucide:check-circle" class="size-8 text-green-500 mx-auto mb-2" />
              <p class="font-display font-semibold text-text-primary text-sm">Tất cả đã hòa!</p>
              <p class="text-text-dim text-xs mt-0.5">Không cần chuyển tiền</p>
            </div>
            <div v-else class="space-y-2">
              <div v-for="t in transfers" :key="t.from + t.to" class="pay-row">
                <div>
                  <strong>{{ memberById(t.from)?.name }} → {{ memberById(t.to)?.name }}</strong
                  ><b>{{ fmtVND(t.amount) }}</b>
                </div>
                <button @click="markPaid(t)">Đã chuyển</button>
              </div>
            </div>
            <details v-if="session.payments?.length" class="paid">
              <summary>Đã chuyển · {{ session.payments.length }} khoản</summary>
              <div v-for="(t, i) in session.payments" :key="i" class="pay-row">
                <div>
                  <strong>{{ memberById(t.from)?.name }} → {{ memberById(t.to)?.name }}</strong
                  >{{ fmtVND(t.amount) }}
                </div>
                <button @click="session.payments.splice(i, 1)">Hoàn tác</button>
              </div>
            </details>
          </div>
          <!-- QR Upload -->
          <div class="border border-border-default bg-bg-surface p-4">
            <div class="flex items-center justify-between mb-3">
              <div>
                <p class="font-semibold text-sm text-text-primary">Mã QR chuyển khoản</p>
                <p class="text-text-dim text-xs mt-0.5">Thêm QR ngân hàng vào ảnh xuất</p>
              </div>
              <button
                v-if="session.qrDataUrl"
                class="size-10 inline-grid place-items-center text-text-dim hover:text-accent-coral transition"
                aria-label="Xóa ảnh QR"
                @click="removeQR"
              >
                <Icon icon="lucide:trash-2" class="size-4" />
              </button>
            </div>
            <div v-if="session.qrDataUrl" class="flex justify-center">
              <img
                :src="session.qrDataUrl"
                alt="QR Code"
                class="h-32 w-32 object-contain border border-border-default"
              />
            </div>
            <div v-else>
              <input
                ref="qrInputRef"
                type="file"
                accept="image/*"
                class="hidden"
                @change="uploadPhoto($event, null)"
              />
              <button
                class="w-full border border-dashed border-border-default py-3 flex items-center justify-center gap-2 text-sm text-text-dim hover:border-accent-sky hover:text-accent-sky transition"
                @click="qrInputRef?.click()"
              >
                <Icon icon="lucide:qr-code" class="size-4" />Tải lên ảnh QR
              </button>
            </div>
          </div>

          <!-- Edit member avatars during active session -->
          <div class="border border-border-default bg-bg-surface p-4">
            <p class="font-semibold text-sm text-text-primary mb-3">Avatar thành viên</p>
            <div class="flex flex-wrap gap-3">
              <div
                v-for="m in session.members"
                :key="m.id"
                class="flex flex-col items-center gap-1"
              >
                <button
                  class="size-10 rounded-full overflow-hidden border-2 border-white shadow-sm transition hover:scale-110 ring-offset-1"
                  :class="editAvatarId === m.id ? 'ring-2 ring-accent-coral' : ''"
                  :style="!isPhoto(m.avatar) ? { backgroundColor: m.color } : {}"
                  @click="editAvatarId = editAvatarId === m.id ? null : m.id"
                >
                  <img
                    v-if="isPhoto(m.avatar)"
                    :src="m.avatar"
                    alt=""
                    class="size-full object-cover"
                  />
                  <span
                    v-else-if="m.avatar"
                    class="text-xl leading-none flex items-center justify-center size-full"
                    >{{ m.avatar }}</span
                  >
                  <span
                    v-else
                    class="text-sm font-bold text-white flex items-center justify-center size-full"
                    >{{ m.name.charAt(0) }}</span
                  >
                </button>
                <span class="text-[10px] text-text-dim truncate max-w-12 text-center">{{
                  m.name
                }}</span>
              </div>
            </div>
            <!-- Avatar picker for active member -->
            <div v-if="editAvatarId" class="mt-3 pt-3 border-t border-border-default">
              <div class="flex items-center justify-between mb-2">
                <span class="text-text-dim text-xs"
                  >Chọn cho
                  <strong class="text-text-primary">{{
                    memberById(editAvatarId)?.name
                  }}</strong></span
                >
                <div class="flex items-center gap-2">
                  <button
                    v-if="memberById(editAvatarId)?.avatar"
                    class="min-h-11 text-sm text-text-dim hover:text-accent-coral transition flex items-center gap-1"
                    @click="removeActiveAvatar(editAvatarId!)"
                  >
                    <Icon icon="lucide:trash-2" class="size-3" />Xóa
                  </button>
                  <label
                    class="min-h-11 cursor-pointer text-sm text-accent-sky hover:text-text-primary transition flex items-center gap-1"
                  >
                    <Icon icon="lucide:upload" class="size-3" />Tải ảnh
                    <input
                      type="file"
                      accept="image/*"
                      class="hidden"
                      :disabled="processing"
                      @change="editAvatarId && uploadPhoto($event, memberById(editAvatarId))"
                    />
                  </label>
                </div>
              </div>
              <div class="grid grid-cols-[repeat(auto-fit,minmax(40px,1fr))] gap-1">
                <button
                  v-for="emoji in AVATAR_EMOJIS"
                  :key="emoji"
                  class="text-xl leading-none min-h-11 flex items-center justify-center rounded hover:bg-bg-elevated transition border-2"
                  :class="
                    memberById(editAvatarId)?.avatar === emoji
                      ? 'border-accent-coral bg-bg-elevated'
                      : 'border-transparent'
                  "
                  @click="setActiveEmoji(editAvatarId!, emoji)"
                >
                  {{ emoji }}
                </button>
              </div>
            </div>
          </div>

          <button
            class="w-full flex items-center justify-center gap-2 border border-accent-coral bg-accent-coral py-3 font-display font-semibold text-bg-surface transition hover:brightness-95 disabled:opacity-50"
            :disabled="exporting || processing"
            @click="exportImage"
          >
            <Icon
              :icon="exporting ? 'lucide:loader-circle' : 'lucide:image'"
              class="size-4"
              :class="exporting ? 'animate-spin' : ''"
            />
            {{ exporting ? 'Đang xuất...' : 'Xuất ảnh kết toán' }}
          </button>
          <p v-if="exportError" role="alert" class="text-sm text-red-800">{{ exportError }}</p>
          <div class="h-4" />
        </div>
      </div>

      <!-- FAB -->
      <button
        v-if="activeTab !== 'settlement'"
        class="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-4 lg:right-[calc(50%-20rem)] z-30 size-12 rounded-full bg-accent-coral text-white shadow-lg flex items-center justify-center hover:brightness-95 transition active:scale-95"
        :aria-label="activeTab === 'expenses' ? 'Thêm khoản chi' : 'Thêm khoản vay'"
        @click="activeTab === 'expenses' ? openAddExpense() : openAddLoan()"
      >
        <Icon icon="lucide:plus" class="size-6" />
      </button>

      <!-- Bottom tabs -->
      <nav
        class="shrink-0 border-t border-border-default bg-bg-surface flex pb-[env(safe-area-inset-bottom)]"
      >
        <button
          v-for="tab in [
            {
              id: 'expenses',
              icon: 'lucide:receipt',
              label: 'Chi phí',
              count: session.expenses.length,
            },
            {
              id: 'loans',
              icon: 'lucide:handshake',
              label: 'Vay mượn',
              count: session.loans.length,
            },
            { id: 'settlement', icon: 'lucide:calculator', label: 'Kết toán', count: 0 },
          ]"
          :key="tab.id"
          :aria-pressed="activeTab === tab.id"
          class="flex-1 flex flex-col items-center gap-0.5 py-2.5 transition"
          :class="
            activeTab === tab.id ? 'text-accent-coral' : 'text-text-dim hover:text-text-secondary'
          "
          @click="activeTab = tab.id as typeof activeTab"
        >
          <div class="relative">
            <Icon :icon="tab.icon" class="size-5" />
            <span
              v-if="tab.count > 0"
              class="absolute -top-1.5 -right-2 size-4 rounded-full bg-accent-coral text-white text-[9px] font-bold flex items-center justify-center leading-none"
            >
              {{ tab.count > 9 ? '9+' : tab.count }}
            </span>
          </div>
          <span class="text-xs font-display font-semibold">{{ tab.label }}</span>
        </button>
      </nav>
    </div>

    <!-- ══════════════════════════════════════════════════════════════
         EXPORT CARD (hidden off-screen)
    ════════════════════════════════════════════════════════════════ -->
    <div class="fixed -left-[9999px] top-0 pointer-events-none" aria-hidden="true">
      <div ref="settlementCardRef" class="w-[420px] bg-bg-deep p-6 font-body">
        <div class="flex items-start justify-between mb-5">
          <div>
            <h2 class="font-display text-2xl font-bold text-text-primary leading-tight">
              {{ session.name }}
            </h2>
            <p class="text-text-dim text-xs mt-0.5">
              {{ session.members.length }} người · {{ fmtVND(totalExpenses) }} chi phí<span
                v-if="totalFund > 0"
              >
                · Quỹ {{ fmtVND(totalFund) }}</span
              >
            </p>
          </div>
          <img
            v-if="session.qrDataUrl"
            :src="session.qrDataUrl"
            alt="QR"
            class="size-20 object-contain border border-border-default shrink-0"
          />
          <span v-else class="text-accent-coral font-display text-sm tracking-widest">//</span>
        </div>
        <!-- Members row with avatars -->
        <div class="flex gap-2 flex-wrap mb-4">
          <div
            v-for="m in session.members"
            :key="m.id"
            class="flex items-center gap-1.5 border border-border-default bg-bg-surface px-2 py-1"
            :style="{ borderLeftColor: m.color, borderLeftWidth: '3px' }"
          >
            <div
              class="size-6 rounded-full overflow-hidden shrink-0 flex items-center justify-center"
              :style="!isPhoto(m.avatar) ? { backgroundColor: m.color } : {}"
            >
              <img v-if="isPhoto(m.avatar)" :src="m.avatar" alt="" class="size-full object-cover" />
              <span v-else-if="m.avatar" class="text-sm leading-none">{{ m.avatar }}</span>
              <span v-else class="text-[10px] font-bold text-white">{{ m.name.charAt(0) }}</span>
            </div>
            <span class="font-display font-semibold text-xs" :style="{ color: m.color }">{{
              m.name
            }}</span>
            <span
              class="font-display font-bold text-xs"
              :class="(balances[m.id] ?? 0) >= 0 ? 'text-green-600' : 'text-red-600'"
              >{{ (balances[m.id] ?? 0) >= 0 ? '+' : '' }}{{ fmtVND(balances[m.id] ?? 0) }}</span
            >
          </div>
        </div>
        <div>
          <p class="text-text-dim text-xs font-display tracking-wide mb-2">CHUYỂN TIỀN</p>
          <div
            v-if="transfers.length === 0"
            class="text-center py-3 text-text-dim text-sm border border-border-default"
          >
            Tất cả đã hòa!
          </div>
          <div v-else class="space-y-1.5">
            <div
              v-for="(t, i) in transfers"
              :key="i"
              class="flex items-center gap-2 border border-border-default bg-bg-surface px-3 py-2"
            >
              <div
                class="size-6 rounded-full overflow-hidden shrink-0 flex items-center justify-center"
                :style="
                  !isPhoto(memberById(t.from)?.avatar)
                    ? { backgroundColor: memberById(t.from)?.color }
                    : {}
                "
              >
                <img
                  v-if="isPhoto(memberById(t.from)?.avatar)"
                  :src="memberById(t.from)?.avatar"
                  alt=""
                  class="size-full object-cover"
                />
                <span v-else-if="memberById(t.from)?.avatar" class="text-sm leading-none">{{
                  memberById(t.from)?.avatar
                }}</span>
                <span v-else class="text-[10px] font-bold text-white">{{
                  memberById(t.from)?.name.charAt(0)
                }}</span>
              </div>
              <span
                class="font-display font-semibold text-sm"
                :style="{ color: memberById(t.from)?.color }"
                >{{ memberById(t.from)?.name }}</span
              >
              <Icon icon="lucide:arrow-right" class="size-3.5 text-text-dim shrink-0" />
              <span
                class="font-display font-semibold text-sm"
                :style="{ color: memberById(t.to)?.color }"
                >{{ memberById(t.to)?.name }}</span
              >
              <div
                class="size-6 rounded-full overflow-hidden shrink-0 flex items-center justify-center"
                :style="
                  !isPhoto(memberById(t.to)?.avatar)
                    ? { backgroundColor: memberById(t.to)?.color }
                    : {}
                "
              >
                <img
                  v-if="isPhoto(memberById(t.to)?.avatar)"
                  :src="memberById(t.to)?.avatar"
                  alt=""
                  class="size-full object-cover"
                />
                <span v-else-if="memberById(t.to)?.avatar" class="text-sm leading-none">{{
                  memberById(t.to)?.avatar
                }}</span>
                <span v-else class="text-[10px] font-bold text-white">{{
                  memberById(t.to)?.name.charAt(0)
                }}</span>
              </div>
              <span class="ml-auto font-display font-black text-base text-accent-coral">{{
                fmtVND(t.amount)
              }}</span>
            </div>
          </div>
        </div>
        <div v-if="session.payments?.length" class="mt-4">
          <b>Đã chuyển</b>
          <p v-for="(t, i) in session.payments" :key="i">
            {{ memberById(t.from)?.name }} → {{ memberById(t.to)?.name }} · {{ fmtVND(t.amount) }}
          </p>
        </div>
        <p class="text-right text-text-dim text-[10px] mt-4 font-display tracking-wide">
          HACHITU · Tính tiền
        </p>
      </div>
    </div>

    <!-- ══════════════════════════════════════════════════════════════
         EXPENSE SHEET
    ════════════════════════════════════════════════════════════════ -->
    <Teleport to="body">
      <ToolSheet v-if="showExpenseSheet" label="Khoản chi" @close="showExpenseSheet = false">
        <div
          class="bg-bg-deep border-t border-border-default max-h-[92vh] flex flex-col max-w-2xl mx-auto w-full"
        >
          <div
            class="flex items-center justify-between px-4 py-3 border-b border-border-default shrink-0"
          >
            <h2 class="font-display font-bold text-text-primary">
              {{ editingExpense ? 'Sửa khoản chi' : 'Thêm khoản chi' }}
            </h2>
            <button
              class="text-text-dim hover:text-text-primary transition"
              aria-label="Đóng"
              @click="showExpenseSheet = false"
            >
              <span aria-hidden="true">×</span>
            </button>
          </div>
          <div class="overflow-y-auto flex-1 px-4 py-4 space-y-4">
            <div>
              <label class="block text-text-dim text-xs font-display tracking-wide mb-1.5"
                >TÊN KHOẢN CHI</label
              >
              <input
                v-model="expForm.title"
                type="text"
                placeholder="VD: Ăn tối nhà hàng, Vé vui chơi..."
                class="w-full border border-border-default bg-bg-surface px-3 py-2.5 text-sm focus:border-accent-coral focus:outline-none transition"
              />
            </div>

            <div>
              <label class="block text-text-dim text-xs font-display tracking-wide mb-1.5"
                >SỐ TIỀN</label
              >
              <div class="relative">
                <input
                  type="text"
                  inputmode="numeric"
                  placeholder="0"
                  :value="expForm.amountDisplay"
                  class="w-full border border-border-default bg-bg-surface px-3 py-2.5 pr-6 text-sm focus:border-accent-coral focus:outline-none transition"
                  @input="expForm.amountDisplay = handleVNDInput($event)"
                />
                <span class="absolute right-3 top-1/2 -translate-y-1/2 text-text-dim text-xs"
                  >₫</span
                >
              </div>
              <p v-if="expSharePerPerson > 0" class="text-text-dim text-xs mt-1">
                {{ Number.isInteger(expSharePerPerson) ? 'Mỗi người' : 'Trung bình mỗi người' }}:
                <span class="text-accent-amber font-semibold">{{ fmtVND(expSharePerPerson) }}</span>
              </p>
            </div>

            <div>
              <label class="block text-text-dim text-xs font-display tracking-wide mb-1.5"
                >AI TRẢ?</label
              >
              <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <button
                  v-for="m in session.members"
                  :key="m.id"
                  class="flex items-center gap-2 px-3 py-2 border text-sm font-display font-semibold transition"
                  :class="
                    expForm.paidBy === m.id
                      ? 'text-white'
                      : 'border-border-default text-text-secondary bg-bg-surface hover:bg-bg-elevated'
                  "
                  :style="
                    expForm.paidBy === m.id
                      ? { backgroundColor: m.color, borderColor: m.color }
                      : {}
                  "
                  @click="expForm.paidBy = m.id"
                >
                  <span
                    class="size-6 rounded-full overflow-hidden shrink-0 flex items-center justify-center border border-white/30"
                    :style="!isPhoto(m.avatar) ? { backgroundColor: m.color } : {}"
                  >
                    <img
                      v-if="isPhoto(m.avatar)"
                      :src="m.avatar"
                      alt=""
                      class="size-full object-cover"
                    />
                    <span v-else-if="m.avatar" class="text-sm leading-none">{{ m.avatar }}</span>
                    <span v-else class="text-xs font-bold text-white">{{ m.name.charAt(0) }}</span>
                  </span>
                  {{ m.name }}
                </button>
              </div>
            </div>

            <div>
              <div class="flex items-center justify-between mb-1.5">
                <label class="text-text-dim text-xs font-display tracking-wide">CHIA CHO AI?</label>
                <span class="text-text-dim text-xs">{{ expForm.splitAmong.length }} người</span>
                <button
                  class="pick-all"
                  @click="
                    expForm.splitAmong =
                      expForm.splitAmong.length === session.members.length
                        ? []
                        : session.members.map((m) => m.id)
                  "
                >
                  {{
                    expForm.splitAmong.length === session.members.length
                      ? 'Bỏ chọn tất cả'
                      : 'Chọn tất cả'
                  }}
                </button>
              </div>
              <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <button
                  v-for="m in session.members"
                  :key="m.id"
                  class="flex items-center gap-2 px-3 py-2 border text-sm font-display font-semibold transition"
                  :class="
                    expForm.splitAmong.includes(m.id)
                      ? 'text-white'
                      : 'border-border-default text-text-secondary bg-bg-surface hover:bg-bg-elevated'
                  "
                  :style="
                    expForm.splitAmong.includes(m.id)
                      ? { backgroundColor: m.color, borderColor: m.color }
                      : {}
                  "
                  @click="toggleSplitMember(m.id)"
                >
                  <span
                    class="size-6 rounded-full overflow-hidden shrink-0 flex items-center justify-center border border-white/30"
                    :style="!isPhoto(m.avatar) ? { backgroundColor: m.color } : {}"
                  >
                    <img
                      v-if="isPhoto(m.avatar)"
                      :src="m.avatar"
                      alt=""
                      class="size-full object-cover"
                    />
                    <span v-else-if="m.avatar" class="text-sm leading-none">{{ m.avatar }}</span>
                    <span v-else class="text-xs font-bold text-white">{{ m.name.charAt(0) }}</span>
                  </span>
                  {{ m.name }}
                </button>
              </div>
            </div>
          </div>
          <div class="px-4 py-3 border-t border-border-default shrink-0">
            <button
              class="w-full border py-3 font-display font-semibold transition"
              :class="
                canSaveExpense
                  ? 'border-accent-coral bg-accent-coral text-bg-surface hover:brightness-95'
                  : 'border-border-default bg-bg-elevated text-text-dim cursor-not-allowed'
              "
              :disabled="!canSaveExpense"
              @click="saveExpense"
            >
              {{ editingExpense ? 'LƯU THAY ĐỔI' : 'Thêm khoản chi' }}
            </button>
          </div>
        </div>
      </ToolSheet>
    </Teleport>

    <!-- ══════════════════════════════════════════════════════════════
         LOAN SHEET
    ════════════════════════════════════════════════════════════════ -->
    <Teleport to="body">
      <ToolSheet v-if="showLoanSheet" label="Khoản vay" @close="showLoanSheet = false">
        <div
          class="bg-bg-deep border-t border-border-default max-h-[85vh] flex flex-col max-w-2xl mx-auto w-full"
        >
          <div
            class="flex items-center justify-between px-4 py-3 border-b border-border-default shrink-0"
          >
            <h2 class="font-display font-bold text-text-primary">
              {{ editingLoan ? 'Sửa khoản vay' : 'Thêm khoản vay' }}
            </h2>
            <button
              class="text-text-dim hover:text-text-primary transition"
              aria-label="Đóng"
              @click="showLoanSheet = false"
            >
              <span aria-hidden="true">×</span>
            </button>
          </div>
          <div class="overflow-y-auto flex-1 px-4 py-4 space-y-4">
            <div>
              <label class="block text-text-dim text-xs font-display tracking-wide mb-1.5"
                >SỐ TIỀN</label
              >
              <div class="relative">
                <input
                  type="text"
                  inputmode="numeric"
                  placeholder="0"
                  :value="loanForm.amountDisplay"
                  class="w-full border border-border-default bg-bg-surface px-3 py-2.5 pr-6 text-sm focus:border-accent-coral focus:outline-none transition"
                  @input="loanForm.amountDisplay = handleVNDInput($event)"
                />
                <span class="absolute right-3 top-1/2 -translate-y-1/2 text-text-dim text-xs"
                  >₫</span
                >
              </div>
            </div>
            <div>
              <label class="block text-text-dim text-xs font-display tracking-wide mb-1.5"
                >NGƯỜI CHO VAY</label
              >
              <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <button
                  v-for="m in session.members"
                  :key="m.id"
                  class="flex items-center gap-2 px-3 py-2 border text-sm font-display font-semibold transition"
                  :class="[
                    loanForm.lender === m.id
                      ? 'text-white'
                      : 'border-border-default text-text-secondary bg-bg-surface hover:bg-bg-elevated',
                    loanForm.borrower === m.id ? 'opacity-30 cursor-not-allowed' : '',
                  ]"
                  :style="
                    loanForm.lender === m.id
                      ? { backgroundColor: m.color, borderColor: m.color }
                      : {}
                  "
                  :disabled="loanForm.borrower === m.id"
                  @click="loanForm.lender = m.id"
                >
                  <span
                    class="size-6 rounded-full overflow-hidden shrink-0 flex items-center justify-center border border-white/30"
                    :style="!isPhoto(m.avatar) ? { backgroundColor: m.color } : {}"
                  >
                    <img
                      v-if="isPhoto(m.avatar)"
                      :src="m.avatar"
                      alt=""
                      class="size-full object-cover"
                    />
                    <span v-else-if="m.avatar" class="text-sm leading-none">{{ m.avatar }}</span>
                    <span v-else class="text-xs font-bold text-white">{{ m.name.charAt(0) }}</span>
                  </span>
                  {{ m.name }}
                </button>
              </div>
            </div>
            <div>
              <label class="block text-text-dim text-xs font-display tracking-wide mb-1.5"
                >NGƯỜI VAY</label
              >
              <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <button
                  v-for="m in session.members"
                  :key="m.id"
                  class="flex items-center gap-2 px-3 py-2 border text-sm font-display font-semibold transition"
                  :class="[
                    loanForm.borrower === m.id
                      ? 'text-white'
                      : 'border-border-default text-text-secondary bg-bg-surface hover:bg-bg-elevated',
                    loanForm.lender === m.id ? 'opacity-30 cursor-not-allowed' : '',
                  ]"
                  :style="
                    loanForm.borrower === m.id
                      ? { backgroundColor: m.color, borderColor: m.color }
                      : {}
                  "
                  :disabled="loanForm.lender === m.id"
                  @click="loanForm.borrower = m.id"
                >
                  <span
                    class="size-6 rounded-full overflow-hidden shrink-0 flex items-center justify-center border border-white/30"
                    :style="!isPhoto(m.avatar) ? { backgroundColor: m.color } : {}"
                  >
                    <img
                      v-if="isPhoto(m.avatar)"
                      :src="m.avatar"
                      alt=""
                      class="size-full object-cover"
                    />
                    <span v-else-if="m.avatar" class="text-sm leading-none">{{ m.avatar }}</span>
                    <span v-else class="text-xs font-bold text-white">{{ m.name.charAt(0) }}</span>
                  </span>
                  {{ m.name }}
                </button>
              </div>
            </div>
            <div>
              <label class="block text-text-dim text-xs font-display tracking-wide mb-1.5"
                >GHI CHÚ (tùy chọn)</label
              >
              <input
                v-model="loanForm.note"
                type="text"
                placeholder="VD: Mượn mua nước trên đường..."
                class="w-full border border-border-default bg-bg-surface px-3 py-2.5 text-sm focus:border-accent-coral focus:outline-none transition"
              />
            </div>
          </div>
          <div class="px-4 py-3 border-t border-border-default shrink-0">
            <button
              class="w-full border py-3 font-display font-semibold transition"
              :class="
                canSaveLoan
                  ? 'border-accent-sky bg-accent-sky text-white hover:brightness-95'
                  : 'border-border-default bg-bg-elevated text-text-dim cursor-not-allowed'
              "
              :disabled="!canSaveLoan"
              @click="saveLoan"
            >
              {{ editingLoan ? 'LƯU THAY ĐỔI' : 'Thêm khoản vay' }}
            </button>
          </div>
        </div>
      </ToolSheet>
    </Teleport>
  </div>
</template>
<style scoped>
.start-bill {
  position: sticky;
  bottom: 0;
  background: white;
  padding: 10px 0 max(10px, env(safe-area-inset-bottom));
}
.bill-shell {
  background: #f9f7fe;
  border-inline: 1px solid #e3dcf4;
}
.bill-shell > header {
  gap: 6px;
  padding: 10px;
}
.book-link,
.pay-row button,
.pick-all,
.book-row button,
.book-sheet header button {
  min-height: 44px;
  border-radius: 12px;
  color: #6338b1;
  font-size: 14px;
  font-weight: 600;
  padding: 0 11px;
  background: #f0ebfc;
}
.pick-all {
  background: transparent;
}
.settlement {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.balances {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 146px), 1fr));
}
.balance-card {
  display: grid;
  grid-template-columns: 28px minmax(0, 1fr);
  gap: 6px 8px;
  align-items: center;
  padding: 10px 12px;
  min-width: 0;
}
.balance-card > div:first-child {
  width: 28px;
  height: 28px;
}
.balance-card > .min-w-0 {
  display: contents;
}
.balance-card p:last-child {
  grid-column: 1 / -1;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}
.pay-list {
  order: -1;
}
.pay-list h2 {
  font-weight: 700;
  font-size: 18px;
  margin-bottom: 10px;
}
.pay-row,
.book-row,
.book-sheet header {
  display: flex;
  align-items: center;
  gap: 10px;
  justify-content: space-between;
  padding: 10px 0;
}
.pay-row {
  padding: 10px 12px;
  border: 1px solid #ded3f3;
  border-radius: 16px;
  background: white;
}
.pay-row div {
  display: grid;
  gap: 3px;
  font-size: 15px;
  overflow-wrap: anywhere;
}
.pay-row b {
  font-size: 19px;
  color: #623ab2;
}
.pay-row button {
  flex: none;
}
.paid {
  margin-top: 12px;
}
.paid summary {
  font-weight: 600;
  color: #166a5f;
  padding: 10px 0;
  cursor: pointer;
}
.book-sheet {
  width: min(100%, 560px);
  margin: auto;
  padding: 0 18px 18px;
  color: #281b42;
}
.book-sheet header {
  background: white;
  position: sticky;
  top: 0;
  z-index: 1;
  font-weight: 700;
}
.book-sheet p,
.book-row small {
  display: block;
  font-size: 13px;
  color: #685b79;
  margin: 7px 0;
}
.book-sheet input {
  border: 1px solid #d4c7ef;
  padding: 10px;
  width: 100%;
  border-radius: 10px;
}
.book-sheet .purple {
  width: 100%;
  background: #6040b3;
  color: #fff;
  min-height: 46px;
  margin: 10px 0;
  border-radius: 12px;
  font-weight: 600;
}
.book-sheet button:disabled {
  opacity: 0.5;
}
.book-row {
  border-bottom: 1px solid #eee;
}
.book-row > button:first-child {
  background: white;
  flex: 1;
  text-align: left;
  overflow-wrap: anywhere;
}
.book-row span {
  flex: none;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  color: white;
  font-weight: 700;
}
@media (min-width: 780px) {
  .settlement {
    display: grid;
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
    align-items: start;
  }
  .pay-list {
    grid-row: span 2;
  }
}
</style>
