import { describe, it, expect } from 'vitest'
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

  it('applies the native disabled attribute when unavailable', () => {
    const wrapper = mount(ClippedButton, {
      props: {
        unavailable: true,
      },
      slots: {
        default: 'Button',
      },
    })

    expect(wrapper.attributes('disabled')).toBeDefined()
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

  it('has aria-disabled when unavailable', () => {
    const wrapper = mount(ClippedButton, {
      props: {
        unavailable: true,
      },
      slots: {
        default: 'Button',
      },
    })

    expect(wrapper.attributes('aria-disabled')).toBe('true')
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

  it('emits click on Enter key press', async () => {
    const wrapper = mount(ClippedButton, {
      slots: {
        default: 'Button',
      },
    })

    await wrapper.trigger('keydown', { key: 'Enter' })

    expect(wrapper.emitted('click')).toBeTruthy()
    expect(wrapper.emitted('click')?.[0]).toBeTruthy()
  })

  it('emits click on Space key press', async () => {
    const wrapper = mount(ClippedButton, {
      slots: {
        default: 'Button',
      },
    })

    await wrapper.trigger('keydown', { key: ' ' })

    expect(wrapper.emitted('click')).toBeTruthy()
    expect(wrapper.emitted('click')?.[0]).toBeTruthy()
  })

  it('does not emit click on Enter when unavailable', async () => {
    const wrapper = mount(ClippedButton, {
      props: {
        unavailable: true,
      },
      slots: {
        default: 'Button',
      },
    })

    await wrapper.trigger('keydown', { key: 'Enter' })

    expect(wrapper.emitted('click')).toBeFalsy()
  })

  it('does not emit click on Space when unavailable', async () => {
    const wrapper = mount(ClippedButton, {
      props: {
        unavailable: true,
      },
      slots: {
        default: 'Button',
      },
    })

    await wrapper.trigger('keydown', { key: ' ' })

    expect(wrapper.emitted('click')).toBeFalsy()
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
