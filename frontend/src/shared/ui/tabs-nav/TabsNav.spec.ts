import { describe, it, expect, afterEach } from 'vitest'
import { mount, enableAutoUnmount } from '@vue/test-utils'
import { nextTick, ref } from 'vue'
import TabsNav from './TabsNav.vue'
import type { Tab } from './types'

enableAutoUnmount(afterEach)

describe('TabsNav', () => {
  const defaultTabs: Tab[] = [
    { key: 'tab1', label: 'Tab 1' },
    { key: 'tab2', label: 'Tab 2' },
    { key: 'tab3', label: 'Tab 3' },
  ]

  it('renders all tab labels', () => {
    const wrapper = mount(TabsNav, {
      props: {
        tabs: defaultTabs,
        modelValue: 'tab1',
      },
    })

    expect(wrapper.text()).toContain('Tab 1')
    expect(wrapper.text()).toContain('Tab 2')
    expect(wrapper.text()).toContain('Tab 3')
  })

  it('emits update:modelValue when tab is clicked', async () => {
    const wrapper = mount(TabsNav, {
      props: {
        tabs: defaultTabs,
        modelValue: 'tab1',
      },
    })

    const buttons = wrapper.findAll('button')
    await buttons[1].trigger('click')

    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['tab2'])
  })

  it('applies custom styles prop to tabs', () => {
    const styledTabs: Tab[] = [
      { key: 'tab1', label: 'Tab 1', styles: 'custom-class-1' },
      { key: 'tab2', label: 'Tab 2', styles: 'custom-class-2' },
    ]

    const wrapper = mount(TabsNav, {
      props: {
        tabs: styledTabs,
        modelValue: 'tab1',
      },
    })

    const buttons = wrapper.findAll('button')
    expect(buttons[0].classes()).toContain('custom-class-1')
    expect(buttons[1].classes()).toContain('custom-class-2')
  })

  it('applies custom activeStyles to selected tab', () => {
    const styledTabs: Tab[] = [
      {
        key: 'tab1',
        label: 'Tab 1',
        activeStyles: 'bg-blue-500',
        inactiveStyles: 'bg-gray-500',
      },
      {
        key: 'tab2',
        label: 'Tab 2',
        activeStyles: 'bg-red-500',
        inactiveStyles: 'bg-gray-500',
      },
    ]

    const wrapper = mount(TabsNav, {
      props: {
        tabs: styledTabs,
        modelValue: 'tab1',
      },
    })

    const buttons = wrapper.findAll('button')
    expect(buttons[0].classes()).toContain('bg-blue-500')
    expect(buttons[0].classes()).not.toContain('bg-gray-500')
    expect(buttons[1].classes()).toContain('bg-gray-500')
    expect(buttons[1].classes()).not.toContain('bg-red-500')
  })

  it('applies custom inactiveStyles to non-selected tabs', () => {
    const styledTabs: Tab[] = [
      {
        key: 'tab1',
        label: 'Tab 1',
        activeStyles: 'bg-blue-500',
        inactiveStyles: 'bg-gray-500',
      },
      {
        key: 'tab2',
        label: 'Tab 2',
        activeStyles: 'bg-red-500',
        inactiveStyles: 'bg-gray-500',
      },
    ]

    const wrapper = mount(TabsNav, {
      props: {
        tabs: styledTabs,
        modelValue: 'tab1',
      },
    })

    const buttons = wrapper.findAll('button')
    expect(buttons[1].classes()).toContain('bg-gray-500')
  })

  it('has proper ARIA attributes on tablist', () => {
    const wrapper = mount(TabsNav, {
      props: {
        tabs: defaultTabs,
        modelValue: 'tab1',
      },
    })

    const nav = wrapper.find('[role="tablist"]')
    expect(nav.exists()).toBe(true)
    expect(nav.attributes('aria-orientation')).toBe('horizontal')
  })

  it('has proper ARIA attributes on tab buttons', () => {
    const wrapper = mount(TabsNav, {
      props: {
        tabs: defaultTabs,
        modelValue: 'tab2',
      },
    })

    const buttons = wrapper.findAll('button')

    // Check first button (not selected)
    expect(buttons[0].attributes('role')).toBe('tab')
    expect(buttons[0].attributes('aria-selected')).toBe('false')
    expect(buttons[0].attributes('aria-controls')).toBe('tab-panel-tab1')

    // Check second button (selected)
    expect(buttons[1].attributes('role')).toBe('tab')
    expect(buttons[1].attributes('aria-selected')).toBe('true')
    expect(buttons[1].attributes('aria-controls')).toBe('tab-panel-tab2')
  })

  it('marks only the active tab with aria-selected="true"', () => {
    const wrapper = mount(TabsNav, {
      props: {
        tabs: defaultTabs,
        modelValue: 'tab2',
      },
    })

    const buttons = wrapper.findAll('button')
    const selectedButtons = buttons.filter(
      (button) => button.attributes('aria-selected') === 'true',
    )

    expect(selectedButtons.length).toBe(1)
    expect(selectedButtons[0].text()).toBe('Tab 2')
  })

  it('updates aria-selected when modelValue changes', async () => {
    const wrapper = mount(TabsNav, {
      props: {
        tabs: defaultTabs,
        modelValue: 'tab1',
      },
    })

    let buttons = wrapper.findAll('button')
    expect(buttons[0].attributes('aria-selected')).toBe('true')
    expect(buttons[1].attributes('aria-selected')).toBe('false')

    await wrapper.setProps({ modelValue: 'tab2' })

    buttons = wrapper.findAll('button')
    expect(buttons[0].attributes('aria-selected')).toBe('false')
    expect(buttons[1].attributes('aria-selected')).toBe('true')
  })

  it('has id attributes on tab buttons', () => {
    const wrapper = mount(TabsNav, {
      props: {
        tabs: defaultTabs,
        modelValue: 'tab1',
      },
    })

    const buttons = wrapper.findAll('button')
    expect(buttons[0].attributes('id')).toBe('tab-tab1')
    expect(buttons[1].attributes('id')).toBe('tab-tab2')
    expect(buttons[2].attributes('id')).toBe('tab-tab3')
  })

  it('uses roving tabindex - only active tab is in tab order', () => {
    const wrapper = mount(TabsNav, {
      props: {
        tabs: defaultTabs,
        modelValue: 'tab2',
      },
    })

    const buttons = wrapper.findAll('button')
    expect(buttons[0].attributes('tabindex')).toBe('-1')
    expect(buttons[1].attributes('tabindex')).toBe('0')
    expect(buttons[2].attributes('tabindex')).toBe('-1')
  })

  it('gives the first tab the only tab stop once no tab is open', async () => {
    const wrapper = mount(TabsNav, {
      props: {
        tabs: defaultTabs,
        modelValue: 'tab2',
      },
    })

    await wrapper.setProps({ modelValue: 'settings' })

    const tabIndexes = wrapper.findAll('button').map((button) => button.attributes('tabindex'))
    expect(tabIndexes).toEqual(['0', '-1', '-1'])
  })

  it('navigates to next tab with ArrowRight key', async () => {
    const wrapper = mount(TabsNav, {
      props: {
        tabs: defaultTabs,
        modelValue: 'tab1',
      },
    })

    const buttons = wrapper.findAll('button')
    await buttons[0].trigger('keydown', { key: 'ArrowRight' })

    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['tab2'])
  })

  it('navigates to previous tab with ArrowLeft key', async () => {
    const wrapper = mount(TabsNav, {
      props: {
        tabs: defaultTabs,
        modelValue: 'tab2',
      },
    })

    const buttons = wrapper.findAll('button')
    await buttons[1].trigger('keydown', { key: 'ArrowLeft' })

    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['tab1'])
  })

  it('wraps to first tab when pressing ArrowRight on last tab', async () => {
    const wrapper = mount(TabsNav, {
      props: {
        tabs: defaultTabs,
        modelValue: 'tab3',
      },
    })

    const buttons = wrapper.findAll('button')
    await buttons[2].trigger('keydown', { key: 'ArrowRight' })

    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['tab1'])
  })

  it('wraps to last tab when pressing ArrowLeft on first tab', async () => {
    const wrapper = mount(TabsNav, {
      props: {
        tabs: defaultTabs,
        modelValue: 'tab1',
      },
    })

    const buttons = wrapper.findAll('button')
    await buttons[0].trigger('keydown', { key: 'ArrowLeft' })

    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['tab3'])
  })

  it('navigates to first tab with Home key', async () => {
    const wrapper = mount(TabsNav, {
      props: {
        tabs: defaultTabs,
        modelValue: 'tab3',
      },
    })

    const buttons = wrapper.findAll('button')
    await buttons[2].trigger('keydown', { key: 'Home' })

    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['tab1'])
  })

  it('navigates to last tab with End key', async () => {
    const wrapper = mount(TabsNav, {
      props: {
        tabs: defaultTabs,
        modelValue: 'tab1',
      },
    })

    const buttons = wrapper.findAll('button')
    await buttons[0].trigger('keydown', { key: 'End' })

    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['tab3'])
  })

  // Such as Cmd+Left, the browser's Back
  it.each(['altKey', 'ctrlKey', 'metaKey'])('leaves an arrow key held with %s to the browser', (modifier) => {
    const wrapper = mount(TabsNav, {
      props: { tabs: defaultTabs, modelValue: 'tab2' },
    })
    const event = new KeyboardEvent('keydown', { key: 'ArrowLeft', [modifier]: true, cancelable: true })

    wrapper.findAll('button')[1].element.dispatchEvent(event)

    expect(event.defaultPrevented).toBe(false)
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
  })

  describe('Unavailable tabs', () => {
    it('marks unavailable tabs with aria-disabled and never native disabled', () => {
      const tabs: Tab[] = [
        { key: 'tab1', label: 'Tab 1' },
        { key: 'tab2', label: 'Tab 2', unavailable: true },
        { key: 'tab3', label: 'Tab 3', unavailable: () => true },
        { key: 'tab4', label: 'Tab 4', unavailable: () => false },
      ]

      const wrapper = mount(TabsNav, {
        props: { tabs, modelValue: 'tab1' },
      })

      const buttons = wrapper.findAll('button')
      expect(buttons.map((button) => button.attributes('aria-disabled'))).toEqual([
        undefined,
        'true',
        'true',
        undefined,
      ])
      expect(buttons.map((button) => button.attributes('disabled'))).toEqual([
        undefined,
        undefined,
        undefined,
        undefined,
      ])
    })

    it('applies the unavailable styling classes to unavailable tabs', () => {
      const tabs: Tab[] = [
        { key: 'tab1', label: 'Tab 1' },
        { key: 'tab2', label: 'Tab 2', unavailable: true },
      ]

      const wrapper = mount(TabsNav, {
        props: { tabs, modelValue: 'tab1' },
      })

      const buttons = wrapper.findAll('button')
      expect(buttons[1].classes()).toContain('cursor-not-allowed')
      expect(buttons[1].classes()).toContain('text-red-400/60')
      expect(buttons[1].classes()).toContain('opacity-60')
    })

    it('does not emit update:modelValue when clicking an unavailable tab', async () => {
      const tabs: Tab[] = [
        { key: 'tab1', label: 'Tab 1' },
        { key: 'tab2', label: 'Tab 2', unavailable: true },
        { key: 'tab3', label: 'Tab 3' },
      ]

      const wrapper = mount(TabsNav, {
        props: { tabs, modelValue: 'tab1' },
      })

      const buttons = wrapper.findAll('button')
      await buttons[1].trigger('click')

      expect(wrapper.emitted('update:modelValue')).toBeFalsy()
    })

    // Only the open tab in the middle is available, so every key from an end lands on an unavailable one
    const mostlyUnavailableTabs: Tab[] = [
      { key: 'tab1', label: 'Tab 1', unavailable: true },
      { key: 'tab2', label: 'Tab 2', unavailable: true },
      { key: 'tab3', label: 'Tab 3' },
      { key: 'tab4', label: 'Tab 4', unavailable: true },
      { key: 'tab5', label: 'Tab 5', unavailable: true },
    ]

    // Attached to the document, because only an attached element can take focus
    const mountAttached = (modelValue: string) =>
      mount(TabsNav, {
        props: { tabs: mostlyUnavailableTabs, modelValue },
        attachTo: document.body,
      })

    it.each([
      { key: 'ArrowRight', from: 0, to: 1 },
      { key: 'ArrowRight', from: 4, to: 0 },
      { key: 'ArrowLeft', from: 4, to: 3 },
      { key: 'ArrowLeft', from: 0, to: 4 },
      { key: 'Home', from: 4, to: 0 },
      { key: 'End', from: 0, to: 4 },
    ])('lands on an unavailable tab with $key from tab $from without opening it', async ({ key, from, to }) => {
      const wrapper = mountAttached('tab3')
      const buttons = wrapper.findAll('button')
      buttons[from].element.focus()

      await buttons[from].trigger('keydown', { key })

      expect(document.activeElement).toBe(buttons[to].element)
      expect(wrapper.emitted('update:modelValue')).toBeFalsy()
    })

    it('moves the tab stop with focus, and back to the open tab once focus leaves', async () => {
      const wrapper = mountAttached('tab3')
      const buttons = wrapper.findAll('button')
      const tabIndexes = () => buttons.map((button) => button.attributes('tabindex'))

      buttons[3].element.focus()
      await wrapper.vm.$nextTick()
      expect(tabIndexes()).toEqual(['-1', '-1', '-1', '0', '-1'])

      buttons[3].element.blur()
      await wrapper.vm.$nextTick()
      expect(tabIndexes()).toEqual(['-1', '-1', '0', '-1', '-1'])
    })

    it('does not apply activeStyles to unavailable tabs even when selected', () => {
      const tabs: Tab[] = [
        {
          key: 'tab1',
          label: 'Tab 1',
          unavailable: true,
          activeStyles: 'bg-blue-500',
          inactiveStyles: 'bg-gray-500'
        },
      ]

      const wrapper = mount(TabsNav, {
        props: { tabs, modelValue: 'tab1' },
      })

      const button = wrapper.find('button')
      expect(button.classes()).not.toContain('bg-blue-500')
      expect(button.classes()).not.toContain('bg-gray-500')
    })

    it('reactively updates the unavailable state when the function value changes', async () => {
      let isUnavailable = true
      const tabs: Tab[] = [
        { key: 'tab1', label: 'Tab 1' },
        { key: 'tab2', label: 'Tab 2', unavailable: () => isUnavailable },
      ]

      const wrapper = mount(TabsNav, {
        props: { tabs, modelValue: 'tab1' },
      })

      let buttons = wrapper.findAll('button')
      expect(buttons[1].attributes('aria-disabled')).toBe('true')

      // Change the unavailable function result
      isUnavailable = false
      await wrapper.vm.$forceUpdate()
      await wrapper.vm.$nextTick()

      buttons = wrapper.findAll('button')
      expect(buttons[1].attributes('aria-disabled')).toBeUndefined()
    })

    it('allows clicking a tab that was previously unavailable after the function returns false', async () => {
      let isUnavailable = true
      const tabs: Tab[] = [
        { key: 'tab1', label: 'Tab 1' },
        { key: 'tab2', label: 'Tab 2', unavailable: () => isUnavailable },
      ]

      const wrapper = mount(TabsNav, {
        props: { tabs, modelValue: 'tab1' },
      })

      const buttons = wrapper.findAll('button')

      // Try clicking while unavailable
      await buttons[1].trigger('click')
      expect(wrapper.emitted('update:modelValue')).toBeFalsy()

      // Make the tab available
      isUnavailable = false
      await wrapper.vm.$forceUpdate()
      await wrapper.vm.$nextTick()

      // Now clicking should work
      await buttons[1].trigger('click')
      expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['tab2'])
    })
  })

  describe('Unavailable reasons', () => {
    const reason = 'Start a scenario first'

    // What a screen reader reads as the description
    const descriptionOf = (tab: Element) =>
      (tab.getAttribute('aria-describedby') ?? '')
        .split(' ')
        .map((id) => document.getElementById(id)?.textContent?.trim() ?? '')
        .join('')

    const mountTabs = (tabs: Tab[]) =>
      mount(TabsNav, { props: { tabs, modelValue: 'tab1' }, attachTo: document.body })

    it('describes an unavailable tab with its reason, given as a string or a getter', () => {
      const wrapper = mountTabs([
        { key: 'tab1', label: 'Tab 1' },
        { key: 'tab2', label: 'Tab 2', unavailable: true, unavailableReason: reason },
        { key: 'tab3', label: 'Tab 3', unavailable: () => true, unavailableReason: () => reason },
      ])

      const buttons = wrapper.findAll('button')

      expect(descriptionOf(buttons[1].element)).toBe(reason)
      expect(descriptionOf(buttons[2].element)).toBe(reason)
    })

    it('adds no description while a tab is available, or when it has no reason', () => {
      const wrapper = mountTabs([
        { key: 'tab1', label: 'Tab 1', unavailableReason: reason },
        { key: 'tab2', label: 'Tab 2', unavailable: () => false, unavailableReason: () => reason },
        { key: 'tab3', label: 'Tab 3', unavailable: true },
      ])

      const descriptions = wrapper.findAll('button').map((button) => button.attributes('aria-describedby'))

      expect(descriptions).toEqual([undefined, undefined, undefined])
    })

    it('keeps focus on a tab when it becomes available, and drops its description', async () => {
      const isUnavailable = ref(true)
      const wrapper = mountTabs([
        { key: 'tab1', label: 'Tab 1' },
        { key: 'tab2', label: 'Tab 2', unavailable: () => isUnavailable.value, unavailableReason: reason },
      ])
      const tab = wrapper.findAll('button')[1].element
      tab.focus()

      isUnavailable.value = false
      await nextTick()

      // The same element, not a rebuilt one
      expect(wrapper.findAll('button')[1].element).toBe(tab)
      expect(document.activeElement).toBe(tab)
      expect(tab.getAttribute('aria-describedby')).toBeNull()
    })
  })

  describe('Slot content', () => {
    it('renders slot content when provided', () => {
      const wrapper = mount(TabsNav, {
        props: {
          tabs: defaultTabs,
          modelValue: 'tab1',
        },
        slots: {
          'tab-tab1': '<span class="custom-content">Custom Tab 1</span>',
        },
      })

      expect(wrapper.find('.custom-content').exists()).toBe(true)
      expect(wrapper.find('.custom-content').text()).toBe('Custom Tab 1')
    })

    it('falls back to label when no slot is provided', () => {
      const wrapper = mount(TabsNav, {
        props: {
          tabs: defaultTabs,
          modelValue: 'tab1',
        },
      })

      const buttons = wrapper.findAll('button')
      expect(buttons[0].text()).toBe('Tab 1')
      expect(buttons[1].text()).toBe('Tab 2')
      expect(buttons[2].text()).toBe('Tab 3')
    })

    it('can mix slots and labels for different tabs', () => {
      const wrapper = mount(TabsNav, {
        props: {
          tabs: defaultTabs,
          modelValue: 'tab1',
        },
        slots: {
          'tab-tab2': '<span class="custom-tab2">Custom 2</span>',
        },
      })

      const buttons = wrapper.findAll('button')
      expect(buttons[0].text()).toBe('Tab 1')
      expect(buttons[1].find('.custom-tab2').exists()).toBe(true)
      expect(buttons[2].text()).toBe('Tab 3')
    })

    it('provides tab data to slot via scoped slot', () => {
      const wrapper = mount(TabsNav, {
        props: {
          tabs: [
            { key: 'tab1', label: 'Tab 1' },
            { key: 'tab2', label: 'Tab 2' },
          ],
          modelValue: 'tab1',
        },
        slots: {
          'tab-tab1': `
            <template #default="{ tab }">
              <span class="tab-key">{{ tab.key }}</span>
              <span class="tab-label">{{ tab.label }}</span>
            </template>
          `,
        },
      })

      expect(wrapper.find('.tab-key').text()).toBe('tab1')
      expect(wrapper.find('.tab-label').text()).toBe('Tab 1')
    })
  })
})
