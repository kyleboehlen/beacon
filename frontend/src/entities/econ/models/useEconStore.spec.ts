import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import { createApp, nextTick } from 'vue'
import { useEconStore } from './useEconStore'
import { TechKey } from './types'

const getTechDefinitions = vi.fn()

vi.mock('../api/useEconApi', () => ({
  useEconApi: () => ({
    getTechDefinitions,
  }),
}))

describe('useEconStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    getTechDefinitions.mockReset()
  })

  it('starts with an empty techDefinitions list', () => {
    const store = useEconStore()
    expect(store.techDefinitions).toEqual([])
  })

  it('fetchTechDefinitions stores and returns API results', async () => {
    const store = useEconStore()
    getTechDefinitions.mockResolvedValue({
      techDefinitions: [{
        key: 0,
        displayName: 'Attack',
        startingLevel: 0,
        maxLevel: 3,
        upgradeCosts: [10, 20, 30],
        gateRuleKey: null,
        gatedFromLevel: null,
        notes: null,
        levelNotes: null,
      }],
    })

    const result = await store.fetchTechDefinitions()

    expect(result).toHaveLength(1)
    expect(store.techDefinitions).toHaveLength(1)
    expect(store.techDefinitions[0].displayName).toBe('Attack')
  })

  it('fetchTechDefinitions throws when API fails', async () => {
    const store = useEconStore()
    getTechDefinitions.mockResolvedValue(false)

    await expect(store.fetchTechDefinitions()).rejects.toThrow('Failed to fetch tech definitions')
  })

  it('derives current and staged tech levels from committed and staged upgrades', () => {
    const store = useEconStore()

    store.setTechDefinitions([{
      key: TechKey.Attack,
      displayName: 'Attack',
      startingLevel: 1,
      maxLevel: 3,
      upgradeCosts: [10, 20],
      gateRuleKey: null,
      gatedFromLevel: null,
      notes: null,
      levelNotes: null,
    }])

    store.techUpgrades.push({ round: 1, tech: TechKey.Attack, spaceWreck: false })
    store.stageUpgrade(TechKey.Attack, false)

    expect(store.techState).toHaveLength(1)
    expect(store.techState[0].currentLevel).toBe(2)
    expect(store.techState[0].stagedLevel).toBe(3)
  })

  it('commits active round and staged upgrades as transactions', () => {
    const store = useEconStore()
    store.setMineralIncome(8)
    store.setColonyIncome(3)
    store.setBid(2)
    store.stageUpgrade(TechKey.Move, false)

    store.commitActiveRound()

    expect(store.econRounds).toHaveLength(1)
    expect(store.econRounds[0]).toMatchObject({ round: 1, mineralIncome: 8, colonyIncome: 3, bid: 2 })
    expect(store.techUpgrades).toHaveLength(1)
    expect(store.techUpgrades[0]).toMatchObject({ round: 1, tech: TechKey.Move, spaceWreck: false })
    expect(store.stagedUpgrades).toEqual([])
  })

  it('numbers the current round from the committed rounds', () => {
    const store = useEconStore()
    expect(store.currentRound).toBe(1)

    store.commitActiveRound()

    expect(store.currentRound).toBe(2)
  })

  it('stamps each committed round and its tech upgrades with their round number', () => {
    const store = useEconStore()
    store.setMineralIncome(8)
    store.stageUpgrade(TechKey.Move, false)
    store.commitActiveRound()

    store.setMineralIncome(5)
    store.stageUpgrade(TechKey.Attack, false)
    store.stageUpgrade(TechKey.Attack, true)
    store.commitActiveRound()

    expect(store.econRounds).toEqual([
      { round: 1, mineralIncome: 8, colonyIncome: 0, bid: 0 },
      { round: 2, mineralIncome: 5, colonyIncome: 0, bid: 0 },
    ])
    expect(store.techUpgrades).toEqual([
      { round: 1, tech: TechKey.Move, spaceWreck: false },
      { round: 2, tech: TechKey.Attack, spaceWreck: false },
      { round: 2, tech: TechKey.Attack, spaceWreck: true },
    ])
  })

  it('stages an upgrade', () => {
    const store = useEconStore()

    expect(store.stageUpgrade(TechKey.Attack, false)).toBe(true)

    expect(store.stagedUpgrades).toEqual([{ tech: TechKey.Attack, spaceWreck: false }])
  })

  it('refuses to stage the same tech and space wreck flag twice', () => {
    const store = useEconStore()
    store.stageUpgrade(TechKey.Attack, false)

    expect(store.stageUpgrade(TechKey.Attack, false)).toBe(false)

    expect(store.stagedUpgrades).toEqual([{ tech: TechKey.Attack, spaceWreck: false }])
  })

  it('stages the same tech once bought and once from a space wreck', () => {
    const store = useEconStore()
    store.stageUpgrade(TechKey.Attack, false)

    expect(store.stageUpgrade(TechKey.Attack, true)).toBe(true)

    expect(store.stagedUpgrades).toEqual([
      { tech: TechKey.Attack, spaceWreck: false },
      { tech: TechKey.Attack, spaceWreck: true },
    ])
  })

  it('unstages only the upgrade matching both the tech and the space wreck flag', () => {
    const store = useEconStore()
    store.stageUpgrade(TechKey.Attack, false)
    store.stageUpgrade(TechKey.Attack, true)
    store.stageUpgrade(TechKey.Move, false)

    store.unstageUpgrade(TechKey.Attack, false)

    expect(store.stagedUpgrades).toEqual([
      { tech: TechKey.Attack, spaceWreck: true },
      { tech: TechKey.Move, spaceWreck: false },
    ])
  })

  describe('with the persistence plugin', () => {
    // Pinia only applies plugins once it is installed in an app.
    const startApp = () => {
      const pinia = createPinia()
      pinia.use(piniaPluginPersistedstate)
      createApp({}).use(pinia)
      setActivePinia(pinia)
    }

    beforeEach(() => {
      localStorage.clear()
    })

    it('restores staged upgrades after a reload', async () => {
      startApp()
      const store = useEconStore()
      store.stageUpgrade(TechKey.Attack, false)
      store.stageUpgrade(TechKey.Attack, true)
      await nextTick()

      startApp()
      const restoredStore = useEconStore()

      expect(restoredStore).not.toBe(store)
      expect(restoredStore.stagedUpgrades).toEqual([
        { tech: TechKey.Attack, spaceWreck: false },
        { tech: TechKey.Attack, spaceWreck: true },
      ])
      expect(restoredStore.stageUpgrade(TechKey.Attack, false)).toBe(false)
    })
  })
})
