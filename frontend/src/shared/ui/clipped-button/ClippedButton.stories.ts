import type { Meta, StoryObj } from '@storybook/vue3-vite'
import ClippedButton from './ClippedButton.vue'

const meta: Meta<typeof ClippedButton> = {
  title: 'Shared/ClippedButton',
  component: ClippedButton,
  tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof ClippedButton>

export const Default: Story = {
  render: () => ({
    components: { ClippedButton },
    template: `
      <div class="bg-black p-8">
        <ClippedButton>Click Me</ClippedButton>
      </div>
    `,
  }),
}

export const Unavailable: Story = {
  render: () => ({
    components: { ClippedButton },
    template: `
      <div class="bg-black p-8 space-y-4">
        <ClippedButton :unavailable="true">Unavailable</ClippedButton>
        <ClippedButton :unavailable="false">Available</ClippedButton>
      </div>
    `,
  }),
}

export const UnavailableWithReason: Story = {
  render: () => ({
    components: { ClippedButton },
    template: `
      <div class="bg-black p-24 flex justify-center">
        <ClippedButton :unavailable="true" unavailable-reason="Start a scenario first">Unavailable</ClippedButton>
      </div>
    `,
  }),
}

export const MultipleButtons: Story = {
  render: () => ({
    components: { ClippedButton },
    template: `
      <div class="bg-black p-8">
        <div class="flex gap-4">
          <ClippedButton class="w-32 bg-blue-500/10! text-blue-300 hover:bg-blue-500/20! hover:border-b-blue-500!">Blue</ClippedButton>
          <ClippedButton class="w-32 bg-red-500/10! text-red-300 hover:bg-red-500/20! hover:border-b-red-500!">Red</ClippedButton>
          <ClippedButton class="w-32 bg-green-500/10! text-green-300 hover:bg-green-500/20! hover:border-b-green-500!">Green</ClippedButton>
          <ClippedButton :unavailable="true">Unavailable</ClippedButton>
        </div>
      </div>
    `,
  }),
}

// TODO: Icons, Sizes examples
