import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import ClippedButton from './ClippedButton.vue'

describe('ClippedButton', () => {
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
    wrapper.unmount()
  })

  it('emits click event when clicked', async () => {
    const wrapper = mount(ClippedButton, {
      slots: {
        default: 'Button',
      },
    })

    await wrapper.trigger('click')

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

    await wrapper.trigger('click')

    expect(wrapper.emitted('click')).toBeFalsy()
  })

  it('has type="button" by default', () => {
    const wrapper = mount(ClippedButton, {
      slots: {
        default: 'Button',
      },
    })

    expect(wrapper.attributes('type')).toBe('button')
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

    expect(wrapper.attributes('type')).toBe('submit')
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

    expect(wrapper.attributes('aria-disabled')).toBe('true')

    await wrapper.setProps({ unavailable: false })

    expect(wrapper.attributes('aria-disabled')).toBeUndefined()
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
    wrapper.unmount()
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

    expect(wrapper.attributes('aria-label')).toBe('Close dialog')
  })

  it('has focus-visible styles', () => {
    const wrapper = mount(ClippedButton, {
      slots: {
        default: 'Button',
      },
    })

    expect(wrapper.classes()).toContain('focus-visible:bg-white/20')
    expect(wrapper.classes()).toContain('focus-visible:border-b-white')
  })
})
