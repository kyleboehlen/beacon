<script setup lang="ts">
import { ref, watch, onUnmounted } from 'vue'
import { createFocusTrap } from 'focus-trap'
import type { FocusTrap } from 'focus-trap'

const isOpen = ref(false)
const drawerRef = ref<HTMLElement | null>(null)
const triggerElement = ref<HTMLElement | null>(null)
let focusTrap: FocusTrap | null = null

const props = withDefaults(
  defineProps<{
    // Optional ID for the drawer header for accessibility
    headerId?: string
  }>(),
  {
    headerId: 'drawer-header',
  },
)

const emit = defineEmits<{
  opened: []
  closed: []
}>()

const open = () => {
  // While open, focus is inside the drawer, so capturing it again would lose the real trigger.
  if (isOpen.value) return
  triggerElement.value = document.activeElement as HTMLElement
  isOpen.value = true
  // Prevent background scrolling when drawer is open
  document.body.style.overflow = 'hidden'
  emit('opened')
}

const releaseFocusTrap = () => {
  focusTrap?.deactivate()
  focusTrap = null
}

const close = () => {
  if (!isOpen.value) return
  isOpen.value = false
  // Restore background scrolling when drawer is closed
  document.body.style.overflow = ''
  // Released before focus moves, or the trap would pull focus back into the closing drawer.
  releaseFocusTrap()
  triggerElement.value?.focus()
  emit('closed')
}

// Escape is handled here, on the dialog, rather than by focus-trap, so close() alone tears the drawer down. To close
// first on Escape, something inside the drawer has to stop the key on `document` in the capture phase, before it
// reaches the dialog (the "Nested Escape" rule in `.agents/commands/accessibility.md`).
const handleKeydown = (event: KeyboardEvent) => {
  if (event.key !== 'Escape') return
  event.stopPropagation()
  close()
}

// Runs after the drawer renders (`flush: 'post'`), so `drawerRef` exists when the focus trap is created.
// close() releases the trap.
watch(
  isOpen,
  (openNow) => {
    if (openNow && drawerRef.value) {
      focusTrap = createFocusTrap(drawerRef.value, {
        initialFocus: drawerRef.value,
        // A drawer with nothing focusable inside still has the dialog itself to hold focus.
        fallbackFocus: drawerRef.value,
        escapeDeactivates: false,
        // The backdrop is outside the trap; its click has to reach it so it can close the drawer.
        allowOutsideClick: true,
        // close() returns focus to whatever opened the drawer.
        returnFocusOnDeactivate: false,
      })
      focusTrap.activate()
    }
  },
  { flush: 'post' },
)

onUnmounted(() => {
  // Clean up any lingering focus trap, and give focus back if the drawer goes away while open
  releaseFocusTrap()
  if (isOpen.value) triggerElement.value?.focus()
  // Restore background scrolling
  document.body.style.overflow = ''
})

defineExpose({ open, close })
</script>

<template>
  <Teleport to="body">
    <Transition name="drawer">
      <div v-if="isOpen" class="fixed inset-0 z-50 flex justify-end">
        <div
          data-testid="side-drawer-backdrop"
          class="absolute inset-0 bg-gray-900/50 dark:bg-black/60"
          @click="close"
        />

        <div
          ref="drawerRef"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="props.headerId"
          tabindex="-1"
          @keydown="handleKeydown"
          class="relative w-1/3 h-full bg-white dark:bg-neutral-800 border-l border-gray-100 dark:border-neutral-700 shadow-md flex flex-col"
        >
          <div
            class="flex justify-between items-center py-3 px-4 border-b border-gray-100 dark:border-neutral-700"
          >
            <slot name="header">
              <h3 :id="props.headerId" class="font-bold text-gray-800 dark:text-white">Title</h3>
            </slot>
          </div>

          <div class="flex-1 overflow-y-auto p-4">
            <slot />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
/* noinspection CssUnusedSymbol */
.drawer-enter-active,
.drawer-leave-active {
  transition: opacity 300ms ease;
}

/* noinspection CssUnusedSymbol */
.drawer-enter-active .relative,
.drawer-leave-active .relative {
  transition: transform 300ms ease;
}

/* noinspection CssUnusedSymbol */
.drawer-enter-from,
.drawer-leave-to {
  opacity: 0;
}

/* noinspection CssUnusedSymbol */
.drawer-enter-from .relative {
  transform: translateX(100%);
}

/* noinspection CssUnusedSymbol */
.drawer-leave-to .relative {
  transform: translateX(100%);
}

/* noinspection CssUnusedSymbol */
.drawer-enter-to,
.drawer-leave-from {
  opacity: 1;
}

/* noinspection CssUnusedSymbol */
.drawer-enter-to .relative,
.drawer-leave-from .relative {
  transform: translateX(0);
}

@media (prefers-reduced-motion: reduce) {
  /* noinspection CssUnusedSymbol */
  .drawer-enter-active,
  .drawer-leave-active,
  .drawer-enter-active .relative,
  .drawer-leave-active .relative {
    transition: none;
  }
}
</style>
