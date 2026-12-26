import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { Badge } from '@/shared/ui/badge'
import Tooltip from './Tooltip.vue'

// The triggers are badges because they have no click action. `tabindex="0"` lets them take keyboard focus.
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
