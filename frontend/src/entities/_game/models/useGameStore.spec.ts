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

    econStore.startEconRoundDraft()
    econStore.setMineralIncome(50)
    econStore.setColonyIncome(5)
    econStore.stageTechUpgrade(TechKey.Attack)
    gameStore.commitEconRound()

    // 55 income - 10 for Attack 1
    expect(gameStore.cpBalance).toBe(45)

    econStore.startEconRoundDraft()
    econStore.setMineralIncome(30)
    econStore.stageTechUpgrade(TechKey.Attack)
    gameStore.commitEconRound()

    // 45 + 30 income - 20 for Attack 2
    expect(gameStore.cpBalance).toBe(55)
    expect(levelsOf(TechKey.Attack)).toEqual({ currentLevel: 2, stagedLevel: 2 })

    econStore.startEconRoundDraft()
    econStore.setMineralIncome(22)
    econStore.stageTechUpgrade(TechKey.Attack)
    econStore.stageTechUpgrade(TechKey.Move)

    // 55 + 22 income - 30 for Attack 3 - 20 for Move 2
    expect(gameStore.cpBalance).toBe(27)
    expect(levelsOf(TechKey.Attack)).toEqual({ currentLevel: 2, stagedLevel: 3 })
    expect(levelsOf(TechKey.Move)).toEqual({ currentLevel: 1, stagedLevel: 2 })

    gameStore.commitEconRound()

    expect(gameStore.cpBalance).toBe(27)
    expect(levelsOf(TechKey.Attack)).toEqual({ currentLevel: 3, stagedLevel: 3 })
    expect(levelsOf(TechKey.Move)).toEqual({ currentLevel: 2, stagedLevel: 2 })
  })
})
