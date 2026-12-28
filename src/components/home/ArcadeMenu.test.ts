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
    for (const query of ['chia tien', 'TÍNH TIỀN', 'tinh tien']) {
      await wrapper.get('input[type=search]').setValue(query)
      expect(wrapper.findAll('article')).toHaveLength(1)
      expect(wrapper.get('article router-link-stub').attributes('to')).toBe('/bill-splitter')
    }
    wrapper.unmount()
  })
})

describe('Linked apps', () => {
  it('lists An and Hachi Note first and keeps local navigation for the other apps', async () => {
    const pinia = createPinia()
    usePagesStore(pinia).pages = [{ ...tournament, path: '/tournament' }]
    const wrapper = mount(ArcadeMenu, { global: { plugins: [pinia], stubs: { RouterLink: true } } })
    const cards = wrapper.findAll('article')
    expect(cards).toHaveLength(3)
    expect(cards[0]!.get('a').attributes()).toMatchObject({
      'aria-label': 'An · Mầm Xanh',
      href: 'https://an-mam-xanh.t-h-ch-1372.chatgpt.site/',
    })
    expect(cards[1]!.get('a').attributes()).toMatchObject({
      'aria-label': 'Hachi Note',
      href: 'https://hachitubg.github.io/hachi-note/',
    })
    expect(cards[2]!.get('router-link-stub').attributes('to')).toBe('/tournament')
    for (const [query, label] of [
      ['thien', 'An · Mầm Xanh'],
      ['tieng han', 'Hachi Note'],
    ]) {
      await wrapper.get('input[type=search]').setValue(query)
      expect(wrapper.findAll('article')).toHaveLength(1)
      expect(wrapper.get('article a').attributes('aria-label')).toBe(label)
    }
    wrapper.unmount()
  })
})
