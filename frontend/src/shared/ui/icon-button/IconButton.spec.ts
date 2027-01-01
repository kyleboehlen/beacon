import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import IconButton from './IconButton.vue'

const settingsProps = { icon: 'streamline-sharp:horizontal-toggle-button', label: 'Settings' }

describe('IconButton', () => {
  // Also takes each button's popup out of the body, where the next test would find it under the same id
  enableAutoUnmount(afterEach)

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

    it('announces that it is unavailable, and stays focusable', () => {
      const wrapper = mount(IconButton, { attachTo: document.body, props: { ...settingsProps, unavailable: true } })
      const button = wrapper.get('button')

      button.element.focus()

      expect(button.attributes('aria-disabled')).toBe('true')
      expect(button.attributes('disabled')).toBeUndefined()
      expect(document.activeElement).toBe(button.element)
    })

    it('has no aria-disabled while available', () => {
      const wrapper = mount(IconButton, { props: settingsProps })

      expect(wrapper.get('button').attributes('aria-disabled')).toBeUndefined()
    })
  })

  describe('Unavailable reason', () => {
    const unavailableProps = { ...settingsProps, unavailable: true, unavailableReason: 'Start a scenario first' }

    // What a screen reader reads as the description
    const descriptionOf = (button: Element) =>
      document.getElementById(button.getAttribute('aria-describedby') ?? '')?.textContent?.trim()

    const mountAttached = (props: Record<string, unknown>) =>
      mount(IconButton, { attachTo: document.body, props: { ...settingsProps, ...props }, attrs: { id: 'settings' } })

    it('describes the button with the reason while unavailable, and keeps its id on it', () => {
      const wrapper = mountAttached(unavailableProps)
      const button = wrapper.get('button')

      expect(descriptionOf(button.element)).toBe('Start a scenario first')
      expect(button.attributes('id')).toBe('settings')
    })

    it.each([
      ['available', { ...unavailableProps, unavailable: false }],
      ['unavailable with no reason', { unavailable: true }],
    ])('has no description while %s', (_state, props) => {
      const wrapper = mountAttached(props)
      const button = wrapper.get('button')

      expect(button.attributes('aria-describedby')).toBeUndefined()
      expect(button.attributes('id')).toBe('settings')
    })

    it('drops the description once available, and keeps the same focused button', async () => {
      const wrapper = mountAttached(unavailableProps)
      const button = wrapper.get('button').element
      button.focus()

      await wrapper.setProps({ unavailable: false })

      expect(button.getAttribute('aria-describedby')).toBeNull()
      expect(document.activeElement).toBe(button)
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

      await button.trigger('click')
      expect(wrapper.emitted('click')).toBeUndefined()

      await wrapper.setProps({ unavailable: false })
      await button.trigger('click')
      expect(wrapper.emitted('click')).toHaveLength(1)
    })
  })
})
