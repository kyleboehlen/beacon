import { afterEach, describe, expect, it } from 'vitest'
import { DOMWrapper, mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import Ruletip from './Ruletip.vue'

describe('Ruletip', () => {
  let wrapper: VueWrapper | undefined

  const mountRuletip = () => {
    wrapper = mount(Ruletip, {
      attachTo: document.body,
      props: { referenceNumber: '13.0', page: 15 },
      slots: {
        default: ({ isOpen }: { isOpen: boolean }) =>
          h('button', { type: 'button', 'aria-expanded': isOpen }, 'MS Pipelines'),
        notes: () => 'Enables the MS Pipeline ship type.',
      },
    })
  }

  const findTrigger = () => new DOMWrapper(document.querySelector('button'))

  // Goes by the trigger's description, because an interactive popup has no role to find it by
  const findPopup = () =>
    new DOMWrapper(document.getElementById(findTrigger().attributes('aria-describedby') ?? ''))

  // Calls focus() and blur() on the element, because trigger() doesn't move focus
  const focusTrigger = async () => {
    findTrigger().element?.focus()
    await nextTick()
  }

  const blurTrigger = async () => {
    findTrigger().element?.blur()
    await nextTick()
  }

  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
  })

  it('shows the notes when the trigger takes focus', async () => {
    mountRuletip()
    expect(findPopup().isVisible()).toBe(false)

    await focusTrigger()

    expect(findPopup().isVisible()).toBe(true)
    expect(findPopup().text()).toContain('Enables the MS Pipeline ship type.')
  })

  it('links to the given page of the bundled rulebook', () => {
    mountRuletip()

    const target = findPopup().get('a').attributes('href')

    expect(target).toContain('SE_AllGoodTHings_MasterRulebook_v8.pdf')
    expect(target).toMatch(/#page=15$/)
  })

  it('tells the trigger whether the popup is showing', async () => {
    mountRuletip()
    expect(findTrigger().attributes('aria-expanded')).toBe('false')

    await focusTrigger()

    expect(findTrigger().attributes('aria-expanded')).toBe('true')
  })

  it('stays open after a click, so touch users can reach the link', async () => {
    mountRuletip()
    await focusTrigger()
    await findTrigger().trigger('click')

    await blurTrigger()

    expect(findPopup().isVisible()).toBe(true)
  })

  describe('Accessibility', () => {
    it('has an interactive popup, so the keyboard can reach the link', () => {
      mountRuletip()

      // Beside the trigger, not in the body, so Tab goes from one to the other
      expect(findTrigger().element?.parentElement?.contains(findPopup().element)).toBe(true)
      // The tooltip role must not hold links
      expect(findPopup().attributes('role')).toBeUndefined()
    })

    it("starts the link's accessible name with its visible text, so voice control can find it", () => {
      mountRuletip()

      const link = findPopup().get('a')

      expect(link.text()).toBe('Rule reference 13.0')
      expect(link.attributes('aria-label')).toMatch(/^Rule reference 13\.0/)
    })
  })
})
