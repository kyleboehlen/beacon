<script setup lang="ts">
import { InfoPanel } from '@/features/info-panel'
import { StarryBackground } from '@/shared/ui/starry-background'
import { Icon } from '@iconify/vue'
import { onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const showInfo = ref(false)

const handleKeyPress = (event: KeyboardEvent) => {
  // A modifier on its own doesn't count as "any key". Neither does Tab, or the keyboard could never
  // reach the info button.
  if (
    event.key === 'Tab' ||
    event.key === 'Shift' ||
    event.key === 'Control' ||
    event.key === 'Alt' ||
    event.key === 'Meta'
  ) {
    return
  }

  // Don't navigate if info panel is open and user presses Escape
  if (showInfo.value && event.key === 'Escape') {
    showInfo.value = false
    return
  }

  // Don't navigate if info panel interaction
  if (showInfo.value) {
    return
  }

  // Navigate to the dashboard view (DashboardPage)
  router.push({ name: 'dashboard' })
}

const handleClick = () => {
  if (showInfo.value) return
  router.push({ name: 'dashboard' })
}

onMounted(() => {
  window.addEventListener('keydown', handleKeyPress)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyPress)
})
</script>

<template>
  <div class="relative w-full h-screen">
    <StarryBackground class="w-full h-screen absolute" />
    <div class="relative w-full h-full flex flex-col justify-start items-center pt-[20vh]">
      <Icon
        icon="streamline-ultimate:space-rocket-earth-bold"
        class="text-white w-[10%] h-auto"
        aria-hidden="true"
      />
      <h1 class="text-white/90 font-[BrunoAce] text-9xl">B.E.A.C.O.N.</h1>
      <button
        @click="handleClick"
        class="text-white/80 mt-4 text-xl hover:text-white transition-colors focus:outline-hidden focus:ring-2 focus:ring-white/50 px-6 py-3 rounded hover:cursor-pointer"
      >
        Press any key or click to continue...
      </button>

      <InfoPanel v-model="showInfo" />
    </div>
  </div>
</template>

<style scoped></style>
