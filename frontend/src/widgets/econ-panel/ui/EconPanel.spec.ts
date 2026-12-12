import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import EconPanel from './EconPanel.vue'
import { useGameStore } from '@/entities/_game'
import { StepWizard } from '@/shared/ui/step-wizard'
import { TechTreeChart } from '@/features/tech-tree'

describe('EconPanel', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('renders new econ round button', () => {
    const wrapper = mount(EconPanel)
    expect(wrapper.text()).toContain('New Econ Round')
  })

  it('opens econ round wizard when new round button is clicked', async () => {
    const gameStore = useGameStore()
    const createRoundSpy = vi.spyOn(gameStore.econ, 'createNewRound')
    const wrapper = mount(EconPanel)

    await wrapper.get('#econ-new-round-button').trigger('click')

    expect(createRoundSpy).toHaveBeenCalledOnce()
    expect(wrapper.findComponent(StepWizard).exists()).toBe(true)
    expect(wrapper.findComponent(TechTreeChart).props('mode')).toBe('edit')
  })

  it('commits round when wizard completes', async () => {
    const gameStore = useGameStore()
    gameStore.setGame()
    const commitRoundSpy = vi.spyOn(gameStore.econ, 'commitRound')
    const wrapper = mount(EconPanel)

    await wrapper.get('#econ-new-round-button').trigger('click')
    wrapper.findComponent(StepWizard).vm.$emit('completed')
    await wrapper.vm.$nextTick()

    expect(commitRoundSpy).toHaveBeenCalledOnce()
    expect(wrapper.findComponent(StepWizard).exists()).toBe(false)
  })

  it('reflects mineral income entered after a new round is created', async () => {
    const gameStore = useGameStore()
    gameStore.setGame()
    const wrapper = mount(EconPanel)

    await wrapper.get('#econ-new-round-button').trigger('click')
    await wrapper.get('#econ-round-mineral-income').setValue('7')

    expect((wrapper.get('#econ-round-mineral-income').element as HTMLInputElement).value).toBe('7')
    expect(gameStore.econ.activeRound.mineralIncome).toBe(7)
  })

  it('closes wizard and resets round when canceled', async () => {
    const gameStore = useGameStore()
    const createRoundSpy = vi.spyOn(gameStore.econ, 'createNewRound')
    const wrapper = mount(EconPanel)

    await wrapper.get('#econ-new-round-button').trigger('click')
    await wrapper.get('#econ-cancel-round-button').trigger('click')

    expect(createRoundSpy).toHaveBeenCalledTimes(2)
    expect(wrapper.findComponent(StepWizard).exists()).toBe(false)
  })
})
