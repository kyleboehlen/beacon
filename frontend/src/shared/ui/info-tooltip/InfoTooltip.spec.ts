import { afterEach, describe, expect, it } from 'vitest'
import { DOMWrapper, mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'
import { Tooltip } from '@/shared/ui/tooltip'
import InfoTooltip from './InfoTooltip.vue'

describe('InfoTooltip', () => {
  let wrapper: VueWrapper | undefined

  const mountInfoTooltip = (props = {}) => {
    wrapper = mount(InfoTooltip, {
      attachTo: document.body,
      props: { label: 'About terraforming', ...props },
      slots: { default: () => 'Costs 5 CP' },
    })
  }

  const findButton = () => new DOMWrapper(document.querySelector('button'))

  // Goes by the button's description, because an interactive popup has no role to find it by
  const findPopup = () =>
    new DOMWrapper(document.getElementById(findButton().attributes('aria-describedby') ?? ''))

  // Calls focus() and blur() on the element, because trigger() doesn't move focus
  const focusButton = async () => {
    findButton().element?.focus()
    await nextTick()
  }

  const blurButton = async () => {
    findButton().element?.blur()
    await nextTick()
  }

  // A mouse or finger sends both, and `Tooltip` reads the first as a press elsewhere if it can't find its trigger
  const pressButton = async () => {
    await findButton().trigger('pointerdown')
    await findButton().trigger('click')
  }

  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
  })

  it('shows the slot content when the button takes focus', async () => {
    mountInfoTooltip()
    expect(findPopup().isVisible()).toBe(false)

    await focusButton()

    expect(findPopup().isVisible()).toBe(true)
    expect(findPopup().text()).toBe('Costs 5 CP')
  })

  it('stays open after a press until a second one', async () => {
    mountInfoTooltip()
    await focusButton()
    await pressButton()

    await blurButton()
    expect(findPopup().isVisible()).toBe(true)

    await pressButton()
    expect(findPopup().isVisible()).toBe(false)
  })

  it('gives the popup the tooltip role unless it is interactive', () => {
    mountInfoTooltip()
    expect(findPopup().attributes('role')).toBe('tooltip')
    wrapper?.unmount()

    mountInfoTooltip({ interactive: true })

    expect(findPopup().text()).toBe('Costs 5 CP')
    expect(findPopup().attributes('role')).toBeUndefined()
  })

  // Checks what `Tooltip` is given, because jsdom has no layout to show where the popup lands
  it('opens above unless it is given another placement', () => {
    mountInfoTooltip()
    expect(wrapper?.findComponent(Tooltip).props('preferredPlacement')).toBe('top')
    wrapper?.unmount()

    mountInfoTooltip({ preferredPlacement: 'bottom' })

    expect(wrapper?.findComponent(Tooltip).props('preferredPlacement')).toBe('bottom')
  })

  describe('Accessibility', () => {
    it('names the button by the label', () => {
      mountInfoTooltip()

      expect(findButton().attributes('aria-label')).toBe('About terraforming')
    })

    it('says on the button whether the popup is showing', async () => {
      mountInfoTooltip()
      expect(findButton().attributes('aria-expanded')).toBe('false')

      await focusButton()
      expect(findButton().attributes('aria-expanded')).toBe('true')

      await blurButton()
      expect(findButton().attributes('aria-expanded')).toBe('false')
    })
  })
})
