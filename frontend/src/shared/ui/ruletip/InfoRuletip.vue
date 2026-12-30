<script setup lang="ts">
/*
 * An "i" button that explains the rule behind whatever it sits beside, and links to that rule in the rulebook:
 *
 *   <div class="flex items-center gap-2">
 *     <span>MS Pipelines</span>
 *     <InfoRuletip label="About MS Pipelines" reference-number="13.0" :page="15">
 *       Enables the MS Pipeline ship type.
 *     </InfoRuletip>
 *   </div>
 *
 * Use it instead of wrapping something that has its own click action in a `Ruletip`. For an explanation with no rule
 * to link to, use `InfoTooltip`. The top of `InfoTooltip.vue` says where to put either one and how to space it.
 */
import type { VNode } from 'vue'
import { InfoButton } from '@/shared/ui/info-button'
import Ruletip from './Ruletip.vue'

defineProps<{
  // Read out as the button's name, so say what it explains: "About MS Pipelines", not "Info"
  label: string
  // The rule's number in the rulebook, such as "13.0"
  referenceNumber: string
  // The page of the rulebook PDF to open. Without it, the rulebook opens at the page it was last left on.
  page?: number
}>()

defineSlots<{
  // The notes: what the rule means here, shown above the link
  default(): VNode[]
}>()
</script>

<template>
  <Ruletip :reference-number="referenceNumber" :page="page">
    <template #default="{ isOpen }">
      <InfoButton :label="label" :expanded="isOpen" />
    </template>
    <template #notes>
      <slot />
    </template>
  </Ruletip>
</template>
