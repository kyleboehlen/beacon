<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { computed, type PropType, ref, onMounted, onUnmounted, useId, nextTick } from 'vue'
import {
  getPlayerColorBorder,
  getPlayerColorText,
  getAccessibilityColor,
  PLAYER_COLORS,
  type PlayerColor,
} from '@/shared/lib/constants'

const props = defineProps({
  initialColor: {
    type: String as PropType<PlayerColor>,
    default: 'white' as PlayerColor,
    validator: (value: string) => PLAYER_COLORS.includes(value as PlayerColor),
  },
  allowColorChange: {
    type: Boolean,
    default: true,
  },
})

const color = ref(props.initialColor)
const isOpen = ref(false)
const containerRef = ref<HTMLElement | null>(null)
const triggerRef = ref<HTMLButtonElement | null>(null)
const swatchGroupRef = ref<HTMLElement | null>(null)
const swatchGroupId = useId()

const borderColor = computed(() => getPlayerColorBorder(color.value))
const avatarColor = computed(() => getPlayerColorText(color.value))
const avatarClasses = computed(() => [
  'block w-full h-full rounded-full border-4 bg-transparent p-2',
  borderColor.value,
])

const focusRingClasses =
  'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black/50'
const swatchClasses = [
  'w-11 h-11 rounded-full transition-all hover:scale-110',
  'motion-reduce:transition-none motion-reduce:hover:scale-100',
  focusRingClasses,
]
const swatchColors = PLAYER_COLORS.filter((colorOption) => colorOption !== 'white')

const focusInitialSwatch = () => {
  const swatches = swatchGroupRef.value?.querySelectorAll<HTMLButtonElement>('button') ?? []
  const selectedSwatch = Array.from(swatches).find(
    (swatch) => swatch.getAttribute('aria-pressed') === 'true',
  )
  ;(selectedSwatch ?? swatches[0])?.focus()
}

const closeAndFocusTrigger = () => {
  isOpen.value = false
  triggerRef.value?.focus()
}

const changeColor = (newColor: PlayerColor) => {
  color.value = newColor
  closeAndFocusTrigger()
}

const toggle = async () => {
  isOpen.value = !isOpen.value
  if (isOpen.value) {
    // The group is hidden with v-show until the next render, so it cannot take focus yet
    await nextTick()
    focusInitialSwatch()
  }
}

const handleEscape = () => {
  if (isOpen.value) closeAndFocusTrigger()
}

const handleFocusOut = (event: FocusEvent) => {
  const nextFocused = event.relatedTarget as Node | null
  // A null target means a click that Safari did not turn into focus; click-outside covers real mouse exits
  if (!nextFocused || containerRef.value?.contains(nextFocused)) return
  isOpen.value = false
}

const handleClickOutside = (event: MouseEvent) => {
  if (containerRef.value && !containerRef.value.contains(event.target as Node)) {
    isOpen.value = false
  }
}

onMounted(() => document.addEventListener('mousedown', handleClickOutside))
onUnmounted(() => document.removeEventListener('mousedown', handleClickOutside))
</script>

<template>
  <div
    ref="containerRef"
    class="relative inline-block"
    @keydown.escape="handleEscape"
    @focusout="handleFocusOut"
  >
    <template v-if="props.allowColorChange">
      <button
        ref="triggerRef"
        type="button"
        data-testid="color-toggle"
        :aria-expanded="isOpen"
        :aria-controls="swatchGroupId"
        :aria-label="`Player color: ${getAccessibilityColor(color)}. Change color`"
        :class="[avatarClasses, focusRingClasses, 'hover:cursor-pointer']"
        @click="toggle"
      >
        <span class="flex items-center justify-center w-full h-full bg-transparent">
          <Icon icon="si:rocket-duotone" class="w-full h-full" :class="avatarColor" aria-hidden="true" />
        </span>
      </button>

      <div
        v-show="isOpen"
        :id="swatchGroupId"
        ref="swatchGroupRef"
        role="group"
        aria-label="Choose player color"
        class="absolute z-50 -top-4 left-full ml-2 p-4 flex gap-3 bg-white border border-gray-100 rounded-xl shadow-md dark:bg-neutral-800 dark:border-neutral-700"
      >
        <button
          v-for="colorOption in swatchColors"
          :key="colorOption"
          type="button"
          :class="[swatchClasses, `bg-${colorOption}`]"
          :aria-label="`Select ${getAccessibilityColor(colorOption)} color`"
          :aria-pressed="colorOption === color"
          @click="changeColor(colorOption)"
        >
          <template v-if="colorOption === color">
            <span
              data-testid="selected-marker"
              class="flex items-center justify-center m-auto size-6 rounded-full bg-black/70 text-white"
              aria-hidden="true"
            >
              <Icon icon="mdi:check" class="size-4" />
            </span>
            <span class="sr-only">(current)</span>
          </template>
        </button>
      </div>
    </template>

    <div
      v-else
      role="img"
      :aria-label="`Player color: ${getAccessibilityColor(color)}`"
      :class="avatarClasses"
    >
      <div class="flex items-center justify-center w-full h-full bg-transparent">
        <Icon icon="si:rocket-duotone" class="w-full h-full" :class="avatarColor" aria-hidden="true" />
      </div>
    </div>
  </div>
</template>
