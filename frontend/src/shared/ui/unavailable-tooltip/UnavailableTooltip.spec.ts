import { afterEach, describe, expect, it } from 'vitest'
import { DOMWrapper, enableAutoUnmount, mount } from '@vue/test-utils'
import { h } from 'vue'
import UnavailableTooltip from './UnavailableTooltip.vue'

describe('UnavailableTooltip', () => {
  enableAutoUnmount(afterEach)

  const reason = 'Start a scenario first'

  const mountAround = (props: { reason?: string }, attributes: Record<string, string> = {}) =>
    mount(UnavailableTooltip, {
      attachTo: document.body,
      props,
      slots: { default: () => h('button', { type: 'button', ...attributes }, 'Intel') },
    })

  const findPopup = () => new DOMWrapper(document.querySelector('[role="tooltip"]'))

  // What a screen reader reads as the description
  const descriptionOf = (button: Element) =>
    (button.getAttribute('aria-describedby') ?? '')
      .split(' ')
      .map((id) => document.getElementById(id)?.textContent?.trim() ?? '')
      .join('')

  it('describes the control with the reason', () => {
    const wrapper = mountAround({ reason })

    expect(descriptionOf(wrapper.get('button').element)).toBe(reason)
  })

  it('shows the reason on hover', async () => {
    const wrapper = mountAround({ reason })

    await wrapper.get('button').trigger('pointerenter')

    expect(findPopup().isVisible()).toBe(true)
    expect(findPopup().text()).toBe(reason)
  })

  it.each([undefined, ''])('adds no description and opens no popup when the reason is %j', async (noReason) => {
    const wrapper = mountAround({ reason: noReason })
    const button = wrapper.get('button')

    await button.trigger('pointerenter')
    button.element.focus()
    await wrapper.vm.$nextTick()

    expect(button.attributes('aria-describedby')).toBeUndefined()
    expect(findPopup().isVisible()).toBe(false)
  })

  it('keeps a description the control already has', () => {
    const wrapper = mountAround({}, { 'aria-describedby': 'own-hint' })

    expect(wrapper.get('button').attributes('aria-describedby')).toBe('own-hint')
  })

  it('follows a reason that changes', async () => {
    const wrapper = mountAround({ reason })

    await wrapper.setProps({ reason: 'Lock the rules in Settings first' })

    expect(descriptionOf(wrapper.get('button').element)).toBe('Lock the rules in Settings first')
  })

  it('closes the popup when the reason clears under the pointer', async () => {
    const wrapper = mountAround({ reason })
    await wrapper.get('button').trigger('pointerenter')

    await wrapper.setProps({ reason: undefined })

    expect(findPopup().isVisible()).toBe(false)
    expect(wrapper.get('button').attributes('aria-describedby')).toBeUndefined()
    // The popup fades out after this, and an empty one would show as a blank box
    expect(findPopup().text()).toBe(reason)
  })
})
