import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { Badge } from '@/shared/ui/badge'
import Ruletip from './Ruletip.vue'

// `tabindex="0"` lets a badge take keyboard focus, and `Badge` has no focus ring because it normally can't
const focusRing = 'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-white'

const meta: Meta<typeof Ruletip> = {
  title: 'Shared/Ruletip',
  component: Ruletip,
  tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof Ruletip>

// A click or tap on the badge keeps the popup open, and Tab goes from the badge to the link in it
export const Default: Story = {
  render: () => ({
    components: { Badge, Ruletip },
    template: `
      <div class="bg-black p-24 flex justify-center">
        <Ruletip reference-number="13.0" :page="15">
          <Badge variant="cyan" tabindex="0" class="${focusRing}">MS Pipelines</Badge>
          <template #notes>Enables the MS Pipeline ship type.</template>
        </Ruletip>
      </div>
    `,
  }),
}
