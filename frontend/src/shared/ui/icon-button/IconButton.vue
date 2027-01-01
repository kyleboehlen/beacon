<script setup lang="ts">
/*
 * A button that is only an icon.
 *
 * It's 48px wide and as tall as what it sits in, and turns white while `aria-pressed` is true. Attributes such as `id`,
 * `class` and `aria-pressed` land on the `<button>`. The slot is for extras on top of the icon, such as a badge.
 */
import { Icon } from '@iconify/vue'
import { guardWhenUnavailable, unavailableAttributes } from '@/shared/lib/utils'
import { UnavailableTooltip } from '@/shared/ui/unavailable-tooltip'

defineOptions({ inheritAttrs: false })

interface Props {
  // An Iconify name, such as `mdi:close`
  icon: string
  // Read out as the button's name, because the icon says nothing to a screen reader
  label: string
  unavailable?: boolean
  // Why the player can't use the button yet. Shown in a tooltip while it's unavailable
  unavailableReason?: string
}

const props = withDefaults(defineProps<Props>(), {
  unavailable: false,
  unavailableReason: undefined,
})

const emit = defineEmits<{
  click: [event: MouseEvent]
}>()

const handleClick = guardWhenUnavailable(
  () => props.unavailable,
  (event) => emit('click', event),
)
</script>

<template>
  <UnavailableTooltip :reason="props.unavailable ? props.unavailableReason : undefined">
    <button
      v-bind="{ ...$attrs, ...unavailableAttributes(props.unavailable) }"
      type="button"
      :aria-label="props.label"
      :class="[
        'relative flex h-full w-12 shrink-0 items-center justify-center transition-colors',
        'focus:outline-hidden focus-visible:[filter:drop-shadow(0_0_8px_white)]',
        props.unavailable
          ? 'cursor-not-allowed text-red-950 opacity-50 focus-visible:opacity-100'
          : 'text-gray-400 hover:text-white aria-pressed:text-white',
      ]"
      @click="handleClick"
    >
      <Icon :icon="props.icon" class="h-full w-full" aria-hidden="true" />
      <slot />
    </button>
  </UnavailableTooltip>
</template>
