import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { h } from 'vue'
import InfoButton from './InfoButton.vue'

describe('InfoButton', () => {
  let wrapper: VueWrapper | undefined

  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
  })

  describe('Accessibility', () => {
    it('is named by its label', () => {
      wrapper = mount(InfoButton, { props: { label: 'About terraforming', expanded: false } })

      expect(wrapper.get('button').attributes('aria-label')).toBe('About terraforming')
    })

    it('says whether what it opens is showing', async () => {
      wrapper = mount(InfoButton, { props: { label: 'About terraforming', expanded: false } })
      expect(wrapper.get('button').attributes('aria-expanded')).toBe('false')

      await wrapper.setProps({ expanded: true })

      expect(wrapper.get('button').attributes('aria-expanded')).toBe('true')
    })
  })

  // `Tooltip` positions its popup against this element and gives focus back to it
  it('has the button as its only root, so it can be a tooltip trigger', () => {
    wrapper = mount(InfoButton, { props: { label: 'About terraforming', expanded: false } })

    expect(wrapper.vm.$el).toBeInstanceOf(HTMLButtonElement)
  })

  describe('Clicking', () => {
    it("runs the caller's click handler but not a clickable parent's", async () => {
      const handleClick = vi.fn()
      const handleParentClick = vi.fn()
      wrapper = mount(() =>
        h('div', { onClick: handleParentClick }, [
          h(InfoButton, { label: 'About terraforming', expanded: false, onClick: handleClick }),
        ]),
      )

      await wrapper.get('button').trigger('click')

      expect(handleClick).toHaveBeenCalledOnce()
      expect(handleParentClick).not.toHaveBeenCalled()
    })

    it("doesn't submit the form it sits in", async () => {
      const handleSubmit = vi.fn((event: Event) => event.preventDefault())
      // A form only submits while it's on the page
      wrapper = mount(
        () => h('form', { onSubmit: handleSubmit }, [h(InfoButton, { label: 'About terraforming', expanded: false })]),
        { attachTo: document.body },
      )

      await wrapper.get('button').trigger('click')

      expect(handleSubmit).not.toHaveBeenCalled()
    })
  })
})
