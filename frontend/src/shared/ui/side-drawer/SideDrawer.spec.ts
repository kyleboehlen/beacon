import { mount } from '@vue/test-utils'
import { describe, it, expect, beforeEach } from 'vitest'
import SideDrawer from './SideDrawer.vue'

type DrawerWrapper = ReturnType<typeof mountDrawer>

const findDialog = () => document.querySelector<HTMLElement>('[role="dialog"]')
const findBackdrop = () => document.querySelector<HTMLElement>('[data-testid="side-drawer-backdrop"]')

// Mounts the drawer next to an opener button and another button outside it.
const mountDrawer = (content = '<button id="inside">Inside</button>') => {
  const page = document.createElement('div')
  page.innerHTML = '<button id="opener">Open</button><button id="outside">Outside</button>'
  document.body.appendChild(page)
  return mount(SideDrawer, {
    attachTo: document.body,
    slots: { default: content },
  })
}

// Opens the drawer from the opener button, then waits for it to render and for focus-trap to move focus in, which it
// does one tick after it starts.
const openDrawer = async (wrapper: DrawerWrapper) => {
  document.querySelector<HTMLButtonElement>('#opener')!.focus()
  wrapper.vm.open()
  await wrapper.vm.$nextTick()
  await new Promise((resolve) => setTimeout(resolve, 0))
}

// Presses Escape on whatever has focus, the way a keyboard does.
const pressEscape = () => {
  const target = document.activeElement ?? document.body
  target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
}

describe('SideDrawer', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    document.body.style.overflow = ''
  })

  it('starts closed', () => {
    const wrapper = mountDrawer()

    expect(findDialog()).toBeNull()
    wrapper.unmount()
  })

  it('opens when open() is called', async () => {
    const wrapper = mountDrawer()

    await openDrawer(wrapper)

    expect(findDialog()).not.toBeNull()
    wrapper.unmount()
  })

  it('closes when close() is called', async () => {
    const wrapper = mountDrawer()

    await openDrawer(wrapper)
    wrapper.vm.close()
    await wrapper.vm.$nextTick()

    expect(findDialog()).toBeNull()
    wrapper.unmount()
  })

  it('closes when the backdrop is clicked, with the focus trap active', async () => {
    const wrapper = mountDrawer()

    await openDrawer(wrapper)
    findBackdrop()!.click()
    await wrapper.vm.$nextTick()

    expect(findDialog()).toBeNull()
    expect(wrapper.emitted('closed')).toHaveLength(1)
    wrapper.unmount()
  })

  it('has proper ARIA attributes when open', async () => {
    const wrapper = mountDrawer()

    await openDrawer(wrapper)

    const dialog = findDialog()
    expect(dialog?.getAttribute('aria-modal')).toBe('true')
    expect(dialog?.getAttribute('aria-labelledby')).toBe('drawer-header')
    expect(dialog?.getAttribute('tabindex')).toBe('-1')
    wrapper.unmount()
  })

  it('closes when Escape is pressed', async () => {
    const wrapper = mountDrawer()

    await openDrawer(wrapper)
    pressEscape()
    await wrapper.vm.$nextTick()

    expect(findDialog()).toBeNull()
    expect(wrapper.emitted('closed')).toHaveLength(1)
    wrapper.unmount()
  })

  it('moves focus into the drawer when it opens', async () => {
    const wrapper = mountDrawer()

    await openDrawer(wrapper)

    expect(document.activeElement).toBe(findDialog())
    wrapper.unmount()
  })

  // Tabbing itself is covered in `frontend/e2e/dashboard-menu-drawer.spec.ts`: jsdom doesn't move focus on Tab.
  it('pulls focus back when something outside the drawer takes it', async () => {
    const wrapper = mountDrawer()

    await openDrawer(wrapper)
    document.querySelector<HTMLButtonElement>('#outside')!.focus()

    expect(findDialog()!.contains(document.activeElement)).toBe(true)
    wrapper.unmount()
  })

  it('returns focus to the opener when it closes', async () => {
    const wrapper = mountDrawer()

    await openDrawer(wrapper)
    pressEscape()
    await wrapper.vm.$nextTick()

    expect(document.activeElement).toBe(document.querySelector('#opener'))
    wrapper.unmount()
  })

  it('returns focus to the opener when it is unmounted while open', async () => {
    const wrapper = mountDrawer()

    await openDrawer(wrapper)
    wrapper.unmount()

    expect(document.activeElement).toBe(document.querySelector('#opener'))
  })

  it('opens without errors when nothing inside it is focusable', async () => {
    const wrapper = mountDrawer('<p>Nothing to focus here</p>')

    await openDrawer(wrapper)

    expect(findDialog()).not.toBeNull()
    expect(document.activeElement).toBe(findDialog())
    wrapper.unmount()
  })

  it('leaves the drawer open when something inside it handles Escape first', async () => {
    // Stands in for an inner component that follows the "Nested Escape" rule: it stops the key on `document` in the
    // capture phase.
    const stopEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') event.stopPropagation()
    }
    const wrapper = mountDrawer()

    await openDrawer(wrapper)
    document.addEventListener('keydown', stopEscape, { capture: true })
    pressEscape()
    await wrapper.vm.$nextTick()
    expect(findDialog()).not.toBeNull()

    document.removeEventListener('keydown', stopEscape, { capture: true })
    pressEscape()
    await wrapper.vm.$nextTick()
    expect(findDialog()).toBeNull()
    wrapper.unmount()
  })

  it('prevents background scrolling when open', async () => {
    const wrapper = mountDrawer()

    expect(document.body.style.overflow).toBe('')
    await openDrawer(wrapper)
    expect(document.body.style.overflow).toBe('hidden')

    wrapper.vm.close()
    await wrapper.vm.$nextTick()
    expect(document.body.style.overflow).toBe('')
    wrapper.unmount()
  })

  it('emits opened event when drawer opens', async () => {
    const wrapper = mountDrawer()

    await openDrawer(wrapper)

    expect(wrapper.emitted('opened')).toHaveLength(1)
    wrapper.unmount()
  })

  it('ignores open() while already open, so focus still returns to the opener', async () => {
    const wrapper = mountDrawer()

    await openDrawer(wrapper)
    wrapper.vm.open()
    await wrapper.vm.$nextTick()
    wrapper.vm.close()
    await wrapper.vm.$nextTick()

    expect(wrapper.emitted('opened')).toHaveLength(1)
    expect(document.activeElement).toBe(document.querySelector('#opener'))
    wrapper.unmount()
  })

  it('emits closed once when drawer closes', async () => {
    const wrapper = mountDrawer()

    await openDrawer(wrapper)
    wrapper.vm.close()
    wrapper.vm.close()
    await wrapper.vm.$nextTick()

    expect(wrapper.emitted('closed')).toHaveLength(1)
    wrapper.unmount()
  })
})
