import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { useEconApi } from '../api/useEconApi'
import type {
  EconHistory,
  EconRoundDraft,
  StagedUpgrade,
  TechDefinition,
  TechKey,
  TechStateEntry,
} from './types'

// Copies before freezing, so the caller's own object stays editable.
const toCommitted = <Transaction extends object>(transaction: Transaction): Readonly<Transaction> =>
  Object.freeze({ ...transaction })

export const useEconStore = defineStore('econ', () => {
  const api = useEconApi()
  const techDefinitions = ref<TechDefinition[]>([])
  const econRounds = ref<EconHistory['econRounds']>([])
  const techUpgrades = ref<EconHistory['techUpgrades']>([])
  const econRoundDraft = ref<EconRoundDraft | null>(null)
  const stagedUpgrades = ref<StagedUpgrade[]>([])

  const currentRound = computed(() => econRounds.value.length + 1)

  const techState = computed<TechStateEntry[]>(() =>
    techDefinitions.value.map(definition => {
      const committedCount = techUpgrades.value.filter(u => u.tech === definition.key).length
      const stagedCount = stagedUpgrades.value.filter(upgrade => upgrade.tech === definition.key).length
      return {
        definition,
        currentLevel: definition.startingLevel + committedCount,
        stagedLevel: definition.startingLevel + committedCount + stagedCount,
      }
    })
  )

  const fetchTechDefinitions = async (): Promise<TechDefinition[]> => {
    const response = await api.getTechDefinitions()
    if (response === false) throw new Error('Failed to fetch tech definitions')
    techDefinitions.value = response.techDefinitions
    return techDefinitions.value
  }

  const setTechDefinitions = (definitions: TechDefinition[]) => {
    techDefinitions.value = definitions
  }

  const startDraft = () => {
    if (econRoundDraft.value) return
    econRoundDraft.value = {
      mineralIncome: 0,
      colonyIncome: 0,
      bid: 0,
    }
  }

  const discardDraft = () => {
    econRoundDraft.value = null
    stagedUpgrades.value = []
  }

  const requireDraft = (): EconRoundDraft => {
    if (!econRoundDraft.value) throw new Error('No econ round in progress')
    return econRoundDraft.value
  }

  const setMineralIncome = (value: number) => {
    requireDraft().mineralIncome = value
  }

  const setColonyIncome = (value: number) => {
    requireDraft().colonyIncome = value
  }

  const setBid = (value: number) => {
    requireDraft().bid = value
  }

  const stageUpgrade = (tech: TechKey, spaceWreck: boolean): boolean => {
    requireDraft()
    const isAlreadyStaged = stagedUpgrades.value.some(
      upgrade => upgrade.tech === tech && upgrade.spaceWreck === spaceWreck,
    )
    if (isAlreadyStaged) return false
    stagedUpgrades.value.push({ tech, spaceWreck })
    return true
  }

  const unstageUpgrade = (tech: TechKey, spaceWreck: boolean) => {
    stagedUpgrades.value = stagedUpgrades.value.filter(
      upgrade => upgrade.tech !== tech || upgrade.spaceWreck !== spaceWreck,
    )
  }

  const commitDraft = () => {
    // Read before the append below, which advances currentRound.
    const round = currentRound.value
    econRounds.value = [...econRounds.value, toCommitted({ ...requireDraft(), round })]
    techUpgrades.value = [
      ...techUpgrades.value,
      ...stagedUpgrades.value.map(upgrade => toCommitted({ ...upgrade, round })),
    ]

    discardDraft()
  }

  /** Replaces the history and leaves the draft alone. */
  const hydrate = (history: EconHistory) => {
    econRounds.value = history.econRounds.map(toCommitted)
    techUpgrades.value = history.techUpgrades.map(toCommitted)
  }

  /** Returns the history only, never the draft. */
  const toSnapshot = () => ({
    econRounds: [...econRounds.value],
    techUpgrades: [...techUpgrades.value],
  })

  const clear = () => {
    techDefinitions.value = []
    econRounds.value = []
    techUpgrades.value = []
    discardDraft()
  }

  return {
    techDefinitions,
    techState,
    econRounds,
    techUpgrades,
    econRoundDraft,
    currentRound,
    stagedUpgrades,
    fetchTechDefinitions,
    setTechDefinitions,
    startDraft,
    discardDraft,
    setMineralIncome,
    setColonyIncome,
    setBid,
    stageUpgrade,
    unstageUpgrade,
    commitDraft,
    hydrate,
    toSnapshot,
    clear,
  }
}, {
  persist: {
    // The plugin restores plain objects from JSON, so the history has to be frozen again.
    afterHydrate: ({ store }) => store.hydrate(store.$state),
  },
})
