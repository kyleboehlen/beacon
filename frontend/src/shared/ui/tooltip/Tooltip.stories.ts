import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { BasicButton } from '@/shared/ui/basic-button'
import Tooltip from './Tooltip.vue'

const meta: Meta<typeof Tooltip> = {
  title: 'Shared/Tooltip',
  component: Tooltip,
  tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof Tooltip>

export const Default: Story = {
  render: () => ({
    components: { BasicButton, Tooltip },
    template: `
      <div class="bg-black p-24 flex justify-center">
        <Tooltip>
          <BasicButton>Buy</BasicButton>
          <template #content>Costs 5 construction points.</template>
        </Tooltip>
      </div>
    `,
  }),
}

export const Placements: Story = {
  render: () => ({
    components: { BasicButton, Tooltip },
    template: `
      <div class="bg-black p-24 flex flex-wrap justify-center gap-6">
        <Tooltip v-for="placement in ['top', 'right', 'bottom', 'left']" :key="placement" :preferred-placement="placement">
          <BasicButton>{{ placement }}</BasicButton>
          <template #content>Prefers the {{ placement }} side.</template>
        </Tooltip>
      </div>
    `,
  }),
}

export const ScreenEdges: Story = {
  parameters: { layout: 'fullscreen' },
  render: () => ({
    components: { BasicButton, Tooltip },
    template: `
      <div class="bg-black min-h-screen flex flex-col justify-between">
        <div v-for="row in ['Top', 'Middle', 'Bottom']" :key="row" class="flex justify-between">
          <Tooltip v-for="column in ['left', 'center', 'right']" :key="column">
            <BasicButton>{{ row }} {{ column }}</BasicButton>
            <template #content>
              A longer explanation that wraps onto several lines and has to stay readable at every edge of the screen.
            </template>
          </Tooltip>
        </div>
      </div>
    `,
  }),
}
