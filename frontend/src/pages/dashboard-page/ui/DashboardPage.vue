<script setup lang="ts">
import { ref } from 'vue'
import { StarryBackground } from '@/shared/ui/starry-background'
import { ContainerChrome } from '@/shared/ui/container-chrome'
import { useGameStore } from '@/entities/_game'
import { useHealthCheck } from '@/entities/health-check'
import { DashboardNav, PanelKey } from '@/widgets/dashboard-nav'
import { DashboardPanel } from '@/widgets/dashboard-panel'
import { EconPanel } from '@/widgets/econ-panel'
import { FleetPanel } from '@/widgets/fleet-panel'
import { IntelPanel } from '@/widgets/intel-panel'
import { BattlePanel } from '@/widgets/battle-panel'
import { GameSettingsPanel } from '@/widgets/game-settings-panel'

const { consoleLogHealthStatus } = useHealthCheck()
consoleLogHealthStatus()

const gameStore = useGameStore()
const activePanel = ref(PanelKey.Dashboard)
</script>

<template>
  <StarryBackground class="w-full h-screen">
    <div class="w-full h-full flex flex-col">
      <DashboardNav v-model="activePanel" />

      <div class="flex-1 relative">
        <ContainerChrome :showSideDecorations="true">
          <DashboardPanel
            v-show="activePanel === PanelKey.Dashboard"
            id="tab-panel-dashboard"
            role="tabpanel"
            aria-labelledby="tab-dashboard"
            :aria-hidden="activePanel !== PanelKey.Dashboard"
            class="w-full h-full"
            @startScenario="
              () => {
                gameStore.setGame()
                activePanel = PanelKey.Settings
              }
            "
          />

          <EconPanel
            v-show="activePanel === PanelKey.Econ"
            id="tab-panel-econ"
            role="tabpanel"
            aria-labelledby="tab-econ"
            :aria-hidden="activePanel !== PanelKey.Econ"
            class="w-full h-full"
          />

          <FleetPanel
            v-show="activePanel === PanelKey.Fleet"
            id="tab-panel-fleet"
            role="tabpanel"
            aria-labelledby="tab-fleet"
            :aria-hidden="activePanel !== PanelKey.Fleet"
            class="w-full h-full"
          />

          <IntelPanel
            v-show="activePanel === PanelKey.Intel"
            id="tab-panel-intel"
            role="tabpanel"
            aria-labelledby="tab-intel"
            :aria-hidden="activePanel !== PanelKey.Intel"
            class="w-full h-full"
          />

          <BattlePanel
            v-show="activePanel === PanelKey.Battle"
            id="tab-panel-battle"
            role="tabpanel"
            aria-labelledby="tab-battle"
            :aria-hidden="activePanel !== PanelKey.Battle"
            class="w-full h-full"
          />

          <GameSettingsPanel
            v-show="activePanel === PanelKey.Settings"
            id="button-game-settings-panel"
            role="region"
            aria-labelledby="button-game-settings"
            :aria-hidden="activePanel !== PanelKey.Settings"
            class="w-full h-full"
            @rulesCreated="activePanel = PanelKey.Dashboard"
          />
        </ContainerChrome>
      </div>
    </div>
  </StarryBackground>
</template>
