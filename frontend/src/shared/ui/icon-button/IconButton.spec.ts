import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import IconButton from './IconButton.vue'

const settingsProps = { icon: 'streamline-sharp:horizontal-toggle-button', label: 'Settings' }

describe('IconButton', () => {
  it('renders extras from its slot inside the button', () => {
    const wrapper = mount(IconButton, { props: settingsProps, slots: { default: '<span role="status" />' } })

    expect(wrapper.get('button').find('[role="status"]').exists()).toBe(true)
  })

  describe('Accessibility', () => {
    it('is named by its label, and hides the icon from screen readers', () => {
      const wrapper = mount(IconButton, { props: settingsProps })

      expect(wrapper.get('button').attributes('aria-label')).toBe('Settings')
      expect(wrapper.get('button svg').attributes('aria-hidden')).toBe('true')
    })

    it('puts the id, class and aria attributes it is given on the button', () => {
      const wrapper = mount(IconButton, {
        props: settingsProps,
        attrs: { id: 'settings', class: 'mx-2', 'aria-pressed': true },
      })

      const button = wrapper.get('button')
      expect(button.attributes('id')).toBe('settings')
      expect(button.classes()).toContain('mx-2')
      expect(button.attributes('aria-pressed')).toBe('true')
    })

    it('announces that it is unavailable', () => {
      const wrapper = mount(IconButton, { props: { ...settingsProps, unavailable: true } })

      expect(wrapper.get('button').attributes('aria-disabled')).toBe('true')
    })
  })

  describe('Clicking', () => {
    it('emits the click once while available', async () => {
      const wrapper = mount(IconButton, { props: settingsProps })

      await wrapper.get('button').trigger('click')

      expect(wrapper.emitted('click')).toHaveLength(1)
      expect(wrapper.emitted('click')?.[0]?.[0]).toBeInstanceOf(MouseEvent)
    })

    it('emits nothing while unavailable, and the click again once available', async () => {
      const wrapper = mount(IconButton, { props: { ...settingsProps, unavailable: true } })
      const button = wrapper.get('button')
      // `trigger` skips a button that has native `disabled`, so it would pass without the guard
      const click = () => button.element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))

      click()
      expect(wrapper.emitted('click')).toBeUndefined()

      await wrapper.setProps({ unavailable: false })
      click()
      expect(wrapper.emitted('click')).toHaveLength(1)
    })
  })
})
