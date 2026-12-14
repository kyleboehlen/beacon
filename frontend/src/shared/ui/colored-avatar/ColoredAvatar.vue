<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { computed, type PropType, ref, onMounted, onUnmounted, useId } from 'vue'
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
const swatchGroupId = useId()

const borderColor = computed(() => getPlayerColorBorder(color.value))
const avatarColor = computed(() => getPlayerColorText(color.value))
const avatarClasses = computed(() => [
  'block w-full h-full rounded-full border-4 bg-transparent p-2',
  borderColor.value,
])

const buttonBaseClasses =
  'w-10 h-10 rounded-full transition-all hover:scale-110'

const changeColor = (newColor: PlayerColor) => {
  color.value = newColor
  isOpen.value = false
}

const toggle = () => {
  isOpen.value = !isOpen.value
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
  <div ref="containerRef" class="relative inline-block">
    <template v-if="props.allowColorChange">
      <button
        type="button"
        data-testid="color-toggle"
        :aria-expanded="isOpen"
        :aria-controls="swatchGroupId"
        :aria-label="`Player color: ${getAccessibilityColor(color)}. Change color`"
        :class="[avatarClasses, 'hover:cursor-pointer']"
        @click="toggle"
      >
        <span class="flex items-center justify-center w-full h-full bg-transparent">
          <Icon icon="si:rocket-duotone" class="w-full h-full" :class="avatarColor" aria-hidden="true" />
        </span>
      </button>

      <div
        v-show="isOpen"
        :id="swatchGroupId"
        role="group"
        aria-label="Choose player color"
        class="absolute z-50 -top-4 left-full ml-2 p-4 flex gap-3 bg-white border border-gray-100 rounded-xl shadow-md dark:bg-neutral-800 dark:border-neutral-700"
      >
        <button
          v-for="colorOption in PLAYER_COLORS.filter((c) => c !== 'white')"
          :key="colorOption"
          type="button"
          :class="[buttonBaseClasses, `bg-${colorOption}`]"
          :aria-label="`Select ${getAccessibilityColor(colorOption)} color`"
          :aria-pressed="colorOption === color"
          @click="changeColor(colorOption)"
        >
          <span v-if="colorOption === color" class="sr-only">(current)</span>
        </button>
      </div>
    </template>

    <div v-else :class="avatarClasses">
      <div class="flex items-center justify-center w-full h-full bg-transparent">
        <Icon icon="si:rocket-duotone" class="w-full h-full" :class="avatarColor" aria-hidden="true" />
      </div>
    </div>
  </div>
</template>
