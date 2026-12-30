import type { Meta, StoryObj } from '@storybook/vue3-vite'
import InfoRuletip from './InfoRuletip.vue'

const meta: Meta<typeof InfoRuletip> = {
  title: 'Shared/InfoRuletip',
  component: InfoRuletip,
  tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof InfoRuletip>

// Tab goes from the button to the link in its popup
export const Default: Story = {
  render: () => ({
    components: { InfoRuletip },
    template: `
      <div class="bg-black p-24 flex items-center justify-center gap-2 text-white/80">
        <span>MS Pipelines</span>
        <InfoRuletip label="About MS Pipelines" reference-number="13.0" :page="15">
          Enables the MS Pipeline ship type.
        </InfoRuletip>
      </div>
    `,
  }),
}
