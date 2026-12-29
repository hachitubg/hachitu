import { afterEach, expect, it, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'
import HomePage from './HomePage.vue'
import PixelYard from '@/components/home/yard/PixelYard.vue'

const { query, push, finish } = vi.hoisted(() => ({
  query: { room: '' },
  push: vi.fn(),
  finish: vi.fn(),
}))
vi.mock('vue-router', () => ({
  useRoute: () => ({ query }),
  useRouter: () => ({ push }),
}))
vi.mock('@/components/home/yard/PixelYard.vue', () => ({
  default: { name: 'PixelYard', template: '<div />' },
}))
vi.mock('@/utils/splash', () => ({ finishSplash: finish }))

function open(room: string) {
  query.room = room
  return shallowMount(HomePage)
}

afterEach(() => {
  vi.clearAllMocks()
  vi.useRealTimers()
})

it('opens the app catalog before the yard is ready, even if an image later fails', async () => {
  const show = vi.fn()
  const prev = HTMLDialogElement.prototype.showModal
  HTMLDialogElement.prototype.showModal = show
  try {
    const wrapper = open('arcade')
    expect(show).toHaveBeenCalledOnce()
    expect(finish).toHaveBeenCalledOnce()
    wrapper.getComponent(PixelYard).vm.$emit('failed')
    await nextTick()
    expect(wrapper.find('arcade-menu-stub').exists()).toBe(true)
    expect(wrapper.find('.yard-fallback').exists()).toBe(true)
    wrapper.unmount()
  } finally {
    HTMLDialogElement.prototype.showModal = prev
  }
})

it('provides a working route to the apps while images stall, and recovers on ready', async () => {
  const prev = HTMLDialogElement.prototype.close
  HTMLDialogElement.prototype.close = vi.fn()
  vi.useFakeTimers()
  try {
    const wrapper = open('')
    expect(finish).not.toHaveBeenCalled()
    vi.advanceTimersByTime(6000)
    expect(finish).toHaveBeenCalledOnce()
    await wrapper.get('.yard-fallback button').trigger('click')
    expect(push).toHaveBeenCalledWith(
      expect.objectContaining({ query: expect.objectContaining({ room: 'arcade' }) }),
    )
    wrapper.getComponent(PixelYard).vm.$emit('ready')
    await nextTick()
    expect(wrapper.find('.yard-fallback').exists()).toBe(false)
    wrapper.unmount()
  } finally {
    HTMLDialogElement.prototype.close = prev
  }
})
