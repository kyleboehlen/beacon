import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { Game } from './types'
import type { RulesConfig, RuleOption } from '@/entities/rules'
import { RulesConfigStatus, useRulesConfigStore } from '@/entities/rules'
import type { TechDefinition, TechStateEntry } from '@/entities/econ'
import { useEconStore } from '@/entities/econ'

const filterTechDefinitionsByRules = (rulesConfig: RulesConfig, allTechDefs: TechDefinition[]) =>
  allTechDefs.filter(def => {
    if (def.gateRuleKey === null) return true

    for (const value of Object.values(rulesConfig)) {
      if (value !== null && typeof value === 'object' && 'key' in value) {
        const rule = value as RuleOption<boolean>
        if (rule.key === def.gateRuleKey) {
          if (rule.value) return true
          // Rule disabled: keep the tech only if some levels don't require it.
          // gatedFromLevel marks where the gate kicks in; levels below it are always valid.
          return def.gatedFromLevel !== null
        }
      }
    }

    return false
  })

export const useGameStore = defineStore(
  'game',
  () => {
    const rulesConfigStore = useRulesConfigStore()
    const econStore = useEconStore()

    // State
    const game = ref<Game | null>(null)

    // Getters
    const isGameInstantiated = computed(() => game.value !== null)
    // Reason for ternary: if game is not instantiated you will get unexpected behavior
    const hasRules = computed(() => isGameInstantiated.value ? game.value?.rules !== null : false)

    // Oldest first, because the cost of an upgrade depends on how many came before it.
    const committedUpgrades = computed(() =>
      econStore.econRoundTransactions.flatMap(econRound => econRound.techUpgrades)
    )
    const stagedUpgrades = computed(() => econStore.econRoundDraft?.techUpgrades ?? [])

    const techState = computed<TechStateEntry[]>(() =>
      (game.value?.techDefinitions ?? []).map(definition => {
        const committedCount = committedUpgrades.value.filter(upgrade => upgrade.tech === definition.key).length
        const stagedCount = stagedUpgrades.value.filter(upgrade => upgrade.tech === definition.key).length
        return {
          definition,
          currentLevel: definition.startingLevel + committedCount,
          stagedLevel: definition.startingLevel + committedCount + stagedCount,
        }
      })
    )

    // Available CP = historical mineral income
    //              - historical upgrade costs
    //              + current round mineral
    //              + colony income (from econ round store)
    //              - current round staged upgrade costs
    //        TODO: - historical ship building costs
    //        TODO: - current round ship building costs
    const cpBalance = computed(() => {
      if (!game.value) return 0

      const historicalIncome = econStore.econRoundTransactions.reduce(
        // TEMPORARY: colonyIncome is manually entered until colony transactions are tracked.
        (sum, round) => sum + round.mineralIncome + round.colonyIncome, 0,
      )

      // Track how many times each tech has been upgraded so we index into upgradeCosts correctly.
      const committedCountByTech = new Map<number, number>()
      const committedUpgradeCost = committedUpgrades.value.reduce((sum, upgrade) => {
        const def = game.value!.techDefinitions.find(d => d.key === upgrade.tech)
        if (!def) return sum
        const count = committedCountByTech.get(upgrade.tech) ?? 0
        committedCountByTech.set(upgrade.tech, count + 1)
        if (upgrade.spaceWreck) return sum
        return sum + (def.upgradeCosts[count] ?? 0)
      }, 0)

      const currentRoundIncome = econStore.econRoundDraft
        ? econStore.econRoundDraft.mineralIncome + econStore.econRoundDraft.colonyIncome
        : 0

      // Staged upgrades are indexed starting after any already-committed upgrades for that tech.
      const stagedCountByTech = new Map<number, number>()
      const stagedUpgradeCost = stagedUpgrades.value.reduce(
        (sum, upgrade) => {
          const def = game.value!.techDefinitions.find(d => d.key === upgrade.tech)
          if (!def) return sum
          const committed = committedCountByTech.get(upgrade.tech) ?? 0
          const staged = stagedCountByTech.get(upgrade.tech) ?? 0
          stagedCountByTech.set(upgrade.tech, staged + 1)
          if (upgrade.spaceWreck) return sum
          return sum + (def.upgradeCosts[committed + staged] ?? 0)
        },
        0,
      )

        // TODO: Decrease cp based on ship purchases

      return historicalIncome - committedUpgradeCost + currentRoundIncome - stagedUpgradeCost
    })

    // Actions
    const setGame = () => {
      game.value = {
        id: '',
        rules: null,
        techDefinitions: [],
        econRoundTransactions: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      }
      econStore.clear()
    }

    const lockRulesConfig = async () => {
      if (!game.value) throw new Error('Cannot lock rules: game is not instantiated')
      if (!rulesConfigStore.rulesConfig) throw new Error('Cannot lock rules: no rules config loaded')

      rulesConfigStore.setStatus(RulesConfigStatus.Active)
      await rulesConfigStore.saveRulesConfig()

      if (!rulesConfigStore.rulesConfig) throw new Error('Cannot lock rules: failed to load saved rules config')

      const allTechDefs = await econStore.fetchTechDefinitions()
      const filteredTechDefs = filterTechDefinitionsByRules(rulesConfigStore.rulesConfig, allTechDefs)

      game.value.rules = rulesConfigStore.rulesConfig
      game.value.techDefinitions = filteredTechDefs
      econStore.setTechDefinitions(filteredTechDefs)
    }

    // Commits the current econ round and copies the history into the game snapshot.
    const commitEconRound = () => {
      if (!game.value) throw new Error('Cannot commit econ round: game is not instantiated')
      econStore.commitDraft()
      game.value.econRoundTransactions = econStore.toSnapshot().econRoundTransactions
    }

    const clearGame = () => {
      rulesConfigStore.clearRulesConfig()
      econStore.clear()
      game.value = null
    }

    return {
      game,
      isGameInstantiated,
      hasRules,
      techState,
      cpBalance,
      setGame,
      lockRulesConfig,
      commitEconRound,
      clearGame,
    }
  },
  { persist: true },
)
