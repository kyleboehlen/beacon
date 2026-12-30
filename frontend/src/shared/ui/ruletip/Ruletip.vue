<script setup lang="ts">
/*
 * A tooltip that explains a rule-driven value or action, and links to that rule in the rulebook:
 *
 *   <Ruletip reference-number="13.0" :page="15">
 *     <Badge tabindex="0">MS Pipelines</Badge>
 *     <template #notes>Enables the MS Pipeline ship type.</template>
 *   </Ruletip>
 *
 * It always stays open on a click or tap. Otherwise a tap would only open it for a moment, and touch users could never
 * reach the link. So don't wrap anything that has its own click action, or that sits in something clickable, such as a
 * row that toggles: use `InfoRuletip` there. The top of `Tooltip.vue` says what else to know about the trigger.
 */
import type { VNode } from 'vue'
import { Icon } from '@iconify/vue'
import { RuleReferenceLink } from '@/shared/ui/rule-reference-link'
import { Tooltip } from '@/shared/ui/tooltip'

defineProps<{
  // The rule's number in the rulebook, such as "13.0"
  referenceNumber: string
  // The page of the rulebook PDF the rule is on, which the link opens
  page: number
}>()

defineSlots<{
  // The trigger: exactly one focusable element, as in `Tooltip`
  default(props: { isOpen: boolean }): VNode[]
  // What the rule means here, shown above the link
  notes(): VNode[]
}>()
</script>

<template>
  <Tooltip interactive stays-open-on-click>
    <template #default="{ isOpen }">
      <slot :is-open="isOpen" />
    </template>
    <template #content>
      <slot name="notes" />
      <!--
        The whole row is the link, so it's easy to tap. The negative margins stretch it over the popup's own padding,
        which also takes the divider from edge to edge.
        Its text has to match the start of the link's `aria-label`, or voice control can't find it by what it shows.
        That label already says the link opens a new tab, so the icon is hidden from screen readers.
      -->
      <RuleReferenceLink
        :reference-number="referenceNumber"
        :page="page"
        class="-mx-3 mt-2 -mb-2 flex min-h-11 items-center justify-between gap-4 border-t border-white/20 px-3"
      >
        Rule reference {{ referenceNumber }}
        <Icon icon="mdi:open-in-new" class="size-4 shrink-0" aria-hidden="true" />
      </RuleReferenceLink>
    </template>
  </Tooltip>
</template>
