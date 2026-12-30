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

// Tab goes from the first button to its link, then to the second button. `e2e/stories/info-ruletip.spec.ts` tests this.
export const SeveralRules: Story = {
  render: () => ({
    components: { InfoRuletip },
    template: `
      <ul class="bg-black p-24 flex flex-col items-center gap-6 text-white/80">
        <li class="flex items-center gap-2">
          <span>MS Pipelines</span>
          <InfoRuletip label="About MS Pipelines" reference-number="13.0" :page="15">
            Enables the MS Pipeline ship type.
          </InfoRuletip>
        </li>
        <li class="flex items-center gap-2">
          <span>Fighters</span>
          <InfoRuletip label="About Fighters" reference-number="15.0" :page="16">
            Also enables Carriers (CV) and point defense technology for Scouts (SC).
          </InfoRuletip>
        </li>
      </ul>
    `,
  }),
}
