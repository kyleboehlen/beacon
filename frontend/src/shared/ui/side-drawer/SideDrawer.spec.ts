import { mount } from '@vue/test-utils'
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import SideDrawer from './SideDrawer.vue'

type DrawerWrapper = ReturnType<typeof mountDrawer>

const findDialog = () => document.querySelector<HTMLElement>('[role="dialog"]')
const findBackdrop = () => document.querySelector<HTMLElement>('[data-testid="side-drawer-backdrop"]')
const findCloseButton = () => document.querySelector<HTMLButtonElement>('[aria-label="Close"]')
const findOpener = () => document.querySelector<HTMLButtonElement>('#opener')

// Mounts the drawer next to an opener button and another button outside it.
const mountDrawer = (content = '<button id="inside">Inside</button>') => {
  const hostElement = document.createElement('div')
  hostElement.innerHTML = '<button id="opener">Open</button><button id="outside">Outside</button>'
  document.body.appendChild(hostElement)
  return mount(SideDrawer, {
    attachTo: document.body,
    slots: { default: content },
  })
}

// Opens the drawer from the opener button, then waits for it to render and for focus-trap to move focus in, which it
// does one tick after it starts.
const openDrawer = async (wrapper: DrawerWrapper) => {
  findOpener()!.focus()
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
  let wrapper: DrawerWrapper | undefined

  beforeEach(() => {
    document.body.innerHTML = ''
    document.body.style.overflow = ''
  })

  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
  })

  describe('Rendering', () => {
    beforeEach(() => {
      wrapper = mountDrawer()
    })

    it('starts closed', () => {
      expect(findDialog()).toBeNull()
    })

    it('opens when open() is called', async () => {
      await openDrawer(wrapper!)

      expect(findDialog()).not.toBeNull()
      expect(wrapper!.emitted('opened')).toHaveLength(1)
    })

    it('closes when close() is called', async () => {
      await openDrawer(wrapper!)
      wrapper!.vm.close()
      await wrapper!.vm.$nextTick()

      expect(findDialog()).toBeNull()
    })

    it('closes when the backdrop is clicked, with the focus trap active', async () => {
      await openDrawer(wrapper!)
      findBackdrop()!.click()
      await wrapper!.vm.$nextTick()

      expect(findDialog()).toBeNull()
      expect(wrapper!.emitted('closed')).toHaveLength(1)
    })

    it('closes when the close button is pressed', async () => {
      await openDrawer(wrapper!)
      findCloseButton()!.click()
      await wrapper!.vm.$nextTick()

      expect(findDialog()).toBeNull()
      expect(wrapper!.emitted('closed')).toHaveLength(1)
    })

    it('prevents background scrolling while open', async () => {
      await openDrawer(wrapper!)
      expect(document.body.style.overflow).toBe('hidden')

      wrapper!.vm.close()
      await wrapper!.vm.$nextTick()
      expect(document.body.style.overflow).toBe('')
    })
  })

  describe('Navigation', () => {
    beforeEach(() => {
      wrapper = mountDrawer()
    })

    it('closes when Escape is pressed', async () => {
      await openDrawer(wrapper!)
      pressEscape()
      await wrapper!.vm.$nextTick()

      expect(findDialog()).toBeNull()
      expect(wrapper!.emitted('closed')).toHaveLength(1)
    })

    it('moves focus into the drawer when it opens', async () => {
      await openDrawer(wrapper!)

      expect(document.activeElement).toBe(findDialog())
    })

    // Tabbing itself is covered in `frontend/e2e/dashboard-menu-drawer.spec.ts`: jsdom doesn't move focus on Tab.
    it('pulls focus back when something outside the drawer takes it', async () => {
      await openDrawer(wrapper!)
      document.querySelector<HTMLButtonElement>('#outside')!.focus()

      expect(findDialog()!.contains(document.activeElement)).toBe(true)
    })

    it('returns focus to the opener when it closes', async () => {
      await openDrawer(wrapper!)
      pressEscape()
      await wrapper!.vm.$nextTick()

      expect(document.activeElement).toBe(findOpener())
    })

    it('returns focus to the opener when it is unmounted while open', async () => {
      await openDrawer(wrapper!)
      wrapper!.unmount()
      wrapper = undefined

      expect(document.activeElement).toBe(findOpener())
    })

    it('leaves the drawer open when something inside it handles Escape first', async () => {
      // Stands in for an inner component that follows the "Nested Escape" rule: it stops the key on `document` in the
      // capture phase.
      const stopEscape = (event: KeyboardEvent) => {
        if (event.key === 'Escape') event.stopPropagation()
      }

      await openDrawer(wrapper!)
      document.addEventListener('keydown', stopEscape, { capture: true })
      pressEscape()
      await wrapper!.vm.$nextTick()
      expect(findDialog()).not.toBeNull()

      document.removeEventListener('keydown', stopEscape, { capture: true })
      pressEscape()
      await wrapper!.vm.$nextTick()
      expect(findDialog()).toBeNull()
    })
  })

  describe('Accessibility', () => {
    beforeEach(() => {
      wrapper = mountDrawer()
    })

    it('is a labelled modal dialog with an id when open', async () => {
      await openDrawer(wrapper!)

      const dialog = findDialog()
      expect(dialog?.getAttribute('aria-modal')).toBe('true')
      expect(dialog?.getAttribute('aria-labelledby')).toBe('drawer-header')
      expect(dialog?.getAttribute('id')).toBe('side-drawer')
      expect(dialog?.getAttribute('tabindex')).toBe('-1')
    })

    it('has a close button with an accessible name', async () => {
      await openDrawer(wrapper!)

      const closeButton = findCloseButton()
      expect(closeButton).not.toBeNull()
      expect(closeButton!.getAttribute('type')).toBe('button')
      expect(findDialog()!.contains(closeButton)).toBe(true)
    })
  })

  describe('Edge cases', () => {
    it('opens without errors when nothing in its content is focusable', async () => {
      wrapper = mountDrawer('<p>Nothing to focus here</p>')

      await openDrawer(wrapper)

      expect(findDialog()).not.toBeNull()
      expect(document.activeElement).toBe(findDialog())
    })

    it('ignores open() while already open, so focus still returns to the opener', async () => {
      wrapper = mountDrawer()

      await openDrawer(wrapper)
      wrapper.vm.open()
      await wrapper.vm.$nextTick()
      wrapper.vm.close()
      await wrapper.vm.$nextTick()

      expect(wrapper.emitted('opened')).toHaveLength(1)
      expect(document.activeElement).toBe(findOpener())
    })

    it('emits closed once when close() is called twice', async () => {
      wrapper = mountDrawer()

      await openDrawer(wrapper)
      wrapper.vm.close()
      wrapper.vm.close()
      await wrapper.vm.$nextTick()

      expect(wrapper.emitted('closed')).toHaveLength(1)
    })

    it('puts the drawer id it is given on the dialog', async () => {
      wrapper = mount(SideDrawer, { attachTo: document.body, props: { drawerId: 'menu-drawer' } })

      wrapper.vm.open()
      await wrapper.vm.$nextTick()

      expect(findDialog()?.getAttribute('id')).toBe('menu-drawer')
    })

    it('uses the close label it is given', async () => {
      wrapper = mount(SideDrawer, { attachTo: document.body, props: { closeLabel: 'Close menu' } })

      wrapper.vm.open()
      await wrapper.vm.$nextTick()

      expect(document.querySelector('[aria-label="Close menu"]')).not.toBeNull()
    })
  })
})
