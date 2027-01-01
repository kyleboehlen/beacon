import type { Meta, StoryObj } from '@storybook/vue3-vite'
import BasicButton from './BasicButton.vue'

const meta: Meta<typeof BasicButton> = {
  title: 'Shared/BasicButton',
  component: BasicButton,
  tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof BasicButton>

export const Default: Story = {
  render: () => ({
    components: { BasicButton },
    template: `
      <div class="bg-black p-8">
        <BasicButton>New Econ Round</BasicButton>
      </div>
    `,
  }),
}

export const Unavailable: Story = {
  render: () => ({
    components: { BasicButton },
    template: `
      <div class="bg-black p-8 flex gap-4">
        <BasicButton :unavailable="true">Unavailable</BasicButton>
        <BasicButton>Available</BasicButton>
      </div>
    `,
  }),
}

export const UnavailableWithReason: Story = {
  render: () => ({
    components: { BasicButton },
    template: `
      <div class="bg-black p-24 flex justify-center">
        <BasicButton :unavailable="true" unavailable-reason="Start a scenario first">Unavailable</BasicButton>
      </div>
    `,
  }),
}
