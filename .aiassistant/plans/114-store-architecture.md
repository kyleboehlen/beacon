e# Plan: Store architecture — single ownership and immutable, game-driven persistence (#114)

## Goal
Every fact in the frontend game state has exactly one owner. The persisted game holds only reference data (locked rules, filtered tech definitions) and **committed** transactions, which are immutable once committed. Drafts (the econ round in progress) never enter the game; they survive a reload through econ's own local draft storage. `_game` coordinates only actions and derived state that span domains, and features call entity stores directly for single-domain actions. The game store architecture docs describe all of this accurately.

## Links
- Issue: #114 (parent: #74). Merges after #117, which makes the HTTP container green.
- Parent plan: `.aiassistant/plans/74-econ-tech-tree-dashboard.md` (Phase 1.5)
- Architecture scan: candidates A (Game document as the persistence module), B (remove the `gameStore.econ` facade), C (one rule lookup) and D (one upgrade-cost derivation) adopted; E (`rulesForCategory`) rejected
- Follow-ups: #119 (backend Game API + save status UI), #120 (audit/correction transactions), #115 / #116 (Phase 2)

## Out of scope
- Backend Game endpoints, the API adapter, the save status indicator and retry UI → #119
- Correcting committed transactions → #120 (for now, users are assumed not to make mistakes)
- Multiple levels of one tech per round → #115 (current one-per-tech staging rule is kept)
- `rulesForCategory` returning a new computed per call → rejected, no ticket

## Decisions
- **Four kinds of state.** Reference data is owned by `_game` and immutable after the rules lock. The committed log is owned by the domain entity and append-only. The draft is owned by the domain entity and editable or discardable. Derived state is `computed` and never stored; when it spans domains, it lives in `_game`.
- **`_game` owns reference data** (`rules`, `techDefinitions`), because several domains need it (econ now, ships later). Entity stores never read `_game`; `_game` hydrates them.
- **After the rules lock, `game.rules` is the only source of truth.** `rulesConfigStore` is the rules wizard's draft and is cleared once the lock succeeds.
- **The `gameStore.econ` facade is removed.** It was pure forwarding (a Middle Man) and caused the stale-object bug. This reverses the current `_game/README.md` line about orchestration facades.
- **Persistence is whole-document and immutable.** `toGame()` assembles reference data plus committed transactions, never drafts. The persistence adapter `saveGame(game)` rejects a save unless the stored transaction log is a prefix of the incoming one (unchanged, same order), and accepts appended transactions only. Re-saving an identical game is a no-op. #119's backend enforces the same rule. No version field is needed; the prefix check catches divergent tabs.
- **Saving is triggered by commits** (`lockRulesConfig`, `commitEconRound`), not by watching state. The store commits and freezes first, then saves. A failed save leaves the commit in place and marks `saveStatus = 'failed'`; the retry and UI come with #119.
- **The econ draft persists to econ's own localStorage entry** (draft fields only, under a new key so old full-store data is never hydrated).
- **No migration of old saved data:** saved games in the browser reset once.
- **A new ADR** (the next number in `docs/adr/`) "The Game document is the unit of persistence; committed transactions are immutable" (step 12).

## Docs to update
| Doc | Change | Step |
|---|---|---|
| `frontend/src/entities/_game/README.md` | Remove the "orchestration facades (`gameStore.econ.*`)" rule; say features call entity stores for single-domain actions and `_game` only for cross-domain ones | 3 |
| `frontend/src/entities/README.md` | The four kinds of state; committed transactions are frozen/append-only; drafts are entity-owned; hydration via `hydrate()` only from `_game` | 7 |
| `frontend/src/entities/_game/README.md` | `_game` owns reference data; `loadGame`/`toGame`; `game.rules` is the truth after lock; one derivation for tech levels/spend | 10 |
| `backend/ProjectStructure.md` | Check "Game as Orchestrator" still matches the frontend description; change only if it disagrees | 10 |
| `docs/adr/<next number>-game-document-persistence.md` | New ADR (whole-document saves, prefix-immutability rule, drafts never persisted, commits trigger saves) | 12 |
| `frontend/src/entities/_game/README.md` | Persistence section: adapter, commit-triggered saves, link to the game-persistence ADR | 12 |
| `frontend/src/entities/README.md` | Draft persistence belongs to the owning entity's own storage | 13 |
| `.agents/DOCS-INDEX.md` | List `docs/adr/0001-...` | 12 |

## Accessibility requirements
No new UI. Steps 3, 4 and 6 change `.vue` script bindings only (no new elements). The `beacon-code-review` Accessibility axis still runs on every touched `.vue` file. Problems it finds that predate #114 are ticketed, not fixed here. The save status indicator (with its `role="status"` / `aria-live` requirements) is #119.

## Resolved: resuming a draft after reload (Q19)
`EconPanel`'s `isWizardOpen` is component state, so after a reload the wizard is closed. **Decided (2026-12-12):** if a non-empty draft exists, the button reads "Resume Econ Round" and opens the wizard on that draft; "Cancel Round" is the only way to discard a draft. With no draft, the button reads "New Econ Round".

## PRs
| PR | Steps | Branch | Merges after |
|---|---|---|---|
| 1 — Rule lookup in the rules entity | 1–2 | `114-1-rule-lookup` | #117 |
| 2 — Remove the `gameStore.econ` facade | 3 | `114-2-remove-econ-facade` | PR 1 |
| 3 — Econ owns its log and draft | 4–7 | `114-3-econ-log-and-draft` | PR 2 |
| 4 — `_game` owns reference data | 8–10 | `114-4-game-reference-data` | PR 3 |
| 5 — Immutable, commit-triggered persistence | 11–14 | `114-5-game-persistence` | PR 4 |

## Steps

### Step 1 — Rules entity exports a rule lookup (PR 1)
**Goal:** a pure `findRuleOption(rules: RulesConfig, key: RuleKey): RuleOption<boolean> | undefined`, exported from `@/entities/rules`, built on the existing `buildRuleMap` logic.

**Files:** `frontend/src/entities/rules/models/ruleLookup.ts` (new), `frontend/src/entities/rules/models/useRulesConfigStore.ts` (use it), `frontend/src/entities/rules/index.ts`

**Seams (pre-agreed):**
- `findRuleOption` (vitest) — catches lookup by key with a plain rules object; misses store reactivity (covered by the existing store spec)

**Automated tests:**
- `beacon-vitest`: finds an option by key; returns `undefined` for a key the config doesn't have; ignores non-rule properties (`id`, `status`, `ruleRelationships`). Existing `useRulesConfigStore.spec.ts` stays green.
- `beacon-xunit`: N/A · `beacon-http-test-dev`: N/A

**Accessibility:** N/A · **Docs:** N/A

**Manual tests (user):** N/A (no behavior change)

**Suggested commit message:** Export findRuleOption from the rules entity

### Step 2 — `_game` gates tech definitions with the rule lookup (PR 1)
**Goal:** `filterTechDefinitionsByRules` uses `findRuleOption` instead of scanning `Object.values(rulesConfig)`. Behavior unchanged.

**Files:** `frontend/src/entities/_game/models/useGameStore.ts`, `frontend/src/entities/_game/models/useGameStore.spec.ts` (new)

**Seams (pre-agreed):**
- `useGameStore.lockRulesConfig()` with the rules and econ APIs mocked at `vi.mock` (vitest) — catches which tech definitions end up on `game.techDefinitions`; misses the HTTP layer

**Automated tests:**
- `beacon-vitest` (characterization first, then refactor): ungated tech kept; gated tech kept when the gate rule is on; gated tech with `gatedFromLevel` kept when the rule is off; gated tech without `gatedFromLevel` dropped when the rule is off; tech gated on a rule missing from the config dropped.

**Accessibility:** N/A · **Docs:** N/A

**Manual tests (user):**
1. **Do:** New scenario → rules wizard with Alternate Empires off → complete. → **Expect:** dashboard tech tree has no Missile Boats, Jamming or Fast Battle Cruiser rows.

**Suggested commit message:** Gate tech definitions with findRuleOption

### Step 3 — Remove the `gameStore.econ` facade (PR 2)
**Goal:** `EconPanel` and `TechTreeChart` call `useEconStore` for single-domain econ actions (set mineral/colony income, set bid, stage/unstage, start/cancel round). The round commit stays `gameStore.commitEconRound()`. The `econ` facade is deleted from `_game`.

**Files:** `useGameStore.ts`, `frontend/src/widgets/econ-panel/ui/EconPanel.vue` + spec, `frontend/src/features/tech-tree/ui/TechTreeChart.vue` + spec, `frontend/src/entities/_game/README.md`

**Seams (pre-agreed):**
- Component specs for `EconPanel` and `TechTreeChart` (vitest) — catch that UI events reach the right store action; miss store internals

**Automated tests:**
- `beacon-vitest`: red first by pointing the existing spies at `useEconStore` (and `gameStore.commitEconRound` for commit) instead of `gameStore.econ`; green after the components switch. The new mineral-income regression test from PR #110 keeps passing.

**Accessibility:** script-only change; no new requirements.

**Docs:** `_game/README.md` facade rule (see Docs to update).

**Manual tests (user):**
1. **Do:** Open the econ wizard, enter mineral income 7, colony income 3 and bid 2, stage one tech upgrade, then finish. → **Expect:** the inputs show what you typed, the summary shows the same values, and after finishing the dashboard tech tree shows the upgrade.
2. **Do:** Open the wizard again and press Cancel Round. → **Expect:** the wizard closes; reopening shows empty inputs.

**Suggested commit message:** Remove the gameStore.econ facade in favor of direct econ store calls

### Step 4 — Derive the current round number (PR 3)
**Goal:** econ exposes `currentRound` (`econRounds.length + 1`). The draft no longer stores `round`; commit stamps it.

**Files:** `frontend/src/entities/econ/models/useEconStore.ts` + spec, `frontend/src/entities/econ/models/types.ts` (draft type, for example `EconRoundDraft`), `EconPanel.vue` (header binding), `useGameStore.ts` (if it reads `activeRound.round`)

**Seams (pre-agreed):**
- `useEconStore` public interface (vitest) — catches round numbering across commits; misses UI

**Automated tests:**
- `beacon-vitest`: `currentRound` is 1 initially, 2 after one commit; committed rounds carry sequential round numbers; tech upgrades committed in a round carry that round number.

**Accessibility:** binding change only. **Docs:** N/A

**Manual tests (user):**
1. **Do:** Commit two econ rounds. → **Expect:** the wizard header reads "Econ Round 1", then "Econ Round 2", then "Econ Round 3" when opened again.

**Suggested commit message:** Derive the current econ round from the committed log

### Step 5 — Staged upgrades as an array (PR 3)
**Goal:** `pendingUpgrades` (a `Map` keyed by `tech:spaceWreck`) becomes `stagedUpgrades`, an array. The existing rule is kept: one staged upgrade per tech per space-wreck flag. The custom `Map` serializer goes away.

**Files:** `useEconStore.ts` + spec, `useGameStore.ts` (readers), `EconPanel.vue` (`.size` → `.length`), `TechTreeChart.spec.ts` if it seeds staging

**Seams (pre-agreed):**
- `useEconStore` public interface (vitest) — catches staging/unstaging rules; misses UI

**Automated tests:**
- `beacon-vitest`: stage adds; staging the same tech + flag twice is rejected (returns `false`); same tech with the other space-wreck flag is allowed; unstage removes only the matching entry.

**Accessibility:** binding change only. **Docs:** N/A

**Manual tests (user):**
1. **Do:** In the econ wizard, stage an upgrade, unstage it, stage it again, then reload the page and reopen the wizard. → **Expect:** staging toggles correctly and no console errors appear after reload.

**Suggested commit message:** Store staged tech upgrades as an array

### Step 6 — Discard the draft explicitly (PR 3)
**Goal:** econ gets `discardDraft()`; `createNewRound()` is removed. Per Q19: when a non-empty draft exists, `EconPanel` offers "Resume Econ Round" instead of "New Econ Round", and "Cancel Round" calls `discardDraft()`.

**Files:** `useEconStore.ts` + spec, `EconPanel.vue` + spec

**Seams (pre-agreed):**
- `useEconStore` public interface; `EconPanel` component spec (vitest)

**Automated tests:**
- `beacon-vitest`: `discardDraft` resets draft inputs and staged upgrades and leaves the committed log untouched; `EconPanel` shows "Resume Econ Round" when the draft is non-empty and opens it unchanged; Cancel discards.

**Accessibility:** the button keeps its element and focus behavior; only its label text changes. The label must describe the action ("Resume Econ Round") for screen readers.

**Docs:** N/A

**Manual tests (user):**
1. **Do:** Start a round, enter income, close the wizard with Cancel. → **Expect:** reopening starts empty, labelled "New Econ Round".
2. **Do:** Start a round, enter income, reload the page. → **Expect:** after step 13 lands, the button reads "Resume Econ Round" and reopens with your values. Before step 13, the draft isn't persisted yet, so this check belongs to PR 5.

**Suggested commit message:** Replace createNewRound with discardDraft and resume existing drafts

### Step 7 — Committed econ transactions are immutable (PR 3)
**Goal:** `commitActiveRound` becomes `commitDraft()`, which appends frozen, `readonly`-typed entries. Add `hydrate({ econRounds, techUpgrades })` (replaces the log, frozen) and `toSnapshot()` (committed log only). Rename `clearEconState` to `clear()`. There are no actions that edit or delete committed entries.

**Files:** `useEconStore.ts` + spec, `types.ts` (readonly types), `useGameStore.ts` (call sites), `frontend/src/entities/README.md`

**Seams (pre-agreed):**
- `useEconStore` public interface (vitest)

**Automated tests:**
- `beacon-vitest`: commit appends and clears the draft; earlier entries are unchanged after later commits; committed entries are frozen (`Object.isFrozen`); `toSnapshot()` contains no draft data; `hydrate()` replaces the log and leaves the draft alone.

**Accessibility:** N/A · **Docs:** `entities/README.md` (see Docs to update)

**Manual tests (user):**
1. **Do:** Commit a round, then open Vue devtools and try editing a committed round's `mineralIncome`. → **Expect:** the value doesn't change.

**Suggested commit message:** Make committed econ transactions immutable with commitDraft, hydrate and toSnapshot

### Step 8 — `_game` is the only owner of tech definitions (PR 4)
**Goal:** delete `econStore.techDefinitions`, `econStore.techState` and `setTechDefinitions`. `econStore.fetchTechDefinitions()` returns definitions without storing them. `_game.techState` (from `game.techDefinitions`) is the only one.

**Files:** `useEconStore.ts` + spec, `useGameStore.ts` + spec, `TechTreeChart.spec.ts`, `DashboardPanel.spec.ts`

**Seams (pre-agreed):**
- `useGameStore` public interface; component specs (vitest)

**Automated tests:**
- `beacon-vitest`: `lockRulesConfig` puts filtered definitions only on `game.techDefinitions`; `techState` reflects committed + staged levels; econ store has no tech definition state.

**Accessibility:** N/A · **Docs:** N/A

**Manual tests (user):**
1. **Do:** New scenario → lock rules → open the econ wizard's technology step. → **Expect:** the same techs as the dashboard tree.

**Suggested commit message:** Make _game the only owner of tech definitions

### Step 9 — One derivation of tech levels and spend (PR 4)
**Goal:** a single derivation in `_game` produces each tech's committed level, staged level and CP spend (space wrecks free). `techState` and the econ-spend part of `cpBalance` both read it.

**Files:** `useGameStore.ts` + spec

**Seams (pre-agreed):**
- `useGameStore.techState` and `useGameStore.cpBalance` (vitest)

**Automated tests:**
- `beacon-vitest` (characterization first): CP = income − upgrade costs for committed rounds + current draft income − staged costs; the second upgrade of a tech uses the second cost; staged costs index after committed ones; space-wreck upgrades cost 0; `techState` levels match.

**Accessibility:** N/A · **Docs:** N/A

**Manual tests (user):**
1. **Do:** Commit a round with income 10 and one Attack upgrade (cost per the tree), then start a round with income 5 and stage a second Attack upgrade. → **Expect:** the summary's CP balance equals 10 − first cost + 5 − second cost.

**Suggested commit message:** Derive tech levels and upgrade spend in one place

### Step 10 — `loadGame` / `toGame` and no copying (PR 4)
**Goal:** `game` holds only `id`, `rules`, `techDefinitions`, `createdAt` and `updatedAt`. `loadGame(game: Game)` sets them and calls `econStore.hydrate(...)`. `toGame(): Game` assembles reference data plus `econStore.toSnapshot()`. `commitEconRound` stops copying arrays into `game`. Component specs seed state through `loadGame` and store actions only.

**Files:** `useGameStore.ts` + spec, `TechTreeChart.spec.ts`, `DashboardPanel.spec.ts`, `EconPanel.spec.ts`, `_game/README.md`, `backend/ProjectStructure.md` (check)

**Seams (pre-agreed):**
- `useGameStore` public interface; component specs (vitest)

**Automated tests:**
- `beacon-vitest`: `loadGame` → `toGame` round trip is equal; `toGame()` never contains draft inputs or staged upgrades; after `commitEconRound`, the new round and upgrades appear in `toGame()`; specs no longer write to `gameStore.game.*` or econ internals directly.

**Accessibility:** N/A · **Docs:** `_game/README.md`; check `ProjectStructure.md` (see Docs to update)

**Manual tests (user):**
1. **Do:** Commit two rounds with upgrades. → **Expect:** dashboard tech tree and CP balance are correct after each commit.

**Suggested commit message:** Add loadGame and toGame so _game assembles the Game document instead of copying

### Step 11 — Local game persistence adapter (PR 5)
**Goal:** a localStorage-backed adapter implementing a `GamePersistence` interface: `saveGame(game: Game): Promise<void>`, `loadGame(): Promise<Game | null>` and `clearGame(): Promise<void>`. `clearGame` exists because saving an empty game can't replace a saved one: the prefix check rejects it. The interface is async even though localStorage isn't, so #119's backend adapter implements the same interface and `_game` doesn't change. `saveGame` rejects any save whose stored transaction log isn't a prefix of the incoming one, accepts appended transactions, and treats an identical save as a no-op.

**Files:** `frontend/src/entities/_game/models/localGamePersistence.ts` (new) + spec

**Seams (pre-agreed):**
- The adapter's `saveGame` / `loadGame` (vitest, with an in-memory `Storage`) — catches the immutability rule and round trips; misses `_game` wiring

**Automated tests:**
- `beacon-vitest`: empty storage resolves `null`; save → load round trip; a rejected save rejects the promise; appending a round saves; changing a stored round is rejected; reordering is rejected; removing a stored transaction is rejected; identical re-save is a no-op; after `clearGame`, `loadGame` resolves `null` and a save with a new transaction log is accepted.

**Accessibility:** N/A · **Docs:** N/A

**Manual tests (user):** N/A (not wired up yet)

**Suggested commit message:** Add a local game persistence adapter that only accepts appended transactions

### Step 12 — `_game` saves on commit and loads on startup (PR 5)
**Goal:** remove `persist: true` from `_game`. `_game` takes a `GamePersistence` (local adapter by default; injectable for tests). `lockRulesConfig` and `commitEconRound` commit first, then `await persistence.saveGame(toGame())`, so `commitEconRound` becomes async; a rejected save sets `saveStatus = 'failed'` and keeps the commit. On startup `_game` awaits `persistence.loadGame()` and passes the result to its own `loadGame(game)`. While that load is pending, `_game.isRestoring` is true and the dashboard's new-scenario button is disabled, so a restore that resolves late can't overwrite a scenario started during loading. `clearGame` also awaits `persistence.clearGame()`. The legacy `game` localStorage key is removed on startup.

**Files:** `useGameStore.ts` + spec, `DashboardPanel.vue` + spec, `docs/adr/<next number>-game-document-persistence.md` (new), `_game/README.md`, `.agents/DOCS-INDEX.md`

**Seams (pre-agreed):**
- `useGameStore` public interface with a `GamePersistence` injected (vitest) — catches commit-triggered saves and reload restoration; misses real browser storage (manual tests)

**Automated tests:**
- `beacon-vitest`: a fresh store on the same storage restores rules, tech definitions, committed rounds and upgrades; drafts are never in the saved game; a save failure sets `saveStatus` and leaves the commit; `clearGame` empties the saved game; editing nothing and committing nothing triggers no save; `isRestoring` is true until the startup load resolves (or rejects) and false after. `DashboardPanel.spec.ts`: the new-scenario button is disabled while `isRestoring` is true and enabled after.

**Accessibility:** the new-scenario button uses the native `disabled` attribute while restoring (so it leaves the tab order and is announced as unavailable), and its label doesn't change. · **Docs:** the game-persistence ADR, `_game/README.md` persistence section, `DOCS-INDEX.md` (see Docs to update)

**Manual tests (user):**
1. **Do:** Lock rules, commit two rounds, reload. → **Expect:** tech tree, CP balance and round number are unchanged.
2. **Do:** In devtools → Application → Local Storage, inspect the saved game. → **Expect:** only rules, tech definitions and committed rounds/upgrades; no draft values.

**Suggested commit message:** Save the game on commit through the persistence adapter and restore it on startup

### Step 13 — Econ persists only its draft (PR 5)
**Goal:** econ's persistence keeps only the draft fields (`pick`) under a new key (for example `econ-draft`), so old full-store data is never hydrated. The legacy `econ` key is removed.

**Files:** `useEconStore.ts` + spec, `frontend/src/entities/README.md`

**Seams (pre-agreed):**
- `useEconStore` public interface with persisted storage (vitest)

**Automated tests:**
- `beacon-vitest`: after reload, the draft (income, bid, staged upgrades) is restored and the committed log comes only from `_game.loadGame`; legacy `econ` data is ignored.

**Accessibility:** N/A · **Docs:** `entities/README.md` (see Docs to update)

**Manual tests (user):**
1. **Do:** Start a round, enter income and stage an upgrade, reload. → **Expect:** "Resume Econ Round" reopens with your values (Q19).
2. **Do:** Finish the round, reload. → **Expect:** the draft is empty and the round is committed.
3. **Do:** Start a new scenario. → **Expect:** everything is cleared, draft included. Your pre-#114 saved game resets once, as decided.

**Suggested commit message:** Persist only the econ draft under its own key

### Step 14 — Clear the rules draft after lock (PR 5)
**Goal:** `lockRulesConfig` clears `rulesConfigStore` after the lock and save succeed; `game.rules` is the only copy.

**Files:** `useGameStore.ts` + spec

**Seams (pre-agreed):**
- `useGameStore.lockRulesConfig()` (vitest)

**Automated tests:**
- `beacon-vitest`: after a successful lock, `rulesConfigStore.rulesConfig` is `null` and `game.rules` holds the locked config; after a failed lock, the draft is kept.

**Accessibility:** N/A · **Docs:** N/A (covered by step 10's README)

**Manual tests (user):**
1. **Do:** Complete the rules wizard, then open Game Settings. → **Expect:** the settings placeholder shows, and the dashboard still uses your rules.

**Suggested commit message:** Clear the rules draft once rules are locked

## Definition of done
Per PR:
- [ ] `beacon-vitest`, `beacon-xunit` and `beacon-http-test-dev` all pass
- [ ] Manual tests for the PR's steps done by the user
- [ ] `beacon-code-review` against `master` done; findings fixed, ticketed or waived
- [ ] CodeRabbit review triaged

Whole plan (checked on PR 5):
- [ ] Every PR above merged
- [ ] Accessibility: no new UI; Accessibility axis has no Critical findings on touched files
- [ ] Every doc in "Docs to update" changed, and beacon-code-review Docs axis is clean
- [ ] `improve-codebase-architecture` end-of-plan scan done; findings fixed or ticketed
- [ ] No fact is stored in more than one store; nothing reads `rulesConfigStore` after lock; drafts never appear in the saved game

## Deferred
- Backend Game API, API adapter, save status UI and retry → #119
- Audit/correction transactions → #120
- Multiple levels of one tech per round → #115
