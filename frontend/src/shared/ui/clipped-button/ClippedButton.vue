<script setup lang="ts">
import { guardWhenUnavailable, unavailableAttributes } from '@/shared/lib/utils'
import { UnavailableTooltip } from '@/shared/ui/unavailable-tooltip'

defineOptions({ inheritAttrs: false })

// NOTE: aria labels are not reactive, use multiple buttons with v-if if changing aria labels or types
// is desired. `v-show` doesn't work on this component, because it has no single root element.
interface Props {
  unavailable?: boolean
  // Why the player can't use the button yet. Shown in a tooltip while it's unavailable
  unavailableReason?: string
  type?: 'button' | 'submit' | 'reset'
  ariaLabel?: string
}

const props = withDefaults(defineProps<Props>(), {
  unavailable: false,
  unavailableReason: undefined,
  type: 'button',
  ariaLabel: undefined,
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
      :type="props.type"
      :aria-label="props.ariaLabel"
      :class="[
        'px-6 py-4 text-lg font-medium text-center transition-all duration-200',
        'focus:outline-hidden focus-visible:bg-white/20 focus-visible:border-b-white',
        'border-b-[1px]',
        props.unavailable
          ? 'cursor-not-allowed text-white/40 bg-white/5 border-b-transparent'
          : 'text-white bg-white/10 hover:bg-white/20 border-b-transparent hover:border-b-white',
      ]"
      @click="handleClick"
    >
      <slot />
    </button>
  </UnavailableTooltip>
</template>

<style scoped>
button {
  clip-path: polygon(12px 0, calc(100% - 12px) 0, 100% 8px, 100% calc(100% - 8px), calc(100% - 12px) 100%, 12px 100%, 0 calc(100% - 8px), 0 8px);
}
</style>
