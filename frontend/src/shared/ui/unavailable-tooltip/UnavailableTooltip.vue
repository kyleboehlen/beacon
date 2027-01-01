<script setup lang="ts">
/*
 * Says why the control in its slot can't be used yet, in a Tooltip. A tap or click keeps the reason up, so touch users
 * can read it.
 *
 * The slot takes exactly one focusable element. Without a reason, that element gets no popup and no description from it.
 */
import { computed } from 'vue'
import { Tooltip } from '@/shared/ui/tooltip'

interface Props {
  // Why the player can't use the control. Empty or left out when there's nothing to say
  reason?: string
}

const props = withDefaults(defineProps<Props>(), {
  reason: undefined,
})

// Keeps the last reason, so a popup that is still fading out when the reason clears doesn't turn into an empty box
const shownReason = computed<string | undefined>((previous) => props.reason || previous)
</script>

<template>
  <Tooltip :active="Boolean(props.reason)" stays-open-on-click>
    <slot />
    <template #content>{{ shownReason }}</template>
  </Tooltip>
</template>
