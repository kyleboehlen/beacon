<script setup lang="ts">
import { computed } from 'vue'
import { useGameStore } from '@/entities/_game'
import { useEconStore, type TechKey } from '@/entities/econ'
import { TechLevelTree } from '@/shared/ui/tech-level-tree'
import type { LevelNode } from '@/shared/ui/tech-level-tree'

type TechTreeMode = 'read' | 'edit'

interface TechRow {
  key: TechKey
  name: string
  description?: string
  nodes: LevelNode[]
  colorIndex: number
}

const props = withDefaults(defineProps<{
  mode?: TechTreeMode
}>(), {
  mode: 'read',
})

const gameStore = useGameStore()
const econStore = useEconStore()

const buildNodes = (
  startingLevel: number,
  currentLevel: number,
  stagedLevel: number,
  maxLevel: number,
  upgradeCosts: number[],
  levelNotes: string[] | null,
  techDescription: string | null,
): LevelNode[] => {
  const clampedStarting = Math.max(0, startingLevel)
  const totalLevels = Math.max(1, maxLevel, clampedStarting + upgradeCosts.length)
  const purchasedThrough = Math.max(0, Math.min(currentLevel, totalLevels))
  const stagedThrough = Math.max(purchasedThrough, Math.min(stagedLevel, totalLevels))

  return Array.from({ length: totalLevels }, (_, levelIndex) => {
    const level = levelIndex + 1

    let state: LevelNode['state']
    if (level <= purchasedThrough) {
      state = 'purchased'
    } else if (level <= stagedThrough) {
      state = 'staged'
    } else if (props.mode === 'edit' && level === stagedThrough + 1 && stagedLevel === currentLevel) {
      state = 'purchasable'
    } else {
      state = 'disabled'
    }

    const costIndex = levelIndex - clampedStarting
    const cost = costIndex >= 0 ? upgradeCosts[costIndex] : undefined
    const rawDescription = costIndex >= 0 ? levelNotes?.[costIndex] : undefined
    const description = typeof rawDescription === 'string' && rawDescription.length > 0
      ? rawDescription
      : costIndex < 0
        ? techDescription ?? undefined
        : undefined

    return { state, cost, description }
  })
}

const techRows = computed<TechRow[]>(() =>
  gameStore.techState.map((entry, index) => ({
    key: entry.definition.key,
    name: entry.definition.displayName,
    description: entry.definition.notes ?? undefined,
    nodes: buildNodes(
      entry.definition.startingLevel,
      entry.currentLevel,
      entry.stagedLevel,
      entry.definition.maxLevel,
      entry.definition.upgradeCosts,
      entry.definition.levelNotes,
      entry.definition.notes,
    ),
    colorIndex: index,
  }))
)

const handleNodeClicked = (row: TechRow, nodeIndex: number) => {
  if (props.mode !== 'edit') return

  const node = row.nodes[nodeIndex]
  if (!node) return

  if (node.state === 'purchasable') {
    econStore.stageUpgrade(row.key, false)
    return
  }

  if (node.state === 'staged') {
    econStore.unstageUpgrade(row.key, false)
  }
}
</script>

<template>
  <div id="tech-tree-grid" class="space-y-3">
    <TechLevelTree
      v-for="tech in techRows"
      :key="tech.key"
      :name="tech.name"
      :description="tech.description"
      :nodes="tech.nodes"
      :interactive="mode === 'edit'"
      :color-index="tech.colorIndex"
      @node-clicked="handleNodeClicked(tech, $event)"
    />
  </div>
</template>

<style scoped></style>
