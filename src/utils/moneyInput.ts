export function parseVNDInput(value: string) {
  const digits = value.replace(/\D/g, '')
  return digits ? Number(digits) : 0
}

// Count digits rather than characters. Adding a thousands separator should not
// move the cursor to the end while correcting a price in the middle.
export function handleVNDInput(event: Event): string {
  const input = event.target as HTMLInputElement
  const digitsBefore = input.value
    .slice(0, input.selectionStart ?? input.value.length)
    .replace(/\D/g, '')
  const amount = parseVNDInput(input.value)
  const formatted = amount ? amount.toLocaleString('vi-VN') : ''
  let caret = 0
  let remaining = digitsBefore.replace(/^0+/, '').length
  while (remaining > 0 && caret < formatted.length) {
    if (formatted[caret] !== '.') remaining--
    caret++
  }
  input.value = formatted
  input.setSelectionRange(caret, caret)
  return formatted
}
