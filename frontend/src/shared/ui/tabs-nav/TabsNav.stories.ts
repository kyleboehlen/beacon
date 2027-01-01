import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import TabsNav from './TabsNav.vue'
import type { Tab } from './types'

const meta: Meta<typeof TabsNav> = {
  title: 'Shared/TabsNav',
  component: TabsNav,
  tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof TabsNav>

export const Default: Story = {
  render: () => ({
    components: { TabsNav },
    setup() {
      const activeTab = ref('fleet')
      const tabs: Tab[] = [
        { key: 'fleet', label: 'Fleet Status' },
        { key: 'resources', label: 'Resources' },
        { key: 'missions', label: 'Missions' },
      ]
      return { activeTab, tabs }
    },
    template: `
      <div class="w-full h-100 bg-black p-8">
        <div class="max-w-4xl">
          <TabsNav v-model="activeTab" :tabs="tabs" />

          <div class="mt-6">
            <div v-if="activeTab === 'fleet'" class="text-gray-300">
              <h3 class="text-xl font-bold text-white mb-4">Fleet Status</h3>
              <div class="space-y-2">
                <div class="flex justify-between">
                  <span>Active Ships:</span>
                  <span class="text-white font-semibold">24</span>
                </div>
                <div class="flex justify-between">
                  <span>In Dock:</span>
                  <span class="text-white font-semibold">8</span>
                </div>
                <div class="flex justify-between">
                  <span>On Mission:</span>
                  <span class="text-white font-semibold">16</span>
                </div>
              </div>
            </div>

            <div v-if="activeTab === 'resources'" class="text-gray-300">
              <h3 class="text-xl font-bold text-white mb-4">Resources</h3>
              <div class="space-y-2">
                <div class="flex justify-between">
                  <span>Credits:</span>
                  <span class="text-green-400 font-semibold">12,450</span>
                </div>
                <div class="flex justify-between">
                  <span>Fuel:</span>
                  <span class="text-blue-400 font-semibold">8,200 units</span>
                </div>
                <div class="flex justify-between">
                  <span>Materials:</span>
                  <span class="text-purple-400 font-semibold">3,100 tons</span>
                </div>
              </div>
            </div>

            <div v-if="activeTab === 'missions'" class="text-gray-300">
              <h3 class="text-xl font-bold text-white mb-4">Active Missions</h3>
              <div class="space-y-3">
                <div class="border border-white/10 rounded p-3">
                  <div class="font-semibold text-white">Patrol Sector 7</div>
                  <div class="text-sm text-gray-400">ETA: 2 hours</div>
                </div>
                <div class="border border-white/10 rounded p-3">
                  <div class="font-semibold text-white">Escort Convoy</div>
                  <div class="text-sm text-gray-400">ETA: 5 hours</div>
                </div>
                <div class="border border-white/10 rounded p-3">
                  <div class="font-semibold text-white">Resource Gathering</div>
                  <div class="text-sm text-gray-400">ETA: 12 hours</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `,
  }),
}

export const StyledTabs: Story = {
  render: () => ({
    components: { TabsNav },
    setup() {
      const activeTab = ref('blue')
      const tabs: Tab[] = [
        {
          key: 'blue',
          label: 'Blue Tab',
          activeStyles: '!bg-blue-500/20 !border-b-blue-500',
          inactiveStyles: 'bg-blue-500/5 text-blue-300/50 hover:bg-blue-500/10 hover:text-blue-300',
        },
        {
          key: 'red',
          label: 'Red Tab',
          activeStyles: '!bg-red-500/20 !border-b-red-500',
          inactiveStyles: 'bg-red-500/5 text-red-300/50 hover:bg-red-500/10 hover:text-red-300',
        },
        {
          key: 'green',
          label: 'Green Tab',
          activeStyles: '!bg-green-500/20 !border-b-green-500',
          inactiveStyles: 'bg-green-500/5 text-green-300/50 hover:bg-green-500/10 hover:text-green-300',
        },
      ]
      return { activeTab, tabs }
    },
    template: `
      <div class="w-full h-50 bg-black p-8">
        <div class="max-w-4xl">
          <TabsNav v-model="activeTab" :tabs="tabs" />
        </div>
      </div>
    `,
  }),
}

export const CustomSlotContent: Story = {
  render: () => ({
    components: { TabsNav },
    setup() {
      const activeTab = ref('messages')
      const tabs: Tab[] = [
        { key: 'messages', label: 'Messages' },
        { key: 'alerts', label: 'Alerts' },
        { key: 'reports', label: 'Reports' },
      ]
      return { activeTab, tabs }
    },
    template: `
      <div class="w-full h-50 bg-black p-8">
        <div class="max-w-4xl">
          <TabsNav v-model="activeTab" :tabs="tabs">
            <template #tab-messages="{ tab }">
              <span class="flex items-center gap-2">
                {{ tab.label }}
                <span class="relative flex size-3 items-center justify-center w-4 h-4">
                  <span class="animate-ping absolute inline-flex size-full rounded-full bg-green-400 opacity-75"></span>
                  <span class="relative inline-flex rounded-full size-3 bg-green-500"></span>
                </span>
              </span>
            </template>
            <template #tab-alerts="{ tab }">
              <span class="flex items-center gap-2">
                {{ tab.label }}
                <span class="bg-red-500 text-white text-xs rounded-full px-2 py-0.5">3</span>
              </span>
            </template>
          </TabsNav>

          <div class="mt-6 text-gray-300">
            <p class="text-sm">
              This story demonstrates custom slot content for tabs. The Messages tab has a pulsing badge,
              and the Alerts tab shows a count. The Reports tab uses the default label fallback.
            </p>
          </div>
        </div>
      </div>
    `,
  }),
}

export const UnavailableTabs: Story = {
  render: () => ({
    components: { TabsNav },
    setup() {
      const activeTab = ref('available')
      const hasPermission = ref(false)
      const tabs: Tab[] = [
        { key: 'available', label: 'Available' },
        { key: 'locked', label: 'Locked (Boolean)', unavailable: true },
        {
          key: 'restricted',
          label: 'Restricted (Function)',
          unavailable: () => !hasPermission.value
        },
        { key: 'open', label: 'Open' },
      ]
      return { activeTab, tabs, hasPermission }
    },
    // The box grows with its content, so no text ends up on Storybook's white page, and each tab has the panel that its
    // aria-controls names
    template: `
      <div class="w-full min-h-100 bg-black p-8">
        <div class="max-w-4xl">
          <TabsNav v-model="activeTab" :tabs="tabs" />

          <div
            v-for="tab in tabs"
            v-show="activeTab === tab.key"
            :id="'tab-panel-' + tab.key"
            :key="tab.key"
            role="tabpanel"
            :aria-labelledby="'tab-' + tab.key"
            class="mt-6 text-white"
          >
            {{ tab.label }} panel
          </div>

          <div class="mt-6 text-gray-300">
            <h3 class="text-xl font-bold text-white mb-4">Unavailable Tabs Demo</h3>
            <div class="space-y-3">
              <div class="border border-white/10 rounded p-3">
                <div class="font-semibold text-white">Boolean Unavailable</div>
                <div class="text-sm text-gray-400">
                  The "Locked" tab has <code class="text-red-400">unavailable: true</code>
                  and is always unavailable (shows red tint and not-allowed cursor).
                </div>
              </div>
              <div class="border border-white/10 rounded p-3">
                <div class="font-semibold text-white">Function Unavailable</div>
                <div class="text-sm text-gray-400 mb-3">
                  The "Restricted" tab uses <code class="text-red-400">unavailable: () => !hasPermission</code>
                  and can be toggled:
                </div>
                <label class="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    v-model="hasPermission"
                    class="w-4 h-4 cursor-pointer"
                  />
                  <span class="text-white">Grant Permission</span>
                </label>
              </div>
              <div class="border border-white/10 rounded p-3">
                <div class="font-semibold text-white">Current Active Tab</div>
                <div class="text-sm">
                  <span class="text-gray-400">Active: </span>
                  <span class="text-green-400">{{ activeTab }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `,
  }),
}

export const UnavailableWithReason: Story = {
  render: () => ({
    components: { TabsNav },
    setup() {
      const activeTab = ref('dashboard')
      const tabs: Tab[] = [
        { key: 'dashboard', label: 'Dashboard' },
        { key: 'econ', label: 'Econ', unavailable: true, unavailableReason: 'Start a scenario first' },
        { key: 'fleet', label: 'Fleet', unavailable: () => true, unavailableReason: () => 'Lock the rules in Settings first' },
      ]
      return { activeTab, tabs }
    },
    // The top padding leaves room for the reason above the tabs, and each tab has the panel that its aria-controls names
    template: `
      <div class="w-full min-h-100 bg-black p-8 pt-24">
        <div class="max-w-4xl">
          <TabsNav v-model="activeTab" :tabs="tabs" />

          <div
            v-for="tab in tabs"
            v-show="activeTab === tab.key"
            :id="'tab-panel-' + tab.key"
            :key="tab.key"
            role="tabpanel"
            :aria-labelledby="'tab-' + tab.key"
            class="mt-6 text-white"
          >
            {{ tab.label }} panel
          </div>
        </div>
      </div>
    `,
  }),
}
