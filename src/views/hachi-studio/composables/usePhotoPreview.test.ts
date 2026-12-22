import { mount } from '@vue/test-utils'
import { defineComponent, h, ref, nextTick } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { usePhotoPreview } from './usePhotoPreview'

function setup() {
  const stage = ref<HTMLElement>()
  const allowSlide = ref(true)
  const slide = vi.fn()
  const wrapper = mount(
    defineComponent({
      setup() {
        usePhotoPreview(stage, ref(true), vi.fn(), slide, allowSlide)
        return () => h('div', { ref: stage }, [h('div', { class: 'media-frame' })])
      },
    }),
  )
  const el = stage.value!
  el.setPointerCapture = vi.fn()
  Object.defineProperty(el, 'clientWidth', { value: 320 })
  function touch(type: string, x: number, y: number, id = 1) {
    const event = new MouseEvent(type, { clientX: x, clientY: y, bubbles: true, cancelable: true })
    Object.defineProperties(event, { pointerId: { value: id }, pointerType: { value: 'touch' } })
    el.firstElementChild!.dispatchEvent(event)
  }
  return { slide, touch, allowSlide, wrapper }
}

describe('mobile photo gestures', () => {
  it('adjusts only during deliberate horizontal swipes in adjustment mode', async () => {
    const { slide, touch, allowSlide, wrapper } = setup()
    await nextTick()
    touch('pointerdown', 50, 50)
    touch('pointermove', 60, 50)
    expect(slide).not.toHaveBeenCalled()
    touch('pointermove', 130, 50)
    touch('pointerup', 130, 50)
    expect(slide).toHaveBeenCalledWith(0.25)
    allowSlide.value = false
    touch('pointerdown', 80, 50)
    touch('pointermove', 200, 50)
    touch('pointerup', 200, 50)
    expect(slide).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })
  it('keeps vertical swipes and the end of a pinch out of color adjustments', async () => {
    const { slide, touch, wrapper } = setup()
    await nextTick()
    touch('pointerdown', 50, 50)
    touch('pointermove', 51, 90)
    touch('pointermove', 140, 95)
    touch('pointerup', 140, 95)
    touch('pointerdown', 50, 50)
    touch('pointerdown', 200, 50, 2)
    touch('pointermove', 140, 50, 2)
    touch('pointerup', 140, 50, 2)
    touch('pointermove', 110, 50)
    touch('pointerup', 110, 50)
    expect(slide).not.toHaveBeenCalled()
    wrapper.unmount()
  })
})
