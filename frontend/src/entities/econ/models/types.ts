export type { TechDefinition } from '@/shared/models/generated/tech-definition'
export { TechKey } from '@/shared/models/generated/tech-key'
export type { EconRoundTransaction } from '@/shared/models/generated/econ-round-transaction'
export type { TechUpgrade } from '@/shared/models/generated/tech-upgrade'
export type { GetTechDefinitionsResponse } from '@/shared/models/generated/get-tech-definitions-response'

import type { EconRoundTransaction } from '@/shared/models/generated/econ-round-transaction'
import type { TechDefinition } from '@/shared/models/generated/tech-definition'
import type { TechUpgrade } from '@/shared/models/generated/tech-upgrade'

/** The econ round being entered. It gets its round number when it's committed. */
export type EconRoundDraft = Omit<EconRoundTransaction, 'round'>

/** A finished econ round. Neither it nor its upgrades ever change. */
export interface CommittedEconRound extends Readonly<Omit<EconRoundTransaction, 'techUpgrades'>> {
  readonly techUpgrades: readonly Readonly<TechUpgrade>[]
}

/** The finished econ rounds, oldest first. */
export interface EconHistory {
  readonly econRoundTransactions: readonly CommittedEconRound[]
}

export interface TechStateEntry {
  definition: TechDefinition
  currentLevel: number
  stagedLevel: number
}
