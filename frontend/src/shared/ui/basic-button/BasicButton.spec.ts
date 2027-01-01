import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import BasicButton from './BasicButton.vue'

describe('BasicButton', () => {
  describe('Accessibility', () => {
    it('is named by its text', () => {
      const wrapper = mount(BasicButton, { slots: { default: 'Cancel Round' } })

      const button = wrapper.get('button')
      expect(button.text()).toBe('Cancel Round')
      expect(button.attributes('aria-label')).toBeUndefined()
    })

    it('puts the id, class and aria attributes it is given on the button', () => {
      const wrapper = mount(BasicButton, {
        attrs: { id: 'cancel-round', class: 'w-64', 'aria-label': 'Cancel econ round 3' },
        slots: { default: 'Cancel Round' },
      })

      const button = wrapper.get('button')
      expect(button.attributes('id')).toBe('cancel-round')
      expect(button.classes()).toContain('w-64')
      expect(button.attributes('aria-label')).toBe('Cancel econ round 3')
    })

    it('announces that it is unavailable, and stays focusable', () => {
      const wrapper = mount(BasicButton, {
        attachTo: document.body,
        props: { unavailable: true },
        slots: { default: 'Cancel Round' },
      })
      const button = wrapper.get('button')

      button.element.focus()

      expect(button.attributes('aria-disabled')).toBe('true')
      expect(button.attributes('disabled')).toBeUndefined()
      expect(document.activeElement).toBe(button.element)
      wrapper.unmount()
    })

    it('has no aria-disabled while available', () => {
      const wrapper = mount(BasicButton, { slots: { default: 'Cancel Round' } })

      expect(wrapper.get('button').attributes('aria-disabled')).toBeUndefined()
    })
  })

  describe('Clicking', () => {
    it('emits the click while available', async () => {
      const wrapper = mount(BasicButton, { slots: { default: 'Cancel Round' } })

      await wrapper.get('button').trigger('click')

      expect(wrapper.emitted('click')).toHaveLength(1)
      expect(wrapper.emitted('click')?.[0]?.[0]).toBeInstanceOf(MouseEvent)
    })

    it('emits nothing while unavailable, and the click again once available', async () => {
      const wrapper = mount(BasicButton, { props: { unavailable: true }, slots: { default: 'Cancel Round' } })
      const button = wrapper.get('button')

      await button.trigger('click')
      expect(wrapper.emitted('click')).toBeUndefined()

      await wrapper.setProps({ unavailable: false })
      await button.trigger('click')
      expect(wrapper.emitted('click')).toHaveLength(1)
    })
  })
})
