<script setup lang="ts">
import { computed } from 'vue'
import { RuleReferenceLink } from '@/shared/ui/rule-reference-link'
import { camelCaseToProperCaseWithSpaces, guardWhenUnavailable, unavailableAttributes } from '@/shared/lib/utils'
import { RuleKey, useRulesConfigStore } from '@/entities/rules'

const props = defineProps<{
  ruleKey: RuleKey
  value: boolean
  description: string
  referenceNumber: string
  rulePage: number
  enabled: boolean
  locked: boolean
}>()

const emit = defineEmits<{
  toggle: [key: RuleKey]
}>()

const store = useRulesConfigStore()

const displayName = computed(() => camelCaseToProperCaseWithSpaces(RuleKey[props.ruleKey]))
const conflictInfo = computed(() => store.conflictDetails.get(props.ruleKey) ?? null)
const willDisableNames = computed(() =>
  conflictInfo.value?.willDisable.map(k => camelCaseToProperCaseWithSpaces(RuleKey[k])) ?? []
)

const unavailable = computed(() => !props.enabled || props.locked)

const handleToggle = () => {
  // Cascade: emit toggles for all currently-ON incompatible rules first
  for (const key of conflictInfo.value?.willDisable ?? []) {
    emit('toggle', key)
  }

  emit('toggle', props.ruleKey)
}

const toggleWhenAvailable = guardWhenUnavailable(() => unavailable.value, handleToggle)
</script>

<template>
  <div
    class="p-4 rounded-md transition-all motion-reduce:transition-none border-2"
    :class="{
      'bg-white/10 hover:bg-white/15 border-green-500': props.value && !props.locked,
      'bg-white/10 hover:bg-white/15 border-transparent': !props.value && props.enabled,
      'bg-white/5 border-transparent opacity-50': !props.enabled,
      'cursor-pointer': !unavailable,
      'cursor-not-allowed': unavailable,
    }"
    @click="toggleWhenAvailable"
  >
    <div class="flex items-start justify-between gap-4">
      <div class="flex-1">
        <div class="flex items-center gap-2">
          <h3 class="text-lg font-semibold text-white">{{ displayName }}</h3>
          <span @click.stop>
            <RuleReferenceLink :reference-number="props.referenceNumber" :page="props.rulePage" />
          </span>
        </div>

        <div role="status" aria-live="polite" aria-atomic="true">
          <p v-if="conflictInfo?.message" :id="`${props.ruleKey}-description`" class="text-white/50 mt-1 italic">
            {{ conflictInfo.message }}
          </p>
          <p v-else :id="`${props.ruleKey}-description`" class="text-white/70 mt-1">
            {{ props.description }}
            <span v-if="willDisableNames.length" class="text-yellow-400/80">
              Disables: {{ willDisableNames.join(', ') }}.
            </span>
          </p>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        :aria-checked="props.value"
        :aria-label="`Toggle ${displayName}`"
        :aria-describedby="`${props.ruleKey}-description`"
        v-bind="unavailableAttributes(unavailable)"
        class="shrink-0 mt-1 relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black/50 aria-disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:focus-visible:opacity-100"
        :class="props.value ? 'bg-green-600' : 'bg-white/20'"
        @click.stop="toggleWhenAvailable"
      >
        <span
          class="inline-block h-4 w-4 transform rounded-full bg-white transition-transform"
          :class="props.value ? 'translate-x-6' : 'translate-x-1'"
        />
      </button>
    </div>
  </div>
</template>
