import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import EconPanel from './EconPanel.vue'
import { useGameStore } from '@/entities/_game'
import { TechKey, useEconStore } from '@/entities/econ'
import { StepWizard } from '@/shared/ui/step-wizard'
import { TechTreeChart } from '@/features/tech-tree'

describe('EconPanel', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('offers a new round when there is no draft', () => {
    const wrapper = mount(EconPanel)

    const button = wrapper.get('#econ-new-round-button')
    expect(button.text()).toBe('New Econ Round')
    expect(button.attributes('aria-label')).toBeUndefined()
    expect(wrapper.findComponent(StepWizard).exists()).toBe(false)
  })

  it('shows the wizard with the draft\'s values when there already is a draft', () => {
    const econStore = useEconStore()
    econStore.startDraft()
    econStore.setMineralIncome(7)
    econStore.setColonyIncome(3)
    econStore.setBid(2)
    econStore.stageUpgrade(TechKey.Attack, false)

    const wrapper = mount(EconPanel)

    expect(wrapper.find('#econ-new-round-button').exists()).toBe(false)
    const inputValue = (selector: string) => (wrapper.get(selector).element as HTMLInputElement).value
    expect(inputValue('#econ-round-mineral-income')).toBe('7')
    expect(inputValue('#econ-round-colony-income')).toBe('3')
    expect(inputValue('#econ-round-bid')).toBe('2')
    expect(econStore.stagedUpgrades).toEqual([{ tech: TechKey.Attack, spaceWreck: false }])
  })

  it('opens the econ round wizard when the button is clicked', async () => {
    const wrapper = mount(EconPanel)

    await wrapper.get('#econ-new-round-button').trigger('click')

    expect(wrapper.findComponent(StepWizard).exists()).toBe(true)
    expect(wrapper.findComponent(TechTreeChart).props('mode')).toBe('edit')
  })

  it('commits round when wizard completes', async () => {
    const gameStore = useGameStore()
    gameStore.setGame()
    const commitRoundSpy = vi.spyOn(gameStore, 'commitEconRound')
    const wrapper = mount(EconPanel)

    await wrapper.get('#econ-new-round-button').trigger('click')
    wrapper.findComponent(StepWizard).vm.$emit('completed')
    await wrapper.vm.$nextTick()

    expect(commitRoundSpy).toHaveBeenCalledOnce()
    expect(wrapper.findComponent(StepWizard).exists()).toBe(false)
  })

  it('reflects mineral income entered in the wizard', async () => {
    const gameStore = useGameStore()
    gameStore.setGame()
    const wrapper = mount(EconPanel)

    await wrapper.get('#econ-new-round-button').trigger('click')
    await wrapper.get('#econ-round-mineral-income').setValue('7')

    expect((wrapper.get('#econ-round-mineral-income').element as HTMLInputElement).value).toBe('7')
    expect(useEconStore().econRoundDraft).toEqual({ mineralIncome: 7, colonyIncome: 0, bid: 0 })
  })

  it('discards the draft and closes the wizard when canceled', async () => {
    const econStore = useEconStore()
    const wrapper = mount(EconPanel)
    await wrapper.get('#econ-new-round-button').trigger('click')
    await wrapper.get('#econ-round-mineral-income').setValue('7')
    econStore.stageUpgrade(TechKey.Attack, false)

    await wrapper.get('#econ-cancel-round-button').trigger('click')

    expect(wrapper.findComponent(StepWizard).exists()).toBe(false)
    expect(wrapper.find('#econ-new-round-button').exists()).toBe(true)
    expect(econStore.econRoundDraft).toBeNull()
    expect(econStore.stagedUpgrades).toEqual([])
  })
})
