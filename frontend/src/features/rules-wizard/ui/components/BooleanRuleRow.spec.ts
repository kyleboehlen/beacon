import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import BooleanRuleRow from './BooleanRuleRow.vue'
import { RuleCategory, RuleKey, RuleRelationType, useRulesConfigStore } from '@/entities/rules'
import type { RuleOption, RulesConfig } from '@/entities/rules'

const makeRule = (key: RuleKey, value: boolean): RuleOption<boolean> => ({
  key,
  value,
  description: '',
  category: RuleCategory.Optional,
  referenceNumber: '',
  rulePage: 0,
})

// Replicators is on, which rules out Terraforming Nebulae. Boarding Ships is off, which Security Forces requires
const rulesConfig = {
  replicators: makeRule(RuleKey.Replicators, true),
  terraformingNebulae: makeRule(RuleKey.TerraformingNebulae, false),
  securityForces: makeRule(RuleKey.SecurityForces, false),
  boardingShips: makeRule(RuleKey.BoardingShips, false),
  ruleRelationships: [
    { source: RuleKey.Replicators, target: RuleKey.TerraformingNebulae, type: RuleRelationType.Incompatible },
    { source: RuleKey.SecurityForces, target: RuleKey.BoardingShips, type: RuleRelationType.Requires },
  ],
} as unknown as RulesConfig

describe('BooleanRuleRow', () => {
  enableAutoUnmount(afterEach)

  beforeEach(() => {
    setActivePinia(createPinia())
    useRulesConfigStore().setRulesConfig(rulesConfig)
  })

  const mountRow = (props: { ruleKey?: RuleKey; enabled: boolean; locked?: boolean }) => {
    const wrapper = mount(BooleanRuleRow, {
      props: {
        ruleKey: RuleKey.TerraformingNebulae,
        value: false,
        description: 'Miners generate CP in nebulae',
        referenceNumber: '34.0',
        rulePage: 30,
        locked: false,
        ...props,
      },
    })
    return { wrapper, ruleSwitch: wrapper.get('[role="switch"]') }
  }

  describe.each([
    ['not enabled', { enabled: false }],
    ['locked', { enabled: true, locked: true }],
  ])('while %s', (_state, props) => {
    it('marks the switch unavailable without taking it out of Tab order', () => {
      const { ruleSwitch } = mountRow(props)

      expect(ruleSwitch.attributes('aria-disabled')).toBe('true')
      expect(ruleSwitch.attributes('disabled')).toBeUndefined()
      expect(ruleSwitch.attributes('aria-checked')).toBe('false')
    })

    it('does not toggle on a click on the switch or its row', async () => {
      const { wrapper, ruleSwitch } = mountRow(props)

      await ruleSwitch.trigger('click')
      await wrapper.trigger('click')

      expect(wrapper.emitted('toggle')).toBeUndefined()
      expect(ruleSwitch.attributes('aria-checked')).toBe('false')
    })
  })

  describe('while enabled', () => {
    it('does not mark the switch unavailable', () => {
      const { ruleSwitch } = mountRow({ ruleKey: RuleKey.BoardingShips, enabled: true })

      expect(ruleSwitch.attributes('aria-disabled')).toBeUndefined()
      expect(ruleSwitch.attributes('disabled')).toBeUndefined()
    })

    it.each(['switch', 'row'])('emits toggle once on a click on the %s', async (target) => {
      const { wrapper, ruleSwitch } = mountRow({ ruleKey: RuleKey.BoardingShips, enabled: true })

      await (target === 'switch' ? ruleSwitch : wrapper).trigger('click')

      expect(wrapper.emitted('toggle')).toEqual([[RuleKey.BoardingShips]])
    })
  })

  it.each([
    [RuleKey.TerraformingNebulae, 'Incompatible with Replicators'],
    [RuleKey.SecurityForces, 'Requires Boarding Ships'],
  ])('describes the unavailable switch of rule %i with "%s"', (ruleKey, message) => {
    const { wrapper, ruleSwitch } = mountRow({ ruleKey, enabled: false })

    const description = wrapper.get(`[id="${ruleSwitch.attributes('aria-describedby')}"]`)

    // The rule names come with a leading space, which the page collapses
    expect(description.text().replace(/\s+/g, ' ')).toBe(message)
  })
})
