import { afterEach, describe, it, expect, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import ClippedButton from './ClippedButton.vue'

describe('ClippedButton', () => {
  enableAutoUnmount(afterEach)

  it('renders slot content', () => {
    const wrapper = mount(ClippedButton, {
      slots: {
        default: 'Click Me',
      },
    })

    expect(wrapper.text()).toBe('Click Me')
  })

  it('stays focusable while unavailable', () => {
    const wrapper = mount(ClippedButton, {
      attachTo: document.body,
      props: {
        unavailable: true,
      },
      slots: {
        default: 'Button',
      },
    })
    const button = wrapper.get('button')

    button.element.focus()

    expect(button.attributes('disabled')).toBeUndefined()
    expect(document.activeElement).toBe(button.element)
  })

  it('emits click event when clicked', async () => {
    const wrapper = mount(ClippedButton, {
      slots: {
        default: 'Button',
      },
    })

    await wrapper.get('button').trigger('click')

    expect(wrapper.emitted('click')).toBeTruthy()
    expect(wrapper.emitted('click')?.[0]).toBeTruthy()
  })

  it('does not emit click event when unavailable', async () => {
    const wrapper = mount(ClippedButton, {
      props: {
        unavailable: true,
      },
      slots: {
        default: 'Button',
      },
    })

    await wrapper.get('button').trigger('click')

    expect(wrapper.emitted('click')).toBeFalsy()
  })

  it('has type="button" by default', () => {
    const wrapper = mount(ClippedButton, {
      slots: {
        default: 'Button',
      },
    })

    expect(wrapper.get('button').attributes('type')).toBe('button')
  })

  it('accepts custom type prop', () => {
    const wrapper = mount(ClippedButton, {
      props: {
        type: 'submit',
      },
      slots: {
        default: 'Submit',
      },
    })

    expect(wrapper.get('button').attributes('type')).toBe('submit')
  })

  it('has aria-disabled only while unavailable', async () => {
    const wrapper = mount(ClippedButton, {
      props: {
        unavailable: true,
      },
      slots: {
        default: 'Button',
      },
    })

    expect(wrapper.get('button').attributes('aria-disabled')).toBe('true')

    await wrapper.setProps({ unavailable: false })

    expect(wrapper.get('button').attributes('aria-disabled')).toBeUndefined()
  })

  it.each([
    { unavailable: false, submits: 1 },
    { unavailable: true, submits: 0 },
  ])('submits its form $submits times when unavailable is $unavailable', async ({ unavailable, submits }) => {
    const form = document.body.appendChild(document.createElement('form'))
    const onSubmit = vi.fn((event: Event) => event.preventDefault())
    form.addEventListener('submit', onSubmit)
    const wrapper = mount(ClippedButton, {
      attachTo: form,
      props: {
        type: 'submit',
        unavailable,
      },
      slots: {
        default: 'Submit',
      },
    })

    await wrapper.get('button').trigger('click')

    expect(onSubmit).toHaveBeenCalledTimes(submits)
    form.remove()
  })

  it('accepts aria-label prop', () => {
    const wrapper = mount(ClippedButton, {
      props: {
        ariaLabel: 'Close dialog',
      },
      slots: {
        default: 'X',
      },
    })

    expect(wrapper.get('button').attributes('aria-label')).toBe('Close dialog')
  })

  it('has focus-visible styles', () => {
    const wrapper = mount(ClippedButton, {
      slots: {
        default: 'Button',
      },
    })

    expect(wrapper.get('button').classes()).toContain('focus-visible:bg-white/20')
    expect(wrapper.get('button').classes()).toContain('focus-visible:border-b-white')
  })

  describe('Unavailable reason', () => {
    const reason = 'Start a scenario first'

    const mountButton = (props: { unavailable: boolean; unavailableReason?: string }) =>
      mount(ClippedButton, {
        attachTo: document.body,
        props,
        attrs: { id: 'scan', class: 'w-64' },
        slots: { default: 'Scan' },
      })

    // What a screen reader reads as the description
    const descriptionOf = (button: Element) =>
      document.getElementById(button.getAttribute('aria-describedby') ?? '')?.textContent?.trim()

    it('describes the button with the reason while unavailable', () => {
      const wrapper = mountButton({ unavailable: true, unavailableReason: reason })

      expect(descriptionOf(wrapper.get('button').element)).toBe(reason)
    })

    it.each([
      { unavailable: false, unavailableReason: reason },
      { unavailable: true, unavailableReason: undefined },
    ])('adds no description when unavailable is $unavailable and the reason is $unavailableReason', (props) => {
      const wrapper = mountButton(props)

      expect(wrapper.get('button').attributes('aria-describedby')).toBeUndefined()
    })

    it('keeps focus, and drops the description, when it turns available', async () => {
      const wrapper = mountButton({ unavailable: true, unavailableReason: reason })
      const button = wrapper.get('button').element
      button.focus()

      await wrapper.setProps({ unavailable: false })

      expect(document.activeElement).toBe(button)
      expect(button.getAttribute('aria-describedby')).toBeNull()
    })

    it.each([true, false])('keeps the id and class on the button when unavailable is %s', (unavailable) => {
      const wrapper = mountButton({ unavailable, unavailableReason: reason })

      const button = wrapper.get('button')
      expect(button.attributes('id')).toBe('scan')
      expect(button.classes()).toContain('w-64')
    })
  })
})
