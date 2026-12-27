import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { Badge } from '@/shared/ui/badge'
import { BasicButton } from '@/shared/ui/basic-button'
import { RuleReferenceLink } from '@/shared/ui/rule-reference-link'
import { SideDrawer } from '@/shared/ui/side-drawer'
import Tooltip from './Tooltip.vue'

// Most triggers are badges because they have no click action. `tabindex="0"` lets them take keyboard focus.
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
          <Badge variant="cyan" tabindex="0">In transit</Badge>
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
          <Badge tabindex="0">{{ placement }}</Badge>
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
            <Badge tabindex="0">{{ row }} {{ column }}</Badge>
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
            class="min-h-11 px-4 rounded-lg border border-white/40 text-white/80 cursor-not-allowed focus:outline-hidden focus-visible:ring-2 focus-visible:ring-white"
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
          <Badge variant="cyan" tabindex="0">MS Pipelines</Badge>
          <template #content>
            See rule <RuleReferenceLink reference-number="13.0" :page="15" />.
          </template>
        </Tooltip>
        <Tooltip>
          <Badge tabindex="0">Next control</Badge>
          <template #content>This one has no link.</template>
        </Tooltip>
      </div>
    `,
  }),
}

// Escape has to close the tooltip and leave the drawer open. Tab has to reach the link and stay in the drawer.
export const InsideSideDrawer: Story = {
  render: () => ({
    components: { Badge, BasicButton, RuleReferenceLink, SideDrawer, Tooltip },
    setup() {
      const drawer = ref<InstanceType<typeof SideDrawer>>()
      return { drawer }
    },
    template: `
      <div class="bg-black p-24 flex justify-center">
        <BasicButton @click="drawer.open()">Open drawer</BasicButton>

        <SideDrawer ref="drawer">
          <template #header>
            <h3 id="drawer-header" class="font-bold text-gray-800 dark:text-white">Fleet</h3>
          </template>
          <div class="bg-black p-12 flex flex-wrap justify-center gap-6">
            <Tooltip>
              <Badge variant="cyan" tabindex="0">In transit</Badge>
              <template #content>Arrives next round.</template>
            </Tooltip>
            <Tooltip interactive>
              <Badge tabindex="0">MS Pipelines</Badge>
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
