# Game Entity - Orchestrator Store

## Overview

The `_game` entity is the **orchestrator** for the entire game. The `_` prefix indicates its special role and keeps it at the top of the entities folder.

## Rules

### ✅ `_game` Store CAN:
- Use multiple other stores.
- Coordinate actions across multiple domains
- Call actions on other entity stores

### ❌ `_game` Store CANNOT:
- Forward another store's state or actions. Code that needs only one domain calls that entity's store directly.

### ❌ Other Stores CANNOT:
- Use multiple stores
- Coordinate between different stores
- Call actions on other entity stores

### Key Rule:
**If an action affects multiple stores, it MUST go through the game store. If it affects only one, call that entity's store.**

For example, staging a tech upgrade is `econStore.stageUpgrade()`, but committing an econ round also updates the game, so it is `gameStore.commitEconRound()`.

### Transactions and Derivation
- UI writes drafts (econ round inputs, staged upgrades) through the owning entity's store, and commits rounds and locks rules through `_game`.
- Derived state should be computed from transaction history and staged transactions, not manually mutated snapshots.
- `_game` coordinates transaction flows, while domain-specific derived state (for example econ tech state) stays in the owning entity store.

---

**Bottom line:** `_game` is the only store allowed to orchestrate multiple domains. All other stores focus on their own domain only.
