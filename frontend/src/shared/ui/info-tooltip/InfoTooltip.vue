<script setup lang="ts">
/*
 * An "i" button that explains whatever it sits beside:
 *
 *   <div class="flex items-center gap-2">
 *     <h2>Terraforming</h2>
 *     <InfoTooltip label="About terraforming">Costs 5 CP</InfoTooltip>
 *   </div>
 *
 * Use it instead of wrapping something that has its own click action in a `Tooltip`. The button's only job is to
 * explain, so a click or tap can always keep the popup open.
 *
 * Put it beside a heading, not inside it, or screen readers read the button's label as part of the heading. Space it
 * from its parent, with a `gap` as above: a `class` on it has no effect, because it has no single root element.
 */
import type { VNode } from 'vue'
import type { Placement } from '@floating-ui/dom'
import { InfoButton } from '@/shared/ui/info-button'
import { Tooltip } from '@/shared/ui/tooltip'

defineProps<{
  // Read out as the button's name, so say what it explains: "About terraforming", not "Info"
  label: string
  // The popup holds links or other controls, so the keyboard has to be able to reach them
  interactive?: boolean
  // Opens above the button by default, and moves elsewhere when it doesn't fit
  preferredPlacement?: Placement
}>()

defineSlots<{
  // What the popup shows
  default(): VNode[]
}>()
</script>

<template>
  <Tooltip stays-open-on-click :interactive="interactive" :preferred-placement="preferredPlacement">
    <template #default="{ isOpen }">
      <InfoButton :label="label" :expanded="isOpen" />
    </template>
    <template #content>
      <slot />
    </template>
  </Tooltip>
</template>
