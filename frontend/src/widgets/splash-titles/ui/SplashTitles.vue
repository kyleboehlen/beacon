<script setup lang="ts">
import { InfoTooltip } from '@/shared/ui/info-tooltip'
import { RuleReferenceLink } from '@/shared/ui/rule-reference-link'
import { StarryBackground } from '@/shared/ui/starry-background'
import { Icon } from '@iconify/vue'
import { onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()

const handleKeyPress = (event: KeyboardEvent) => {
  // A held key repeats. Escape closes the info tooltip on the first press, and its repeats must not
  // open the dashboard.
  if (event.repeat) return

  // Shortcuts belong to the browser, such as copy, reload and zoom
  if (event.ctrlKey || event.metaKey || event.altKey) return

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

  // Navigate to the dashboard view (DashboardPage)
  router.push({ name: 'dashboard' })
}

const handleClick = () => {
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

      <!--
        Keys pressed on the info button or its link must not count as "any key", so they stop here,
        before the listener on `window`. The tooltip still gets Escape, because it catches the key
        earlier.
        The `tabindex` lets a click on the popup's text move focus here. Otherwise focus would go to
        the page, and the next key, such as the "c" of Cmd+C, would open the dashboard. Tab never
        stops here, so it needs no focus ring.
      -->
      <div class="mt-5 focus:outline-hidden" tabindex="-1" @keydown.stop>
        <InfoTooltip label="About B.E.A.C.O.N." interactive preferred-placement="bottom">
          <div class="space-y-3">
            <p>
              <strong class="text-white/90">B.E.A.C.O.N.</strong> is a digital companion app for
              <em>Space Empires: All Good Things</em>. It can be used for simply tracking
              bookkeeping with the physical game, or virtually playing the entire game. It isn't
              meant to be a complete replacement for all of the physical game pieces, and is still
              meant to be played with friends in person.
            </p>
            <p class="text-white/60 italic">Coming soon: Interactive Rules Tutorial</p>
          </div>
          <!--
            Laid out like the link in `Ruletip`, which explains the margins. It has its own label,
            because the built-in one calls the whole rulebook a "Rule reference".
          -->
          <RuleReferenceLink
            reference-number="Master Rulebook"
            aria-label="Master Rulebook - opens PDF in new tab"
            class="-mx-3 mt-2 -mb-2 flex min-h-11 items-center justify-between gap-4 border-t border-white/20 px-3"
          >
            Master Rulebook
            <Icon icon="mdi:open-in-new" class="size-4 shrink-0" aria-hidden="true" />
          </RuleReferenceLink>
        </InfoTooltip>
      </div>
    </div>
  </div>
</template>

<style scoped></style>
