import { mount } from '@vue/test-utils'
import { reactive } from 'vue'
import { describe, expect, it } from 'vitest'
import { newLayer } from '../utils/decorations'
import LayerEditor from './LayerEditor.vue'

describe('LayerEditor', () => {
  it('dismisses text input during styling and keeps background and text colors independent', async () => {
    const layer = reactive(newLayer(1, 'text', 'Hà Nội'))
    const wrapper = mount(LayerEditor, {
      attachTo: document.body,
      props: { modelValue: layer, layers: [layer] },
      global: { stubs: { Icon: true } },
    })
    const tab = (name: string) =>
      wrapper
        .findAll('.tabs button')
        .find((b) => b.text() === name)!
        .trigger('click')
    const input = wrapper.get('textarea').element
    try {
      expect(document.activeElement).not.toBe(input)
      input.focus()
      await wrapper.get('textarea').trigger('click')
      expect(document.activeElement).toBe(input)
      await tab('Màu')
      expect(document.activeElement).not.toBe(input)
      await wrapper.get('[aria-label="Màu chữ #ffd554"]').trigger('click')
      await tab('Nền')
      await wrapper.get('[aria-label="Màu nền #ff458d"]').trigger('click')
      expect(layer).toMatchObject({ style: 'label', color: '#ffd554', backgroundColor: '#ff458d' })
      await wrapper.get('input[type=color]').setValue('#2845c3')
      await tab('Màu')
      await wrapper.get('[aria-label="Màu chữ #ffffff"]').trigger('click')
      expect(layer.backgroundColor).toBe('#2845c3')
      await tab('Nền')
      await wrapper.get('[aria-label="Màu nền tự động"]').trigger('click')
      expect(layer).toMatchObject({ color: '#ffffff', backgroundColor: null })
      expect(document.activeElement).not.toBe(input)
    } finally {
      wrapper.unmount()
    }
  })
})
