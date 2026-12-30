import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { enableAutoUnmount, mount, flushPromises } from '@vue/test-utils'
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
})
