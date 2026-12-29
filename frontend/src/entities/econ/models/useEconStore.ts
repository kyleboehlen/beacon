import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { useEconApi } from '../api/useEconApi'
import type {
  CommittedEconRound,
  EconHistory,
  EconRoundDraft,
  EconRoundTransaction,
  TechDefinition,
  TechKey,
  TechStateEntry,
} from './types'

// Copies before freezing, so the caller's own objects stay editable.
const toCommitted = (econRound: CommittedEconRound): CommittedEconRound =>
  Object.freeze({
    ...econRound,
    techUpgrades: Object.freeze(econRound.techUpgrades.map(upgrade => Object.freeze({ ...upgrade }))),
  })

export const useEconStore = defineStore('econ', () => {
  const api = useEconApi()
  const techDefinitions = ref<TechDefinition[]>([])
  const econRoundTransactions = ref<EconHistory['econRoundTransactions']>([])
  const econRoundDraft = ref<EconRoundDraft | null>(null)

  const currentRound = computed(() => econRoundTransactions.value.length + 1)

  const techState = computed<TechStateEntry[]>(() => {
    const committedUpgrades = econRoundTransactions.value.flatMap(econRound => econRound.techUpgrades)
    const stagedUpgrades = econRoundDraft.value?.techUpgrades ?? []
    return techDefinitions.value.map(definition => {
      const committedCount = committedUpgrades.filter(upgrade => upgrade.tech === definition.key).length
      const stagedCount = stagedUpgrades.filter(upgrade => upgrade.tech === definition.key).length
      return {
        definition,
        currentLevel: definition.startingLevel + committedCount,
        stagedLevel: definition.startingLevel + committedCount + stagedCount,
      }
    })
  })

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
      techUpgrades: [],
    }
  }

  const discardDraft = () => {
    econRoundDraft.value = null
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
    const draft = requireDraft()
    const isAlreadyStaged = draft.techUpgrades.some(
      upgrade => upgrade.tech === tech && upgrade.spaceWreck === spaceWreck,
    )
    if (isAlreadyStaged) return false
    draft.techUpgrades.push({ tech, spaceWreck })
    return true
  }

  const unstageUpgrade = (tech: TechKey, spaceWreck: boolean) => {
    const draft = requireDraft()
    draft.techUpgrades = draft.techUpgrades.filter(
      upgrade => upgrade.tech !== tech || upgrade.spaceWreck !== spaceWreck,
    )
  }

  const commitDraft = () => {
    econRoundTransactions.value = [
      ...econRoundTransactions.value,
      toCommitted({ round: currentRound.value, ...requireDraft() }),
    ]
    discardDraft()
  }

  /** Replaces the history and leaves the draft alone. */
  const hydrate = (history: EconHistory) => {
    econRoundTransactions.value = history.econRoundTransactions.map(toCommitted)
  }

  /** Returns an editable copy of the history only, never the draft. */
  const toSnapshot = (): { econRoundTransactions: EconRoundTransaction[] } => ({
    econRoundTransactions: econRoundTransactions.value.map(econRound => ({
      ...econRound,
      techUpgrades: econRound.techUpgrades.map(upgrade => ({ ...upgrade })),
    })),
  })

  const clear = () => {
    techDefinitions.value = []
    econRoundTransactions.value = []
    discardDraft()
  }

  return {
    techDefinitions,
    techState,
    econRoundTransactions,
    econRoundDraft,
    currentRound,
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
