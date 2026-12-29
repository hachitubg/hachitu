<script setup lang="ts">
import ShareResult from './ShareResult.vue'
import { computed, nextTick, ref, toRefs } from 'vue'
import { searchKey } from './wheelLabels'
const props = defineProps<{
  game: string
  names: string[]
  wins: { name: string; slot: number }[]
  winner: number | undefined
  done: boolean
  tint?: (i: number) => string
}>()
const { names, wins } = toRefs(props)
const n = computed(() => names.value.length)
const emit = defineEmits<{ back: [] }>()
const showing = ref(false)
const popup = ref<HTMLDialogElement>()
const view = ref<'Danh sách' | 'Đã chọn' | 'Kết quả'>('Danh sách')
const query = ref('')
const rows = computed(() => {
  const list =
    view.value === 'Đã chọn'
      ? wins.value.map((row, i) => ({ ...row, order: i + 1 })).reverse()
      : names.value.map((name, i) => ({ name, slot: i, order: i + 1 }))
  const key = searchKey(query.value)
  return key
    ? list.filter((row) => searchKey(row.name).includes(key) || String(row.order) === key)
    : list
})
async function open(which: typeof view.value) {
  view.value = which
  query.value = ''
  showing.value = true
  await nextTick()
  popup.value?.showModal()
}

defineExpose({ open })
</script>
<template>
  <dialog
    class="wheel-dialog"
    @close="showing = false"
    ref="popup"
    aria-labelledby="draw-heading"
    @click.self="popup?.close()"
  >
    <div v-if="showing" class="dialog-body">
      <div class="line">
        <h2 id="draw-heading">{{ view }}</h2>
        <button aria-label="Đóng" @click="popup?.close()">×</button>
      </div>
      <template v-if="view === 'Kết quả'">
        <ShareResult v-if="winner !== undefined" :title="game" :names="[names[winner]!]" />
        <p class="full">{{ winner === undefined ? '' : names[winner] }}</p>
      </template>
      <template v-else>
        <input
          type="search"
          v-if="(view === 'Danh sách' ? n : wins.length) > 6"
          v-model="query"
          placeholder="Tìm theo tên hoặc số thứ tự"
          aria-label="Tìm kiếm"
        />
        <div class="entries-scroll" :key="view + query">
          <p v-if="!rows.length">
            {{ query ? 'Không tìm thấy kết quả.' : 'Chưa có kết quả.' }}
          </p>
          <div
            v-for="row in rows"
            :key="row.order"
            class="entry"
            :class="{ highlight: view === 'Danh sách' && winner === row.slot }"
          >
            <b :style="view === 'Danh sách' ? { background: tint?.(row.slot) } : {}">{{
              row.order
            }}</b>
            <div>
              {{ row.name
              }}<small v-if="view === 'Danh sách' && winner === row.slot">Vừa trúng</small
              ><small v-else-if="view === 'Danh sách' && done">Còn lại</small>
            </div>
          </div>
        </div>
        <button v-if="view === 'Danh sách'" class="go" @click="emit('back')">Đổi danh sách</button>
      </template>
    </div>
  </dialog>
</template>
<style scoped>
.random dialog.wheel-dialog {
  padding: 0;
  max-height: 88dvh;
  overflow: hidden;
  text-align: left;
}
.dialog-body {
  display: flex;
  flex-direction: column;
  max-height: 86dvh;
  padding: 16px;
  gap: 10px;
}
.dialog-body .line button {
  font-size: 22px;
}
.entries-scroll,
.full {
  overflow: auto;
  overscroll-behavior: contain;
  overflow-wrap: anywhere;
}
.entry {
  display: flex;
  gap: 10px;
  align-items: start;
  padding: 11px 6px;
  border-top: 1px solid #ede6f7;
}
.entry b {
  min-width: 34px;
  text-align: center;
  background: #ede3ff;
  border-radius: 10px;
  font-size: 14px;
  padding: 3px;
}
.entry div {
  min-width: 0;
  flex: 1;
  white-space: pre-wrap;
}
.entry small {
  display: block;
  color: #6729ae;
  font-weight: 700;
}
.highlight {
  background: #fff6d7;
}
.full {
  font-size: 20px;
  line-height: 1.5;
  padding: 12px;
  background: #fff5d3;
  border-radius: 10px;
  white-space: pre-wrap;
}
</style>
