import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import TechTreeChart from './TechTreeChart.vue'
import { useGameStore } from '@/entities/_game'
import { TechKey, useEconStore } from '@/entities/econ'
import { TechLevelTree } from '@/shared/ui/tech-level-tree'
import type { LevelNode } from '@/shared/ui/tech-level-tree'

const seedAttackTech = () => {
  const gameStore = useGameStore()
  const econStore = useEconStore()
  gameStore.setGame()
  gameStore.game!.techDefinitions = [{
    key: TechKey.Attack,
    displayName: 'Attack',
    startingLevel: 0,
    maxLevel: 2,
    upgradeCosts: [10, 20],
    gateRuleKey: null,
    gatedFromLevel: null,
    notes: null,
    levelNotes: null,
  }]
  return econStore
}

describe('TechTreeChart', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('renders read mode as non-interactive', () => {
    const econStore = seedAttackTech()
    econStore.techUpgrades.push({ round: 1, tech: TechKey.Attack, spaceWreck: false })
    const stageSpy = vi.spyOn(econStore, 'stageUpgrade')

    const wrapper = mount(TechTreeChart, {
      props: { mode: 'read' },
    })

    const tree = wrapper.findComponent(TechLevelTree)
    expect(tree.props('interactive')).toBe(false)
    const nodes = tree.props('nodes') as LevelNode[]
    expect(nodes.map(node => node.state)).toEqual(['purchased', 'disabled'])

    tree.vm.$emit('nodeClicked', 1)
    expect(stageSpy).not.toHaveBeenCalled()
  })

  it('stages upgrade from purchasable node in edit mode', () => {
    const econStore = seedAttackTech()
    econStore.techUpgrades.push({ round: 1, tech: TechKey.Attack, spaceWreck: false })
    econStore.startDraft()
    const stageSpy = vi.spyOn(econStore, 'stageUpgrade')

    const wrapper = mount(TechTreeChart, {
      props: { mode: 'edit' },
    })

    const tree = wrapper.findComponent(TechLevelTree)
    expect(tree.props('interactive')).toBe(true)
    const nodes = tree.props('nodes') as LevelNode[]
    expect(nodes.map(node => node.state)).toEqual(['purchased', 'purchasable'])

    tree.vm.$emit('nodeClicked', 1)
    expect(stageSpy).toHaveBeenCalledWith(TechKey.Attack, false)
  })

  it('does not mark next level as purchasable when an upgrade is already staged', () => {
    const econStore = seedAttackTech()
    econStore.startDraft()
    econStore.stageUpgrade(TechKey.Attack, false)

    const wrapper = mount(TechTreeChart, { props: { mode: 'edit' } })

    const nodes = wrapper.findComponent(TechLevelTree).props('nodes') as LevelNode[]
    expect(nodes.map(node => node.state)).toEqual(['staged', 'disabled'])
  })

  it('unstages upgrade from staged node in edit mode', () => {
    const econStore = seedAttackTech()
    econStore.techUpgrades.push({ round: 1, tech: TechKey.Attack, spaceWreck: false })
    econStore.startDraft()
    econStore.stageUpgrade(TechKey.Attack, false)
    const unstageSpy = vi.spyOn(econStore, 'unstageUpgrade')

    const wrapper = mount(TechTreeChart, {
      props: { mode: 'edit' },
    })

    const tree = wrapper.findComponent(TechLevelTree)
    const nodes = tree.props('nodes') as LevelNode[]
    expect(nodes.map(node => node.state)).toEqual(['purchased', 'staged'])

    tree.vm.$emit('nodeClicked', 1)
    expect(unstageSpy).toHaveBeenCalledWith(TechKey.Attack, false)
  })
})
