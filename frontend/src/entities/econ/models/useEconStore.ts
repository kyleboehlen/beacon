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

const upgradeKey = (tech: TechKey, spaceWreck: boolean) => `${tech}:${spaceWreck}`

export const useEconStore = defineStore('econ', () => {
  const api = useEconApi()
  const techDefinitions = ref<TechDefinition[]>([])
  const econRounds = ref<EconTransaction[]>([])
  const techUpgrades = ref<TechUpgradeTransaction[]>([])
  const activeRound = ref<EconRoundDraft>({
    mineralIncome: 0,
    colonyIncome: 0,
    bid: 0,
  })
  const pendingUpgrades = ref<Map<string, StagedUpgrade>>(new Map())

  const currentRound = computed(() => econRounds.value.length + 1)

  const techState = computed<TechStateEntry[]>(() =>
    techDefinitions.value.map(definition => {
      const committedCount = techUpgrades.value.filter(u => u.tech === definition.key).length
      const stagedCount = [...pendingUpgrades.value.values()].filter(u => u.tech === definition.key).length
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

  const createNewRound = () => {
    activeRound.value = {
      mineralIncome: 0,
      colonyIncome: 0,
      bid: 0,
    }
    pendingUpgrades.value = new Map()
  }

  const setMineralIncome = (value: number) => {
    activeRound.value.mineralIncome = value
  }

  const setColonyIncome = (value: number) => {
    activeRound.value.colonyIncome = value
  }

  const setBid = (value: number) => {
    activeRound.value.bid = value
  }

  const stageUpgrade = (tech: TechKey, spaceWreck: boolean): boolean => {
    const key = upgradeKey(tech, spaceWreck)
    if (pendingUpgrades.value.has(key)) return false
    pendingUpgrades.value.set(key, { tech, spaceWreck })
    return true
  }

  const unstageUpgrade = (tech: TechKey, spaceWreck: boolean) => {
    pendingUpgrades.value.delete(upgradeKey(tech, spaceWreck))
  }

  const commitActiveRound = () => {
    // Read before the push below, which advances currentRound.
    const round = currentRound.value
    econRounds.value.push({ ...activeRound.value, round })

    for (const upgrade of pendingUpgrades.value.values()) {
      techUpgrades.value.push({
        ...upgrade,
        round,
      })
    }

    createNewRound()
  }

  const clearEconState = () => {
    techDefinitions.value = []
    econRounds.value = []
    techUpgrades.value = []
    activeRound.value = {
      mineralIncome: 0,
      colonyIncome: 0,
      bid: 0,
    }
    pendingUpgrades.value = new Map()
  }

  return {
    techDefinitions,
    techState,
    econRounds,
    techUpgrades,
    activeRound,
    currentRound,
    pendingUpgrades,
    fetchTechDefinitions,
    setTechDefinitions,
    createNewRound,
    setMineralIncome,
    setColonyIncome,
    setBid,
    stageUpgrade,
    unstageUpgrade,
    commitActiveRound,
    clearEconState,
  }
}, {
  persist: {
    serializer: {
      serialize: (state) => JSON.stringify({
        ...state,
        pendingUpgrades: Object.fromEntries(state.pendingUpgrades as Map<string, StagedUpgrade>),
      }),
      deserialize: (value) => {
        const parsed = JSON.parse(value)
        return {
          ...parsed,
          pendingUpgrades: new Map(Object.entries(parsed.pendingUpgrades ?? {})),
        }
      },
    },
  },
})
