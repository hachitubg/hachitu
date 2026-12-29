import { ref } from 'vue'

export function useShareCopy() {
  const message = ref('')
  const manualCopy = ref('')
  const copying = ref(false)
  function clearCopy() {
    message.value = ''
    manualCopy.value = ''
  }
  async function copyShare(text: string, success: string) {
    clearCopy()
    copying.value = true
    try {
      await navigator.clipboard.writeText(text)
      message.value = success
    } catch {
      manualCopy.value = text
      message.value = 'Trình duyệt chặn sao chép. Chạm vào ô bên dưới rồi chọn Sao chép.'
    } finally {
      copying.value = false
    }
  }
  return { copyShare, message, manualCopy, copying, clearCopy }
}
