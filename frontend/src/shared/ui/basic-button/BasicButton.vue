<script setup lang="ts">
/*
 * The everyday button inside a panel: a plain rounded box.
 *
 * Its text is its accessible name. Attributes such as `id`, `class` and `aria-label` land on the `<button>`.
 */
import { guardWhenUnavailable, unavailableAttributes } from '@/shared/lib/utils'
import { UnavailableTooltip } from '@/shared/ui/unavailable-tooltip'

defineOptions({ inheritAttrs: false })

interface Props {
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
      :class="[
        'px-4 py-2 text-base rounded-md border transition-colors',
        props.unavailable
          ? 'cursor-not-allowed border-white/10 bg-white/5 text-white/40'
          : 'border-white/20 bg-white/10 text-white hover:bg-white/15',
      ]"
      @click="handleClick"
    >
      <slot />
    </button>
  </UnavailableTooltip>
</template>
