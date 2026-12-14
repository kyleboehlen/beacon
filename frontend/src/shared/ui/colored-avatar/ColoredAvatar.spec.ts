import { describe, it, expect, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import ColoredAvatar from './ColoredAvatar.vue'

describe('ColoredAvatar', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
  })

  it('displays the avatar icon', () => {
    const wrapper = mount(ColoredAvatar)
    expect(wrapper.find('[aria-hidden="true"]').exists()).toBe(true)
  })

  describe('Trigger', () => {
    it('renders a native button when allowColorChange is true', () => {
      const wrapper = mount(ColoredAvatar, {
        props: { allowColorChange: true },
      })

      const toggle = wrapper.find('[data-testid="color-toggle"]')
      expect(toggle.exists()).toBe(true)
      expect(toggle.element.tagName).toBe('BUTTON')
      expect(toggle.attributes('type')).toBe('button')
      expect(toggle.attributes('aria-haspopup')).toBeUndefined()
      expect(toggle.attributes('aria-label')).toBeTruthy()
    })

    it('toggles aria-expanded when clicked', async () => {
      const wrapper = mount(ColoredAvatar, {
        props: { allowColorChange: true },
      })

      const toggle = wrapper.find('[data-testid="color-toggle"]')
      expect(toggle.attributes('aria-expanded')).toBe('false')

      await toggle.trigger('click')

      expect(toggle.attributes('aria-expanded')).toBe('true')
    })

    it('controls the swatch group by id', () => {
      const wrapper = mount(ColoredAvatar, {
        props: { allowColorChange: true },
      })

      const toggle = wrapper.find('[data-testid="color-toggle"]')
      const group = wrapper.find('[role="group"]')
      expect(group.attributes('id')).toBeTruthy()
      expect(toggle.attributes('aria-controls')).toBe(group.attributes('id'))
    })

    it('does not contain the swatch buttons', () => {
      const wrapper = mount(ColoredAvatar, {
        props: { allowColorChange: true },
      })

      const toggle = wrapper.find('[data-testid="color-toggle"]')
      expect(toggle.findAll('button').length).toBe(0)
    })

    it('announces current color without shade number', () => {
      const wrapper = mount(ColoredAvatar, {
        props: { initialColor: 'red-700', allowColorChange: true },
      })

      const toggle = wrapper.find('[data-testid="color-toggle"]')
      const ariaLabel = toggle.attributes('aria-label')
      expect(ariaLabel).toContain('red')
      expect(ariaLabel).not.toContain('700')
    })
  })

  describe('Swatch group', () => {
    it('has an accessible label', () => {
      const wrapper = mount(ColoredAvatar, {
        props: { allowColorChange: true },
      })

      const group = wrapper.find('[role="group"]')
      expect(group.attributes('aria-label')).toBe('Choose player color')
    })

    it('keeps swatches reachable with Tab', () => {
      const wrapper = mount(ColoredAvatar, {
        props: { allowColorChange: true },
      })

      const colorButtons = wrapper.findAll('[role="group"] button')
      expect(colorButtons.length).toBeGreaterThan(0)
      colorButtons.forEach((button) => {
        expect(button.attributes('tabindex')).toBeUndefined()
      })
    })

    it('changes color when a color button is clicked', async () => {
      const wrapper = mount(ColoredAvatar, {
        props: { initialColor: 'blue-700', allowColorChange: true },
      })

      const redButton = wrapper.find('[aria-label="Select red color"]')
      await redButton.trigger('click')

      expect(redButton.attributes('aria-pressed')).toBe('true')
    })

    it('marks selected color with aria-pressed', () => {
      const wrapper = mount(ColoredAvatar, {
        props: { initialColor: 'blue-700', allowColorChange: true },
      })

      const colorButtons = wrapper.findAll('[role="group"] button')
      const pressedButtons = colorButtons.filter(
        (button) => button.attributes('aria-pressed') === 'true',
      )

      expect(pressedButtons.length).toBe(1)
    })

    it('marks unselected colors with aria-pressed false', () => {
      const wrapper = mount(ColoredAvatar, {
        props: { initialColor: 'blue-700', allowColorChange: true },
      })

      const colorButtons = wrapper.findAll('[role="group"] button')
      const unpressedButtons = colorButtons.filter(
        (button) => button.attributes('aria-pressed') === 'false',
      )

      expect(unpressedButtons.length).toBe(colorButtons.length - 1)
    })

    it('has screen reader text for selected color', () => {
      const wrapper = mount(ColoredAvatar, {
        props: { initialColor: 'red-700', allowColorChange: true },
      })

      const colorButtons = wrapper.findAll('[role="group"] button')
      const selectedButton = colorButtons.find(
        (button) => button.attributes('aria-pressed') === 'true',
      )

      expect(selectedButton?.find('.sr-only').text()).toBe('(current)')
    })
  })

  it('does not show the swatch group when allowColorChange is false', () => {
    const wrapper = mount(ColoredAvatar, {
      props: { allowColorChange: false },
    })

    expect(wrapper.find('[role="group"]').exists()).toBe(false)
  })
})
