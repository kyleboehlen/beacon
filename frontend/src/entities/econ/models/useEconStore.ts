import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { useEconApi } from '../api/useEconApi'
import type {
  EconRoundDraft,
  EconTransaction,
  StagedUpgrade,
  TechDefinition,
  TechKey,
  TechStateEntry,
  TechUpgradeTransaction,
} from './types'

export const useEconStore = defineStore('econ', () => {
  const api = useEconApi()
  const techDefinitions = ref<TechDefinition[]>([])
  const econRounds = ref<EconTransaction[]>([])
  const techUpgrades = ref<TechUpgradeTransaction[]>([])
  const activeRound = ref<EconRoundDraft | null>(null)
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
    if (activeRound.value) return
    activeRound.value = {
      mineralIncome: 0,
      colonyIncome: 0,
      bid: 0,
    }
  }

  const discardDraft = () => {
    activeRound.value = null
    stagedUpgrades.value = []
  }

  const requireDraft = (): EconRoundDraft => {
    if (!activeRound.value) throw new Error('No econ round in progress')
    return activeRound.value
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

  const commitActiveRound = () => {
    const draft = requireDraft()
    // Read before the push below, which advances currentRound.
    const round = currentRound.value
    econRounds.value.push({ ...draft, round })

    for (const upgrade of stagedUpgrades.value) {
      techUpgrades.value.push({
        ...upgrade,
        round,
      })
    }

    discardDraft()
  }

  const clearEconState = () => {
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
    activeRound,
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
    commitActiveRound,
    clearEconState,
  }
}, {
  persist: true,
})
