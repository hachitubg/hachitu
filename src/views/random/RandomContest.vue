<script setup lang="ts">
import { computed, ref } from 'vue'
import { useStorage } from '@vueuse/core'
import { lines } from './engine'
import WheelGame from './WheelGame.vue'
import RaceGame from './RaceGame.vue'
import PrizeGame from './PrizeGame.vue'
const sub = defineModel<string>({ required: true })
const emit = defineEmits<{ result: [string] }>()
const modes = ['Vòng quay', 'Đua thú', 'Lật ô', 'Thả bi']
const limits = [100, 12, 100, 48]
const mode = ref(1),
  text = useStorage('random.entries', 'Tú\nMinh\nLan\nHương')
const lists = useStorage<{ name: string; text: string }[]>('random.saved', [])
const names = computed(() => lines(text.value))
const message = ref('')
const exclude = ref(false)
const max = computed(() => limits[mode.value]!)
const spinning = computed(() => mode.value === 0)
const count = computed(() => names.value.length)
function clearEntries() {
  text.value = ''
  message.value = ''
}
function save() {
  if (!text.value.trim()) return
  const name = prompt('Tên danh sách')?.trim()
  if (!name) return
  if (
    lists.value.some((l) => l.name === name && l.text !== text.value) &&
    !confirm('Tên này đã có. Thay thế danh sách đã lưu?')
  )
    return
  lists.value = [{ name, text: text.value }, ...lists.value.filter((l) => l.name !== name)]
}
async function paste() {
  try {
    const pasted = await navigator.clipboard.readText()
    if (!pasted.trim()) {
      message.value = 'Không có nội dung để dán. Danh sách cũ vẫn được giữ.'
      return
    }
    text.value = pasted
    message.value = ''
  } catch {
    message.value = 'Nhấn giữ ô nhập để dán danh sách.'
  }
}
function enter() {
  window.scrollTo(0, 0)
  message.value = ''
  sub.value = modes[mode.value]!
}
</script>
<template>
  <template v-if="!sub">
    <div class="panel entries">
      <div class="line">
        <b>Mỗi dòng một lựa chọn</b>
        <div>
          <button aria-label="Dán" @click="paste">Dán</button
          ><button @click="save" :disabled="!count">Lưu</button>
        </div>
      </div>
      <p v-if="message" role="alert">{{ message }}</p>
      <textarea
        @input="message = ''"
        v-model="text"
        rows="4"
        aria-label="Danh sách"
        placeholder="Nhập hoặc dán danh sách…"
      />
      <div class="line">
        <small>{{ count }} lựa chọn</small
        ><button :disabled="!text" @click="clearEntries">Xóa hết</button>
      </div>
      <details v-if="lists.length">
        <summary>Đã lưu ({{ lists.length }})</summary>
        <div v-for="(l, i) in lists" :key="l.name" class="line">
          <button @click="text = l.text">{{ l.name }}</button
          ><button aria-label="Xóa danh sách" @click="lists.splice(i, 1)">×</button>
        </div>
      </details>
    </div>
    <h2>Cách chọn</h2>
    <div class="modes">
      <button v-for="(m, i) in modes" :key="m" :aria-pressed="mode === i" @click="mode = i">
        <span aria-hidden="true" :class="['loot item3', 'animal', 'loot item6', 'orb'][i]" />{{ m }}
      </button>
    </div>
    <label class="line">Loại người đã trúng<input v-model="exclude" type="checkbox" /></label>
    <p v-if="count < 2 || count > max" role="alert">
      Nhập từ 2 đến {{ max }} dòng cho {{ modes[mode] }}.
    </p>
    <button class="go" :disabled="count < 2 || count > max" @click="enter">Tiếp tục</button>
  </template>
  <RaceGame
    v-else-if="mode === 1"
    :entries="names"
    :exclude="exclude"
    @result="emit('result', $event)"
    @back="sub = ''"
  />
  <WheelGame
    v-else-if="spinning"
    :entries="names"
    :exclude="exclude"
    @result="emit('result', $event)"
    @back="sub = ''"
  />
  <PrizeGame
    v-else
    :flip="mode === 2"
    :entries="names"
    :exclude="exclude"
    @result="emit('result', $event)"
    @back="sub = ''"
  />
</template>
