import type { Meta, StoryObj } from '@storybook/vue3-vite'
import UnavailableTooltip from './UnavailableTooltip.vue'

const meta: Meta<typeof UnavailableTooltip> = {
  title: 'Shared/UnavailableTooltip',
  component: UnavailableTooltip,
  tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof UnavailableTooltip>

const focusRing = 'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-white'

export const UnavailableWithReason: Story = {
  render: () => ({
    components: { UnavailableTooltip },
    template: `
      <div class="bg-black p-24 flex justify-center">
        <UnavailableTooltip reason="Start a scenario first">
          <button type="button" aria-disabled="true" class="px-4 py-2 rounded-md bg-white/5 text-white/40 cursor-not-allowed ${focusRing}">
            Intel
          </button>
        </UnavailableTooltip>
      </div>
    `,
  }),
}

export const WithoutReason: Story = {
  render: () => ({
    components: { UnavailableTooltip },
    template: `
      <div class="bg-black p-24 flex justify-center">
        <UnavailableTooltip>
          <button type="button" class="px-4 py-2 rounded-md bg-white/10 text-white ${focusRing}">Intel</button>
        </UnavailableTooltip>
      </div>
    `,
  }),
}
