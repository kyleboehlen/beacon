# Plan: Store architecture — single ownership and an append-only transaction log (#114)

## Goal
Every fact in the frontend game state has exactly one owner. `_game` owns reference data (locked rules, filtered tech definitions). Each domain entity owns its committed transactions, which never change once committed, and its draft. Everything else, including the CP balance, is derived from transactions. `_game` coordinates only what spans domains, and features call entity stores directly for single-domain actions. The entity READMEs describe all of this accurately.

## Links
- Issue: #114 (parent: #74). #117, which it waited for, has merged.
- Parent plan: `.aiassistant/plans/74-econ-tech-tree-dashboard.md` (Phase 1.5)
- Roadmap: `.aiassistant/plans/roadmap.md` (phase 1; first ticket in the delta lane)
- Architecture scan (2026-12-12): candidates B (remove the `gameStore.econ` facade) and D (one upgrade-cost derivation) adopted; A (Game document as the persistence module) is split: `loadGame`/`toGame` here, saving in #119; C (one rule lookup) dropped; E (`rulesForCategory`) rejected. Re-run on 2026-12-23: A–E still hold, and it found two problems outside this plan. With a rule off, the tech levels it gates (`gatedFromLevel`) can still be bought; and the bid is never deducted from CP. Step 7's and step 8's tests describe today's behavior there and don't endorse it.
- Related: #116 (next in the lane), #119 (Game API), #61 (round summary and commit), #146 (refits), #118 (removes `Status` from rules configs)

## Out of scope
- Saving and loading through a `GamePersistence` adapter, commit-triggered saves, persisting only the econ draft, and the game-persistence ADR → #119. Until then, today's `persist` settings keep a reload in the same browser working.
- The carry-over limit (the forfeited amount) → #61. Refits → #146.
- Bug: tech levels blocked by a switched-off rule can still be bought (Attack 4, Fast 2, Terraform 2, Exploration 2) → #119, which rewrites that filter on the backend
- Bug: the bid is saved with the round but never deducted from CP → #116, which builds the Bid step. Step 8 leaves one place to add it.
- Blocking overspending → #115
- Free tech levels from space wrecks, on top of the one level per tech a round can buy → #59
- Correcting committed transactions → #120
- `RulesConfig.Status` and `useRulesConfigStore.setStatus` → #118. Leave them alone here; whichever of the two PRs merges second rebases.
- `shared/ui/tech-level-tree` → #100
- `findRuleOption` in the rules entity → dropped, no ticket. Its only caller would be `filterTechDefinitionsByRules`, which #119 deletes. Code that needs a rule after the lock reads it directly (for example `game.rules.msPipelines`).
- `rulesForCategory` returning a new computed per call → rejected, no ticket

## Decisions
- **Four kinds of state.** Reference data is owned by `_game` and doesn't change after the rules lock. The history (called the "log" in some steps written before 2026-12-28) is owned by the domain entity and append-only. The draft is owned by the domain entity and can be edited or discarded. Derived state is `computed` and never stored; when it spans domains, it lives in `_game`.
- **CP is the running total of transactions.** Anything that moves CP is recorded in a transaction. An econ round is one transaction, holding its income, its purchases and later the CP forfeited at its start. A refit, between econ rounds, will be its own. The running total therefore *is* the carry-over. There is no per-round opening balance, no stored carry-over, and no adjustment calculated at the end of a round. A rule that takes CP away records it in a transaction. ADR: `docs/adr/0003-cp-is-the-sum-of-transactions.md` (step 8).
- **CP above 30 is forfeited at the start of an econ round** (user, 2026-12-23; rules 7.1.1 and 7.5.2). The first thing an econ round records is its forfeited amount: whatever the CP balance has above 30, before any income. Refits (9.11.3) happen between econ rounds and are paid from the ordinary CP balance, so a player can finish a round with more than 30 CP to pay for them. There is no refit budget. #114 builds neither; it only guarantees that both can be added as transactions.
- **Transactions aren't econ-only.** Refits (#146) happen between econ rounds. Nothing in `_game` may assume that every transaction belongs to econ or is written by an econ round commit.
- **An econ round holds the tech bought in it** (user, 2026-12-28 and 2026-12-29), in one `EconRoundTransaction`. Tech gained for free (a space wreck, 6.8; capturing a colony, 21.13.5 and 21.13.6; destroying a Doomsday Machine, 29.2) will live in a separate tech store, not in econ's history, and `_game` will work out tech levels from both.
  - A space wreck roll is final, so it's its own transaction, saved as soon as the player confirms it (7.2, before any purchase). Cancelling or finishing the econ round doesn't touch it.
  - Each free gain records a round number and counts before that round's purchases, because the cost of the next level depends on the order.
  - #114 doesn't build that store; #59 does, with the space wreck step. This replaces the separate `techUpgrades` list linked by round number.
- **`_game` owns reference data** (`rules`, `techDefinitions`) because several domains need it. Entity stores never read `_game`; `_game` passes data into them.
- **After the rules lock, `game.rules` is the only source of truth.** `rulesConfigStore` is the rules wizard's draft and is cleared once the lock succeeds.
- **Separate entity stores, called directly** (user, 2026-12-23). If something touches only one domain, call that entity's store. If it touches more than one, call `_game`. So the `gameStore.econ` facade is removed: it only forwarded calls, and it caused the stale-object bug. This reverses the `_game/README.md` line about orchestration facades. Rejected: keeping the facade (every new econ, ship and fleet action would be written twice), and one store split across files (it loses entity ownership, and parallel lanes would collide in it).
- **`loadGame(game)` and `toGame()` use the backend `Game` shape exactly,** so #119 can save and load without changing `_game`.
- **The econ wizard is open exactly when there is a draft** (user, 2026-12-28; replaces the "Resume Econ Round" button from 2026-12-12). The draft is `null` until the player presses "New Econ Round". A page reload keeps the draft, so the wizard is still open afterwards. Cancelling discards the draft and finishing commits it, and both close the wizard. Rejected: working out whether a draft exists from its values, because every new input would have to be added to that check.
- **Loading a game clears every store first** (user, 2026-12-23). `loadGame` starts with `clearGame()`, so nothing from another game, drafts included, is left behind.
- **Players never see the storage mechanism** (user, 2026-12-23). No error handling or UI for a game that can't be restored; starting over gives them a new game.
- **No handling of old saved data anywhere** (user, 2026-12-24). Nothing is deployed, so no code or test covers a save written by an older version.
- **Playwright tests get their own PR** (user, 2026-12-26). They wait for #137's setup test, and steps 2–5 don't need to. They still merge before PR C, so they protect the econ flow while PR C reworks `_game`.

## Docs to update
| Doc | Change | Step |
|---|---|---|
| `frontend/src/entities/_game/README.md` | Remove the "orchestration facades (`gameStore.econ.*`)" rule. Features call entity stores for single-domain actions, and `_game` only for cross-domain ones | 1 |
| `frontend/src/entities/README.md` | Store sections only: the four kinds of state; committed transactions are frozen and append-only; drafts are entity-owned; only `_game` calls `hydrate()`. **Don't touch the API layer section**: #29 is editing it; whoever merges second rebases | 5 |
| `GLOSSARY.md` | New "Economy" section: Transaction, Econ round, Draft, Carry-over, Forfeited CP (text in step 5) | 5 |
| `frontend/src/entities/README.md`, `GLOSSARY.md` | An econ round is one transaction that includes its tech upgrades, frozen all the way down | 5b |
| `frontend/src/entities/README.md`, `GLOSSARY.md` | An econ round holds only the tech bought in it, not tech gained for free | 5c |
| `frontend/src/entities/README.md` | Remove each line of the "Three copies break this" note as its copy goes: econ's `techDefinitions` in step 7, `_game`'s log in step 9, the locked rules in `rulesConfigStore` in step 10 | 7, 9, 10 |
| `docs/adr/0003-cp-is-the-sum-of-transactions.md` | New ADR. If 0003 is taken by then, use the next free number | 8 |
| `frontend/src/entities/_game/README.md` | `_game` owns reference data; CP is the sum of transactions (link the ADR); one derivation of tech levels and spend, so "Transactions and Derivation" no longer says econ tech state stays in econ | 8 |
| `frontend/src/entities/_game/README.md` | `loadGame`/`toGame`; `_game` holds no copy of an entity's history; the Key Rule's example no longer says committing an econ round also updates the game | 9 |
| `backend/ProjectStructure.md` | Check that "Game as Orchestrator" still matches the frontend description; change it only if it disagrees | 9 |
| `frontend/src/entities/_game/README.md` | `game.rules` is the only rules source after the lock | 10 |

`AGENTS.md` and `.agents/skills/` belong to the alpha lane; this plan doesn't touch them.

## Accessibility requirements
No new elements. Steps 1–4 change `.vue` bindings only.
- The "New Econ Round" button stays the same native `<button>` in the same place in the tab order. Its visible text is its accessible name (WCAG 2.4.6, 4.1.2). No `aria-label` that differs from the visible text (2.5.3).
- Playwright tests find controls by role and accessible name. A control that can't be found that way is reported as an accessibility bug.
- The `beacon-code-review` Accessibility axis runs on every `.vue` file touched. Problems that predate #114 are ticketed, not fixed here.

## PRs
| PR | Steps | Branch | Merges after | Review risk |
|---|---|---|---|---|
| Plan — planning docs only, no code | — | `114-store-architecture-plan` | — | standard |
| A — Remove the `gameStore.econ` facade | 1 | `114-a-remove-econ-facade` | Plan | standard: only forwarding is removed; `_game` coordinates the round commit as before |
| B — Econ owns its history and draft | 2–5c | `114-b-econ-log-and-draft` | A | high: changes how rounds are committed to the transaction history, and the shape of the `Game` document |
| B2 — Playwright tests for the econ flow | 6 | `114-b2-econ-playwright` | B, and the #137 PR that adds the rules wizard setup test | standard: tests only |
| C — `_game` owns reference data | 7–10 | `114-c-game-reference-data` | B2 | high: `_game` coordination, and the math behind `cpBalance` |

Each branch is cut from the latest `origin/master` after the previous PR has merged. No stacked PRs.

## Steps

Only steps 5b and 5c change the backend, and only the shape of model classes that no endpoint uses yet, so `beacon-xunit` and `beacon-http-test-dev` get no new tests, and there are no new log lines or API error codes. They must still pass. No step adds a rule-driven value or action, so no ruletips are due.

### Step 1 — Remove the `gameStore.econ` facade (PR A)
**Goal:** `EconPanel` and `TechTreeChart` call `useEconStore` for econ-only actions and state. Committing a round stays `gameStore.commitEconRound()`. The `econ` object is deleted from `_game`.

**Files:** `frontend/src/entities/_game/models/useGameStore.ts`, `frontend/src/widgets/econ-panel/ui/EconPanel.vue` + spec, `frontend/src/features/tech-tree/ui/TechTreeChart.vue` + spec, `frontend/src/entities/_game/README.md`

**Seams (pre-agreed):**
- `EconPanel` and `TechTreeChart` component specs — catch that UI events reach the right store action; miss store internals

**Automated tests:**
- `beacon-vitest`: red first, by pointing the existing spies at `useEconStore` (and at `gameStore.commitEconRound` for the commit); green once the components switch. The mineral income regression test keeps passing.
- `beacon-playwright`: N/A (no change to the flow)

**Accessibility:** script-only change; no new requirements.

**Docs:** `_game/README.md`, facade rule.

**Manual tests (user):**
1. **Do:** Open the econ wizard, enter mineral income 7, colony income 3 and bid 2, stage one tech upgrade, then finish. → **Expect:** the summary shows the values you typed, and the dashboard tech tree shows the upgrade afterwards.
2. **Do:** Open the wizard again, enter income, press Cancel Round, then reopen it. → **Expect:** the inputs are empty.

**Suggested commit message:** #114 Remove the gameStore.econ facade in favor of direct econ store calls

### Step 2 — Derive the current round number (PR B)
**Goal:** econ exposes `currentRound` (`econRounds.length + 1`). The draft no longer stores `round`; the commit stamps it.

**Files:** `frontend/src/entities/econ/models/useEconStore.ts` + spec, `frontend/src/entities/econ/models/types.ts` (draft type `EconRoundDraft`), `EconPanel.vue` (header binding)

**Seams (pre-agreed):**
- `useEconStore` public interface — catches round numbering across commits; misses UI

**Automated tests:**
- `beacon-vitest`: `currentRound` is 1 at first and 2 after one commit; committed rounds and their tech upgrades carry the right round number.
- `beacon-playwright`: N/A (step 6 reads the header)

**Accessibility:** binding change only. **Docs:** N/A

**Manual tests (user):**
1. **Do:** Commit two rounds, opening the wizard each time. → **Expect:** the header reads "Econ Round 1", then 2, then 3.

**Suggested commit message:** #114 Derive the current econ round from the committed log

### Step 3 — Staged upgrades as an array (PR B)
**Goal:** `pendingUpgrades` (a `Map` keyed by `tech:spaceWreck`) becomes the array `stagedUpgrades`. The existing rule stays: one staged upgrade per tech per space-wreck flag. The custom `Map` serializer goes; econ uses plain `persist: true` until #119.

**Files:** `useEconStore.ts` + spec, `useGameStore.ts` (readers), `EconPanel.vue` (`.size` → `.length`), `TechTreeChart.spec.ts` if it seeds staging

**Seams (pre-agreed):**
- `useEconStore` public interface — catches the staging rules; misses UI

**Automated tests:**
- `beacon-vitest`: staging adds; staging the same tech and flag twice returns `false` and adds nothing; the same tech with the other flag is allowed; unstaging removes only the matching entry; staged upgrades survive a persist and restore round trip.
- `beacon-playwright`: N/A (covered in step 6)

**Accessibility:** binding change only. **Docs:** N/A

**Manual tests (user):**
1. **Do:** Stage an upgrade, unstage it, then stage it again. → **Expect:** the tree and the summary count follow each click, with no console errors.

**Suggested commit message:** #114 Store staged tech upgrades as an array

### Step 4 — The wizard is open exactly when there is a draft (PR B)
**Goal:** a half-entered round is only ever lost by cancelling it. `activeRound` is `null` when there is no draft. `startDraft()` creates an empty one and leaves an existing one alone; `discardDraft()` removes it and its staged upgrades. Together they replace `createNewRound()`. Entering a value, staging an upgrade or committing without a draft throws. `EconPanel` drops its own `isWizardOpen` flag and shows the wizard whenever `activeRound` isn't `null`.

**Files:** `useEconStore.ts` + spec, `useGameStore.ts` (`cpBalance` reads the draft), `EconPanel.vue` + spec, `TechTreeChart.spec.ts` (starts a draft before staging)

**Seams (pre-agreed):**
- `useEconStore` public interface, with the persistence plugin installed for the restore test — catches when a draft exists and what a discard resets
- `EconPanel` component spec — catches the wizard following the draft; misses a real reload (step 6)

**Automated tests:**
- `beacon-vitest`: there is no draft at first, after a commit or after a discard; `startDraft` creates an empty draft and leaves an existing one unchanged; each edit, and a commit, throws without a draft; `discardDraft` leaves the committed log alone; a draft survives a persist and restore round trip, even with nothing entered; the wizard is open with the draft's values when the panel mounts on one; Cancel Round discards and closes.
- `beacon-playwright`: N/A (step 6)

**Accessibility:** the button rules above.

**Docs:** N/A

**Manual tests (user):**
1. **Do:** Enter income, then reload the page and open the Econ tab. → **Expect:** the wizard is still open, on its first step, with your values. This works now, because econ still persists its whole store.
2. **Do:** Press Cancel Round, then reload. → **Expect:** the "New Econ Round" button shows both times, and pressing it opens the wizard with zeros.
3. **Do:** With the keyboard only, Tab to "New Econ Round" and press Enter. → **Expect:** the wizard opens.

**Suggested commit message:** #114 Keep the econ wizard open exactly while a round is in progress

### Step 5 — Committed transactions never change (PR B)
*Step 5b replaced this step's two lists with one, and changed the glossary's **Econ round**. The code review after it renamed the store's actions to `startEconRoundDraft`, `discardEconRoundDraft`, `commitEconRoundDraft`, `stageTechUpgrade` and `unstageTechUpgrade`; steps 2 to 5 use the older names.*

**Goal:** `activeRound` becomes `econRoundDraft`, after the glossary's word for it. `commitActiveRound` becomes `commitDraft()`, which appends frozen, `readonly`-typed entries. Add `hydrate({ econRounds, techUpgrades })` (replaces the history, frozen, and leaves the draft alone) and `toSnapshot()` (the history only). `clearEconState` becomes `clear()`. No action edits or deletes a committed entry. Entries restored from the browser are frozen too, through the persistence plugin's `afterHydrate` hook.

**Files:** `useEconStore.ts` + spec, `types.ts` (readonly types), `useGameStore.ts` and `EconPanel.vue` + spec (call sites), `TechTreeChart.spec.ts` (sets up past upgrades by committing them), `frontend/src/entities/README.md`, `GLOSSARY.md`

**Seams (pre-agreed):**
- `useEconStore` public interface, with the persistence plugin installed for the restore test — catches changed history; misses real browser storage (step 6)

**Automated tests:**
- `beacon-vitest`: a commit appends the round and its upgrades and empties the draft; earlier entries are unchanged after later commits; committed and hydrated entries are frozen (`Object.isFrozen`), including after a restore; changing the input passed to `hydrate` afterwards doesn't change the log; `toSnapshot()` contains no draft data.
- `beacon-playwright`: N/A (step 6)

**Accessibility:** N/A

**Docs:** `entities/README.md`, store sections only. `GLOSSARY.md`, "Economy":
- **Transaction:** a committed record of something that happened in a game. It never changes afterwards. _Avoid_: entry, snapshot
- **Econ round:** one player's transactions for one Economic Phase. _Avoid_: econ turn
- **Draft:** an **Econ round** the player is still entering. It can be edited or discarded. _Avoid_: pending round, active round
- **Carry-over:** the CP left after an **Econ round**, available in the next one and limited by the rules. _Avoid_: opening balance
- **Forfeited CP:** the CP above the **Carry-over** limit of 30 that a player loses at the start of an **Econ round**, before collecting income. _Avoid_: refit budget, excess

**Manual tests (user):** N/A. Writing to a committed round in the running app, before and after a reload, was checked with a script in the Playwright container.

**Suggested commit message:** #114 Make committed econ transactions immutable

### Step 5b — An econ round holds its tech upgrades (PR B)
**Goal:** `EconTransaction` becomes `EconRoundTransaction` and gains `techUpgrades`, a list of `TechUpgrade` (`tech`, `spaceWreck`; no `round`). `TechUpgradeTransaction` and `Game.techUpgrades` go. The `econRounds` list becomes `econRoundTransactions` everywhere (the `Game` document, the store and `EconHistory`), so `EconHistory` is `{ econRoundTransactions: EconRoundTransaction[] }`, still `readonly` throughout. In the store, the draft holds its own `techUpgrades`, so `stagedUpgrades` goes too, and committing adds one frozen round, its upgrades frozen with it. `hydrate` and `toSnapshot` handle `econRoundTransactions` only. `_game` works out tech levels and costs from the rounds, in order. No numbers change.

**Files:** `backend/Features/Econ/Models/Econ.cs` and `TechUpgradeTransaction.cs` (both renamed to match their classes), `backend/Features/Game/Models/Game.cs`, the generated TypeScript types (gitignored; regenerate, and delete the two old files), `useEconStore.ts` + spec, `types.ts`, `useGameStore.ts`, `useGameStore.spec.ts` (new), `EconPanel.vue` + spec, `frontend/src/entities/README.md`, `GLOSSARY.md`

**Seams (pre-agreed):**
- `useEconStore` public interface, with the persistence plugin installed for the restore test — catches what a round holds and that all of it is frozen
- `useGameStore.techState` and `useGameStore.cpBalance` — catch levels and costs that change with the new shape

**Automated tests:**
- `beacon-vitest`, characterization first, before the shape changes: over two committed rounds and a draft, tech levels and `cpBalance` come out the same (second upgrade of a tech at the second cost, space wrecks free).
- `beacon-vitest`, then red: a committed round contains its upgrades; the round, its upgrade list and each upgrade are frozen, including after a restore; the staging rules from step 3 hold on the draft's list; unstaging without a draft throws, like every other edit; discarding the draft drops its upgrades.
- `beacon-xunit`, `beacon-http-test-dev`: no new tests; both stay green.

**Accessibility:** binding change only.

**Docs:** `entities/README.md`: each committed transaction is frozen all the way down. `GLOSSARY.md`: an **Econ round** is everything one player did in one Economic Phase, tech upgrades included, recorded as one **Transaction**.

**Manual tests (user):** N/A. Checked by clicking through the running app with a script in the Playwright container: finish a round with one upgrade, start another and stage a second level of the same tech; the tech tree, "Pending Upgrades" and the CP balance are right in both rounds, and after a reload.

**Suggested commit message:** #114 Keep an econ round's tech upgrades inside the round

### Step 5c — An econ round holds only bought tech (PR B)
**Goal:** the `spaceWreck` flag goes, because a space wreck's tech will be saved on its own in the tech store (#59; see Decisions). Nothing in the app sets it to true yet. An upgrade is then only its tech, so `techUpgrades` becomes a list of `TechKey` and `TechUpgrade` goes. `stageTechUpgrade(tech)` and `unstageTechUpgrade(tech)` take only the tech, and a tech can be staged once per round. Committed with the fixes from the branch's code review.

**Files:** `EconRoundTransaction.cs`, `TechUpgrade.cs` (deleted), the generated TypeScript types, `useEconStore.ts` + spec, `types.ts`, `useGameStore.ts` + spec, `TechTreeChart.vue` + spec, `EconPanel.spec.ts`, `GLOSSARY.md`, `frontend/src/entities/README.md`

**Seams (pre-agreed):** as in step 5b.

**Automated tests:**
- `beacon-vitest`: a round's `techUpgrades` lists its techs in the order they were bought; staging a tech twice is refused; unstaging removes only that tech; a committed round and its list are frozen; tech levels and `cpBalance` over several rounds and a draft.
- `beacon-xunit`, `beacon-http-test-dev`: no new tests; both stay green.

**Accessibility:** N/A · **Docs:** `GLOSSARY.md` (**Econ round**), `entities/README.md`

**Manual tests (user):** N/A. Step 5b's scripted check in the running app is run again.

**Suggested commit message:** #114 Address the code review and drop the space wreck flag

### Step 6 — Playwright tests for reloading and misuse (PR B2)
**Goal:** end-to-end tests pin the econ flow before PR C reworks `_game`. Tests only, no app code. If one finds a bug, stop and ask whether to fix it here or ticket it.

**Files:** `frontend/e2e/game-restore.spec.ts` (new), `frontend/e2e/econ-round-misuse.spec.ts` (new), and `frontend/playwright.config.ts` if #137 hasn't already set up a project these specs can join.

**Starting state:** needs #137, which adds the setup test `frontend/e2e/rules-locked.setup.ts` (project `rules-locked`, built on #195's `scenario-started`). It locks rules through the wizard and saves the browser state to `frontend/e2e/.auth/rules-locked.json` (gitignored), and the `chromium` project lists it in `dependencies`. These specs load that state with `test.use({ storageState })` inside their `describe`, so they start with rules locked (how: `testing-conventions.md`, Playwright → Patterns). The one test that needs unlocked rules sits outside that `describe`, so it starts fresh. No spec here drives the wizard; if one turns out to need it, ask the user first. If #137 hasn't merged when this step starts, stop and ask.

**Seams (pre-agreed):**
- The running app through its UI, in Chromium — catches real browser storage, a real page reload and wiring between screens; misses the exact math, which vitest covers

**Automated tests:**
- `beacon-vitest`: N/A. Calculations are tested in the store specs, not here.
- `beacon-playwright`, restoring:
  - commit a round with income and one upgrade, reload: the tech tree still shows the upgrade, the next wizard header says "Econ Round 2", and the CP balance is unchanged
  - enter income and stage an upgrade, reload: the wizard is still open with both
- `beacon-playwright`, misuse:
  - before rules are locked, the Econ tab can't be opened (starts from an empty `storageState`)
  - a negative or empty income counts as 0 in the summary
  - with one level of a tech staged, its next level can't be staged
  - a cancelled round changes neither the tech tree nor the round number, including after a reload

Overspending isn't blocked until #115, so that test belongs there. The full-round test belongs to #61.

**Accessibility:** controls are found by role and accessible name. **Docs:** N/A

**Manual tests (user):** N/A (the tests are the check)

**Suggested commit message:** #114 Add Playwright tests for restoring a game and misusing the econ wizard

### Step 7 — `_game` is the only owner of tech definitions (PR C)
**Goal:** delete `techDefinitions`, `techState` and `setTechDefinitions` from econ. `econStore.fetchTechDefinitions()` returns the definitions without storing them. `_game.techState`, built from `game.techDefinitions`, is the only one.

**Files:** `useEconStore.ts` + spec, `useGameStore.ts`, `frontend/src/entities/_game/models/useGameStore.spec.ts`, `TechTreeChart.spec.ts`, `DashboardPanel.spec.ts`

**Seams (pre-agreed):**
- `useGameStore.lockRulesConfig()` with the rules and econ APIs mocked by `vi.mock` — catches which definitions end up in the game; misses HTTP
- `useGameStore.techState`

**Automated tests:**
- `beacon-vitest`, characterization first: an ungated tech is kept; a gated tech is kept when its rule is on; with the rule off, it is kept if it has `gatedFromLevel` and dropped if not; a tech gated on a rule missing from the config is dropped.
- `beacon-vitest`, then red: `techState` reflects committed and staged levels, and econ exposes no tech definition state.
- `beacon-playwright`: step 6 stays green.

**Accessibility:** N/A · **Docs:** N/A (step 8 updates the README for this PR)

**Manual tests (user):**
1. **Do:** Start a new scenario, turn Alternate Empires off and lock the rules. → **Expect:** the dashboard tree has no Missile Boats or Jamming rows, and the econ wizard's technology step lists the same techs.

**Suggested commit message:** #114 Make _game the only owner of tech definitions

### Step 8 — One derivation of tech levels and CP (PR C)
**Goal:** one derivation in `_game` works out each tech's committed level, staged level and CP spent. `techState` and `cpBalance` both read it. `cpBalance` is the sum of every committed transaction plus the draft. No numbers change.

**Files:** `useGameStore.ts` + spec, `docs/adr/0003-cp-is-the-sum-of-transactions.md` (new), `_game/README.md`

**Seams (pre-agreed):**
- `useGameStore.techState` and `useGameStore.cpBalance` — catch wrong costs, levels and totals; miss how they're displayed

**Automated tests:**
- `beacon-vitest`, characterization first, extending step 5b's test: CP is income minus upgrade costs over several committed rounds, plus the draft's income, minus staged costs; the second upgrade of a tech uses the second cost; staged costs follow the committed ones; committing a draft doesn't change `cpBalance`; the bid doesn't change `cpBalance` (today's behavior; #116 fixes it and changes this test).
- `beacon-playwright`: step 6 stays green.

**Accessibility:** N/A

**Docs:** `_game/README.md`. The ADR records:
- the decision: CP is the running total of transactions, and any rule that adds or removes CP records it in a transaction;
- the consequence: carry-over is the running total, an econ round is one transaction that includes the CP forfeited at its start, and a refit is its own transaction;
- the rejected option: an opening and closing balance per round, which stores or recalculates what the log already says and hides where CP went.

**Manual tests (user):**
1. **Do:** Commit a round with income 10 and one Attack upgrade. Start another with income 5 and stage a second Attack upgrade. → **Expect:** the summary's CP balance is 10 − the first cost + 5 − the second cost, and it's the same after you commit.

**Suggested commit message:** #114 Derive tech levels and CP from transactions in one place

### Step 9 — `loadGame` and `toGame` replace copying (PR C)
**Goal:** `game` holds only `id`, `rules`, `techDefinitions`, `createdAt` and `updatedAt`. `loadGame(game: Game)` calls `clearGame()`, which clears every game store, then sets them and calls `econStore.hydrate(...)`. `toGame(): Game | null` assembles the backend `Game` shape from them and `econStore.toSnapshot()`, and is `null` when there is no game. `commitEconRound` stops copying arrays into `game`. Component specs and `useGameStore.spec.ts` set up state only through `loadGame` and store actions.

**Files:** `useGameStore.ts` + spec, `TechTreeChart.spec.ts`, `DashboardPanel.spec.ts`, `EconPanel.spec.ts`, `_game/README.md`, `backend/ProjectStructure.md` (check)

**Seams (pre-agreed):**
- `useGameStore` public interface — catches lost or copied data; misses saving, which is #119

**Automated tests:**
- `beacon-vitest`: `loadGame` then `toGame` returns an equal game; loading a game while another is open leaves nothing of the first one (committed rounds, econ draft, rules draft); `toGame()` never contains draft inputs or staged upgrades; a committed round and its upgrades appear in `toGame()`; `game` has no `econRoundTransactions`; `commitEconRound` without a game throws and leaves the draft alone.
- `beacon-playwright`: step 6 stays green. This is the check that a reload still restores the game.

**Accessibility:** N/A

**Docs:** `_game/README.md`; check `ProjectStructure.md`.

**Manual tests (user):**
1. **Do:** Commit two rounds with upgrades, then reload. → **Expect:** the tech tree, CP balance and round number are unchanged.

**Suggested commit message:** #114 Assemble the Game document with loadGame and toGame instead of copying

### Step 10 — Clear the rules draft after the lock (PR C)
**Goal:** `lockRulesConfig` clears `rulesConfigStore` once `game.rules` and `game.techDefinitions` are set, so `game.rules` is the only copy.

**Files:** `useGameStore.ts` + spec, `_game/README.md`

**Seams (pre-agreed):**
- `useGameStore.lockRulesConfig()` — catches a leftover or lost draft; misses the wizard's rendering (manual test)

**Automated tests:**
- `beacon-vitest`: after a successful lock, `rulesConfigStore.rulesConfig` is `null` and `game.rules` holds the locked rules; if saving the rules or fetching the tech definitions fails, `rulesConfig` is still there and `game.rules` is still `null`.
- `beacon-playwright`: step 6 stays green, and so does #137's setup test, which locks rules through the wizard.

**Accessibility:** N/A · **Docs:** `_game/README.md`

**Manual tests (user):**
1. **Do:** Complete the rules wizard, then open Game Settings. → **Expect:** no console errors as the wizard closes, the settings placeholder shows, and the dashboard uses your rules.

**Suggested commit message:** #114 Clear the rules draft once rules are locked

## Definition of done
Per PR:
- [ ] `beacon-vitest`, `beacon-xunit` and `beacon-http-test-dev` all pass
- [ ] `beacon-playwright` passes (from PR B2 on)
- [ ] Manual tests for the PR's steps done by the user
- [ ] `beacon-code-review` against `origin/master` done; findings fixed, ticketed or waived
- [ ] Automated PR review (`REVIEW.md`) triaged
- [ ] High-risk PRs (B and C, or PR A if a review finding escalates it): CodeRabbit review triaged

Whole plan (checked on PR C):
- [ ] Every PR above merged
- [ ] Accessibility requirements met (beacon-code-review Accessibility axis: no Critical findings)
- [ ] Every doc in "Docs to update" changed, and beacon-code-review Docs axis is clean
- [ ] `improve-codebase-architecture` end-of-plan scan done; findings fixed or ticketed
- [ ] No fact is stored in more than one store, and nothing reads `rulesConfigStore` after the lock

## Deferred
- `GamePersistence` adapter, commit-triggered saves, draft-only persistence and the game-persistence ADR → #119
- Cutting tech levels that a switched-off rule blocks → #119
- Deducting the bid from CP → #116
- Carry-over limit (forfeited CP) → #61; refits → #146
- Overspending → #115
- Free tech levels from space wrecks → #59
- Correction transactions → #120

## Session handoff
- **Where:** PR B, branch `114-b-econ-log-and-draft`, with master a777ad2 merged in (dda34f8). The plan PR (#165) and PR A (#214, step 1) are merged. All of PR B's steps are committed, the last being 5c (81b31a7). The user's manual tests for steps 2–4 passed (2026-12-28); steps 5, 5b and 5c were checked in a real browser by script (5c on 2026-12-29).
- **Done:** #222 is closed, since 5b covers it. `beacon-code-review` ran on the whole branch three times, the last one clean. PR B is open as #224 (2026-12-29). Kilo found only that this section was out of date, and CodeRabbit found nothing to fix.
- **Next:** commit the note fixes, merge in master, then review, stamp and push. The user merges #224.
- **Then:** PR B2 (step 6), once #137's PR D is merged.
- **Roadmap:** #219 already added #207 after #114, so #114's last PR doesn't need to.
- **After #114:** stop and tell Prime; don't start #207. The worktree slots are being renamed. The order stays B2 before C, and alpha finishes #137 (PR D included) first.
- **Decided since planning:** compare Kilo's findings with `beacon-code-review` on every code PR. #207 (DevTools panel to load game states) comes after #114 and before #116 in delta's lane. Its backend PR waits for #29, and its storage should be easy to swap for #119's.
