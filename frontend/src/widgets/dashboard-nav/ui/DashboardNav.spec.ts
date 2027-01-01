import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { useGameStore } from '@/entities/_game'
import type { RulesConfig } from '@/entities/rules'
import DashboardNav from './DashboardNav.vue'
import { PanelKey } from '../models/types'

describe('DashboardNav', () => {
  let wrapper: ReturnType<typeof mount<typeof DashboardNav>> | undefined

  const findMenuButton = () => wrapper!.get<HTMLButtonElement>('button[aria-label="Menu"]')
  const findSettingsButton = () => wrapper!.get<HTMLButtonElement>('button[aria-label="Settings"]')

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

    it('says that the Menu button opens a dialog', () => {
      expect(findMenuButton().attributes('aria-haspopup')).toBe('dialog')
    })

    it('labels the drawer with its Menu heading', async () => {
      await findMenuButton().trigger('click')
      await wrapper!.vm.$nextTick()

      const dialog = document.querySelector('[role="dialog"]')
      const headingId = dialog?.getAttribute('aria-labelledby')
      expect(document.getElementById(headingId!)?.textContent).toBe('Menu')
    })

    it('ties the Settings button to its panel, and says whether the panel is open', async () => {
      expect(findSettingsButton().attributes('id')).toBe('button-game-settings')
      expect(findSettingsButton().attributes('aria-controls')).toBe('button-game-settings-panel')
      expect(findSettingsButton().attributes('aria-pressed')).toBe('false')

      await wrapper!.setProps({ modelValue: PanelKey.Settings })

      expect(findSettingsButton().attributes('aria-pressed')).toBe('true')
    })
  })

  describe('Tab reasons', () => {
    // What a screen reader reads as each tab's description, or undefined without one
    const tabReasons = () =>
      Object.fromEntries(
        wrapper!.findAll('[role="tab"]').map((tab) => {
          const descriptionId = tab.attributes('aria-describedby')
          const reason = descriptionId ? document.getElementById(descriptionId)?.textContent?.trim() : undefined
          return [tab.attributes('id'), reason]
        }),
      )

    it('says to start a scenario first, on every tab but Dashboard', () => {
      expect(tabReasons()).toEqual({
        'tab-dashboard': undefined,
        'tab-econ': 'Start a scenario first',
        'tab-fleet': 'Start a scenario first',
        'tab-intel': 'Start a scenario first',
        'tab-battle': 'Start a scenario first',
      })
    })

    it('says to lock the rules, on every tab, once a scenario is started', async () => {
      useGameStore().setGame()
      await wrapper!.vm.$nextTick()

      expect(tabReasons()).toEqual({
        'tab-dashboard': 'Lock the rules in Settings first',
        'tab-econ': 'Lock the rules in Settings first',
        'tab-fleet': 'Lock the rules in Settings first',
        'tab-intel': 'Lock the rules in Settings first',
        'tab-battle': 'Lock the rules in Settings first',
      })
    })

    it('gives no reason once the rules are locked', async () => {
      const gameStore = useGameStore()
      gameStore.setGame()
      // Locking them saves to the backend, and only their being there matters here
      gameStore.game!.rules = {} as RulesConfig
      await wrapper!.vm.$nextTick()

      expect(Object.values(tabReasons())).toEqual([undefined, undefined, undefined, undefined, undefined])
    })
  })

  it('says why Settings is unavailable, until a scenario is started', async () => {
    const descriptionId = findSettingsButton().attributes('aria-describedby')
    expect(document.getElementById(descriptionId!)?.textContent?.trim()).toBe('Start a scenario first')

    useGameStore().setGame()
    await wrapper!.vm.$nextTick()

    expect(findSettingsButton().attributes('aria-describedby')).toBeUndefined()
  })

  it('opens Settings only once a scenario is started', async () => {
    expect(findSettingsButton().attributes('aria-disabled')).toBe('true')
    expect(findSettingsButton().attributes('disabled')).toBeUndefined()
    await findSettingsButton().trigger('click')
    expect(wrapper!.emitted('update:modelValue')).toBeUndefined()

    useGameStore().setGame()
    await wrapper!.vm.$nextTick()

    expect(findSettingsButton().attributes('aria-disabled')).toBeUndefined()
    await findSettingsButton().trigger('click')
    expect(wrapper!.emitted('update:modelValue')).toEqual([[PanelKey.Settings]])
  })
})
