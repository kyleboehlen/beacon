import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { DOMWrapper, mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { h, nextTick, ref } from 'vue'
import { SideDrawer } from '@/shared/ui/side-drawer'
import Tooltip from './Tooltip.vue'

describe('Tooltip', () => {
  let wrapper: VueWrapper | undefined

  const mountTooltip = (trigger: () => unknown = () => h('button', { type: 'button' }, 'Details'), props = {}) => {
    wrapper = mount(Tooltip, {
      attachTo: document.body,
      props,
      slots: { default: trigger, content: () => 'Costs 5 CP' },
    })
    return wrapper
  }

  const findTrigger = () => new DOMWrapper(document.querySelector('button'))

  const findPopup = () => new DOMWrapper(document.querySelector('[role="tooltip"]'))

  const waitMilliseconds = async (milliseconds: number) => {
    vi.advanceTimersByTime(milliseconds)
    await nextTick()
  }

  // Calls focus() on the element, because trigger('focus') doesn't move focus
  const focusElement = async (element: HTMLElement | null) => {
    element?.focus()
    await nextTick()
  }

  // jsdom counts all focus as keyboard focus, where a browser tells a mouse click apart
  const treatFocusAsMouseFocus = (element: Element) => {
    vi.spyOn(element, 'matches').mockImplementation((selector) => selector !== ':focus-visible')
  }

  // Presses the key on whatever has focus, the way a keyboard does
  const pressKey = async (key: string) => {
    const target = document.activeElement ?? document.body
    target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
    await nextTick()
  }

  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  describe('Hover', () => {
    it('opens when the pointer enters the trigger', async () => {
      mountTooltip()
      expect(findPopup().text()).toBe('Costs 5 CP')
      expect(findPopup().isVisible()).toBe(false)

      await findTrigger().trigger('pointerenter')

      expect(findPopup().isVisible()).toBe(true)
    })

    it('closes 150 ms after the pointer leaves the trigger', async () => {
      mountTooltip()
      await findTrigger().trigger('pointerenter')
      await findTrigger().trigger('pointerleave')

      await waitMilliseconds(149)
      expect(findPopup().isVisible()).toBe(true)

      await waitMilliseconds(1)
      expect(findPopup().isVisible()).toBe(false)
    })

    it('stays open when the pointer moves onto the popup within 150 ms', async () => {
      mountTooltip()
      await findTrigger().trigger('pointerenter')
      await findTrigger().trigger('pointerleave')
      await waitMilliseconds(149)

      await findPopup().trigger('pointerenter')
      await waitMilliseconds(1000)

      expect(findPopup().isVisible()).toBe(true)
    })

    it('closes 150 ms after the pointer leaves the popup', async () => {
      mountTooltip()
      await findTrigger().trigger('pointerenter')
      await findTrigger().trigger('pointerleave')
      await findPopup().trigger('pointerenter')
      await findPopup().trigger('pointerleave')

      await waitMilliseconds(149)
      expect(findPopup().isVisible()).toBe(true)

      await waitMilliseconds(1)
      expect(findPopup().isVisible()).toBe(false)
    })
  })

  describe('Focus', () => {
    const focusTrigger = () => focusElement(findTrigger().element)

    const blurTrigger = async () => {
      findTrigger().element.blur()
      await nextTick()
    }

    it('opens when the trigger takes focus', async () => {
      mountTooltip()

      await focusTrigger()

      expect(findPopup().isVisible()).toBe(true)
    })

    it('closes when the trigger loses focus', async () => {
      mountTooltip()
      await focusTrigger()
      expect(findPopup().isVisible()).toBe(true)

      await blurTrigger()

      expect(findPopup().isVisible()).toBe(false)
    })

    it('closes when the pointer leaves a trigger that was focused by a click', async () => {
      mountTooltip()
      treatFocusAsMouseFocus(findTrigger().element)
      await findTrigger().trigger('pointerenter')
      await focusTrigger()

      await findTrigger().trigger('pointerleave')
      await waitMilliseconds(150)

      expect(findPopup().isVisible()).toBe(false)
    })

    it('stays open when the pointer leaves while the trigger is focused', async () => {
      mountTooltip()
      await findTrigger().trigger('pointerenter')
      await focusTrigger()

      await findTrigger().trigger('pointerleave')
      await waitMilliseconds(1000)

      expect(findPopup().isVisible()).toBe(true)
    })

    it('stays open when the trigger loses focus while hovered', async () => {
      mountTooltip()
      await findTrigger().trigger('pointerenter')
      await focusTrigger()

      await blurTrigger()

      expect(findPopup().isVisible()).toBe(true)
    })

    it('closes when focus moves to something inside the trigger', async () => {
      mountTooltip(() => h('div', { tabindex: '0' }, h('button', { type: 'button' }, 'Details')))
      await focusElement(findTrigger().element.parentElement)
      expect(findPopup().isVisible()).toBe(true)

      await focusTrigger()

      expect(findPopup().isVisible()).toBe(false)
    })

    it('stays open when the whole window loses focus', async () => {
      mountTooltip()
      await focusTrigger()

      // The trigger stays the document's active element
      await findTrigger().trigger('blur')

      expect(document.activeElement).toBe(findTrigger().element)
      expect(findPopup().isVisible()).toBe(true)
    })

    it('closes on blur when focus arrived just after the pointer left', async () => {
      mountTooltip()
      await findTrigger().trigger('pointerenter')
      await findTrigger().trigger('pointerleave')
      await focusTrigger()
      await waitMilliseconds(1000)
      expect(findPopup().isVisible()).toBe(true)

      await blurTrigger()

      expect(findPopup().isVisible()).toBe(false)
    })
  })

  describe('Escape', () => {
    it('closes a hovered tooltip while focus is elsewhere', async () => {
      const input = document.body.appendChild(document.createElement('input'))
      onTestFinished(() => input.remove())
      input.focus()
      mountTooltip()
      await findTrigger().trigger('pointerenter')
      expect(findPopup().isVisible()).toBe(true)

      await pressKey('Escape')

      expect(findPopup().isVisible()).toBe(false)
      expect(document.activeElement).toBe(input)
    })

    it('closes a focused tooltip without moving focus', async () => {
      mountTooltip()
      await focusElement(findTrigger().element)
      expect(findPopup().isVisible()).toBe(true)

      await pressKey('Escape')

      expect(findPopup().isVisible()).toBe(false)
      expect(document.activeElement).toBe(findTrigger().element)
    })

    it('stays open when another key is pressed', async () => {
      mountTooltip()
      await findTrigger().trigger('pointerenter')

      await pressKey('Enter')

      expect(findPopup().isVisible()).toBe(true)
    })

    it('opens again on the next hover', async () => {
      mountTooltip()
      await findTrigger().trigger('pointerenter')
      await pressKey('Escape')
      expect(findPopup().isVisible()).toBe(false)

      await findTrigger().trigger('pointerleave')
      await findTrigger().trigger('pointerenter')

      expect(findPopup().isVisible()).toBe(true)
    })

    it('keeps the key from what is behind it only while open', async () => {
      // Listens on `document` as the tooltip does, and from before it opens: the hardest listener to get ahead of
      const handleKeydownBehind = vi.fn()
      document.addEventListener('keydown', handleKeydownBehind)
      onTestFinished(() => document.removeEventListener('keydown', handleKeydownBehind))
      mountTooltip()
      await findTrigger().trigger('pointerenter')

      await pressKey('Escape')
      expect(handleKeydownBehind).not.toHaveBeenCalled()

      await pressKey('Escape')
      expect(handleKeydownBehind).toHaveBeenCalledOnce()
    })

    it('closes before the drawer it is in, which closes on the next press', async () => {
      const drawerWrapper = mount(SideDrawer, {
        attachTo: document.body,
        slots: {
          default: () =>
            h(Tooltip, null, {
              default: () => h('button', { type: 'button', id: 'drawer-trigger' }, 'Details'),
              content: () => 'Costs 5 CP',
            }),
        },
      })
      onTestFinished(() => drawerWrapper.unmount())
      const findDrawer = () => document.querySelector('[role="dialog"]')
      drawerWrapper.vm.open()
      await nextTick()
      // The drawer's focus trap moves focus in one timer tick after it opens
      await waitMilliseconds(0)
      const trigger = document.querySelector<HTMLElement>('#drawer-trigger')
      await focusElement(trigger)
      expect(findPopup().isVisible()).toBe(true)

      await pressKey('Escape')
      expect(findPopup().isVisible()).toBe(false)
      expect(findDrawer()).not.toBeNull()
      expect(document.activeElement).toBe(trigger)

      await pressKey('Escape')
      expect(findDrawer()).toBeNull()
    })

    // Focus would go to the page behind a drawer, where the drawer can't hear the next Escape
    it('keeps focus where it is when the popup is pressed', async () => {
      mountTooltip()
      await findTrigger().trigger('pointerenter')

      // A browser moves focus on `mousedown` unless it's cancelled, which jsdom doesn't imitate
      const mouseDown = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
      findPopup().element.dispatchEvent(mouseDown)

      expect(mouseDown.defaultPrevented).toBe(true)
    })
  })

  describe('Staying open on click', () => {
    const mountStayingOpen = (trigger?: () => unknown) => mountTooltip(trigger, { staysOpenOnClick: true })

    // Sends what a browser sends for a mouse click, in order
    const clickWithMouse = async () => {
      const trigger = findTrigger()
      treatFocusAsMouseFocus(trigger.element)
      await trigger.trigger('pointerenter')
      await trigger.trigger('pointerdown')
      trigger.element.focus()
      await trigger.trigger('click')
    }

    const leaveTrigger = async () => {
      await findTrigger().trigger('pointerleave')
      findTrigger().element.blur()
      await waitMilliseconds(1000)
    }

    it('is off by default', async () => {
      mountTooltip()

      await clickWithMouse()
      expect(findPopup().isVisible()).toBe(true)
      await leaveTrigger()

      expect(findPopup().isVisible()).toBe(false)
    })

    it('stays open after the pointer and focus leave a clicked trigger', async () => {
      mountStayingOpen()

      await clickWithMouse()
      await leaveTrigger()

      expect(findPopup().isVisible()).toBe(true)
    })

    it('closes on a second click while still hovered', async () => {
      mountStayingOpen()
      await clickWithMouse()
      expect(findPopup().isVisible()).toBe(true)

      await findTrigger().trigger('pointerdown')
      await findTrigger().trigger('click')

      expect(findPopup().isVisible()).toBe(false)
    })

    it('closes when something else is pressed', async () => {
      mountStayingOpen()
      await clickWithMouse()
      await leaveTrigger()
      expect(findPopup().isVisible()).toBe(true)

      await new DOMWrapper(document.body).trigger('pointerdown')

      expect(findPopup().isVisible()).toBe(false)
    })

    it('stays open when the popup is pressed', async () => {
      mountStayingOpen()
      await clickWithMouse()
      await leaveTrigger()

      await findPopup().trigger('pointerdown')
      await findPopup().trigger('click')

      expect(findPopup().isVisible()).toBe(true)
    })

    it('stays open after a tap, where the pointer leaves before the click', async () => {
      mountStayingOpen()
      const trigger = findTrigger()
      await trigger.trigger('pointerenter')
      await trigger.trigger('pointerdown')
      await trigger.trigger('pointerleave')
      expect(findPopup().isVisible()).toBe(true)

      await trigger.trigger('click')
      await waitMilliseconds(1000)

      expect(findPopup().isVisible()).toBe(true)
    })

    it('stays open after a keyboard click when focus leaves', async () => {
      mountStayingOpen()
      await focusElement(findTrigger().element)
      // Browsers turn Enter and Space on a button into a click, which jsdom doesn't
      await findTrigger().trigger('click')

      findTrigger().element.blur()
      await nextTick()

      expect(findPopup().isVisible()).toBe(true)
    })

    // Otherwise it stays beside the next control's popup, and two show at once
    it('closes once focus moves on to another control', async () => {
      mountStayingOpen()
      const otherButton = document.body.appendChild(document.createElement('button'))
      onTestFinished(() => otherButton.remove())
      await focusElement(findTrigger().element)
      await findTrigger().trigger('click')

      await focusElement(otherButton)

      expect(findPopup().isVisible()).toBe(false)
    })

    // As when the text of an interactive popup is pressed: focus goes to whatever can take it around the popup
    it('stays open when focus moves to something around the trigger, such as a drawer', async () => {
      mountStayingOpen()
      document.body.setAttribute('tabindex', '-1')
      onTestFinished(() => document.body.removeAttribute('tabindex'))
      await focusElement(findTrigger().element)
      await findTrigger().trigger('click')

      await focusElement(document.body)

      expect(findPopup().isVisible()).toBe(true)
    })

    it('no longer stays open once Escape has closed it', async () => {
      mountStayingOpen()
      await clickWithMouse()
      await pressKey('Escape')
      expect(findPopup().isVisible()).toBe(false)

      await findTrigger().trigger('pointerenter')
      await leaveTrigger()

      expect(findPopup().isVisible()).toBe(false)
    })

    it('closes when the trigger is hidden, such as by a tab change', async () => {
      mountStayingOpen()
      await clickWithMouse()
      await leaveTrigger()
      expect(findPopup().isVisible()).toBe(true)

      // jsdom has no layout, so it has neither `checkVisibility` nor the size change a browser reports
      Object.assign(findTrigger().element, { checkVisibility: () => false })
      window.dispatchEvent(new Event('resize'))
      await nextTick()

      expect(findPopup().isVisible()).toBe(false)
    })

    it("still runs the trigger's own click handler", async () => {
      const handleClick = vi.fn()
      mountStayingOpen(() => h('button', { type: 'button', onClick: handleClick }, 'Details'))

      await clickWithMouse()

      expect(handleClick).toHaveBeenCalledOnce()
      expect(findPopup().isVisible()).toBe(true)
    })

    it('closes when the click removes the trigger', async () => {
      const isTriggerShown = ref(true)
      const removeTrigger = () => {
        isTriggerShown.value = false
      }
      mountStayingOpen(() =>
        isTriggerShown.value ? h('button', { type: 'button', onClick: removeTrigger }, 'Details') : [],
      )
      vi.spyOn(console, 'warn').mockImplementation(() => {})

      await clickWithMouse()
      await nextTick()

      expect(findPopup().isVisible()).toBe(false)
    })
  })

  describe('Interactive', () => {
    const mountInteractive = ({ handleParentClick = () => {}, staysOpenOnClick = false } = {}) => {
      wrapper = mount(
        () =>
          h('div', { onClick: handleParentClick }, [
            h(
              Tooltip,
              { interactive: true, staysOpenOnClick },
              {
                default: () => h('button', { type: 'button' }, 'In transit'),
                content: () => h('a', { href: '#rule' }, 'Rule 5.1'),
              },
            ),
            h('input'),
          ]),
        { attachTo: document.body },
      )
    }

    // An interactive popup has no role to find it by
    const findInteractivePopup = () =>
      new DOMWrapper(document.getElementById(findTrigger().attributes('aria-describedby') ?? ''))

    const findLink = () => new DOMWrapper(document.querySelector('a'))

    const focusLink = async () => {
      await focusElement(findTrigger().element)
      await focusElement(findLink().element)
    }

    it('has no tooltip role, which must not hold links', () => {
      mountInteractive()

      expect(findInteractivePopup().text()).toBe('Rule 5.1')
      expect(findPopup().exists()).toBe(false)
    })

    it('sits between the trigger and the next control, so Tab reaches it next', () => {
      mountInteractive()

      const focusableElements = [...document.querySelectorAll('button, a, input')]

      expect(focusableElements.map(({ tagName }) => tagName)).toEqual(['BUTTON', 'A', 'INPUT'])
    })

    it('stays open when focus moves into the popup and back', async () => {
      mountInteractive()

      await focusLink()
      expect(findInteractivePopup().isVisible()).toBe(true)

      await focusElement(findTrigger().element)
      expect(findInteractivePopup().isVisible()).toBe(true)
    })

    it('stays open between the trigger losing focus and a link inside taking it', async () => {
      mountInteractive()
      await focusElement(findTrigger().element)

      // A browser lets Vue render between the two events, while nothing has focus. jsdom's focus() doesn't.
      vi.spyOn(document, 'activeElement', 'get').mockReturnValue(document.body)
      findTrigger().element.dispatchEvent(new FocusEvent('blur', { relatedTarget: findLink().element }))
      await nextTick()

      expect(findInteractivePopup().isVisible()).toBe(true)
    })

    it('closes when focus leaves the popup for another control', async () => {
      mountInteractive()
      await focusLink()
      expect(findInteractivePopup().isVisible()).toBe(true)

      await focusElement(document.querySelector('input'))

      expect(findInteractivePopup().isVisible()).toBe(false)
    })

    it('stays open when the pointer leaves while a link inside is focused', async () => {
      mountInteractive()
      await findTrigger().trigger('pointerenter')
      await focusElement(findLink().element)

      await findTrigger().trigger('pointerleave')
      await waitMilliseconds(1000)

      expect(findInteractivePopup().isVisible()).toBe(true)
    })

    it('closes when the pointer leaves after a mouse click focused a link inside', async () => {
      mountInteractive()
      treatFocusAsMouseFocus(findLink().element)
      await findTrigger().trigger('pointerenter')
      await focusElement(findLink().element)
      expect(findInteractivePopup().isVisible()).toBe(true)

      await findInteractivePopup().trigger('pointerleave')
      await waitMilliseconds(150)

      expect(findInteractivePopup().isVisible()).toBe(false)
    })

    it('stays open when a link inside opens a new tab', async () => {
      mountInteractive()
      await focusLink()

      // The window loses focus, but the link stays the document's active element
      await findLink().trigger('focusout')

      expect(document.activeElement).toBe(findLink().element)
      expect(findInteractivePopup().isVisible()).toBe(true)
    })

    it('returns focus to the trigger and stays closed on Escape inside the popup', async () => {
      mountInteractive()
      await focusLink()
      expect(findInteractivePopup().isVisible()).toBe(true)

      await findLink().trigger('keydown', { key: 'Escape' })
      await waitMilliseconds(1000)

      expect(document.activeElement).toBe(findTrigger().element)
      expect(findInteractivePopup().isVisible()).toBe(false)
    })

    // A screen reader can click the trigger without moving focus to it
    it('returns focus to the trigger when a click closes the popup around a focused link', async () => {
      mountInteractive({ staysOpenOnClick: true })
      await findTrigger().trigger('click')
      await focusElement(findLink().element)
      expect(findInteractivePopup().isVisible()).toBe(true)

      await findTrigger().trigger('click')

      expect(document.activeElement).toBe(findTrigger().element)
      expect(findInteractivePopup().isVisible()).toBe(false)
    })

    it('keeps clicks inside the popup from a clickable parent', async () => {
      const handleParentClick = vi.fn()
      mountInteractive({ handleParentClick })
      await findTrigger().trigger('pointerenter')

      await findLink().trigger('click')

      expect(handleParentClick).not.toHaveBeenCalled()
    })
  })

  describe('Trigger', () => {
    it('is told whether the tooltip is open', async () => {
      wrapper = mount(Tooltip, {
        attachTo: document.body,
        slots: {
          default: ({ isOpen }: { isOpen: boolean }) =>
            h('button', { type: 'button' }, isOpen ? 'open' : 'closed'),
          content: () => 'Costs 5 CP',
        },
      })
      expect(findTrigger().text()).toBe('closed')

      await findTrigger().trigger('pointerenter')

      expect(findTrigger().text()).toBe('open')
    })

    it('keeps its own listeners', async () => {
      const handlePointerEnter = vi.fn()
      mountTooltip(() => h('button', { type: 'button', onPointerenter: handlePointerEnter }, 'Details'))

      await findTrigger().trigger('pointerenter')

      expect(handlePointerEnter).toHaveBeenCalledOnce()
      expect(findPopup().isVisible()).toBe(true)
    })
  })

  describe('Accessibility', () => {
    it('describes the trigger with the popup while closed', () => {
      mountTooltip()

      const description = document.getElementById(findTrigger().attributes('aria-describedby') ?? '')

      expect(description?.textContent).toBe('Costs 5 CP')
      expect(findPopup().isVisible()).toBe(false)
    })

    it('keeps a description the trigger already has', () => {
      mountTooltip(() => h('button', { type: 'button', 'aria-describedby': 'existing-hint' }, 'Details'))

      const descriptionIds = findTrigger().attributes('aria-describedby')?.split(' ')

      expect(descriptionIds).toEqual(['existing-hint', findPopup().attributes('id')])
    })

    it('keeps a wrapped tab a direct child of its tablist, with no popup inside', async () => {
      const renderTab = (label: string, attributes = {}) =>
        h('button', { type: 'button', role: 'tab', tabindex: '-1', ...attributes }, label)
      wrapper = mount(
        () =>
          h('div', { role: 'tablist' }, [
            renderTab('Economy'),
            h(
              Tooltip,
              { staysOpenOnClick: true },
              {
                default: () => renderTab('Intel', { 'aria-disabled': 'true' }),
                content: () => 'Not available yet',
              },
            ),
            renderTab('Research'),
          ]),
        { attachTo: document.body },
      )
      const tablist = wrapper.get('[role="tablist"]').element

      await wrapper.get('[aria-disabled="true"]').trigger('click')

      expect(findPopup().isVisible()).toBe(true)
      expect([...tablist.children].map((child) => child.getAttribute('role'))).toEqual(['tab', 'tab', 'tab'])
      expect(tablist.contains(findPopup().element)).toBe(false)
    })
  })

  describe('Inactive', () => {
    const setActive = async (active: boolean) => {
      await wrapper?.setProps({ active })
    }

    const mountInactive = (trigger?: () => unknown, props = {}) => mountTooltip(trigger, { active: false, ...props })

    const hoverTrigger = async () => {
      await findTrigger().trigger('pointerleave')
      await findTrigger().trigger('pointerenter')
    }

    const refocusTrigger = async () => {
      findTrigger().element.blur()
      await focusElement(findTrigger().element)
    }

    it('leaves the trigger without a description attribute', () => {
      mountInactive()

      expect(findTrigger().attributes('aria-describedby')).toBeUndefined()
    })

    it('keeps a description the trigger already has', () => {
      mountInactive(() => h('button', { type: 'button', 'aria-describedby': 'existing-hint' }, 'Details'))

      expect(findTrigger().attributes('aria-describedby')).toBe('existing-hint')
    })

    it('opens nothing on hover, focus or click', async () => {
      // `staysOpenOnClick`, because the tooltip only listens for clicks with it
      mountInactive(undefined, { staysOpenOnClick: true })

      await findTrigger().trigger('pointerenter')
      expect(findPopup().isVisible()).toBe(false)

      await focusElement(findTrigger().element)
      expect(findPopup().isVisible()).toBe(false)

      await findTrigger().trigger('click')
      expect(findPopup().isVisible()).toBe(false)
    })

    it('closes an open popup and tells the trigger', async () => {
      wrapper = mount(Tooltip, {
        attachTo: document.body,
        slots: {
          default: ({ isOpen }: { isOpen: boolean }) => h('button', { type: 'button' }, isOpen ? 'open' : 'closed'),
          content: () => 'Costs 5 CP',
        },
      })
      await focusElement(findTrigger().element)
      expect(findTrigger().text()).toBe('open')

      await setActive(false)

      expect(findPopup().isVisible()).toBe(false)
      expect(findTrigger().text()).toBe('closed')
      expect(findTrigger().attributes('aria-describedby')).toBeUndefined()
    })

    it.each([
      ['hovered', () => findTrigger().trigger('pointerenter'), hoverTrigger],
      ['focused', () => focusElement(findTrigger().element), refocusTrigger],
    ])('describes a %s trigger again when turned back on, and waits to open', async (_state, arrive, arriveAgain) => {
      mountTooltip()
      await arrive()

      await setActive(false)
      await setActive(true)

      expect(findTrigger().attributes('aria-describedby')).toBe(findPopup().attributes('id'))
      expect(findPopup().isVisible()).toBe(false)

      await arriveAgain()

      expect(findPopup().isVisible()).toBe(true)
    })

    it('opens nothing under a pointer and focus that arrived while it was off', async () => {
      mountInactive()
      await findTrigger().trigger('pointerenter')
      await focusElement(findTrigger().element)

      await setActive(true)

      expect(findPopup().isVisible()).toBe(false)
    })

    it('forgets that a click kept it open', async () => {
      mountTooltip(undefined, { staysOpenOnClick: true })
      await findTrigger().trigger('click')

      await setActive(false)
      await setActive(true)
      await findTrigger().trigger('pointerenter')
      await findTrigger().trigger('pointerleave')
      await waitMilliseconds(150)

      expect(findPopup().isVisible()).toBe(false)
    })

    it('lets Escape reach the page after closing an open popup', async () => {
      const handleKeydownBehind = vi.fn()
      document.addEventListener('keydown', handleKeydownBehind)
      onTestFinished(() => document.removeEventListener('keydown', handleKeydownBehind))
      mountTooltip()
      await findTrigger().trigger('pointerenter')

      await setActive(false)
      await pressKey('Escape')

      expect(handleKeydownBehind).toHaveBeenCalledOnce()
    })

    // Guards against a change that renders the trigger differently while inactive, which would replace the element
    it('keeps focus on the trigger as it is turned off and on', async () => {
      mountTooltip()
      const trigger = findTrigger().element
      await focusElement(trigger)

      await setActive(false)
      expect(document.activeElement).toBe(trigger)

      await setActive(true)
      expect(document.activeElement).toBe(trigger)
    })

    it('returns focus from a link in the popup to the trigger', async () => {
      wrapper = mount(Tooltip, {
        attachTo: document.body,
        props: { interactive: true },
        slots: {
          default: () => h('button', { type: 'button' }, 'In transit'),
          content: () => h('a', { href: '#rule' }, 'Rule 5.1'),
        },
      })
      await focusElement(findTrigger().element)
      await focusElement(document.querySelector('a'))

      await setActive(false)

      expect(document.activeElement).toBe(findTrigger().element)
      expect(new DOMWrapper(document.querySelector('a')).isVisible()).toBe(false)
    })
  })

  describe('Unmounting', () => {
    it('removes the popup', async () => {
      mountTooltip()
      await findTrigger().trigger('pointerenter')

      wrapper?.unmount()
      wrapper = undefined

      expect(document.querySelector('[role="tooltip"]')).toBeNull()
    })

    it('closes when the trigger is removed while hovered', async () => {
      const isTriggerShown = ref(true)
      mountTooltip(() => (isTriggerShown.value ? h('button', { type: 'button' }, 'Details') : []))
      vi.spyOn(console, 'warn').mockImplementation(() => {})
      await findTrigger().trigger('pointerenter')

      isTriggerShown.value = false
      await nextTick()
      await nextTick()

      expect(findPopup().isVisible()).toBe(false)
    })
  })

  describe('Unusable trigger warning', () => {
    const tooltipWarning = expect.stringContaining('[Tooltip]')

    it.each([
      ['is missing', () => []],
      ['is only text', () => 'Details'],
      ['is more than one element', () => [h('button', 'Details'), h('button', 'More')]],
      ['cannot take focus', () => h('span', 'Details')],
      ['is disabled', () => h('button', { disabled: true }, 'Details')],
      ['has text beside it', () => ['Cost: ', h('button', 'Details')]],
    ])('warns when the trigger %s', (_reason, trigger) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

      mountTooltip(trigger)

      expect(warn.mock.calls.map(([message]) => message)).toContainEqual(tooltipWarning)
    })

    it.each([
      ['a button', () => h('button', { type: 'button' }, 'Details')],
      ['a roving tab', () => h('button', { type: 'button', role: 'tab', tabindex: '-1' }, 'Econ')],
      ['a focusable span', () => h('span', { tabindex: '0' }, 'Level 2')],
      ['whitespace beside the trigger', () => [' ', h('button', 'Details'), '\n']],
    ])('does not warn about %s', (_description, trigger) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

      mountTooltip(trigger)

      expect(warn).not.toHaveBeenCalled()
    })
  })
})
