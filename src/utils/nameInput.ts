import { nextTick } from 'vue'

export function focusName(index: number) {
  void nextTick(() => document.getElementById('setup-name-' + index)?.focus())
}

export function nextName(event: KeyboardEvent, index: number, count: number) {
  if (event.isComposing) return
  if (index + 1 < count) focusName(index + 1)
  else (event.target as HTMLInputElement).blur()
}
