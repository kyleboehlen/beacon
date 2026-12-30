# Plan: Econ Tab (Issue #74)

Issue #74 ("Econ tab - Econ phase wizard layout - with steps") is delivered in phases. Each phase after Phase 1 has its own child issue. Before a phase starts, run the `implementation-plan` skill on its issue to write `.aiassistant/plans/<issue>-<slug>.md`, then run it with `execute-plan`. The issue bodies are the starting point for that plan, not the final plan.

| Phase | Scope | Tracking | Status |
|---|---|---|---|
| 1 | Static tech tree on the dashboard + econ wizard scaffold | PR #110 | Done |
| 1.4 | Fix failing HTTP tests (`rules.http`, 6 of 9) so the Definition of done can pass | #117 | Planned: `.aiassistant/plans/117-rules-merge-on-write.md` |
| 1.5 | Store architecture refactor: single ownership, append-only transaction log | #114 | Planned: `.aiassistant/plans/114-store-architecture.md` (3 PRs) |
| 2a | Econ wizard: tech upgrade step rules | #115 (blocked by #114) | Not started |
| 2b | Econ wizard: 7-step layout | #116 (blocked by #114) | Not started |

---

## Definition of done (every phase)

A phase is not ready for PR until all three test containers pass:

| Container | Covers | How to check |
|---|---|---|
| `beacon-vitest` | Frontend unit tests (watch mode) | `docker logs beacon-vitest --tail 100` (see `.agents/commands/vitest.md`) |
| `beacon-xunit` | Backend unit tests (watch mode) | `docker logs beacon-xunit --tail 100` (see `.agents/commands/xunit.md`) |
| `beacon-http-test-dev` | Backend HTTP API tests | restart `http-test`, then `docker logs beacon-http-test-dev --tail 100` (see `.agents/commands/http-tests.md`, `backend/Http/README.md`) |

New behavior gets tests in the matching container per `.aiassistant/rules/testing-conventions.md`. A failing container blocks the phase even if the failure predates it; fix it or open a ticket and get explicit sign-off.

Every phase must also meet:

- **Accessibility:** WCAG 2.1 AA for every `.vue` change, per `.agents/commands/accessibility.md`. The phase plan lists the concrete requirements per step.
- **Docs:** every architectural decision is reflected in the README that governs it (`.agents/DOCS-INDEX.md`), in the same step as the code.
- **Review:** `improve-codebase-architecture` at the start and end of the phase, `beacon-code-review` (Standards, Spec, Docs, Accessibility) before pushing, and CodeRabbit (`@coderabbitai review`) triaged on the PR before merge.
- **Manual tests:** the user runs each step's manual tests before committing it.

---

## Store architecture (agreed design, implemented in #114)

Every piece of state falls into one of four kinds, and each fact has exactly one owner.

| Kind | Examples | Owner | Mutability |
|---|---|---|---|
| Reference data | locked rules, filtered tech definitions | `_game` | Immutable after rules lock |
| History | finished econ rounds, each with the tech bought in it (later: ship purchases, and tech gained for free, #59) | owning entity (econ, later tech and units) | Append-only |
| Draft | the econ round being entered, with its staged upgrades | owning entity | Editable / discardable |
| Derived | `techState`, `cpBalance`, current round number | `computed` in the store that owns the inputs; cross-domain → `_game` | Never stored |

- `rulesConfigStore` is the rules **draft**. `lockRulesConfig` is the commit. After lock, all game logic reads `game.rules`.
- `_game` owns reference data because multiple domains need it (econ and the future ships store both need tech definitions).
- `cpBalance` lives in `_game` because it spans domains (upgrades now, ship purchases later). It is the running total of transactions: anything that moves CP is recorded in a transaction, so carry-over is never stored or recalculated per round.
- Entity stores never read `_game`. `_game` hydrates them (`loadGame`) and assembles the `Game` document from them (`toGame`).
- The backend `Game` is one Mongo document replaced whole, so the whole game is the unit of persistence. Saving it through `_game`, and persisting only the econ draft on its own, come with #119 (moved out of #114 on 2026-12-23).
- The econ draft is never part of the `Game` document.

---

## Phase 1 — Done (PR #110)

Original goal: load tech definitions, filter them by locked rules, show the tech tree on the dashboard.

| Step | Outcome |
|---|---|
| Econ catalog store | Done differently: `fetchTechDefinitions` lives in `useEconStore`, no separate catalog store |
| `_game` types cleanup | Done differently: `TechStateEntry` lives in econ; duplicate node types removed |
| `lockRulesConfig()` | Done. `useGameStore.spec.ts` was **not** written; moved to #114 |
| RulesWizard → `lockRulesConfig` | Done |
| Tech tree feature | Done as `TechTreeChart`, with read/edit modes |
| DashboardPanel three states | Done |

Also delivered (originally planned for Phase 2): econ wizard scaffold in `EconPanel` (Income, Technology, Summary steps), tech staging in edit mode, round commit.

### Stopgaps shipped in PR #110 (removed by #114)

- `useEconStore` persists its full state with a custom `Map` serializer (#114 removes the serializer; #119 narrows it to the draft)
- `_game.techState` duplicates `econStore.techState`, reading `game.techDefinitions`
- `gameStore.econ` facade forwards econ state via `computed` wrappers (fixed a stale-object bug; the facade shape itself is revisited in #114)

---

## Phase 1.4 — Fix failing HTTP tests (#117)

Container status as of 2026-12-12: `beacon-vitest` 35/35, `beacon-xunit` 10/10, `beacon-http-test-dev` **6 of 9 failing** in `backend/Http/rules.http`, with the backend and MongoDB healthy.

**Root cause:** commit 03f78ce made `Key` required on `RuleOption<T>` (`backend/Features/Rules/Models/RulesConfig.RuleOption.cs:16`, `[BsonIgnore] public required RuleKey Key { get; init; }`). The `rules.http` payloads predate it and send only `{ "value": true }`, so Create returns 400 (missing required property `key`). Get, Update and Delete never run because `createdRulesConfigId` is never set. The incompatible-rules and requires-violation tests get the 400 instead of `success: false`, so rule-relationship validation is currently untested.

**Decided (2026-12-12):** Create and Update merge the request onto the server's default rules config (reusing `MergeWithDefaults`), so clients only supply values and status. `Key` stops being required. This also closes a bypass where a client could send `"ruleRelationships": []` to skip validation. The values-only request contract is deferred to #118.

Full plan: `.aiassistant/plans/117-rules-merge-on-write.md` (one PR, two commits).

## Phase 1.5 — Store architecture refactor (#114)

Implements the design above. Summary of steps (full plan in #114):

1. `_game` owns `rules` and `techDefinitions`; single `techState` in `_game`
2. Econ store owns only its history and draft; `hydrate`, `toSnapshot`, `discardEconRoundDraft`, `commitEconRoundDraft`; upgrades held inside their round; round number derived
3. `_game.loadGame()` / `toGame()`; no copying arrays into `game`
4. Remove the `Map` serializer (saving through `_game` moved to #119)
5. Nothing reads `rulesConfigStore` after lock
6. The `gameStore.econ` facade is removed; features call the econ store directly
7. `cpBalance` is the sum of transactions, from one derivation shared with `techState`
8. Add `useGameStore.spec.ts`; tests seed via `loadGame`/actions, not internal mutation
9. **Game store architecture docs must be correct.** `frontend/src/entities/README.md` and `frontend/src/entities/_game/README.md` must describe the design above: the four kinds of state, `_game` owning reference data, `loadGame`/`toGame` hydration, CP as the sum of transactions, and `game.rules` as truth after lock. Each doc changes in the same step as the code it describes, not in a final docs step. Check `backend/ProjectStructure.md` ("Game as Orchestrator") still matches the frontend description. An ADR records CP as the sum of transactions; the game-persistence ADR comes with #119.

---

## Phase 2a — Tech upgrade step rules (#115)

- Move purchasability out of `TechTreeChart` into `_game.techState`
- CP affordability check; block commit on negative CP
- Use `def.maxLevel` directly
- Only one level per tech can be bought per econ phase (9.1). Space wrecks add free levels on top, saved separately (#59)

## Phase 2b — 7-step layout (#116)

1. Colony Income (manual, temporary)
2. Mineral Income
3. Maintenance (informational)
4. Bid
5. Tech Upgrades
6. Place Units (informational)
7. Colony Growth (informational)

Round number derived; cancel discards the draft.

---

## Deferred (no ticket yet)

- Ship store and ship purchasing (feeds `cpBalance`)
- Auto-calculated maintenance from fleet state
- Colony state tracking (replaces manual colony income)
- Game backend API (controller + `GameService` are placeholders)
- Alternate Empires faction gate (MissileBoats, Jamming, FastBattleCruiser)
