import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { DOMWrapper, enableAutoUnmount, mount, flushPromises } from '@vue/test-utils'
import { createRouter, createMemoryHistory, type Router } from 'vue-router'
import SplashTitles from './SplashTitles.vue'

const stub = { template: '<div />' }

// The page listens for keys on `window`, so one left mounted would also react to the next test's keys
enableAutoUnmount(afterEach)

describe('SplashTitles', () => {
  let router: Router

  beforeEach(async () => {
    router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', name: 'root', component: stub },
        { path: '/dashboard', name: 'dashboard', component: stub },
      ],
    })
    await router.push('/')
    await router.isReady()
  })

  it('redirects to /dashboard on button click', async () => {
    const wrapper = mount(SplashTitles, {
      global: {
        plugins: [router],
      },
    })

    await wrapper.find('button').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/dashboard')
  })

  it('redirects to /dashboard on any key press', async () => {
    const wrapper = mount(SplashTitles, {
      global: {
        plugins: [router],
      },
    })

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
    await wrapper.vm.$nextTick()
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/dashboard')
  })

  it('does not redirect on modifier-only key press', async () => {
    mount(SplashTitles, {
      global: {
        plugins: [router],
      },
    })

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift' }))
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/')
  })

  it.each(['ctrlKey', 'metaKey', 'altKey'])(
    'does not redirect on a shortcut held with %s, such as copy or reload',
    async (modifier) => {
      mount(SplashTitles, {
        global: {
          plugins: [router],
        },
      })

      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'c', [modifier]: true }))
      await flushPromises()
      expect(router.currentRoute.value.path).toBe('/')
    },
  )

  it('does not redirect on Tab, so the keyboard can reach the info button', async () => {
    mount(SplashTitles, {
      global: {
        plugins: [router],
      },
    })

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }))
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('does not redirect when a held key repeats, so holding Escape only closes the tooltip', async () => {
    mount(SplashTitles, {
      global: {
        plugins: [router],
      },
    })

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', repeat: true }))
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/')
  })

  describe('Info tooltip', () => {
    // Attached to the document, or keys pressed in it would never travel up to `window`
    const mountInDocument = () =>
      mount(SplashTitles, {
        attachTo: document.body,
        global: {
          plugins: [router],
        },
      })

    type Page = ReturnType<typeof mountInDocument>

    const findInfoButton = (page: Page) => page.get('button[aria-label="About B.E.A.C.O.N."]')

    // Goes by the button's description, because an interactive popup has no role to find it by
    const findPopup = (page: Page) =>
      new DOMWrapper(
        document.getElementById(findInfoButton(page).attributes('aria-describedby') ?? ''),
      )

    it('shows what Beacon is and a link to the rulebook', async () => {
      const page = mountInDocument()
      expect(findPopup(page).isVisible()).toBe(false)

      await findInfoButton(page).trigger('pointerenter')

      expect(findPopup(page).isVisible()).toBe(true)
      expect(findPopup(page).text()).toContain('digital companion app')
      expect(findPopup(page).get('a').attributes('href')).toContain('MasterRulebook')
    })

    it('opens on a click without redirecting', async () => {
      const page = mountInDocument()

      await findInfoButton(page).trigger('click')
      await flushPromises()

      expect(findPopup(page).isVisible()).toBe(true)
      expect(router.currentRoute.value.path).toBe('/')
    })

    it('does not redirect on a key pressed on the info button', async () => {
      const page = mountInDocument()

      await findInfoButton(page).trigger('keydown', { key: 'Enter' })
      await flushPromises()

      expect(router.currentRoute.value.path).toBe('/')
    })

    it('does not redirect on a key pressed on the rulebook link', async () => {
      const page = mountInDocument()
      await findInfoButton(page).trigger('click')

      await findPopup(page).get('a').trigger('keydown', { key: 'Enter' })
      await flushPromises()

      expect(router.currentRoute.value.path).toBe('/')
    })

    it('still redirects on a key pressed elsewhere while it is only hovered', async () => {
      const page = mountInDocument()
      await findInfoButton(page).trigger('pointerenter')
      expect(findPopup(page).isVisible()).toBe(true)

      await new DOMWrapper(document.body).trigger('keydown', { key: 'a' })
      await flushPromises()

      expect(router.currentRoute.value.path).toBe('/dashboard')
    })

    it('says that the rulebook link opens a PDF in a new tab', () => {
      const link = findPopup(mountInDocument()).get('a')

      // Starts with the visible text, so voice control finds the link by what it shows
      expect(link.text()).toBe('Master Rulebook')
      expect(link.attributes('aria-label')).toBe('Master Rulebook - opens PDF in new tab')
    })
  })
})
