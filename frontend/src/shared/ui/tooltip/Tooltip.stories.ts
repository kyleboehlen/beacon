import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { Badge } from '@/shared/ui/badge'
import { ClippedButton } from '@/shared/ui/clipped-button'
import { RuleReferenceLink } from '@/shared/ui/rule-reference-link'
import { SideDrawer } from '@/shared/ui/side-drawer'
import Tooltip from './Tooltip.vue'

// The app's white focus ring, for the triggers, tabs and panels in these stories. Most triggers are badges because they
// have no click action. `tabindex="0"` lets them take keyboard focus, and `Badge` has no ring because it normally can't.
const focusRing = 'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-white'

const meta: Meta<typeof Tooltip> = {
  title: 'Shared/Tooltip',
  component: Tooltip,
  tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof Tooltip>

export const Default: Story = {
  render: () => ({
    components: { Badge, Tooltip },
    template: `
      <div class="bg-black p-24 flex justify-center">
        <Tooltip>
          <Badge variant="cyan" tabindex="0" class="${focusRing}">In transit</Badge>
          <template #content>Arrives next round.</template>
        </Tooltip>
      </div>
    `,
  }),
}

// An inactive tooltip opens no popup and doesn't describe its trigger
export const Inactive: Story = {
  render: () => ({
    components: { Badge, Tooltip },
    template: `
      <div class="bg-black p-24 flex justify-center">
        <Tooltip :active="false">
          <Badge variant="cyan" tabindex="0" class="${focusRing}">In transit</Badge>
          <template #content>Arrives next round.</template>
        </Tooltip>
      </div>
    `,
  }),
}

export const Placements: Story = {
  render: () => ({
    components: { Badge, Tooltip },
    template: `
      <div class="bg-black p-24 flex flex-wrap justify-center gap-6">
        <Tooltip v-for="placement in ['top', 'right', 'bottom', 'left']" :key="placement" :preferred-placement="placement">
          <Badge tabindex="0" class="${focusRing}">{{ placement }}</Badge>
          <template #content>Prefers the {{ placement }} side.</template>
        </Tooltip>
      </div>
    `,
  }),
}

export const ScreenEdges: Story = {
  parameters: { layout: 'fullscreen' },
  render: () => ({
    components: { Badge, Tooltip },
    template: `
      <div class="bg-black min-h-screen flex flex-col justify-between">
        <div v-for="row in ['Top', 'Middle', 'Bottom']" :key="row" class="flex justify-between">
          <Tooltip v-for="column in ['left', 'center', 'right']" :key="column">
            <Badge tabindex="0" class="${focusRing}">{{ row }} {{ column }}</Badge>
            <template #content>
              A longer explanation that wraps onto several lines and has to stay readable at every edge of the screen.
            </template>
          </Tooltip>
        </div>
      </div>
    `,
  }),
}

// The trigger is a button, so Enter and Space click it too. `aria-disabled` means clicking it does nothing else.
export const StaysOpenOnClick: Story = {
  render: () => ({
    components: { Tooltip },
    template: `
      <div class="bg-black p-24 flex justify-center">
        <Tooltip stays-open-on-click>
          <button
            type="button"
            aria-disabled="true"
            class="min-h-11 px-4 rounded-lg border border-white/40 text-white/80 cursor-not-allowed ${focusRing}"
          >
            Intel
          </button>
          <template #content>Not available yet.</template>
        </Tooltip>
      </div>
    `,
  }),
}

// Tab goes from the first badge to the link in its popup, then to the second badge
export const Interactive: Story = {
  render: () => ({
    components: { Badge, RuleReferenceLink, Tooltip },
    template: `
      <div class="bg-black p-24 flex justify-center gap-6">
        <Tooltip interactive>
          <Badge variant="cyan" tabindex="0" class="${focusRing}">MS Pipelines</Badge>
          <template #content>
            See rule <RuleReferenceLink reference-number="13.0" :page="15" />.
          </template>
        </Tooltip>
        <Tooltip>
          <Badge tabindex="0" class="${focusRing}">Next control</Badge>
          <template #content>This one has no link.</template>
        </Tooltip>
      </div>
    `,
  }),
}

// The popup is rendered inside the heading's row, and has to look the same as anywhere else
export const BesideStyledText: Story = {
  render: () => ({
    components: { Badge, RuleReferenceLink, Tooltip },
    template: `
      <div class="bg-black p-24 flex justify-center">
        <div class="flex items-center gap-2 whitespace-nowrap text-right font-semibold uppercase italic tracking-widest text-white cursor-not-allowed">
          <h3>Ship types</h3>
          <Tooltip interactive>
            <Badge tabindex="0" class="${focusRing}">MS Pipelines</Badge>
            <template #content>
              Not uppercase, bold or italic, and long enough to wrap onto a second line. See rule
              <RuleReferenceLink reference-number="13.0" :page="15" />.
            </template>
          </Tooltip>
        </div>
      </div>
    `,
  }),
}

// Browsers support `focusVisible`, but TypeScript's own `FocusOptions` doesn't list it yet.
type FocusVisibleOptions = FocusOptions & { focusVisible: boolean }

// A tablist may only hold tabs, so the tooltip can't add an element around the tab or put its popup beside it. Only the
// unavailable tab has a tooltip: clicking any other tab selects it, so an explanation for one belongs on an info button.
export const OnUnavailableTab: Story = {
  render: () => ({
    components: { Tooltip },
    setup() {
      const tabs = ['Economy', 'Research']
      const selectedTab = ref('Economy')

      // Arrow keys, Home and End move focus to every tab, the unavailable one included, so keyboard users find its
      // tooltip. The other tabs select themselves when they take focus.
      const handleKeydown = (event: KeyboardEvent) => {
        if (!(event.currentTarget instanceof HTMLElement) || !(event.target instanceof HTMLElement)) return
        const tabElements = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')]
        const currentIndex = tabElements.indexOf(event.target)
        const lastIndex = tabElements.length - 1

        let nextIndex: number
        if (event.key === 'ArrowRight') nextIndex = currentIndex === lastIndex ? 0 : currentIndex + 1
        else if (event.key === 'ArrowLeft') nextIndex = currentIndex === 0 ? lastIndex : currentIndex - 1
        else if (event.key === 'Home') nextIndex = 0
        else if (event.key === 'End') nextIndex = lastIndex
        else return

        event.preventDefault()
        // After a click, Safari treats this focus as the mouse's: no focus ring, and the tooltip stays closed. Saying it
        // should be visible fixes both.
        const keyboardFocus: FocusVisibleOptions = { focusVisible: true }
        tabElements[nextIndex].focus(keyboardFocus)
      }

      // Safari doesn't focus a button when it's clicked, which would leave the arrow keys with no tab to move from.
      const handleClick = (event: MouseEvent) => {
        if (!(event.target instanceof HTMLElement)) return
        const mouseFocus: FocusVisibleOptions = { focusVisible: false }
        event.target.closest<HTMLElement>('[role="tab"]')?.focus(mouseFocus)
      }

      return { tabs, selectedTab, handleKeydown, handleClick }
    },
    // Only the selected tab has `tabindex="0"`, so Tab enters the tablist there and the next Tab goes to the panel. The
    // unavailable tab has no `aria-controls`, because it has no panel to point at.
    template: `
      <div class="bg-black p-24 text-white/80">
        <div role="tablist" aria-label="Empire" class="flex border-b border-white/20" @keydown="handleKeydown" @click="handleClick">
          <button
            v-for="tab in tabs"
            :id="'tooltip-story-tab-' + tab"
            :key="tab"
            type="button"
            role="tab"
            :aria-selected="selectedTab === tab"
            :aria-controls="'tooltip-story-panel-' + tab"
            :tabindex="selectedTab === tab ? 0 : -1"
            class="min-h-11 px-6 border-b-2 ${focusRing}"
            :class="selectedTab === tab ? 'border-b-white text-white' : 'border-b-transparent'"
            @click="selectedTab = tab"
            @focus="selectedTab = tab"
          >
            {{ tab }}
          </button>
          <Tooltip stays-open-on-click>
            <button
              type="button"
              role="tab"
              aria-selected="false"
              aria-disabled="true"
              tabindex="-1"
              class="min-h-11 px-6 border-b-2 border-b-transparent text-white/60 cursor-not-allowed ${focusRing}"
            >
              Intel
            </button>
            <template #content>Not available yet.</template>
          </Tooltip>
        </div>
        <div
          v-for="tab in tabs"
          v-show="selectedTab === tab"
          :id="'tooltip-story-panel-' + tab"
          :key="tab"
          role="tabpanel"
          :aria-labelledby="'tooltip-story-tab-' + tab"
          tabindex="0"
          class="p-6 ${focusRing}"
        >
          {{ tab }} panel
        </div>
      </div>
    `,
  }),
}

// Escape has to close the tooltip and leave the drawer open. Tab has to reach the link and stay in the drawer.
export const InsideSideDrawer: Story = {
  render: () => ({
    components: { Badge, ClippedButton, RuleReferenceLink, SideDrawer, Tooltip },
    setup() {
      const drawer = ref<InstanceType<typeof SideDrawer>>()
      return { drawer }
    },
    template: `
      <div class="bg-black p-24 flex justify-center">
        <ClippedButton @click="drawer.open()">Open drawer</ClippedButton>

        <SideDrawer ref="drawer">
          <template #header>
            <h2 id="drawer-header" class="font-bold text-gray-800 dark:text-white">Fleet</h2>
          </template>
          <div class="bg-black p-12 flex flex-wrap justify-center gap-6">
            <Tooltip>
              <Badge variant="cyan" tabindex="0" class="${focusRing}">In transit</Badge>
              <template #content>Arrives next round.</template>
            </Tooltip>
            <Tooltip interactive>
              <Badge tabindex="0" class="${focusRing}">MS Pipelines</Badge>
              <template #content>
                See rule <RuleReferenceLink reference-number="13.0" :page="15" />.
              </template>
            </Tooltip>
          </div>
        </SideDrawer>
      </div>
    `,
  }),
}
