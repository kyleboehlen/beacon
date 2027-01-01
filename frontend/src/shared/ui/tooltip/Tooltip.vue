<script setup lang="ts">
/*
 * Shows a popup next to whatever element is put in the default slot (the "trigger"):
 *
 *   <Tooltip>
 *     <button aria-disabled="true">Intel</button>
 *     <template #content>Not available yet</template>
 *   </Tooltip>
 *
 * Rule of thumb: don't wrap anything that has its own click action, such as a "Buy" button. There's no hover on a
 * touch screen, so tapping it for the explanation would also buy. Put an `InfoTooltip` beside it instead, or an
 * `InfoRuletip` to explain a rule. Wrapping it through `UnavailableTooltip`, with a reason only while it's unavailable,
 * is fine: an available control then gets no popup.
 *
 * An unavailable control is fine to wrap, because clicking it does nothing. It has to stay focusable, or keyboard users
 * would never see the popup: follow the rule for unavailable controls in `.agents/commands/accessibility.md`.
 *
 * A tap only opens the popup for a moment. Add `stays-open-on-click` when touch users have to be able to read it: a
 * click or tap then keeps it open until a second one, a press elsewhere, Escape or focus moving on to another control.
 *
 * Add `interactive` when the popup holds a link or anything else that takes focus. It is then rendered right after the
 * trigger, so Tab goes from the trigger into the popup and on to the next control. Anything that fades the elements
 * around it then fades the popup too, which CSS can't undo. So in a faded row, fade the row's other contents, not the
 * whole row.
 *
 * Set `active` to `false` while there's nothing to say. An inactive Tooltip says nothing: it adds no description, opens
 * no popup, and closes one that's open.
 *
 * The trigger needs hover and focus listeners, a ref to position against, and an `aria-describedby` so screen readers
 * read the popup. A wrapper element can't carry these: focus lands on the trigger, so a description on a wrapper
 * generally isn't read, and an extra element can break flex layouts and tab lists. A template can't add them to
 * slotted content either, so `TooltipTrigger` below adds them in a render function.
 *
 * A component that wraps its own element in a Tooltip always renders the Tooltip, and turns it off with `active` while
 * there's nothing to say. Switching between wrapping and not wrapping makes Vue rebuild the element, which drops
 * keyboard focus.
 *
 * The Tooltip has two top-level parts, and so does a component whose root it is. Vue drops attributes it can't place, so
 * when callers pass attributes meant for the element, that component sets `inheritAttrs: false` and binds `$attrs` on
 * the element. `v-show` doesn't work on such a component either.
 */
import {
  cloneVNode,
  Comment,
  Fragment,
  isVNode,
  onMounted,
  onUnmounted,
  ref,
  shallowRef,
  Text,
  useId,
  watch,
} from 'vue'
import type { ComponentPublicInstance, CSSProperties, FunctionalComponent, VNode } from 'vue'
import { autoUpdate, computePosition, flip, offset, shift } from '@floating-ui/dom'
import type { Placement } from '@floating-ui/dom'

const props = withDefaults(
  defineProps<{
    // The popup moves elsewhere when it doesn't fit here
    preferredPlacement?: Placement
    // Clicking or tapping the trigger keeps the popup open after the pointer and focus leave
    staysOpenOnClick?: boolean
    // The popup holds links or other controls, so the keyboard has to be able to reach them
    interactive?: boolean
    // While `false`, there's no popup and the trigger isn't described by it
    active?: boolean
  }>(),
  {
    preferredPlacement: 'top',
    staysOpenOnClick: false,
    interactive: false,
    active: true,
  },
)

defineSlots<{
  // The trigger: exactly one focusable element, hover and keyboard focus trigger the tooltip
  default(props: { isOpen: boolean }): VNode[]
  content(): VNode[]
}>()

// There needs to be a slight delay to move the cursor over to the tooltip to prevent it from
// closing immediately, this is that delay and the gap between the trigger and the tooltip
const closeDelayMilliseconds = 150
const gapPixels = 8

// Links the trigger's `aria-describedby` to the popup
const popupId = `${useId()}-tooltip`
const isOpen = ref(false)
const triggerElement = shallowRef<Element | null>(null)
const popupElement = shallowRef<HTMLElement | null>(null)
const popupPosition = ref<CSSProperties>({ left: '0px', top: '0px' })
// Only set in development, for the warning at the end of this script
const hasDroppedText = ref(false)
// Tracked separately, so the popup closes only once none of them holds it open
let isHovered = false
let isFocused = false
// Set by a click on the trigger, with `staysOpenOnClick`
let isPinned = false
let closeTimer: ReturnType<typeof setTimeout> | undefined

const cancelClose = () => clearTimeout(closeTimer)

const close = () => {
  cancelClose()
  isHovered = false
  isFocused = false
  isPinned = false
  isOpen.value = false
}

const handlePointerEnter = () => {
  if (!props.active) return
  cancelClose()
  isHovered = true
  isOpen.value = true
}

// Leaving the trigger or the popup only counts after a delay, and entering either one cancels it. That lets the
// pointer travel onto the popup without it disappearing (WCAG 1.4.13, "hoverable").
const handlePointerLeave = () => {
  cancelClose()
  closeTimer = setTimeout(() => {
    isHovered = false
    if (!isFocused && !isPinned) close()
  }, closeDelayMilliseconds)
}

// Focus on the trigger or on a link inside the popup holds it open. A mouse click moves focus too, and must not hold
// the popup open after the pointer leaves. `:focus-visible` is the browser's own test for focus that should be shown,
// such as focus from the keyboard.
const handleFocus = (event: FocusEvent) => {
  if (!props.active) return
  // Leaves a running close timer alone: it still has to record that the pointer left
  isFocused = event.target instanceof Element && event.target.matches(':focus-visible')
  if (isFocused) isOpen.value = true
}

// Closes without a delay, so tabbing between triggers doesn't leave the last popup lingering
const handleBlur = (event: FocusEvent) => {
  // Focus is moving between the trigger and the popup, so `handleFocus` runs next and decides. Something focusable
  // inside the trigger doesn't count, because we only hear focus on the trigger itself.
  const nextFocused = event.relatedTarget instanceof Node ? event.relatedTarget : null
  if (nextFocused && nextFocused === triggerElement.value) return
  if (nextFocused && popupElement.value?.contains(nextFocused)) return
  // The whole window lost focus, for example because a link opened a new tab. Hiding the link now would lose the
  // user's place, because the browser gives focus back to it when they return.
  if (document.activeElement === event.target) return
  isFocused = false
  // Moving on to another control ends a click's hold on the popup, or it would stay beside that control's popup.
  // Something around the trigger doesn't count: a press on an interactive popup's text can put focus there
  if (nextFocused && !nextFocused.contains(triggerElement.value)) isPinned = false
  if (!isHovered && !isPinned) close()
}

// Hiding a focused link would lose the user's place, so focus inside the popup goes back to the trigger. Call it before
// `close()`, because focusing the trigger opens the popup.
const returnFocusFromPopup = () => {
  if (popupElement.value?.contains(document.activeElement) && triggerElement.value instanceof HTMLElement) {
    triggerElement.value.focus()
  }
}

// By the time a click arrives, hover or focus has usually opened the popup already. So this goes by whether an earlier
// click pinned it, not by whether it's open, or the first click would close it. Enter and Space on a button click too.
const handleClick = () => {
  if (!props.active) return
  if (isPinned) {
    // A mouse press has already moved focus, but a screen reader can click the trigger while focus stays on a link
    returnFocusFromPopup()
    close()
    return
  }
  // Leaves a running close timer alone, as `handleFocus` does: on a touch screen the pointer leaves before the click
  isPinned = true
  isOpen.value = true
}

const stopPropagation = (event: Event) => event.stopPropagation()
const preventDefault = (event: Event) => event.preventDefault()

// Closes a pinned popup when anything but the trigger or the popup is pressed. Without a pin, hover and focus decide.
const handlePointerDown = (event: PointerEvent) => {
  if (!isPinned || !(event.target instanceof Node)) return
  if (triggerElement.value?.contains(event.target) || popupElement.value?.contains(event.target)) return
  close()
}

// Closes the popup without moving the pointer or focus (WCAG 1.4.13, "dismissable"). Whatever is behind the
// tooltip, such as a panel, may close on Escape too, so the key stops here and one press closes only the tooltip.
const handleKeydown = (event: KeyboardEvent) => {
  if (event.key !== 'Escape') return
  event.stopPropagation()
  returnFocusFromPopup()
  close()
}

// Listens on `document`, because a hovered trigger usually isn't where focus is, and with `capture`, to get the key
// before whatever is behind the tooltip does. It only listens while open, so a closed tooltip never takes the key.
// Presses are caught the same way, as `pointerdown`: a dialog's focus trap can stop a `click` before it gets here.
// The cleanup runs when the popup closes or we unmount.
watch(isOpen, (openNow, _previous, onCleanup) => {
  if (!openNow) return
  document.addEventListener('keydown', handleKeydown, { capture: true })
  document.addEventListener('pointerdown', handlePointerDown, { capture: true })
  onCleanup(() => {
    document.removeEventListener('keydown', handleKeydown, { capture: true })
    document.removeEventListener('pointerdown', handlePointerDown, { capture: true })
  })
})

// Turning off closes the popup completely. Only hiding it would leave it open, and it would still take Escape.
watch(
  () => props.active,
  (isActive) => {
    if (isActive) return
    returnFocusFromPopup()
    close()
  },
)

// A trigger that is removed or replaced never sends the pointerleave or blur that would close the popup
watch(triggerElement, close)
onUnmounted(cancelClose)

// Slot content is a list of vnodes (Vue's descriptions of what to render), not just the trigger. It can also hold
// comments, whitespace, and fragments, which group the output of a `v-for` or a nested slot. This drops the
// comments and text and looks inside the fragments, leaving only real elements and components.
const findElementVNodes = (nodes: unknown[]): VNode[] =>
  nodes.flatMap((node) => {
    // Drop what can't be a trigger: plain values, comments (including a false `v-if`), and text or whitespace
    if (!isVNode(node) || node.type === Comment || node.type === Text) return []
    // Anything left that isn't a fragment is a real element or component, so keep it
    if (node.type !== Fragment) return [node]
    // Look inside the fragment, however deeply they're nested. Its children aren't always a list.
    return Array.isArray(node.children) ? findElementVNodes(node.children) : []
  })

// Finds text other than whitespace, which is lost when only the trigger is rendered
const containsText = (nodes: unknown[]): boolean =>
  nodes.some((node) => {
    if (!isVNode(node)) return typeof node === 'string' && node.trim() !== ''
    if (node.type === Text) return String(node.children).trim() !== ''
    return node.type === Fragment && Array.isArray(node.children) && containsText(node.children)
  })

// Vue calls this with the trigger once it's on the page, and with null when it's removed. When the trigger is a
// component, Vue passes the component instance, whose DOM element is `$el`.
const setTriggerElement = (trigger: Element | ComponentPublicInstance | null) => {
  const element: unknown = trigger && '$el' in trigger ? trigger.$el : trigger
  triggerElement.value = element instanceof Element ? element : null
}

// Renders the slotted trigger with the tooltip's props added, and no element of its own.
const TooltipTrigger: FunctionalComponent = (_props, { slots }) => {
  const content = slots.default?.() ?? []
  const elements = findElementVNodes(content)
  if (import.meta.env.DEV) hasDroppedText.value = elements.length === 1 && containsText(content)
  // With no single trigger to attach to, render the content untouched. The dev warning below reports it.
  if (elements.length !== 1) return content

  const [trigger] = elements
  // Cloning replaces an existing `aria-describedby`, so keep the trigger's own description alongside the popup's.
  // `undefined` leaves the attribute off when there's nothing to point at
  const describedBy =
    [trigger.props?.['aria-describedby'], props.active && popupId].filter(Boolean).join(' ') || undefined
  // Vnodes shouldn't be changed once created, so props are added to a copy. This copies only the description:
  // the page still gets one element. Listeners are merged, so the trigger's own keep working.
  return cloneVNode(
    trigger,
    {
      ref: setTriggerElement,
      'aria-describedby': describedBy,
      onPointerenter: handlePointerEnter,
      onPointerleave: handlePointerLeave,
      onFocus: handleFocus,
      onBlur: handleBlur,
      // Left off otherwise, because some screen readers announce anything with a click listener as clickable
      onClick: props.staysOpenOnClick ? handleClick : undefined,
    },
    // Keeps the caller's own `ref` on the trigger as well as ours
    true,
  )
}

const updatePosition = async () => {
  if (!triggerElement.value || !popupElement.value) return
  // Closes the popup when its trigger stops being displayed, whether the trigger or anything around it was hidden.
  // Hiding is a layout change, so `autoUpdate` below runs this right away. Otherwise a pinned popup would stay open
  // until the user dismissed it, and with no trigger to sit beside, it would jump to the corner of the screen.
  // `checkVisibility` is the browser's own test for this. Older browsers and jsdom don't have it, so they skip this.
  if (triggerElement.value.checkVisibility?.() === false) {
    close()
    return
  }
  const { x, y } = await computePosition(triggerElement.value, popupElement.value, {
    placement: props.preferredPlacement,
    // Matches the popup's `fixed` class, so x and y are measured from the viewport
    strategy: 'fixed',
    // Applied in order: leave a gap, switch sides if the popup doesn't fit, then slide it back on screen
    middleware: [
      offset(gapPixels),
      // Tries the opposite side first, then the other two, such as left and right when neither above nor below fits
      flip({ fallbackAxisSideDirection: 'start' }),
      shift({ padding: gapPixels }),
    ],
  })
  popupPosition.value = { left: `${x}px`, top: `${y}px` }
}

// While the popup is open, `autoUpdate` positions it and repositions it on scroll, resize and layout changes. It
// returns a function that stops this, which runs when the popup closes, anything watched changes, or we unmount.
watch(
  [isOpen, triggerElement, popupElement, () => props.preferredPlacement],
  ([openNow, trigger, popup], _previous, onCleanup) => {
    if (!openNow || !trigger || !popup) return
    onCleanup(autoUpdate(trigger, popup, updatePosition))
  },
  // Waits for the DOM update, because a popup that is still hidden has no size to position with
  { flush: 'post' },
)

const canTakeFocus = (element: Element) =>
  element.matches('a[href], button, input, select, textarea, summary, [tabindex]') &&
  !element.matches(':disabled')

// A trigger that can't take focus hides the popup's content from keyboard users
const warnAboutUnusableTrigger = (element: Element | null) => {
  if (!element) {
    console.warn('[Tooltip] The default slot must hold exactly one element to use as the trigger.')
  } else if (!canTakeFocus(element)) {
    console.warn('[Tooltip] The trigger must be able to take keyboard focus.', element)
  }
}

const warnAboutDroppedText = (isDropped: boolean) => {
  if (isDropped) {
    console.warn('[Tooltip] Text beside the trigger is not shown. Move it outside the tooltip or into the trigger.')
  }
}

// Starts after mount, because until then every trigger looks missing
onMounted(() => {
  if (import.meta.env.DEV) {
    watch(triggerElement, warnAboutUnusableTrigger, { immediate: true, flush: 'post' })
    watch(hasDroppedText, warnAboutDroppedText, { immediate: true, flush: 'post' })
  }
})
</script>

<template>
  <TooltipTrigger>
    <slot :is-open="isOpen" />
  </TooltipTrigger>

  <!--
    Rendered in the body so no parent's `overflow` or stacking order can cut the popup off. An interactive popup stays
    here instead, right after the trigger: that keeps Tab order natural and its links inside a drawer's focus trap.
  -->
  <Teleport to="body" :disabled="interactive">
    <Transition
      enter-active-class="transition-opacity duration-150 motion-reduce:transition-none"
      enter-from-class="opacity-0"
      leave-active-class="transition-opacity duration-150 motion-reduce:transition-none"
      leave-to-class="opacity-0"
    >
      <!--
        `v-show`, not `v-if`: the trigger's `aria-describedby` needs this element to exist while it's closed.
        The tooltip role must not hold links, so an interactive popup goes without it. It can also sit inside something
        clickable, such as a table row, and a click on its link must not click that too.
        Pressing any other popup must not move focus (`mousedown` does that): the popup is in the body, so focus would
        leave the drawer it was opened from, and the drawer would miss the next Escape. Its text can't be selected.
        The classes from `cursor-auto` to `tracking-normal` undo text styles that an interactive popup would otherwise
        inherit from around the trigger, such as an uppercase heading's.
      -->
      <div
        v-show="isOpen"
        :id="popupId"
        ref="popupElement"
        :role="interactive ? undefined : 'tooltip'"
        class="fixed z-60 w-max max-w-[min(20rem,calc(100vw-1rem))] wrap-break-word rounded-lg border border-white/30 bg-neutral-900 px-3 py-2 text-sm text-white/80 shadow-xl cursor-auto whitespace-normal text-left font-normal not-italic normal-case tracking-normal"
        :style="popupPosition"
        @pointerenter="handlePointerEnter"
        @pointerleave="handlePointerLeave"
        @focusin="handleFocus"
        @focusout="handleBlur"
        v-on="interactive ? { click: stopPropagation } : { mousedown: preventDefault }"
      >
        <slot name="content" />
      </div>
    </Transition>
  </Teleport>
</template>
