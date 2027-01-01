<script setup lang="ts">
import { computed, ref, nextTick } from 'vue'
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

// The one tab that Tab lands on. With no tab open it's the first, so Tab still reaches the tab bar
const tabStopKey = computed(() =>
  props.tabs.some(tab => tab.key === props.modelValue) ? props.modelValue : props.tabs[0]?.key,
)

const isTabUnavailable = (tab: Tab): boolean => {
  if (tab.unavailable === undefined) return false
  return typeof tab.unavailable === 'function' ? tab.unavailable() : tab.unavailable
}

const selectTab = (key: string) => {
  const tab = props.tabs.find(t => t.key === key)
  if (tab && isTabUnavailable(tab)) return
  emit('update:modelValue', key)
}

const handleKeyDown = (event: KeyboardEvent, currentIndex: number) => {
  let newIndex = currentIndex

  switch (event.key) {
    case 'ArrowRight':
      event.preventDefault()
      newIndex = (currentIndex + 1) % props.tabs.length
      // Skip unavailable tabs
      while (isTabUnavailable(props.tabs[newIndex]) && newIndex !== currentIndex) {
        newIndex = (newIndex + 1) % props.tabs.length
      }
      break
    case 'ArrowLeft':
      event.preventDefault()
      newIndex = (currentIndex - 1 + props.tabs.length) % props.tabs.length
      // Skip unavailable tabs
      while (isTabUnavailable(props.tabs[newIndex]) && newIndex !== currentIndex) {
        newIndex = (newIndex - 1 + props.tabs.length) % props.tabs.length
      }
      break
    case 'Home':
      event.preventDefault()
      newIndex = 0
      // Skip unavailable tabs
      while (isTabUnavailable(props.tabs[newIndex]) && newIndex < props.tabs.length - 1) {
        newIndex++
      }
      break
    case 'End':
      event.preventDefault()
      newIndex = props.tabs.length - 1
      // Skip unavailable tabs
      while (isTabUnavailable(props.tabs[newIndex]) && newIndex > 0) {
        newIndex--
      }
      break
    default:
      return
  }

  const newTabKey = props.tabs[newIndex].key
  selectTab(newTabKey)
  // Focus the new tab after selection
  nextTick(() => {
    tabRefs.value[newTabKey]?.focus()
  })
}
</script>

<template>
  <nav
    class="relative z-0 flex border-b border-white/20 w-full"
    role="tablist"
    aria-orientation="horizontal"
  >
    <button
      v-for="(tab, index) in props.tabs"
      :key="tab.key"
      :ref="(el) => { if (el) tabRefs[tab.key] = el as HTMLButtonElement }"
      :id="`tab-${tab.key}`"
      type="button"
      :disabled="isTabUnavailable(tab)"
      :tabindex="tab.key === tabStopKey ? 0 : -1"
      :class="[
        'relative flex-1 py-4 px-6 text-lg font-medium text-center transition-all duration-200',
        'focus:z-10 focus:outline-hidden focus-visible:text-white focus-visible:underline',
        isTabUnavailable(tab)
          ? 'cursor-not-allowed text-red-400/60 opacity-60'
          : modelValue === tab.key
            ? 'bg-white/10 text-white border-b-2 border-b-white'
            : 'bg-transparent text-gray-400 hover:text-gray-200 hover:bg-white/5 border-b-2 border-b-transparent',
        tab.styles || '',
        !isTabUnavailable(tab) && modelValue === tab.key
          ? tab.activeStyles || ''
          : !isTabUnavailable(tab)
            ? tab.inactiveStyles || ''
            : '',
      ]"
      :aria-selected="modelValue === tab.key"
      :aria-controls="`tab-panel-${tab.key}`"
      :aria-disabled="isTabUnavailable(tab)"
      role="tab"
      @click="selectTab(tab.key)"
      @keydown="handleKeyDown($event, index)"
      :style="{
        clipPath: 'polygon(18px 0, calc(100% - 18px) 0, 100% 12px, 100% 100%, 0 100%, 0 12px)'
      }"
    >
      <slot :name="`tab-${tab.key}`" :tab="tab">
        {{ tab.label }}
      </slot>
    </button>
  </nav>
</template>

<style scoped></style>
