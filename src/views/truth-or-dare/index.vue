<script setup lang="ts">
import { ask } from '@/composables/usePrompt'
import { computed, ref, nextTick } from 'vue'
import { useStorage } from '@vueuse/core'
import {
  createDraw,
  parseDeck,
  promptFor,
  key,
  poolFor,
  type Deck,
  type Card,
  type Kind,
} from './game'

import { collections } from './collections'
import PixelIcon from '@/components/home/PixelIcon.vue'
import SiteBrand from '@/components/SiteBrand.vue'
const personal = ref<Deck[]>([])
const decks = computed(() => [
  ...personal.value,
  ...collections.map((d) => ({
    ...d,
    name: personal.value.some((c) => c.name === d.name) ? d.name + ' · HACHITU' : d.name,
  })),
])
const custom = (d: Deck) => personal.value.includes(d)
let touch: Touch | undefined
function swipe(e: TouchEvent) {
  const end = e.changedTouches[0]
  if (
    touch &&
    end &&
    Math.abs(touch.clientX - end.clientX) > 65 &&
    Math.abs(touch.clientY - end.clientY) < 45
  )
    next()
  touch = undefined
}
const storageError = ref('')
try {
  const data = JSON.parse(localStorage.getItem(key) ?? '[]')
  personal.value = data.map((d: unknown) => parseDeck(JSON.stringify(d)))
} catch {
  storageError.value =
    'Không đọc được bộ bài đã lưu. Hãy kiểm tra quyền lưu trữ của trình duyệt rồi tải lại trang.'
}
const selected = ref(decks.value[0] ? [decks.value[0].name] : [])
const chosen = computed(() => decks.value.filter((d) => selected.value.includes(d.name)))
const sizes = computed(() => ({
  truth: poolFor(chosen.value, 'truth').length,
  dare: poolFor(chosen.value, 'dare').length,
}))
const count = computed(() => sizes.value.truth + sizes.value.dare)
const both = useStorage('hachitu.truth.showBoth', false)
const turn = ref(0)
const card = ref<Card>()
const options = ref<Card[]>([])
const canRedraw = computed(() =>
  both.value
    ? sizes.value.truth > 1 || sizes.value.dare > 1
    : card.value && sizes.value[card.value.type] > 1,
)
let draw: ReturnType<typeof createDraw>
function deal() {
  card.value = undefined
  options.value = both.value ? [draw('truth'), draw('dare')] : []
  window.scrollTo(0, 0)
}
function start() {
  draw = createDraw(chosen.value)
  turn.value = 1
  deal()
}
function act(kind: Kind | 'random') {
  card.value = draw(kind === 'random' ? (Math.random() < 0.5 ? 'truth' : 'dare') : kind)
}
function redraw() {
  if (both.value) deal()
  else if (card.value) act(card.value.type)
}
function next() {
  turn.value++
  deal()
}
const modal = ref<HTMLDialogElement>()
const preview = ref<Deck>()
const editing = ref('')
const topic = ref('')
const prompt = computed(() => promptFor(topic.value))
const raw = ref('')
const title = ref('')
const truth = ref('')
const dare = ref('')
const error = ref('')
const step = ref<'ai' | 'manual'>('ai')
const copied = ref(false)
const copyFailed = ref(false)
async function copyPrompt() {
  copyFailed.value = false
  try {
    await navigator.clipboard.writeText(prompt.value)
    error.value = ''
    copied.value = true
  } catch {
    copied.value = false
    copyFailed.value = true
    modal.value?.querySelector('textarea[readonly]')?.scrollIntoView({ block: 'center' })
  }
}
async function show(deck?: Deck) {
  error.value = ''
  preview.value = deck
  await nextTick()
  modal.value?.showModal()
  if (modal.value) modal.value.scrollTop = 0
}
function fill(d?: Deck) {
  title.value = d?.name ?? ''
  truth.value = d?.truth.join('\n') ?? ''
  dare.value = d?.dare.join('\n') ?? ''
}
function edit(d?: Deck, mode: 'manual' | 'ai' = 'manual') {
  editing.value = d?.name ?? ''
  step.value = mode
  raw.value = ''
  copied.value = false
  copyFailed.value = false
  topic.value = ''
  fill(d)
  show()
}
function setStep(s: 'manual' | 'ai') {
  step.value = s
  error.value = ''
}
async function read() {
  try {
    const deck = parseDeck(raw.value)
    if (
      (title.value || truth.value || dare.value) &&
      !(await ask('Thay phần đang tự nhập bằng bộ bài vừa dán?'))
    )
      return
    fill(deck)
    step.value = 'manual'
    error.value = ''
    if (modal.value) modal.value.scrollTop = 0
  } catch (e) {
    error.value = (e as Error).message
  }
}
function persist(list: Deck[]) {
  if (storageError.value) {
    error.value = storageError.value
    return false
  }
  try {
    localStorage.setItem(key, JSON.stringify(list))
    personal.value = list
    return true
  } catch {
    error.value = 'Không lưu được. Kiểm tra dung lượng và quyền lưu dữ liệu của trình duyệt.'
    return false
  }
}
function save() {
  const split = (s: string) =>
    s
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
  try {
    const d = parseDeck(
      JSON.stringify({ name: title.value, truth: split(truth.value), dare: split(dare.value) }),
    )
    if (
      decks.value.some(
        (x) => x.name !== editing.value && x.name.toLowerCase() === d.name.toLowerCase(),
      )
    )
      throw Error('Tên bộ bài đã có, bạn chọn tên khác nhé.')
    if (!persist([d, ...personal.value.filter((x) => x.name !== editing.value)])) return
    selected.value = [d.name]
    modal.value?.close()
    window.scrollTo(0, 0)
  } catch (e) {
    error.value = (e as Error).message
  }
}
async function remove(d: Deck) {
  if (!(await ask('Xóa bộ “' + d.name + '” khỏi máy này?'))) return
  if (!persist(personal.value.filter((x) => x.name !== d.name))) return
  selected.value = selected.value.filter((n) => n !== d.name)
  modal.value?.close()
}
function toggle(d: Deck) {
  selected.value = selected.value.includes(d.name)
    ? selected.value.filter((n) => n !== d.name)
    : [...selected.value, d.name]
  modal.value?.close()
}
</script>
<template>
  <main class="party">
    <header>
      <SiteBrand arcade icon-only />
      <h1>Thật hay Thách</h1>
      <button v-if="!turn" class="small" @click="edit()">＋ Tạo bộ bài</button>
    </header>
    <section v-if="storageError">
      <p role="alert">{{ storageError }}</p>
    </section>
    <section v-else-if="!turn" class="library">
      <div class="row">
        <h2>Chọn bộ bài</h2>
        <button
          class="small"
          v-if="decks.length > 1"
          @click="selected = selected.length === decks.length ? [] : decks.map((d) => d.name)"
        >
          {{ selected.length === decks.length ? 'Bỏ chọn' : 'Chọn tất cả' }}
        </button>
      </div>
      <div class="gridpacks">
        <div
          v-for="d in decks"
          :key="d.name"
          class="pack"
          :class="{ selected: selected.includes(d.name) }"
        >
          <label
            ><input type="checkbox" v-model="selected" :value="d.name" /><span
              class="cover"
              :style="{ backgroundColor: 'shade' in d ? String(d.shade) : '#325b59' }"
              ><PixelIcon :name="'art' in d ? String(d.art) : 'gem'" /></span
            ><b>{{ d.name }}</b
            ><small>{{ d.truth.length }} Thật · {{ d.dare.length }} Thách</small></label
          >
          <button class="small" :aria-label="'Xem ' + d.name" @click="show(d)">
            Xem {{ d.truth.length + d.dare.length }} lá ›
          </button>
        </div>
      </div>
      <div class="bottom">
        <label class="two"
          ><input type="checkbox" v-model="both" />Lật cả Thật và Thách để chọn</label
        >
        <button class="primary full" :disabled="!count" @click="start">
          {{ count ? 'Chơi ngay · ' + count + ' lá' : 'Chọn ít nhất một bộ' }}
        </button>
        <p class="help">Chuyền điện thoại cho nhau sau mỗi lượt.</p>
      </div>
    </section>
    <section v-else class="play">
      <div class="turn">
        Lượt {{ turn }}
        <h2 v-if="!card">{{ both ? 'Chạm vào lá bạn chọn' : 'Bạn chọn gì?' }}</h2>
      </div>
      <div :key="turn" v-if="both && !card" class="choices" aria-live="polite">
        <button
          v-for="item in options"
          :key="item.type + item.text"
          :class="item.type"
          @click="card = item"
        >
          <b>{{ item.type === 'truth' ? 'Thật' : 'Thách' }}</b
          ><span>{{ item.text }}</span>
        </button>
      </div>
      <template v-else-if="!card">
        <div class="pair" :key="turn">
          <button
            v-for="kind in ['truth', 'dare'] as const"
            :key="kind"
            :class="kind"
            @click="act(kind)"
          >
            <svg
              width="60"
              height="60"
              viewBox="0 0 16 16"
              shape-rendering="crispEdges"
              aria-hidden="true"
            >
              <path
                v-if="kind === 'truth'"
                fill="#ff8fae"
                d="M2 3h4v1h1v1h2V4h1V3h4v1h1v5h-2v2h-2v2H9v1H7v-1H5v-2H3V9H1V4h1Z"
              />
              <path v-else fill="#ffda64" d="M8 1h5l-4 5h5L4 16l2-7H2Z" />
              <path fill="#fff" :d="kind === 'truth' ? 'M3 5h3v1H4v2H3Z' : 'M9 2h2L8 5H7Z'" /></svg
            >{{ kind === 'truth' ? 'Thật' : 'Thách' }}
          </button>
        </div>
        <button class="lucky full" @click="act('random')">Ngẫu nhiên</button>
      </template>
      <template v-else>
        <article
          @touchstart="touch = $event.touches[0]"
          @touchend="swipe"
          @touchcancel="touch = undefined"
          :key="card.text"
          :class="card.type"
          aria-live="polite"
        >
          <b>{{ card.type === 'truth' ? 'Thật' : 'Thách' }}</b>
          <p>{{ card.text }}</p>
          <small>{{ card.name }} · Vuốt để sang lượt</small>
        </article>
        <button class="primary full" @click="next">Chuyền máy · Lượt tiếp</button>
      </template>
      <div class="row">
        <button v-if="canRedraw" class="small" @click="redraw">Bốc lại</button>
        <button v-if="!card" class="small" @click="next">Bỏ qua lượt</button>
        <button class="small" @click="start">Chơi lại</button>
        <button class="small" @click="turn = 0">Đổi bộ bài</button>
      </div>
    </section>
    <dialog ref="modal" aria-labelledby="sheet-title">
      <div class="row top">
        <h2 id="sheet-title">
          {{ preview?.name ?? (editing ? 'Sửa bộ bài' : 'Tạo bộ bài riêng') }}
        </h2>
        <button aria-label="Đóng" @click="modal?.close()">✕</button>
      </div>
      <template v-if="preview">
        <div v-if="custom(preview)" class="row">
          <button class="small" @click="edit(preview)">Chỉnh sửa</button
          ><button class="small" @click="remove(preview)">Xóa bộ bài</button>
        </div>
        <div v-for="k in ['truth', 'dare'] as const" :key="k">
          <h3>{{ k === 'truth' ? 'Thật' : 'Thách' }} · {{ preview[k].length }}</h3>
          <ol>
            <li v-for="s in preview[k]" :key="s">{{ s }}</li>
          </ol>
        </div>
        <div class="bottom">
          <button class="primary full" @click="toggle(preview)">
            {{ selected.includes(preview.name) ? 'Bỏ chọn bộ này' : 'Chọn bộ này' }}
          </button>
        </div>
      </template>
      <template v-else>
        <nav v-if="!editing">
          <button :aria-pressed="step === 'ai'" @click="setStep('ai')">Dùng AI</button
          ><button :aria-pressed="step === 'manual'" @click="setStep('manual')">Tự nhập</button>
        </nav>
        <template v-if="step === 'ai'">
          <label
            >1. Chủ đề<input
              v-model="topic"
              @input="copied = false"
              placeholder="Ví dụ: Hội bạn thân"
              maxlength="100"
          /></label>
          <label
            >2. Sao chép prompt và gửi cho AI<textarea
              :value="prompt"
              readonly
              rows="6"
              @focus="($event.target as HTMLTextAreaElement).select()"
            />
          </label>
          <p v-if="copyFailed" role="alert">Nhấn giữ đoạn prompt rồi chọn Sao chép.</p>
          <button class="full lucky" @click="copyPrompt">
            {{ copied ? 'Đã sao chép' : 'Sao chép prompt' }}
          </button>
          <label
            >3. Dán kết quả AI<textarea
              v-model="raw"
              rows="4"
              placeholder="Dán JSON từ ChatGPT, Gemini…"
            />
          </label>
          <button class="primary full" :disabled="!raw.trim()" @click="read">
            Xem và chỉnh sửa
          </button>
        </template>
        <template v-else>
          <label
            >Tên bộ bài<input v-model="title" maxlength="48" placeholder="Ví dụ: Sinh nhật Tú"
          /></label>
          <p>Mỗi dòng một lá. Cần ít nhất một lá mỗi loại.</p>
          <label
            >Thật<textarea
              v-model="truth"
              rows="5"
              placeholder="Bạn từng nhận món quà nào bất ngờ nhất?"
            />
          </label>
          <label
            >Thách<textarea
              v-model="dare"
              rows="5"
              placeholder="Hát mừng sinh nhật bằng giọng robot."
            />
          </label>
          <button class="primary full" @click="save">Lưu và chọn bộ này</button>
        </template>
        <p class="help">Bộ riêng chỉ lưu trong trình duyệt trên máy này.</p>
      </template>
      <p role="alert" v-if="error">{{ error }}</p>
    </dialog>
  </main>
</template>
<style scoped src="./party.css"></style>
