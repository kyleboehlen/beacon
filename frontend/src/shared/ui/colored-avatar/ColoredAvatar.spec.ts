import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'
import type { PlayerColor } from '@/shared/lib/constants'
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

    it('has 44px swatches with focus-visible and reduced-motion styles', () => {
      const wrapper = mount(ColoredAvatar, {
        props: { allowColorChange: true },
      })

      const swatch = wrapper.findAll('[role="group"] button')[0]
      expect(swatch.classes()).toContain('w-11')
      expect(swatch.classes()).toContain('h-11')
      expect(swatch.classes()).toContain('focus-visible:ring-2')
      expect(swatch.classes()).toContain('motion-reduce:transition-none')
    })

    it('has focus-visible styles on the trigger', () => {
      const wrapper = mount(ColoredAvatar, {
        props: { allowColorChange: true },
      })

      const toggle = wrapper.find('[data-testid="color-toggle"]')
      expect(toggle.classes()).toContain('focus-visible:ring-2')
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

    it('shows a visible selected marker on the selected swatch only', () => {
      const wrapper = mount(ColoredAvatar, {
        props: { initialColor: 'red-700', allowColorChange: true },
      })

      const colorButtons = wrapper.findAll('[role="group"] button')
      const markedButtons = colorButtons.filter((button) =>
        button.find('[data-testid="selected-marker"]').exists(),
      )

      expect(markedButtons).toHaveLength(1)
      expect(markedButtons[0]?.attributes('aria-pressed')).toBe('true')
      expect(markedButtons[0]?.find('[data-testid="selected-marker"]').attributes('aria-hidden')).toBe(
        'true',
      )
    })

    it('moves the selected marker when a new color is picked', async () => {
      const wrapper = mount(ColoredAvatar, {
        props: { initialColor: 'red-700', allowColorChange: true },
      })

      const blueButton = wrapper.find('[aria-label="Select blue color"]')
      await blueButton.trigger('click')

      expect(blueButton.find('[data-testid="selected-marker"]').exists()).toBe(true)
      expect(
        wrapper.find('[aria-label="Select red color"] [data-testid="selected-marker"]').exists(),
      ).toBe(false)
    })
  })

  describe('Focus management', () => {
    let wrapper: VueWrapper

    const mountAttached = (initialColor: PlayerColor) => {
      wrapper = mount(ColoredAvatar, {
        props: { initialColor, allowColorChange: true },
        attachTo: document.body,
      })
      return wrapper
    }

    const openPicker = async () => {
      const toggle = wrapper.find('[data-testid="color-toggle"]')
      ;(toggle.element as HTMLElement).focus()
      await toggle.trigger('click')
      await nextTick()
      return toggle
    }

    afterEach(() => {
      wrapper.unmount()
    })

    it('focuses the current swatch when opened', async () => {
      mountAttached('green-700')
      await openPicker()

      const greenButton = wrapper.find('[aria-label="Select green color"]')
      expect(document.activeElement).toBe(greenButton.element)
    })

    it('focuses the first swatch when no swatch is selected', async () => {
      mountAttached('white')
      await openPicker()

      const firstSwatch = wrapper.findAll('[role="group"] button')[0]
      expect(document.activeElement).toBe(firstSwatch.element)
    })

    it('closes on Escape and returns focus to the trigger', async () => {
      mountAttached('green-700')
      const toggle = await openPicker()

      const greenButton = wrapper.find('[aria-label="Select green color"]')
      await greenButton.trigger('keydown', { key: 'Escape' })

      expect(toggle.attributes('aria-expanded')).toBe('false')
      expect(document.activeElement).toBe(toggle.element)
    })

    it('closes after picking a color and returns focus to the trigger', async () => {
      mountAttached('green-700')
      const toggle = await openPicker()

      const redButton = wrapper.find('[aria-label="Select red color"]')
      ;(redButton.element as HTMLElement).focus()
      await redButton.trigger('click')
      await nextTick()

      expect(toggle.attributes('aria-expanded')).toBe('false')
      expect(document.activeElement).toBe(toggle.element)
      expect(toggle.attributes('aria-label')).toContain('red')
    })

    it('closes when focus moves outside the picker', async () => {
      mountAttached('green-700')
      const toggle = await openPicker()

      const outsideButton = document.createElement('button')
      document.body.appendChild(outsideButton)
      outsideButton.focus()
      await nextTick()

      expect(toggle.attributes('aria-expanded')).toBe('false')
      expect(document.activeElement).toBe(outsideButton)
    })

    it('stays open when focus is lost without a new target', async () => {
      mountAttached('green-700')
      const toggle = await openPicker()

      // Safari does not focus buttons on click, so mousedown on a swatch blurs with no relatedTarget
      const greenButton = wrapper.find('[aria-label="Select green color"]')
      await greenButton.trigger('focusout', { relatedTarget: null })

      expect(toggle.attributes('aria-expanded')).toBe('true')
    })
  })

  describe('Read-only', () => {
    it('renders no button and no swatch group', () => {
      const wrapper = mount(ColoredAvatar, {
        props: { allowColorChange: false },
      })

      expect(wrapper.find('button').exists()).toBe(false)
      expect(wrapper.find('[role="group"]').exists()).toBe(false)
    })

    it('announces the player color as an image without shade number', () => {
      const wrapper = mount(ColoredAvatar, {
        props: { initialColor: 'blue-700', allowColorChange: false },
      })

      const avatar = wrapper.find('[role="img"]')
      expect(avatar.exists()).toBe(true)
      expect(avatar.attributes('aria-label')).toContain('blue')
      expect(avatar.attributes('aria-label')).not.toContain('700')
    })
  })
})
