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
    techUpgrades: Object.freeze([...econRound.techUpgrades]),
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
      const committedCount = committedUpgrades.filter(tech => tech === definition.key).length
      const stagedCount = stagedUpgrades.filter(tech => tech === definition.key).length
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

  /** Starts an empty econ round. If one is already in progress, keeps it as it is. */
  const startEconRoundDraft = () => {
    if (econRoundDraft.value) return
    econRoundDraft.value = {
      mineralIncome: 0,
      colonyIncome: 0,
      bid: 0,
      techUpgrades: [],
    }
  }

  const discardEconRoundDraft = () => {
    econRoundDraft.value = null
  }

  // Every action that edits or commits the draft goes through this, so none of them works without one.
  const requireEconRoundDraft = (): EconRoundDraft => {
    if (!econRoundDraft.value) throw new Error('No econ round in progress')
    return econRoundDraft.value
  }

  const setMineralIncome = (value: number) => {
    requireEconRoundDraft().mineralIncome = value
  }

  const setColonyIncome = (value: number) => {
    requireEconRoundDraft().colonyIncome = value
  }

  const setBid = (value: number) => {
    requireEconRoundDraft().bid = value
  }

  /**
   * Buys one level of a tech in the econ round in progress. A round can buy only one level of each tech (rule 9.1).
   * @returns `false` if that tech is already staged
   * @throws if no econ round is in progress
   */
  const stageTechUpgrade = (tech: TechKey): boolean => {
    const draft = requireEconRoundDraft()
    if (draft.techUpgrades.includes(tech)) return false
    draft.techUpgrades.push(tech)
    return true
  }

  const unstageTechUpgrade = (tech: TechKey) => {
    const draft = requireEconRoundDraft()
    draft.techUpgrades = draft.techUpgrades.filter(stagedTech => stagedTech !== tech)
  }

  /**
   * Adds the econ round in progress to the history, where it can't change any more, and clears the draft.
   * Only `_game` calls this; everything else uses `gameStore.commitEconRound()`.
   * @throws if no econ round is in progress
   */
  const commitEconRoundDraft = () => {
    econRoundTransactions.value = [
      ...econRoundTransactions.value,
      toCommitted({ round: currentRound.value, ...requireEconRoundDraft() }),
    ]
    discardEconRoundDraft()
  }

  /** Replaces the history and leaves the draft alone. */
  const hydrate = (history: EconHistory) => {
    econRoundTransactions.value = history.econRoundTransactions.map(toCommitted)
  }

  /** Returns an editable copy of the history only, never the draft. */
  const toSnapshot = (): { econRoundTransactions: EconRoundTransaction[] } => ({
    econRoundTransactions: econRoundTransactions.value.map(econRound => ({
      ...econRound,
      techUpgrades: [...econRound.techUpgrades],
    })),
  })

  const clear = () => {
    techDefinitions.value = []
    econRoundTransactions.value = []
    discardEconRoundDraft()
  }

  return {
    techDefinitions,
    techState,
    econRoundTransactions,
    econRoundDraft,
    currentRound,
    fetchTechDefinitions,
    setTechDefinitions,
    startEconRoundDraft,
    discardEconRoundDraft,
    setMineralIncome,
    setColonyIncome,
    setBid,
    stageTechUpgrade,
    unstageTechUpgrade,
    commitEconRoundDraft,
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
