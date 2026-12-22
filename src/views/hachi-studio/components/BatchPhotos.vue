<script setup lang="ts">
import { computed, onMounted, onScopeDispose, ref } from 'vue'
import { useObjectUrl } from '@vueuse/core'
import { Icon } from '@iconify/vue'
import { photoArchive, type BatchOptions } from '../utils/batch'

const props = defineProps<{
  renderPhoto: (file: File | undefined, options: BatchOptions) => Promise<Blob>
  hasText: boolean
  hasEffect: boolean
  hasCrop: boolean
  look: string
}>()
const emit = defineEmits<{ close: [] }>()
const modal = ref<HTMLDialogElement>()
const input = ref<HTMLInputElement>()
const files = ref<File[]>([])
const options = ref<BatchOptions>({
  includeMaster: false,
  crop: false,
  text: false,
  effects: props.hasEffect,
})
const total = computed(() => files.value.length + Number(options.value.includeMaster))
const running = ref(false)
const done = ref(0)
const notice = ref('')
const failures = ref<string[]>([])
const output = ref<Blob>()
const url = useObjectUrl(output)
let canceled = false
onMounted(() => modal.value?.showModal())
onScopeDispose(() => {
  canceled = true
})
function close() {
  if (running.value) {
    canceled = true
    return
  }
  modal.value?.close()
  emit('close')
}
function select(items: FileList | null) {
  if (!items?.length || running.value) return
  const images = Array.from(items).filter((f) => f.type.startsWith('image/'))
  if (!images.length || images.length > 50) {
    notice.value = 'Chọn từ 1 đến 50 ảnh mỗi lần.'
    return
  }
  files.value = images
  notice.value = images.length === items.length ? '' : 'Đã bỏ qua tệp không phải ảnh.'
  failures.value = []
  output.value = undefined
}
async function process() {
  if (!files.value.length || running.value) return
  running.value = true
  canceled = false
  done.value = 0
  notice.value = ''
  failures.value = []
  const zip = photoArchive()
  const queue = options.value.includeMaster ? [undefined, ...files.value] : files.value
  let size = 0
  try {
    for (const [i, file] of queue.entries()) {
      if (canceled) break
      const name = file?.name ?? 'Ảnh mẫu đã chỉnh'
      let blob: Blob
      try {
        blob = await props.renderPhoto(file, options.value)
      } catch (err) {
        failures.value.push(name + ' · ' + (err instanceof Error ? err.message : 'Không thể xử lý'))
        done.value++
        continue
      }
      if (canceled) break
      size += blob.size
      if (size > 300 * 1024 * 1024) throw Error('Bộ ảnh vượt 300 MB. Hãy chia thành nhóm nhỏ hơn.')
      await zip.add(i, name, blob)
      done.value++
      await new Promise((resolve) => setTimeout(resolve, 0))
    }
    if (canceled) notice.value = 'Đã dừng xử lý.'
    else if (done.value === failures.value.length) notice.value = 'Không xuất được ảnh nào.'
    else output.value = zip.finish()
  } catch (err) {
    notice.value = err instanceof Error ? err.message : 'Không tạo được tệp ZIP.'
  } finally {
    running.value = false
  }
}
</script>
<template>
  <dialog ref="modal" aria-labelledby="batch-heading" @cancel.prevent="close">
    <header>
      <h2 id="batch-heading">Áp dụng cho nhiều ảnh</h2>
      <button aria-label="Đóng" v-if="!running" @click="close">
        <Icon icon="lucide:x" width="20" />
      </button>
    </header>
    <template v-if="!output && !running">
      <button
        class="pick"
        @click="input?.click()"
        @dragover.prevent
        @drop.prevent="select($event.dataTransfer?.files ?? null)"
      >
        <Icon icon="lucide:image-plus" width="26" />
        {{ files.length ? files.length + ' ảnh · Chọn lại' : 'Chọn ảnh hoặc kéo thả vào đây' }}
        <small>Tối đa 50 ảnh, mỗi ảnh dưới 30 MB</small>
      </button>
      <input
        hidden
        type="file"
        accept="image/*"
        multiple
        ref="input"
        @change="select(input?.files ?? null)"
      />
      <p>
        Bộ lọc <strong>{{ look }}</strong> và các thông số màu hiện tại sẽ được áp dụng cho từng
        ảnh.
      </p>
      <label v-if="hasEffect"
        ><input v-model="options.effects" type="checkbox" />Hiệu ứng và làm nét</label
      >
      <label v-if="hasCrop"
        ><input v-model="options.crop" type="checkbox" />Dùng cùng tỷ lệ cắt và vị trí khung</label
      >
      <label v-if="hasText"
        ><input v-model="options.text" type="checkbox" />Thêm cùng chữ và sticker</label
      >
      <label
        ><input v-model="options.includeMaster" type="checkbox" />Đưa cả ảnh đang chỉnh vào
        ZIP</label
      >
      <small
        >Mặc định giữ tỷ lệ từng ảnh. Chỉnh khuôn mặt, tách nền và xóa vật chỉ áp dụng cho ảnh đang
        chỉnh.</small
      >
    </template>
    <div v-else-if="running" role="status">
      <p>Đang xử lý {{ done }} / {{ total }} ảnh</p>
      <progress :value="done" :max="total"></progress>
    </div>
    <p v-else role="status">Đã xuất {{ done - failures.length }} / {{ total }} ảnh.</p>
    <p v-if="notice" role="alert">{{ notice }}</p>
    <details v-if="failures.length">
      <summary>{{ failures.length }} ảnh bị bỏ qua</summary>
      <small v-for="(reason, i) in failures" :key="i">{{ reason }}</small>
    </details>
    <footer>
      <button @click="running ? close() : output ? (output = undefined) : close()">
        {{ running ? 'Dừng' : output ? 'Chọn lại' : 'Hủy' }}
      </button>
      <a v-if="output" :href="url" download="HACHITU.zip">Tải ZIP</a>
      <button class="primary" v-else-if="!running" :disabled="!files.length" @click="process">
        Xuất {{ total || '' }} ảnh
      </button>
    </footer>
  </dialog>
</template>
<style scoped>
dialog {
  margin: auto;
  padding: 24px;
  border: 0;
  border-radius: 20px;
  width: min(480px, 94vw);
  max-height: 90dvh;
  color: #262138;
  background: white;
  font-size: 14px;
  overflow-wrap: anywhere;
}
dialog::backdrop {
  background: #14121db0;
  backdrop-filter: blur(5px);
}
header,
footer,
button,
label,
a {
  display: flex;
  align-items: center;
  gap: 10px;
}
header {
  justify-content: space-between;
}
h2 {
  font-size: 19px;
  font-weight: 750;
}
button,
a {
  justify-content: center;
  min-height: 42px;
  min-width: 40px;
  font-weight: 600;
}
.pick {
  margin: 14px 0;
  padding: 20px 12px;
  flex-direction: column;
  border: 1px dashed #9683c5;
  background: #f7f4ff;
  color: #5933af;
  width: 100%;
}
p,
details {
  margin: 14px 0;
  line-height: 1.6;
}
small {
  display: block;
  color: #645e76;
  font-size: 13px;
  line-height: 1.5;
  font-weight: 400;
}
label {
  min-height: 38px;
}
input,
progress {
  accent-color: #6740bf;
}
input {
  width: 17px;
  height: 17px;
}
progress {
  width: 100%;
}
footer {
  justify-content: flex-end;
  gap: 16px;
  margin-top: 20px;
}
.primary,
a {
  background: #6740bf;
  color: white;
  padding: 0 20px;
  border-radius: 12px;
}
button:disabled {
  opacity: 0.45;
}
</style>
