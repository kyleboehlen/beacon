import type { Meta, StoryObj } from '@storybook/vue3-vite'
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
