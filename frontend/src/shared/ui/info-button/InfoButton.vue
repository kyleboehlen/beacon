<script setup lang="ts">
/*
 * The small "i" button that opens an explanation of whatever it sits beside. It only draws the button and says whether
 * the explanation is showing. Whatever wraps it, such as `InfoTooltip`, opens and closes the explanation.
 *
 * It declares no `click` event on purpose. Listeners from the parent then land straight on the button, together with the
 * `aria-describedby` that `Tooltip` adds. A declared event would hold back the click until this component emitted it.
 *
 * The click stops at the button, because it can sit inside something clickable, such as a rule row, and asking about a
 * rule must not switch it on. `type="button"` is there because a button in a form submits it by default.
 *
 * The icon is 20px, so it fits in a line of `text-sm` or larger without making it noticeably taller. The invisible
 * `after` box reaches 12px past it on every side, which makes the area that can be tapped 44px. It covers whatever is
 * that close, so leave room between this and other controls.
 *
 * Keep comments out of the top level of the template. In development Vue renders them, so the button would no longer be
 * the component's only root, and `Tooltip` couldn't find it.
 */
import { Icon } from '@iconify/vue'

defineProps<{
  // Read out as the button's name, so say what it explains: "About terraforming", not "Info"
  label: string
  // Whether the explanation is showing
  expanded: boolean
}>()
</script>

<template>
  <button
    type="button"
    :aria-label="label"
    :aria-expanded="expanded"
    class="relative inline-flex shrink-0 cursor-pointer rounded-full align-middle text-white/70 transition-colors after:absolute after:-inset-3 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none"
    @click.stop
  >
    <Icon icon="mdi:information-outline" class="size-5" aria-hidden="true" />
  </button>
</template>
