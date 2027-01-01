import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { AttentionBadge } from '@/shared/ui/attention-badge'
import IconButton from './IconButton.vue'

const meta: Meta<typeof IconButton> = {
  title: 'Shared/IconButton',
  component: IconButton,
  tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof IconButton>

// The boxes set a height because the button is as tall as what it sits in
export const Default: Story = {
  render: () => ({
    components: { IconButton },
    template: `
      <div class="bg-black p-8">
        <div class="h-16 flex gap-4">
          <IconButton icon="streamline-sharp:horizontal-toggle-button" label="Settings" :aria-pressed="false" />
          <IconButton icon="streamline-sharp:horizontal-toggle-button" label="Settings, open" :aria-pressed="true" />
        </div>
      </div>
    `,
  }),
}

export const WithBadge: Story = {
  render: () => ({
    components: { AttentionBadge, IconButton },
    template: `
      <div class="bg-black p-8">
        <div class="h-16 flex">
          <IconButton icon="streamline-sharp:horizontal-toggle-button" label="Settings">
            <AttentionBadge label="Rules needed" variant="green" class="right-[-7px] top-[0px]" />
          </IconButton>
        </div>
      </div>
    `,
  }),
}

export const Unavailable: Story = {
  render: () => ({
    components: { IconButton },
    template: `
      <div class="bg-black p-8">
        <div class="h-16 flex gap-4">
          <IconButton
            icon="streamline-sharp:horizontal-toggle-button"
            label="Unavailable settings"
            :unavailable="true"
          />
          <IconButton icon="streamline-sharp:horizontal-toggle-button" label="Available settings" />
        </div>
      </div>
    `,
  }),
}

export const UnavailableWithReason: Story = {
  render: () => ({
    components: { IconButton },
    template: `
      <div class="bg-black p-24 flex justify-center">
        <div class="h-16 flex">
          <IconButton
            icon="streamline-sharp:horizontal-toggle-button"
            label="Settings"
            :unavailable="true"
            unavailable-reason="Start a scenario first"
          />
        </div>
      </div>
    `,
  }),
}
