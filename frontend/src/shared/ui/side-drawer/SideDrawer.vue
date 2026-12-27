<script setup lang="ts">
import { ref, watch, onUnmounted } from 'vue'
import { createFocusTrap } from 'focus-trap'
import type { FocusTrap } from 'focus-trap'
import { Icon } from '@iconify/vue'

const isOpen = ref(false)
const drawerRef = ref<HTMLElement | null>(null)
const triggerElement = ref<HTMLElement | null>(null)
let focusTrap: FocusTrap | null = null

const props = withDefaults(
  defineProps<{
    // ID of the header element that labels the dialog
    headerId?: string
    // ID of the dialog, for the opener's aria-controls
    drawerId?: string
    // Accessible name of the close button
    closeLabel?: string
  }>(),
  {
    headerId: 'drawer-header',
    drawerId: 'side-drawer',
    closeLabel: 'Close',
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

// Undoes what opening did: background scrolling, the focus trap, and where focus was.
const restorePage = () => {
  document.body.style.overflow = ''
  // Released before focus moves, or the trap would pull focus back into the closing drawer.
  focusTrap?.deactivate()
  focusTrap = null
  triggerElement.value?.focus()
}

const close = () => {
  if (!isOpen.value) return
  isOpen.value = false
  restorePage()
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
  (isNowOpen) => {
    if (isNowOpen && drawerRef.value) {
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
  if (isOpen.value) restorePage()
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
          :id="props.drawerId"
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
              <h2 :id="props.headerId" class="font-bold text-gray-800 dark:text-white">Title</h2>
            </slot>
            <!-- Touch and screen reader users can't press Escape, and aria-modal hides the backdrop from screen readers. -->
            <button
              type="button"
              :aria-label="props.closeLabel"
              class="min-w-11 min-h-11 flex items-center justify-center rounded-sm text-gray-600 hover:text-gray-900 dark:text-neutral-300 dark:hover:text-white focus:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400"
              @click="close"
            >
              <Icon icon="mdi:close" class="size-6" aria-hidden="true" />
            </button>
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
