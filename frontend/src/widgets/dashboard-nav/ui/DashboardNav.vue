<script setup lang="ts">
import { ref } from 'vue'
import { useGameStore } from '@/entities/_game'
import { ColoredAvatar } from '@/shared/ui/colored-avatar'
import { IconButton } from '@/shared/ui/icon-button'
import { TabsNav, type Tab } from '@/shared/ui/tabs-nav'
import { SideDrawer } from '@/shared/ui/side-drawer'
import { AttentionBadge } from '@/shared/ui/attention-badge'
import { DashboardSideDrawerContent } from '@/widgets/dashboard-side-drawer-content'
import { PanelKey } from '../models/types'

const props = defineProps<{
  modelValue: PanelKey
}>()

const emit = defineEmits<{
  'update:modelValue': [value: PanelKey]
}>()

const gameStore = useGameStore()

enum UnavailableReason {
  NoScenario = 'Start a scenario first',
  RulesNotLocked = 'Lock the rules in Settings first',
}

// Why a tab can't be opened yet, or nothing when it can. A tab is unavailable exactly when this gives a reason
const getTabUnavailableReason = (key: PanelKey): UnavailableReason | undefined => {
  if (gameStore.hasRules) return undefined
  if (gameStore.isGameInstantiated) return UnavailableReason.RulesNotLocked
  // Dashboard is where a scenario is started
  return key === PanelKey.Dashboard ? undefined : UnavailableReason.NoScenario
}

const createTab = (key: PanelKey, label: string): Tab<PanelKey> => ({
  key,
  label,
  unavailable: () => getTabUnavailableReason(key) !== undefined,
  unavailableReason: () => getTabUnavailableReason(key),
})

// TabsNav emits one of these keys back as a plain string, so the template casts it back to PanelKey.
const tabs = [
  createTab(PanelKey.Dashboard, 'Dashboard'),
  createTab(PanelKey.Econ, 'Econ'),
  createTab(PanelKey.Fleet, 'Fleet'),
  createTab(PanelKey.Intel, 'Intel'),
  createTab(PanelKey.Battle, 'Battle'),
]

// The opener, the drawer and its heading refer to each other by these ids.
enum MenuDrawerId {
  Drawer = 'menu-drawer',
  Header = 'menu-drawer-header',
}

const drawerRef = ref<InstanceType<typeof SideDrawer> | null>(null)
const isDrawerOpen = ref(false)

const openDrawer = () => {
  drawerRef.value?.open()
}

const handleDrawerOpened = () => {
  isDrawerOpen.value = true
}

const handleDrawerClosed = () => {
  isDrawerOpen.value = false
}
</script>

<template>
  <header class="flex items-center gap-4 pl-2 pt-4 bg-black/40 h-auto relative z-50">
    <div class="relative w-14 pb-2 overflow-visible">
      <ColoredAvatar class="w-full h-auto" :allow-color-change="true" />
    </div>

    <div class="flex-1 self-end">
      <TabsNav
        :model-value="props.modelValue"
        :tabs="tabs"
        @update:model-value="(value) => emit('update:modelValue', value as PanelKey)"
      >
        <template #tab-dashboard="{ tab }">
          <div class="relative">
            <span class="relative w-auto">
              {{ tab.label }}
              <AttentionBadge
                v-if="!gameStore.isGameInstantiated"
                label="Dashboard Tab"
                variant="green"
                class="right-[-14px] top-[-12px]"
              />
            </span>
          </div>
        </template>
      </TabsNav>
    </div>

    <IconButton
      id="button-game-settings"
      class="mx-2"
      icon="streamline-sharp:horizontal-toggle-button"
      label="Settings"
      :unavailable="!gameStore.isGameInstantiated"
      :unavailable-reason="UnavailableReason.NoScenario"
      :aria-pressed="props.modelValue === PanelKey.Settings"
      aria-controls="button-game-settings-panel"
      @click="emit('update:modelValue', PanelKey.Settings)"
    >
      <AttentionBadge
        v-if="gameStore.isGameInstantiated && !gameStore.hasRules"
        label="Settings Icon"
        variant="green"
        class="right-[-7px] top-[0px]"
      />
    </IconButton>

    <IconButton
      class="ml-2 mr-6"
      icon="streamline-sharp:wrap-arch"
      label="Menu"
      aria-haspopup="dialog"
      :aria-controls="isDrawerOpen ? MenuDrawerId.Drawer : undefined"
      :aria-expanded="isDrawerOpen"
      @click="openDrawer"
    />
  </header>

  <SideDrawer
    ref="drawerRef"
    :header-id="MenuDrawerId.Header"
    :drawer-id="MenuDrawerId.Drawer"
    close-label="Close menu"
    @opened="handleDrawerOpened"
    @closed="handleDrawerClosed"
  >
    <template #header>
      <h2 :id="MenuDrawerId.Header" class="font-bold text-gray-800 dark:text-white">Menu</h2>
    </template>

    <DashboardSideDrawerContent />
  </SideDrawer>
</template>

<style scoped></style>
