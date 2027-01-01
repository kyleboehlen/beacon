import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import BasicButton from './BasicButton.vue'

describe('BasicButton', () => {
  enableAutoUnmount(afterEach)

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

  describe('Unavailable reason', () => {
    const reason = 'Start a scenario first'

    const mountButton = (props: { unavailable: boolean; unavailableReason?: string }) =>
      mount(BasicButton, {
        attachTo: document.body,
        props,
        attrs: { id: 'scan', class: 'w-64' },
        slots: { default: 'Scan' },
      })

    // What a screen reader reads as the description
    const descriptionOf = (button: Element) =>
      document.getElementById(button.getAttribute('aria-describedby') ?? '')?.textContent?.trim()

    it('describes the button with the reason while unavailable', () => {
      const wrapper = mountButton({ unavailable: true, unavailableReason: reason })

      expect(descriptionOf(wrapper.get('button').element)).toBe(reason)
    })

    it.each([
      { unavailable: false, unavailableReason: reason },
      { unavailable: true, unavailableReason: undefined },
    ])('adds no description when unavailable is $unavailable and the reason is $unavailableReason', (props) => {
      const wrapper = mountButton(props)

      expect(wrapper.get('button').attributes('aria-describedby')).toBeUndefined()
    })

    it('keeps focus, and drops the description, when it turns available', async () => {
      const wrapper = mountButton({ unavailable: true, unavailableReason: reason })
      const button = wrapper.get('button').element
      button.focus()

      await wrapper.setProps({ unavailable: false })

      expect(document.activeElement).toBe(button)
      expect(button.getAttribute('aria-describedby')).toBeNull()
    })

    it.each([true, false])('keeps the id and class on the button when unavailable is %s', (unavailable) => {
      const wrapper = mountButton({ unavailable, unavailableReason: reason })

      const button = wrapper.get('button')
      expect(button.attributes('id')).toBe('scan')
      expect(button.classes()).toContain('w-64')
    })
  })
})
