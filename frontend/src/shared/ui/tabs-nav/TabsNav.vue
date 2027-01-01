<script setup lang="ts">
import { computed, ref, nextTick } from 'vue'
import { guardWhenUnavailable, unavailableAttributes } from '@/shared/lib/utils'
import { UnavailableTooltip } from '@/shared/ui/unavailable-tooltip'
import type { Tab } from './types'

const props = defineProps<{
  tabs: Tab[]
  modelValue: string
}>()

// Validate all tab keys are unique in development mode
if (import.meta.env.DEV) {
  const keys = props.tabs.map(tab => tab.key)
  const uniqueKeys = new Set(keys)
  if (keys.length !== uniqueKeys.size) {
    console.error('[TabsNav] Duplicate tab keys detected. All tab keys must be unique:', keys)
  }
}

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const tabRefs = ref<Record<string, HTMLButtonElement>>({})

// The tab that has focus, or null while focus is outside the tab bar
const focusedKey = ref<string | null>(null)

// The one tab that Tab lands on: the focused one, or else the open one. With neither it's the first, so Tab still
// reaches the tab bar
const tabStopKey = computed(() => {
  const key = focusedKey.value ?? props.modelValue
  return props.tabs.some(tab => tab.key === key) ? key : props.tabs[0]?.key
})

const isTabUnavailable = (tab: Tab): boolean => {
  if (tab.unavailable === undefined) return false
  return typeof tab.unavailable === 'function' ? tab.unavailable() : tab.unavailable
}

// Why the player can't open the tab. An available tab has no reason
const reasonFor = (tab: Tab): string | undefined => {
  if (!isTabUnavailable(tab)) return undefined
  return typeof tab.unavailableReason === 'function' ? tab.unavailableReason() : tab.unavailableReason
}

const handleClick = (event: MouseEvent, tab: Tab) => {
  guardWhenUnavailable(
    () => isTabUnavailable(tab),
    () => emit('update:modelValue', tab.key),
  )(event)
}

const handleKeyDown = (event: KeyboardEvent, currentIndex: number) => {
  let newIndex = currentIndex

  switch (event.key) {
    case 'ArrowRight':
      event.preventDefault()
      newIndex = (currentIndex + 1) % props.tabs.length
      break
    case 'ArrowLeft':
      event.preventDefault()
      newIndex = (currentIndex - 1 + props.tabs.length) % props.tabs.length
      break
    case 'Home':
      event.preventDefault()
      newIndex = 0
      break
    case 'End':
      event.preventDefault()
      newIndex = props.tabs.length - 1
      break
    default:
      return
  }

  const newTab = props.tabs[newIndex]
  // Landing on a tab opens it. An unavailable one only takes focus
  if (!isTabUnavailable(newTab)) emit('update:modelValue', newTab.key)
  // Focus the new tab once the open one has changed
  nextTick(() => {
    tabRefs.value[newTab.key]?.focus()
  })
}
</script>

<template>
  <nav
    class="relative z-0 flex border-b border-white/20 w-full"
    role="tablist"
    aria-orientation="horizontal"
  >
    <UnavailableTooltip
      v-for="(tab, index) in props.tabs"
      :key="tab.key"
      :reason="reasonFor(tab)"
    >
      <button
        :ref="(el) => { if (el) tabRefs[tab.key] = el as HTMLButtonElement }"
        :id="`tab-${tab.key}`"
        type="button"
        v-bind="unavailableAttributes(isTabUnavailable(tab))"
        :tabindex="tab.key === tabStopKey ? 0 : -1"
        :class="[
          'relative flex-1 py-4 px-6 text-lg font-medium text-center transition-all duration-200',
          'focus:z-10 focus:outline-hidden',
          isTabUnavailable(tab)
            ? [
                'cursor-not-allowed text-red-400/60 opacity-60 focus-visible:text-red-950 focus-visible:opacity-100',
                'focus-visible:[filter:drop-shadow(0_0_4px_rgb(255_255_255/0.75))_drop-shadow(0_0_10px_rgb(255_255_255/0.75))_drop-shadow(0_0_16px_rgb(255_255_255/0.75))]',
              ]
            : [
                'focus-visible:text-white focus-visible:underline',
                modelValue === tab.key
                  ? 'bg-white/10 text-white border-b-2 border-b-white'
                  : 'bg-transparent text-gray-400 hover:text-gray-200 hover:bg-white/5 border-b-2 border-b-transparent',
              ],
          tab.styles || '',
          !isTabUnavailable(tab) && modelValue === tab.key
            ? tab.activeStyles || ''
            : !isTabUnavailable(tab)
              ? tab.inactiveStyles || ''
              : '',
        ]"
        :aria-selected="modelValue === tab.key"
        :aria-controls="`tab-panel-${tab.key}`"
        role="tab"
        @click="handleClick($event, tab)"
        @focus="focusedKey = tab.key"
        @blur="focusedKey = null"
        @keydown="handleKeyDown($event, index)"
        :style="{
          clipPath: 'polygon(18px 0, calc(100% - 18px) 0, 100% 12px, 100% 100%, 0 100%, 0 12px)'
        }"
      >
        <slot :name="`tab-${tab.key}`" :tab="tab">
          {{ tab.label }}
        </slot>
      </button>
    </UnavailableTooltip>
  </nav>
</template>

<style scoped></style>
