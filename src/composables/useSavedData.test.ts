import { effectScope, nextTick } from 'vue'
import { afterEach, expect, it, vi } from 'vitest'
import { useSavedData } from './useSavedData'

const key = 'session-test'
const start = () => ({ amount: 0, photo: 'image' })
let scope = effectScope()
function setup() {
  scope = effectScope()
  return scope.run(() => useSavedData(key, start(), (data) => ({ ...data, photo: '' })))!
}

afterEach(() => {
  scope.stop()
  vi.restoreAllMocks()
  localStorage.clear()
})

it('keeps the ledger on quota errors and can retry the full write without losing photos in memory', async () => {
  const state = setup()
  vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
    throw new DOMException('Storage full', 'QuotaExceededError')
  })
  state.data.value.amount = 60000
  await nextTick()
  expect(JSON.parse(localStorage.getItem(key)!)).toEqual({ amount: 60000, photo: '' })
  expect(state.saveWarning.value).toContain('ảnh')
  expect(state.data.value.photo).toBe('image')
  state.retrySave!()
  expect(JSON.parse(localStorage.getItem(key)!)).toEqual(state.data.value)
  expect(state.saveWarning.value).toBe('')
})

it('shows a persistent warning if even the compact save fails, then clears it after a new save', async () => {
  localStorage.setItem(key, JSON.stringify(start()))
  const state = setup()
  const fail = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Storage full', 'QuotaExceededError')
  })
  state.data.value.amount = 100
  await nextTick()
  expect(state.saveWarning.value).toContain('Chưa lưu')
  expect(JSON.parse(localStorage.getItem(key)!)).toEqual(start())
  expect(state.data.value.amount).toBe(100)
  fail.mockRestore()
  state.data.value.amount += 200
  await nextTick()
  expect(state.saveWarning.value).toBe('')
  expect(JSON.parse(localStorage.getItem(key)!)).toEqual({ amount: 300, photo: 'image' })
})

it('does not overwrite a previously unreadable session with a new empty session', async () => {
  localStorage.setItem(key, 'broken')
  const state = setup()
  state.data.value.amount = 100
  await nextTick()
  expect(state.saveWarning.value).toContain('Không đọc được')
  expect(state.retrySave).toBeUndefined()
  expect(localStorage.getItem(key)).toBe('broken')
})
