import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import InfoButton from './InfoButton.vue'

const meta: Meta<typeof InfoButton> = {
  title: 'Shared/InfoButton',
  component: InfoButton,
  tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof InfoButton>

// The count goes up on every click, to show that a tap just outside the icon still counts. The button never opens
// anything itself, so the story switches `expanded`.
export const Default: Story = {
  render: () => ({
    components: { InfoButton },
    setup() {
      const expanded = ref(false)
      const clickCount = ref(0)

      const handleClick = () => {
        expanded.value = !expanded.value
        clickCount.value += 1
      }

      return { expanded, clickCount, handleClick }
    },
    template: `
      <div class="bg-black p-24 flex flex-col items-center gap-6 text-white/80">
        <InfoButton label="About terraforming" :expanded="expanded" @click="handleClick" />
        <p>Clicks: {{ clickCount }}</p>
      </div>
    `,
  }),
}

// The button beside a heading, and in the middle of a line of text
export const BesideText: Story = {
  render: () => ({
    components: { InfoButton },
    template: `
      <div class="bg-black p-24 flex flex-col items-center gap-10 text-white/80">
        <div class="flex items-center gap-2">
          <h2 class="text-lg font-semibold text-white">Terraforming</h2>
          <InfoButton label="About terraforming" :expanded="false" />
        </div>
        <p class="max-w-sm">
          Maintenance this round is 12 CP <InfoButton label="About maintenance" :expanded="false" /> and is paid before
          anything else is bought.
        </p>
      </div>
    `,
  }),
}
