<script setup lang="ts">
import { ref, shallowRef, onScopeDispose } from 'vue'
import { Icon } from '@iconify/vue'
import { useObjectUrl } from '@vueuse/core'

const emit = defineEmits<{ notice: [message: string] }>()
const dialog = ref<HTMLDialogElement>()
const pending = shallowRef<File>()
const url = useObjectUrl(pending)
const sharing = ref(false)
let disposed = false
function close() {
  dialog.value?.close()
  pending.value = undefined
}
function canSend(file: File) {
  try {
    return typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] }) === true
  } catch {
    return false
  }
}
async function send(file: File) {
  if (sharing.value) return
  sharing.value = true
  try {
    await navigator.share({ files: [file] })
    close()
    emit('notice', 'Đã chuyển ảnh cho hệ thống.')
  } catch (err) {
    if (disposed) return
    if (err instanceof Error && err.name === 'AbortError') return
    fallback(file)
  } finally {
    sharing.value = false
  }
}
function fallback(file: File) {
  pending.value = file
  if (!dialog.value?.open) dialog.value?.showModal()
}
function downloaded() {
  emit('notice', 'Đã yêu cầu tải ảnh. Kiểm tra mục Tải xuống.')
}
async function save(blob: Blob, name: string) {
  if (disposed || sharing.value) return
  const file = new File([blob], name, { type: blob.type })
  const apple =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  if (apple) {
    if (canSend(file)) await send(file)
    else fallback(file)
    return
  }
  const link = document.createElement('a')
  if (!('download' in link)) {
    fallback(file)
    return
  }
  const href = URL.createObjectURL(file)
  link.href = href
  link.download = name
  document.body.append(link)
  try {
    link.click()
    downloaded()
  } finally {
    link.remove()
    // Revoking immediately can cancel a download on mobile.
    setTimeout(() => URL.revokeObjectURL(href), 30000)
  }
}
defineExpose({ save })
onScopeDispose(() => {
  disposed = true
  close()
})
</script>
<template>
  <dialog ref="dialog" aria-label="Lưu ảnh" class="image-save" @cancel="close">
    <template v-if="pending">
      <header>
        <strong>Lưu ảnh</strong
        ><button aria-label="Đóng" @click="close"><Icon icon="lucide:x" width="22" /></button>
      </header>
      <img :src="url" alt="Ảnh đã chỉnh sửa" />
      <p>Nhấn giữ ảnh và chọn “Lưu hình ảnh” nếu có, hoặc tải ảnh về máy.</p>
      <button v-if="canSend(pending)" :disabled="sharing" @click="send(pending)">
        Mở menu chia sẻ
      </button>
      <a :href="url" :download="pending.name" @click="downloaded">Tải ảnh về máy</a>
    </template>
  </dialog>
</template>
<style scoped>
.image-save {
  margin: auto;
  padding: 0 16px max(16px, env(safe-area-inset-bottom));
  overflow-y: auto;
  overscroll-behavior: contain;
  border: 0;
  border-radius: 20px;
  width: min(92vw, 380px);
  max-height: 90dvh;
  color: #232031;
  background: white;
}
.image-save::backdrop {
  background: #151025a8;
}
header {
  position: sticky;
  top: 0;
  background: white;
  padding-block: 6px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
header button {
  min-width: 44px;
  background: #f3effb;
}
img {
  width: 100%;
  max-height: min(42dvh, max(100px, 90dvh - 240px));
  object-fit: contain;
  border-radius: 10px;
  -webkit-touch-callout: default;
  user-select: auto;
}
p {
  font-size: 14px;
  margin: 10px 0;
}
button,
a {
  min-height: 44px;
  display: grid;
  place-items: center;
  font-weight: 600;
}
.image-save > button {
  background: #6740bf;
  border-radius: 12px;
  color: white;
  width: 100%;
}
a {
  color: #6740bf;
}
</style>
