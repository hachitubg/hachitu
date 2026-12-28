import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { describe, it, expect, vi } from 'vitest'
import { usePagesStore } from '@/stores/usePagesStore'
import ArcadeMenu from './ArcadeMenu.vue'
import tournament from '@/views/tournament/meta'
import bill from '@/views/bill-splitter/meta'

vi.mock('vue-router', () => ({ useRoute: () => ({ query: {} }), useRouter: () => ({}) }))
describe('Arcade search', () => {
  it('matches old names without accents and avoids matches from unrelated descriptions', async () => {
    const pinia = createPinia()
    usePagesStore(pinia).pages = [
      { ...tournament, path: '/tournament' },
      { ...bill, path: '/bill-splitter' },
    ]
    const wrapper = mount(ArcadeMenu, { global: { plugins: [pinia], stubs: { RouterLink: true } } })
    expect(wrapper.findAll('article')).toHaveLength(2)
    for (const query of ['chia tien', 'TÍNH TIỀN', 'tinh tien']) {
      await wrapper.get('input[type=search]').setValue(query)
      expect(wrapper.findAll('article')).toHaveLength(1)
      expect(wrapper.get('article router-link-stub').attributes('to')).toBe('/bill-splitter')
    }
    wrapper.unmount()
  })
})
