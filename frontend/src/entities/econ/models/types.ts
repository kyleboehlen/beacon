export type { TechDefinition } from '@/shared/models/generated/tech-definition'
export { TechKey } from '@/shared/models/generated/tech-key'
export type { EconTransaction } from '@/shared/models/generated/econ-transaction'
export type { TechUpgradeTransaction } from '@/shared/models/generated/tech-upgrade-transaction'
export type { GetTechDefinitionsResponse } from '@/shared/models/generated/get-tech-definitions-response'

import type { EconTransaction } from '@/shared/models/generated/econ-transaction'
import type { TechDefinition } from '@/shared/models/generated/tech-definition'
import type { TechUpgradeTransaction } from '@/shared/models/generated/tech-upgrade-transaction'

export type EconRoundDraft = Omit<EconTransaction, 'round'>

export type StagedUpgrade = Omit<TechUpgradeTransaction, 'round'>

/** The committed transactions, which never change. */
export interface EconHistory {
  readonly econRounds: readonly Readonly<EconTransaction>[]
  readonly techUpgrades: readonly Readonly<TechUpgradeTransaction>[]
}

export interface TechStateEntry {
  definition: TechDefinition
  currentLevel: number
  stagedLevel: number
}
