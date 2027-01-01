import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import NewScenarioButton from './NewScenarioButton.vue'

describe('NewScenarioButton', () => {
  enableAutoUnmount(afterEach)

  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const mountButton = () => {
    const wrapper = mount(NewScenarioButton, { attachTo: document.body })
    return { wrapper, button: wrapper.get('#new-scenario-button') }
  }

  it('is unavailable, and says why, until startup finishes', async () => {
    const { wrapper, button } = mountButton()

    await vi.advanceTimersByTimeAsync(3999)
    await button.trigger('click')

    expect(button.attributes('aria-disabled')).toBe('true')
    const description = document.getElementById(button.attributes('aria-describedby') ?? '')
    expect(description?.textContent?.trim()).toBe('B.E.A.C.O.N. is still starting up')
    expect(button.classes()).toEqual(expect.arrayContaining(['w-64', 'h-16']))
    expect(wrapper.emitted('startScenario')).toBeUndefined()
  })

  it('is available with no reason once started, and keeps focus', async () => {
    const { wrapper, button } = mountButton()
    const element = button.element as HTMLButtonElement
    element.focus()

    await vi.advanceTimersByTimeAsync(4000)
    await button.trigger('click')

    expect(button.attributes('aria-disabled')).toBeUndefined()
    expect(button.attributes('aria-describedby')).toBeUndefined()
    expect(document.activeElement).toBe(element)
    expect(wrapper.emitted('startScenario')).toHaveLength(1)
  })
})
