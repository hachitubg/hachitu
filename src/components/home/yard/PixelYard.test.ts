import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import PixelYard from './PixelYard.vue'
// The DOM runner has no Path2D. Exercise real buttons independently of rasterization.
vi.mock('./illustration', () => ({}))
it.each(['house', 'machine', 'human', 'bag', 'sign'])(
  'opens %s synchronously without a camera transition',
  async (key) => {
    const context = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    const wrapper = mount(PixelYard, { props: { period: 'day', speech: '', paused: false } })
    try {
      await wrapper.get('.' + key).trigger('click')
      expect(wrapper.emitted('activate')).toEqual([[key]])
      expect(wrapper.classes()).not.toContain('zoom')
    } finally {
      wrapper.unmount()
      context.mockRestore()
    }
  },
)
