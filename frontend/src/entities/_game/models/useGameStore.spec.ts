import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useGameStore } from './useGameStore'
import type { TechDefinition } from '@/entities/econ'
import { TechKey, useEconStore } from '@/entities/econ'

const techDefinition = (
  key: TechKey,
  displayName: string,
  startingLevel: number,
  upgradeCosts: number[],
): TechDefinition => ({
  key,
  displayName,
  startingLevel,
  maxLevel: startingLevel + upgradeCosts.length,
  upgradeCosts,
  gateRuleKey: null,
  gatedFromLevel: null,
  notes: null,
  levelNotes: null,
})

const levelsOf = (tech: TechKey) => {
  const entry = useGameStore().techState.find(({ definition }) => definition.key === tech)!
  return { currentLevel: entry.currentLevel, stagedLevel: entry.stagedLevel }
}

describe('useGameStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    const gameStore = useGameStore()
    gameStore.setGame()
    gameStore.game!.techDefinitions = [
      techDefinition(TechKey.Attack, 'Attack', 0, [10, 20, 30, 40]),
      techDefinition(TechKey.Move, 'Move', 1, [20, 25]),
    ]
  })

  it('works out tech levels and CP over several econ rounds and a draft', () => {
    const gameStore = useGameStore()
    const econStore = useEconStore()

    econStore.startDraft()
    econStore.setMineralIncome(50)
    econStore.setColonyIncome(5)
    econStore.stageUpgrade(TechKey.Attack, false)
    gameStore.commitEconRound()

    // 55 income - 10 for Attack 1
    expect(gameStore.cpBalance).toBe(45)

    econStore.startDraft()
    econStore.setMineralIncome(30)
    econStore.stageUpgrade(TechKey.Attack, false)
    econStore.stageUpgrade(TechKey.Attack, true)
    gameStore.commitEconRound()

    // 45 + 30 income - 20 for Attack 2 - nothing for Attack 3 (space wreck)
    expect(gameStore.cpBalance).toBe(55)
    expect(levelsOf(TechKey.Attack)).toEqual({ currentLevel: 3, stagedLevel: 3 })

    econStore.startDraft()
    econStore.setMineralIncome(22)
    econStore.stageUpgrade(TechKey.Attack, false)
    econStore.stageUpgrade(TechKey.Move, false)

    // 55 + 22 income - 40 for Attack 4 - 20 for Move 2
    expect(gameStore.cpBalance).toBe(17)
    expect(levelsOf(TechKey.Attack)).toEqual({ currentLevel: 3, stagedLevel: 4 })
    expect(levelsOf(TechKey.Move)).toEqual({ currentLevel: 1, stagedLevel: 2 })

    gameStore.commitEconRound()

    expect(gameStore.cpBalance).toBe(17)
    expect(levelsOf(TechKey.Attack)).toEqual({ currentLevel: 4, stagedLevel: 4 })
    expect(levelsOf(TechKey.Move)).toEqual({ currentLevel: 2, stagedLevel: 2 })
  })
})
