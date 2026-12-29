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

    store.startDraft()
    store.stageUpgrade(TechKey.Attack, false)
    store.commitDraft()
    store.startDraft()
    store.stageUpgrade(TechKey.Attack, false)

    expect(store.techState).toHaveLength(1)
    expect(store.techState[0].currentLevel).toBe(2)
    expect(store.techState[0].stagedLevel).toBe(3)
  })

  it('commits the draft and its staged upgrades as transactions', () => {
    const store = useEconStore()
    store.startDraft()
    store.setMineralIncome(8)
    store.setColonyIncome(3)
    store.setBid(2)
    store.stageUpgrade(TechKey.Move, false)

    store.commitDraft()

    expect(store.econRounds).toHaveLength(1)
    expect(store.econRounds[0]).toMatchObject({ round: 1, mineralIncome: 8, colonyIncome: 3, bid: 2 })
    expect(store.techUpgrades).toHaveLength(1)
    expect(store.techUpgrades[0]).toMatchObject({ round: 1, tech: TechKey.Move, spaceWreck: false })
    expect(store.econRoundDraft).toBeNull()
    expect(store.stagedUpgrades).toEqual([])
  })

  it('numbers the current round from the committed rounds', () => {
    const store = useEconStore()
    expect(store.currentRound).toBe(1)

    store.startDraft()
    store.commitDraft()

    expect(store.currentRound).toBe(2)
  })

  it('stamps each committed round and its tech upgrades with their round number', () => {
    const store = useEconStore()
    store.startDraft()
    store.setMineralIncome(8)
    store.stageUpgrade(TechKey.Move, false)
    store.commitDraft()

    store.startDraft()
    store.setMineralIncome(5)
    store.stageUpgrade(TechKey.Attack, false)
    store.stageUpgrade(TechKey.Attack, true)
    store.commitDraft()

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
    store.startDraft()

    expect(store.stageUpgrade(TechKey.Attack, false)).toBe(true)

    expect(store.stagedUpgrades).toEqual([{ tech: TechKey.Attack, spaceWreck: false }])
  })

  it('refuses to stage the same tech and space wreck flag twice', () => {
    const store = useEconStore()
    store.startDraft()
    store.stageUpgrade(TechKey.Attack, false)

    expect(store.stageUpgrade(TechKey.Attack, false)).toBe(false)

    expect(store.stagedUpgrades).toEqual([{ tech: TechKey.Attack, spaceWreck: false }])
  })

  it('stages the same tech once bought and once from a space wreck', () => {
    const store = useEconStore()
    store.startDraft()
    store.stageUpgrade(TechKey.Attack, false)

    expect(store.stageUpgrade(TechKey.Attack, true)).toBe(true)

    expect(store.stagedUpgrades).toEqual([
      { tech: TechKey.Attack, spaceWreck: false },
      { tech: TechKey.Attack, spaceWreck: true },
    ])
  })

  it('unstages only the upgrade matching both the tech and the space wreck flag', () => {
    const store = useEconStore()
    store.startDraft()
    store.stageUpgrade(TechKey.Attack, false)
    store.stageUpgrade(TechKey.Attack, true)
    store.stageUpgrade(TechKey.Move, false)

    store.unstageUpgrade(TechKey.Attack, false)

    expect(store.stagedUpgrades).toEqual([
      { tech: TechKey.Attack, spaceWreck: true },
      { tech: TechKey.Move, spaceWreck: false },
    ])
  })

  it('has no draft until one is started', () => {
    const store = useEconStore()
    expect(store.econRoundDraft).toBeNull()

    store.startDraft()

    expect(store.econRoundDraft).toEqual({ mineralIncome: 0, colonyIncome: 0, bid: 0 })
  })

  it('leaves an existing draft alone when asked to start one', () => {
    const store = useEconStore()
    store.startDraft()
    store.setMineralIncome(8)
    store.stageUpgrade(TechKey.Attack, false)

    store.startDraft()

    expect(store.econRoundDraft).toEqual({ mineralIncome: 8, colonyIncome: 0, bid: 0 })
    expect(store.stagedUpgrades).toEqual([{ tech: TechKey.Attack, spaceWreck: false }])
  })

  it.each<{ action: string, run: (store: ReturnType<typeof useEconStore>) => void }>([
    { action: 'enter mineral income', run: store => store.setMineralIncome(1) },
    { action: 'enter colony income', run: store => store.setColonyIncome(1) },
    { action: 'enter a bid', run: store => store.setBid(1) },
    { action: 'stage an upgrade', run: store => store.stageUpgrade(TechKey.Attack, false) },
    { action: 'commit', run: store => store.commitDraft() },
  ])('refuses to $action without a draft', ({ run }) => {
    const store = useEconStore()

    expect(() => run(store)).toThrow('No econ round in progress')

    expect(store.stagedUpgrades).toEqual([])
    expect(store.econRounds).toEqual([])
  })

  it('discards the draft and its staged upgrades but keeps the history', () => {
    const store = useEconStore()
    store.startDraft()
    store.setMineralIncome(8)
    store.stageUpgrade(TechKey.Move, false)
    store.commitDraft()
    store.startDraft()
    store.setMineralIncome(5)
    store.stageUpgrade(TechKey.Attack, false)

    store.discardDraft()

    expect(store.econRoundDraft).toBeNull()
    expect(store.stagedUpgrades).toEqual([])
    expect(store.econRounds).toEqual([{ round: 1, mineralIncome: 8, colonyIncome: 0, bid: 0 }])
    expect(store.techUpgrades).toEqual([{ round: 1, tech: TechKey.Move, spaceWreck: false }])
  })

  it('clears both the history and the draft', () => {
    const store = useEconStore()
    store.startDraft()
    store.setMineralIncome(8)
    store.stageUpgrade(TechKey.Move, false)
    store.commitDraft()
    store.startDraft()
    store.setBid(2)
    store.stageUpgrade(TechKey.Attack, false)

    store.clear()

    expect(store.econRounds).toEqual([])
    expect(store.techUpgrades).toEqual([])
    expect(store.econRoundDraft).toBeNull()
    expect(store.stagedUpgrades).toEqual([])
  })

  it('leaves earlier transactions unchanged after later commits', () => {
    const store = useEconStore()
    store.startDraft()
    store.setMineralIncome(8)
    store.stageUpgrade(TechKey.Move, false)
    store.commitDraft()

    store.startDraft()
    store.setMineralIncome(5)
    store.stageUpgrade(TechKey.Attack, true)
    store.commitDraft()

    expect(store.econRounds[0]).toEqual({ round: 1, mineralIncome: 8, colonyIncome: 0, bid: 0 })
    expect(store.techUpgrades[0]).toEqual({ round: 1, tech: TechKey.Move, spaceWreck: false })
  })

  it('freezes committed transactions', () => {
    const store = useEconStore()
    store.startDraft()
    store.setMineralIncome(8)
    store.stageUpgrade(TechKey.Move, false)

    store.commitDraft()

    expect(Object.isFrozen(store.econRounds[0])).toBe(true)
    expect(Object.isFrozen(store.techUpgrades[0])).toBe(true)
  })

  it('keeps the next draft editable after a commit', () => {
    const store = useEconStore()
    store.startDraft()
    store.setMineralIncome(8)
    store.commitDraft()

    store.startDraft()
    store.setMineralIncome(5)

    expect(store.econRoundDraft).toEqual({ mineralIncome: 5, colonyIncome: 0, bid: 0 })
    expect(store.econRounds[0].mineralIncome).toBe(8)
  })

  it('replaces the history when hydrated but keeps the draft', () => {
    const store = useEconStore()
    store.startDraft()
    store.setMineralIncome(8)
    store.stageUpgrade(TechKey.Move, false)
    store.commitDraft()
    store.startDraft()
    store.setBid(2)
    store.stageUpgrade(TechKey.Attack, false)

    store.hydrate({
      econRounds: [
        { round: 1, mineralIncome: 10, colonyIncome: 1, bid: 0 },
        { round: 2, mineralIncome: 12, colonyIncome: 4, bid: 3 },
      ],
      techUpgrades: [{ round: 2, tech: TechKey.Attack, spaceWreck: true }],
    })

    expect(store.econRounds).toEqual([
      { round: 1, mineralIncome: 10, colonyIncome: 1, bid: 0 },
      { round: 2, mineralIncome: 12, colonyIncome: 4, bid: 3 },
    ])
    expect(store.techUpgrades).toEqual([{ round: 2, tech: TechKey.Attack, spaceWreck: true }])
    expect(store.currentRound).toBe(3)
    expect(store.econRoundDraft).toEqual({ mineralIncome: 0, colonyIncome: 0, bid: 2 })
    expect(store.stagedUpgrades).toEqual([{ tech: TechKey.Attack, spaceWreck: false }])
  })

  it('freezes its own copy of the hydrated history', () => {
    const store = useEconStore()
    const econRounds = [{ round: 1, mineralIncome: 10, colonyIncome: 0, bid: 0 }]
    const techUpgrades = [{ round: 1, tech: TechKey.Attack, spaceWreck: false }]
    store.hydrate({ econRounds, techUpgrades })

    econRounds[0].mineralIncome = 99
    econRounds.push({ round: 2, mineralIncome: 1, colonyIncome: 0, bid: 0 })
    techUpgrades[0].spaceWreck = true
    techUpgrades.push({ round: 2, tech: TechKey.Move, spaceWreck: false })

    expect(store.econRounds).toEqual([{ round: 1, mineralIncome: 10, colonyIncome: 0, bid: 0 }])
    expect(store.techUpgrades).toEqual([{ round: 1, tech: TechKey.Attack, spaceWreck: false }])
    expect(Object.isFrozen(store.econRounds[0])).toBe(true)
    expect(Object.isFrozen(store.techUpgrades[0])).toBe(true)
  })

  it('leaves the draft out of a snapshot', () => {
    const store = useEconStore()
    store.startDraft()
    store.setMineralIncome(8)
    store.stageUpgrade(TechKey.Move, false)
    store.commitDraft()
    store.startDraft()
    store.setMineralIncome(5)
    store.stageUpgrade(TechKey.Attack, false)

    expect(store.toSnapshot()).toEqual({
      econRounds: [{ round: 1, mineralIncome: 8, colonyIncome: 0, bid: 0 }],
      techUpgrades: [{ round: 1, tech: TechKey.Move, spaceWreck: false }],
    })
  })

  it('keeps the history unchanged when a snapshot is edited', () => {
    const store = useEconStore()
    store.startDraft()
    store.commitDraft()

    store.toSnapshot().econRounds.pop()

    expect(store.econRounds).toHaveLength(1)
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

    it('restores a draft with nothing entered after a reload', async () => {
      startApp()
      useEconStore().startDraft()
      await nextTick()

      startApp()

      expect(useEconStore().econRoundDraft).toEqual({ mineralIncome: 0, colonyIncome: 0, bid: 0 })
    })

    it('stays without a draft after a discard and a reload', async () => {
      startApp()
      const store = useEconStore()
      store.startDraft()
      await nextTick()
      store.discardDraft()
      await nextTick()

      startApp()

      expect(useEconStore().econRoundDraft).toBeNull()
    })

    it('restores the inputs and staged upgrades after a reload', async () => {
      startApp()
      const store = useEconStore()
      store.startDraft()
      store.setMineralIncome(8)
      store.stageUpgrade(TechKey.Attack, false)
      store.stageUpgrade(TechKey.Attack, true)
      await nextTick()

      startApp()
      const restoredStore = useEconStore()

      expect(restoredStore).not.toBe(store)
      expect(restoredStore.econRoundDraft).toEqual({ mineralIncome: 8, colonyIncome: 0, bid: 0 })
      expect(restoredStore.stagedUpgrades).toEqual([
        { tech: TechKey.Attack, spaceWreck: false },
        { tech: TechKey.Attack, spaceWreck: true },
      ])
      expect(restoredStore.stageUpgrade(TechKey.Attack, false)).toBe(false)
    })

    it('restores committed transactions frozen and keeps the draft', async () => {
      startApp()
      const store = useEconStore()
      store.startDraft()
      store.setMineralIncome(8)
      store.stageUpgrade(TechKey.Move, false)
      store.commitDraft()
      store.startDraft()
      store.setMineralIncome(5)
      await nextTick()

      startApp()
      const restoredStore = useEconStore()

      expect(restoredStore).not.toBe(store)
      expect(restoredStore.econRounds).toEqual([{ round: 1, mineralIncome: 8, colonyIncome: 0, bid: 0 }])
      expect(restoredStore.techUpgrades).toEqual([{ round: 1, tech: TechKey.Move, spaceWreck: false }])
      expect(Object.isFrozen(restoredStore.econRounds[0])).toBe(true)
      expect(Object.isFrozen(restoredStore.techUpgrades[0])).toBe(true)
      expect(restoredStore.econRoundDraft).toEqual({ mineralIncome: 5, colonyIncome: 0, bid: 0 })
    })
  })
})
