import { expect, it } from 'vitest'
import { handleVNDInput } from './moneyInput'

it.each([
  ['12345', 5, '12.345', 6],
  ['123.4456', 5, '1.234.456', 5],
  ['12.300', 2, '12.300', 2],
  ['0', 1, '', 0],
])('preserves digit position while entering %s', (value, caret, formatted, expected) => {
  const input = document.createElement('input')
  input.value = value
  input.setSelectionRange(caret, caret)
  input.addEventListener('input', handleVNDInput)
  input.dispatchEvent(new Event('input'))
  expect(input.value).toBe(formatted)
  expect(input.selectionStart).toBe(expected)
})
