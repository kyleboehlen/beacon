import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { RuleReferenceLink } from '@/shared/ui/rule-reference-link'
import InfoTooltip from './InfoTooltip.vue'

const meta: Meta<typeof InfoTooltip> = {
  title: 'Shared/InfoTooltip',
  component: InfoTooltip,
  tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof InfoTooltip>

export const Default: Story = {
  render: () => ({
    components: { InfoTooltip },
    template: `
      <div class="bg-black p-24 flex items-center justify-center gap-2 text-white/80">
        <span>Maintenance: 12 CP</span>
        <InfoTooltip label="About maintenance">What your ships cost to keep each round.</InfoTooltip>
      </div>
    `,
  }),
}

// Opens below, for a button that sits under something the popup shouldn't cover
export const OpensBelow: Story = {
  render: () => ({
    components: { InfoTooltip },
    template: `
      <div class="bg-black p-24 flex flex-col items-center gap-2 text-white/80">
        <span>Maintenance: 12 CP</span>
        <InfoTooltip label="About maintenance" preferred-placement="bottom">
          What your ships cost to keep each round.
        </InfoTooltip>
      </div>
    `,
  }),
}

// Tab goes from the button to the link in its popup
export const Interactive: Story = {
  render: () => ({
    components: { InfoTooltip, RuleReferenceLink },
    template: `
      <div class="bg-black p-24 flex items-center justify-center gap-2 text-white/80">
        <span>MS Pipelines</span>
        <InfoTooltip label="About MS Pipelines" interactive>
          See rule <RuleReferenceLink reference-number="13.0" :page="15" />.
        </InfoTooltip>
      </div>
    `,
  }),
}
