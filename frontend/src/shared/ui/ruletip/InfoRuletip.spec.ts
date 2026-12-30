import { afterEach, describe, expect, it } from 'vitest'
import { DOMWrapper, mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'
import InfoRuletip from './InfoRuletip.vue'

describe('InfoRuletip', () => {
  let wrapper: VueWrapper | undefined

  const mountInfoRuletip = () => {
    wrapper = mount(InfoRuletip, {
      attachTo: document.body,
      props: { label: 'About MS Pipelines', referenceNumber: '13.0', page: 15 },
      slots: { default: () => 'Enables the MS Pipeline ship type.' },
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

  it('shows the notes and a link to the rule when the button takes focus', async () => {
    mountInfoRuletip()
    expect(findPopup().isVisible()).toBe(false)

    await focusButton()

    expect(findPopup().isVisible()).toBe(true)
    expect(findPopup().text()).toContain('Enables the MS Pipeline ship type.')
    expect(findPopup().get('a').text()).toContain('13.0')
    expect(findPopup().get('a').attributes('href')).toMatch(/#page=15$/)
  })

  it('stays open after a press until a second one', async () => {
    mountInfoRuletip()
    await focusButton()
    await pressButton()

    await blurButton()
    expect(findPopup().isVisible()).toBe(true)

    await pressButton()
    expect(findPopup().isVisible()).toBe(false)
  })

  it('stays open when the link is pressed', async () => {
    mountInfoRuletip()
    await pressButton()

    await findPopup().get('a').trigger('pointerdown')
    await findPopup().get('a').trigger('click')

    expect(findPopup().isVisible()).toBe(true)
  })

  describe('Accessibility', () => {
    it('names the button by the label', () => {
      mountInfoRuletip()

      expect(findButton().attributes('aria-label')).toBe('About MS Pipelines')
    })

    it('says on the button whether the popup is showing', async () => {
      mountInfoRuletip()
      expect(findButton().attributes('aria-expanded')).toBe('false')

      await focusButton()
      expect(findButton().attributes('aria-expanded')).toBe('true')

      await blurButton()
      expect(findButton().attributes('aria-expanded')).toBe('false')
    })
  })
})
