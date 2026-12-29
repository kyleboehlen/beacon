<script setup lang="ts">
import { computed, ref } from 'vue'
import { useGameStore } from '@/entities/_game'
import { useEconStore } from '@/entities/econ'
import { TechTreeChart } from '@/features/tech-tree'
import { StepWizard } from '@/shared/ui/step-wizard'
import { useToast } from '@/shared/lib/composables/useToast'

const gameStore = useGameStore()
const econStore = useEconStore()
const toast = useToast()
const isWizardOpen = ref(false)

const steps = [
  { id: 'income', label: 'Income' },
  { id: 'technology', label: 'Technology' },
  { id: 'summary', label: 'Summary' },
]

const activeRound = computed(() => econStore.activeRound)
const pendingUpgradeCount = computed(() => econStore.pendingUpgrades.size)

const parseNonNegativeInt = (input: string) => {
  const parsed = Number.parseInt(input, 10)
  if (!Number.isFinite(parsed)) return 0
  return Math.max(0, parsed)
}

const handleStartRound = () => {
  econStore.createNewRound()
  isWizardOpen.value = true
}

const handleCancelRound = () => {
  econStore.createNewRound()
  isWizardOpen.value = false
}

const handleMineralIncomeChange = (event: Event) => {
  const target = event.target as HTMLInputElement
  econStore.setMineralIncome(parseNonNegativeInt(target.value))
}

const handleColonyIncomeChange = (event: Event) => {
  const target = event.target as HTMLInputElement
  econStore.setColonyIncome(parseNonNegativeInt(target.value))
}

const handleBidChange = (event: Event) => {
  const target = event.target as HTMLInputElement
  econStore.setBid(parseNonNegativeInt(target.value))
}

const handleCompleted = () => {
  try {
    gameStore.commitEconRound()
    isWizardOpen.value = false
  } catch {
    toast.error('Failed to commit econ round. Please try again.')
  }
}
</script>

<template>
  <section class="w-full h-full overflow-y-auto p-6">
    <div v-if="!isWizardOpen" class="flex items-center justify-end">
      <button
        id="econ-new-round-button"
        type="button"
        class="px-4 py-2 rounded-md border border-white/20 bg-white/10 text-white hover:bg-white/15 transition-colors"
        @click="handleStartRound"
      >
        New Econ Round
      </button>
    </div>

    <div v-else class="h-full flex flex-col">
      <div class="flex items-center justify-between gap-4">
        <h2 class="text-2xl font-bold text-white">Econ Round {{ econStore.currentRound }}</h2>
        <button
          id="econ-cancel-round-button"
          type="button"
          class="px-4 py-2 rounded-md border border-white/20 bg-white/10 text-white hover:bg-white/15 transition-colors"
          @click="handleCancelRound"
        >
          Cancel Round
        </button>
      </div>

      <StepWizard :steps="steps" class="mt-6 flex-1 min-h-0" @completed="handleCompleted">
        <template #income>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label class="flex flex-col gap-2">
              <span class="text-sm text-white/70">Mineral Income</span>
              <input
                id="econ-round-mineral-income"
                :value="activeRound.mineralIncome"
                type="number"
                min="0"
                class="h-10 px-3 rounded-md border border-white/20 bg-white/5 text-white focus:outline-none focus:border-white/50"
                @input="handleMineralIncomeChange"
              >
            </label>

            <label class="flex flex-col gap-2">
              <span class="text-sm text-white/70">Colony Income</span>
              <input
                id="econ-round-colony-income"
                :value="activeRound.colonyIncome"
                type="number"
                min="0"
                class="h-10 px-3 rounded-md border border-white/20 bg-white/5 text-white focus:outline-none focus:border-white/50"
                @input="handleColonyIncomeChange"
              >
            </label>

            <label class="flex flex-col gap-2">
              <span class="text-sm text-white/70">Bid</span>
              <input
                id="econ-round-bid"
                :value="activeRound.bid"
                type="number"
                min="0"
                class="h-10 px-3 rounded-md border border-white/20 bg-white/5 text-white focus:outline-none focus:border-white/50"
                @input="handleBidChange"
              >
            </label>
          </div>
        </template>

        <template #technology>
          <div class="max-w-[420px]">
            <TechTreeChart mode="edit" />
          </div>
        </template>

        <template #summary>
          <div class="max-w-[420px] space-y-2 text-white/80">
            <div class="flex items-center justify-between">
              <span>Mineral Income</span>
              <span>{{ activeRound.mineralIncome }}</span>
            </div>
            <div class="flex items-center justify-between">
              <span>Colony Income</span>
              <span>{{ activeRound.colonyIncome }}</span>
            </div>
            <div class="flex items-center justify-between">
              <span>Bid</span>
              <span>{{ activeRound.bid }}</span>
            </div>
            <div class="flex items-center justify-between">
              <span>Pending Upgrades</span>
              <span>{{ pendingUpgradeCount }}</span>
            </div>
            <div class="flex items-center justify-between font-medium text-white">
              <span>CP Balance</span>
              <span>{{ gameStore.cpBalance }}</span>
            </div>
          </div>
        </template>
      </StepWizard>
    </div>
  </section>
</template>

<style scoped></style>
