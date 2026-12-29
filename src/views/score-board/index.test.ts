import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import ScoreBoard from './index.vue'

vi.mock('@iconify/vue', () => ({ Icon: { template: '<span />' } }))
vi.mock('html-to-image', () => ({ toPng: vi.fn() }))

function createBoard(balanceCheck = true) {
  localStorage.setItem(
    'hachitu-score-board',
    JSON.stringify({
      name: 'Test',
      players: ['An', 'Bình', 'Chi', 'Dũng'].map((name, id) => ({
        id: String(id),
        name,
        color: '#d9654f',
      })),
      rounds: [{ '0': 3, '1': -1, '2': -1, '3': -1 }],
      config: { autoSort: true, balanceCheck },
      phase: 'playing',
    }),
  )
  return mount(ScoreBoard, { global: { stubs: { RouterLink: { template: '<a><slot /></a>' } } } })
}

let board: ReturnType<typeof createBoard>
function score(name: string) {
  return board.get<HTMLInputElement>(`input[aria-label="Điểm ván của ${name}"]`)
}
async function click(label: string) {
  const button = board.findAll('button').find((item) => item.text().includes(label))
  if (!button) throw new Error(`Missing button: ${label}`)
  await button.trigger('click')
}

beforeEach(() => {
  localStorage.clear()
  vi.useFakeTimers()
})
afterEach(() => {
  board?.unmount()
  vi.clearAllTimers()
  vi.useRealTimers()
  localStorage.clear()
})

describe('Automatic last-unentered score', () => {
  it('keeps every input editable and fills the remaining person regardless of row order', async () => {
    board = createBoard()
    expect(board.text()).not.toContain('Đã tự điền')
    for (const input of board.findAll('input')) expect(input.attributes('readonly')).toBeUndefined()
    await score('Dũng').setValue('10')
    await score('An').setValue('-3')
    expect(score('Bình').element.value).toBe('0')
    await score('Chi').setValue('5')
    expect(score('Bình').element.value).toBe('-12')
    await score('Dũng').setValue('20')
    expect(score('Bình').element.value).toBe('-22')
    await score('Bình').setValue('1')
    expect(score('Bình').element.value).toBe('1')
    expect(board.text()).toContain('Chưa cân bằng')
    await score('Dũng').setValue('10')
    expect(score('Bình').element.value).toBe('1')
    expect(board.get('button[class*="flex-1 border py"]').attributes('disabled')).toBeDefined()
  })

  it('counts an explicitly entered zero, but not an empty or unfinished input', async () => {
    board = createBoard()
    await score('An').setValue('0')
    await score('Bình').setValue('5')
    await score('Chi').setValue('-')
    expect(score('Dũng').element.value).toBe('0')
    await score('Chi').setValue('-2')
    expect(score('Dũng').element.value).toBe('-3')
    await score('Dũng').setValue('')
    expect(score('Dũng').element.value).toBe('')
    await score('Dũng').trigger('blur')
    expect(score('Dũng').element.value).toBe('0')
    expect(board.text()).toContain('Chưa cân bằng')
  })

  it('allows quick buttons to override the auto-filled score', async () => {
    board = createBoard()
    await score('An').setValue('10')
    await score('Bình').setValue('-3')
    await score('Chi').setValue('5')
    const quickButtons = board.findAll('button').filter((button) => button.text() === '+3')
    expect(quickButtons).toHaveLength(4)
    await quickButtons[3]!.trigger('click')
    expect(score('Dũng').element.value).toBe('-9')
    expect(board.text()).toContain('Chưa cân bằng')
  })

  it('resets entry tracking each round and can fill a different person next round', async () => {
    board = createBoard()
    await score('An').setValue('10')
    await score('Bình').setValue('-3')
    await score('Chi').setValue('5')
    await click('Xác nhận ván')
    expect(board.text()).not.toContain('Đã tự điền')
    expect(score('Dũng').element.value).toBe('0')
    await score('Dũng').setValue('4')
    await score('Bình').setValue('2')
    await score('Chi').setValue('1')
    expect(score('An').element.value).toBe('-7')
  })

  it('does not auto-fill with balance mode disabled', async () => {
    board = createBoard(false)
    await score('An').setValue('10')
    await score('Bình').setValue('-3')
    await score('Chi').setValue('5')
    expect(score('Dũng').element.value).toBe('0')
  })

  it('returns from the end screen with saved rounds and pending edits intact', async () => {
    board = createBoard()
    await score('Dũng').setValue('10')
    await score('An').setValue('-3')
    await score('Chi').setValue('5')
    await score('Bình').setValue('-11')
    await click('Kết thúc')
    expect(board.text()).toContain('1 ván · HACHITU')
    await click('Quay lại chơi')
    expect(board.text()).toContain('Ván 2')
    expect(score('An').element.value).toBe('-3')
    expect(score('Bình').element.value).toBe('-11')
    expect(score('Chi').element.value).toBe('5')
    expect(score('Dũng').element.value).toBe('10')
    expect(board.text()).toContain('Chưa cân bằng')
  })
})

it('toggles the live settings by label and persists the changes', async () => {
  board = createBoard(false)
  await board.get('[title="Cài đặt"]').trigger('click')
  const toggles = document.querySelectorAll<HTMLInputElement>('dialog input[role="switch"]')
  expect(Array.from(toggles, (input) => input.checked)).toEqual([true, false])
  toggles[1]?.closest('label')?.click()
  await board.vm.$nextTick()
  expect(toggles[1]?.checked).toBe(true)
  expect(JSON.parse(localStorage.getItem('hachitu-score-board')!).config.balanceCheck).toBe(true)
})

it('restores draft settings before the first round', () => {
  localStorage.setItem(
    'hachitu-score-board',
    JSON.stringify({
      name: 'Tối thứ 6',
      players: [],
      rounds: [],
      phase: 'setup',
      config: { autoSort: true, balanceCheck: true },
    }),
  )
  board = mount(ScoreBoard, { global: { stubs: { RouterLink: true } } })
  expect(
    board.findAll<HTMLInputElement>('[role=switch]').map((input) => input.element.checked),
  ).toEqual([true, true])
})

it('opens numeric input and supports choosing the sign before or after typing', async () => {
  board = createBoard()
  const sign = board.get('[aria-label="Đổi dấu điểm của An"]')
  expect(score('An').attributes('inputmode')).toBe('numeric')
  await sign.trigger('click')
  expect(score('An').element.value).toBe('-')
  await score('An').setValue('-12')
  await score('Bình').setValue('0')
  await score('Chi').setValue('0')
  expect(score('Dũng').element.value).toBe('12')
  await sign.trigger('click')
  expect(score('An').element.value).toBe('12')
  expect(score('Dũng').element.value).toBe('-12')
  await sign.trigger('click')
  expect(score('An').element.value).toBe('-12')
})
it('advances to a free color for consecutive additions without closing the sheet', async () => {
  board = createBoard()
  await board.get('[title="Quản lý người chơi"]').trigger('click')
  const input = document.querySelector<HTMLInputElement>(
    'dialog input[placeholder="Tên người chơi mới..."]',
  )!
  const add = document.querySelector<HTMLButtonElement>(
    'dialog [aria-label="Thêm người chơi mới"]',
  )!
  const swatch = document.querySelector<HTMLElement>(
    'dialog [aria-label="Chọn màu người chơi mới"]',
  )!
  const seen = new Set<string>()
  for (const name of ['Lan', 'Minh', 'Hà']) {
    const color = swatch.style.backgroundColor
    expect(seen.has(color)).toBe(false)
    seen.add(color)
    input.value = name
    input.dispatchEvent(new Event('input'))
    await board.vm.$nextTick()
    add.click()
    await board.vm.$nextTick()
  }
  const players = JSON.parse(localStorage.getItem('hachitu-score-board')!).players
  expect(players.slice(-3).map((p: { color: string }) => p.color)).toEqual([
    '#c88b18',
    '#3f7ea6',
    '#0f766e',
  ])
})

it('edits previous scores without overwriting a pending draft', async () => {
  board = createBoard(false)
  await score('Chi').setValue('12')
  await board.get('[title="Lịch sử ván"]').trigger('click')
  const button = (s: string) => document.querySelector<HTMLButtonElement>('dialog ' + s)!
  button('.edit-round').click()
  await board.vm.$nextTick()
  const old = document.querySelector<HTMLInputElement>('dialog input[aria-label="Điểm cũ của An"]')!
  old.value = '8'
  old.dispatchEvent(new Event('input', { bubbles: true }))
  await board.vm.$nextTick()
  document.querySelector('dialog form')!.dispatchEvent(new Event('submit', { cancelable: true }))
  await board.vm.$nextTick()
  const data = JSON.parse(localStorage.getItem('hachitu-score-board')!)
  expect(data.rounds[0]['0']).toBe(8)
  expect(data.draft['2']).toBe('12')
  expect(score('Chi').element.value).toBe('12')
})
