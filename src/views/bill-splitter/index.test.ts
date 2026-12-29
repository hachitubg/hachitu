import { mount } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import BillSplitter from './index.vue'

vi.mock('@iconify/vue', () => ({ Icon: { template: '<span />' } }))
vi.mock('html-to-image', () => ({ toPng: vi.fn() }))

const key = 'hachitu-bill-splitter'
const options = { global: { stubs: { RouterLink: { template: '<a><slot /></a>' } } } }
function openBill() {
  localStorage.setItem(
    key,
    JSON.stringify({
      phase: 'active',
      name: 'Hồ Tây',
      qrDataUrl: '',
      fundAmount: 0,
      fundContributors: [],
      loans: [],
      members: ['Tú', 'Lan', 'Dũng'].map((name, i) => ({ name, id: 'm' + i, color: '#604499' })),
      expenses: [
        {
          id: 'e',
          title: 'Ăn trưa',
          amount: 100001,
          paidBy: 'm0',
          splitAmong: ['m0', 'm1', 'm2'],
          createdAt: 1,
        },
      ],
    }),
  )
  return mount(BillSplitter, options)
}
let view: ReturnType<typeof openBill>
async function click(label: string) {
  const button = view.findAll('button').find((b) => b.text().includes(label))
  if (!button) throw Error('Missing ' + label)
  await button.trigger('click')
}
afterEach(() => {
  view?.unmount()
  localStorage.clear()
})
it('remembers paid transfers separately for each session and allows undo after reloading', async () => {
  view = openBill()
  await click('Kết toán')
  expect(view.findAll('.pay-row b')).toHaveLength(2)
  await click('Đã chuyển')
  expect(view.findAll('.pay-row b')).toHaveLength(1)
  await click('Sổ chi')
  await click('Tạo phiên mới')
  expect(JSON.parse(localStorage.getItem(key)!).history[0].payments).toHaveLength(1)
  view.unmount()
  view = mount(BillSplitter, options)
  await click('Mở sổ đã lưu')
  await click('Hồ Tây')
  await click('Kết toán')
  expect(view.findAll('.pay-row b')).toHaveLength(1)
  await click('Đã chuyển')
  expect(view.text()).toContain('Không cần chuyển tiền')
  await click('Hoàn tác')
  await click('Hoàn tác')
  expect(view.findAll('.pay-row b')).toHaveLength(2)
  const data = JSON.parse(localStorage.getItem(key)!)
  expect(data.expenses[0].amount).toBe(100001)
  expect(data.payments).toEqual([])
  expect(data.history).toEqual([])
})
