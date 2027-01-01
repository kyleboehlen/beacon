import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import DashboardNav from './DashboardNav.vue'
import { PanelKey } from '../models/types'

describe('DashboardNav', () => {
  let wrapper: ReturnType<typeof mount<typeof DashboardNav>> | undefined

  const findMenuButton = () => wrapper!.get<HTMLButtonElement>('button[aria-label="Menu"]')

  beforeEach(() => {
    document.body.innerHTML = ''
    setActivePinia(createPinia())
    wrapper = mount(DashboardNav, { attachTo: document.body, props: { modelValue: PanelKey.Dashboard } })
  })

  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
  })

  describe('Accessibility', () => {
    it('points the Menu button at the drawer only while the drawer exists', async () => {
      expect(findMenuButton().attributes('aria-controls')).toBeUndefined()
      expect(findMenuButton().attributes('aria-expanded')).toBe('false')

      await findMenuButton().trigger('click')
      await wrapper!.vm.$nextTick()

      const controlledId = findMenuButton().attributes('aria-controls')
      expect(controlledId).toBeDefined()
      expect(document.getElementById(controlledId!)?.getAttribute('role')).toBe('dialog')
      expect(findMenuButton().attributes('aria-expanded')).toBe('true')
    })

    it('labels the drawer with its Menu heading', async () => {
      await findMenuButton().trigger('click')
      await wrapper!.vm.$nextTick()

      const dialog = document.querySelector('[role="dialog"]')
      const headingId = dialog?.getAttribute('aria-labelledby')
      expect(document.getElementById(headingId!)?.textContent).toBe('Menu')
    })
  })
})
