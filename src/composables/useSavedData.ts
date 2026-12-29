import { ref } from 'vue'
import { useStorage } from '@vueuse/core'

// Keep the existing storage format and cross-tab updates. Never report an in-memory
// change as saved if the browser refused the write.
export function useSavedData<T extends object>(key: string, initial: T, compact?: (data: T) => T) {
  const saveWarning = ref('')
  let loading = true
  let readFailed = false
  const data = useStorage<T>(key, initial, undefined, {
    writeDefaults: false,
    eventFilter(write) {
      if (readFailed) return
      saveWarning.value = ''
      return write()
    },
    onError(error) {
      if (loading) {
        readFailed = true
        saveWarning.value =
          'Không đọc được dữ liệu cũ. Kiểm tra quyền lưu và tải lại trước khi nhập.'
        return
      }
      handleFailure(error)
    },
  })
  loading = false

  function handleFailure(error: unknown) {
    if (compact && error instanceof DOMException && error.name === 'QuotaExceededError') {
      try {
        localStorage.setItem(key, JSON.stringify(compact(data.value)))
        saveWarning.value = 'Đã lưu sổ chi tiêu. Máy thiếu chỗ lưu ảnh đại diện và mã QR.'
        return
      } catch {
        // Even the smaller copy could not be saved. Keep the full session in memory.
      }
    }
    saveWarning.value = 'Chưa lưu được thay đổi. Đừng đóng trang. Kiểm tra dung lượng và quyền lưu.'
  }

  function retrySave() {
    if (readFailed) return
    try {
      localStorage.setItem(key, JSON.stringify(data.value))
      saveWarning.value = ''
    } catch (error) {
      handleFailure(error)
    }
  }

  return { data, saveWarning, retrySave: readFailed ? undefined : retrySave }
}
