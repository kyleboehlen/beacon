# Plan: Fix failing rules.http tests by merging writes onto defaults (#117)

## Goal
Creating or updating a rules config builds it from the server's default rules config and takes only each rule's value (and the config status) from the client. Code-declared rule metadata (key, description, category, reference number, rule page) and rule relationships always come from the server. The 6 failing `rules.http` requests pass with their payloads unchanged, and a client can no longer skip relationship validation by sending its own `ruleRelationships`.

## Links
- Issue: #117 (parent: #74; blocks #114)
- Parent plan: `.aiassistant/plans/74-econ-tech-tree-dashboard.md` (Phase 1.4)
- Architecture scan: candidate A adopted; candidate B → #118; candidate C folded in only if step 2 touches both `MergeWithDefaults` and `ValidateRuleRelationships`

## Out of scope
- Values-only request contract → #118
- Removing `Status` from rules configs entirely (templates don't need one) → #118 (the frontend lock flow sets `Status = Active` client-side today)

## Decisions
- Writes reuse the read path's merge (`MergeWithDefaults`), which becomes the single place that decides what a client may set. Why: one module owns the client/server field split for both directions, and it closes the `ruleRelationships` bypass.
- `Key` stops being `required`, and it is never read from the client. Why: just dropping `required` is unsafe, because `RuleKey`'s zero value is `MsPipelines`, so the merge must supply the key.
- `Status` stays client-settable for now. Why: `lockRulesConfig` in the frontend depends on it.
- Stored rules configs are **templates**: mutable, deletable, and reusable across games (saving templates is a future feature). Locking copies a template into `game.rules`; only that copy is immutable, and nothing links a game back to its template. Why: users will want to reuse house rules, while a game's rules must never change under it.
- No ADR: this is easy to reverse and not surprising once the merge exists.

## Docs to update
| Doc | Change | Step |
|---|---|---|
| Comment on `MergeWithDefaults` in `RulesService.cs` | Say it is used for both reads and writes, and list which fields come from the client | 2 |

No architecture doc describes the rules write contract. Generated TypeScript is unchanged (`key: RuleKey` stays as it is; TypeGen ignores `required`, see `description`).

## Accessibility requirements
N/A: no `.vue` changes.

## PRs
| PR | Steps | Branch | Merges after |
|---|---|---|---|
| A — Rules writes merge onto defaults | 1–6 | `117-rules-merge-on-write` | — |

## Steps

### Step 1 — Make the merge a shared, testable seam (PR A)
**Goal:** `RulesService.MergeWithDefaults` becomes `public static` with its current behavior pinned by xunit tests. No behavior change. `GetDefaultRulesConfig` also becomes `public static` (it uses no instance state), and `MergeWithDefaults` keeps calling it, so the defaults have exactly one source.

**Files:** `backend/Features/Rules/Services/RulesService.cs`, `backend/Controllers/Rules/RulesController.cs` (call `RulesService.GetDefaultRulesConfig()` statically), `backend.Tests/RulesServiceTests.cs`

**Seams (pre-agreed):**
- `RulesService.MergeWithDefaults(RulesConfig)` (xunit) — catches which fields come from the input versus the defaults; misses whether Create/Update call it (step 2's HTTP tests cover that)

**Automated tests:**
- `beacon-xunit`: red first as a compile failure (method not public/static), then green. Given an input config whose rule options carry a wrong `Key`, wrong `Description`/`Category`/`ReferenceNumber`/`RulePage`, and an empty `RuleRelationships`:
  - each rule's `Value` comes from the input
  - `Id`, `Status`, `CreatedAt`, `UpdatedAt` come from the input
  - each rule's `Key` and metadata come from the defaults
  - `RuleRelationships` equal the defaults
- `beacon-vitest`: N/A
- `beacon-http-test-dev`: N/A (still 6 failing, as before; no change expected)

**Accessibility:** N/A

**Docs:** N/A

**Manual tests (user):** N/A. There's no behavior change, and the containers prove it.

**Suggested commit message:** Make RulesService.MergeWithDefaults a public static seam with tests

### Step 2 — Rules writes merge onto defaults (PR A)
**Goal:** Create and Update merge the request onto defaults before validating and saving; `Key` is no longer required. A rule option the client sends as `null` keeps its default value instead of throwing.

**Files:** `backend/Features/Rules/Services/RulesService.cs`, `backend/Features/Rules/Models/RulesConfig.RuleOption.cs`, `backend/Http/rules.http`

**Seams (pre-agreed):**
- `POST /api/Rules/CreateRulesConfig`, `PUT /api/Rules/UpdateRulesConfig/{id}` (HTTP) — catch the client contract, including the relationship bypass; miss fine-grained merge cases (step 1 covers those)

**Automated tests:**
- `beacon-http-test-dev`:
  - red first: the 6 existing failures in `rules.http` (payloads unchanged)
  - new, red first: Create with `replicators` and `terraformingNebulae` both on **and** `"ruleRelationships": []` → `success: false` with the incompatibility error (currently the bypass would accept it)
  - green: all `rules.http` requests pass, and the Create response's rule options carry the server's `key` and metadata
- `beacon-xunit`: red first, then green: given an input whose rule option is `null`, `MergeWithDefaults` keeps that rule's default value. The existing tests stay green.
- `beacon-vitest`: still green (no frontend change)

**Accessibility:** N/A

**Docs:** update the `MergeWithDefaults` comment (see Docs to update). Fold in candidate C (one enumeration of rule options by `Key`) only if this step already changes both `MergeWithDefaults` and `ValidateRuleRelationships`.

**Manual tests (user):**
1. **Do:** Start the app, initiate a new scenario, turn on at least one optional rule in the rules wizard, and complete/lock it. → **Expect:** no error toast; the dashboard shows the tech tree.
2. **Do:** In Vue/Pinia devtools, inspect `rulesConfig` (or `game.rules`). → **Expect:** every rule option has its correct `key` (for example `fighters.key` is the Fighters enum value, not 0) and its description.
3. **Do:** Reload the page. → **Expect:** the dashboard still shows the tech tree with the same rules.

**Suggested commit message:** Merge rules config writes onto server defaults and stop requiring RuleOption.Key

### Step 3 — Update uses the route id (PR A)
**Goal:** `PUT /api/Rules/UpdateRulesConfig/{id}` replaces the template identified by the route `id`, whatever `id` the body carries. Today a different body `id` makes Mongo reject the replace (immutable `_id`), and the endpoint returns a 500.

**Files:** `backend/Features/Rules/Services/RulesService.cs`, `backend/Http/rules.http`

**Seams (pre-agreed):**
- `PUT /api/Rules/UpdateRulesConfig/{id}` (HTTP) — catches the route-versus-body id contract

**Automated tests:**
- `beacon-http-test-dev`: new, red first (500): Update the created config with a body `id` set to a different valid ObjectId → `success: true`, and the response's `rulesConfig.id` equals the route id. Green after the fix; all other `rules.http` requests still pass.
- `beacon-xunit`: still green
- `beacon-vitest`: N/A

**Accessibility:** N/A

**Docs:** the comment on `UpdateRulesConfig` says the route id wins.

**Manual tests (user):** N/A. The HTTP test covers it, and the frontend always sends the matching id.

**Suggested commit message:** Use the route id when updating a rules config

### Step 4 — Server-owned timestamps (PR A)
**Goal:** the server owns `createdAt` and `updatedAt`. Create sets both to now. Update keeps the stored `createdAt` (read before the replace) and sets `updatedAt` to now. Client-sent timestamps are ignored. An Update for an id that doesn't exist returns the existing "No rules config found" error without relying on `ModifiedCount`.

**Files:** `backend/Features/Rules/Services/RulesService.cs`, `backend/Http/rules.http`

**Seams (pre-agreed):**
- `POST /api/Rules/CreateRulesConfig`, `PUT /api/Rules/UpdateRulesConfig/{id}` (HTTP) — catch the timestamp contract end to end

**Automated tests:**
- `beacon-http-test-dev`, red first:
  - Create sends `createdAt`/`updatedAt` of 2025-01-01 → the response's `createdAt` and `updatedAt` are recent (not 2025-01-01). Save `createdAt` to a global.
  - Update sends `createdAt` of 2025-01-01 → the response's `createdAt` equals the saved Create value, and `updatedAt` is later than or equal to it.
  - Update for an unknown valid ObjectId → `success: false` with the not-found error.
- `beacon-xunit`: still green
- `beacon-vitest`: N/A (the frontend ignores the returned timestamps)

**Accessibility:** N/A

**Docs:** the `MergeWithDefaults` comment no longer lists `CreatedAt`/`UpdatedAt` as coming from the input for writes; the Create/Update methods say the server sets them.

**Manual tests (user):** N/A. The HTTP tests cover it.

**Suggested commit message:** Make rules config timestamps server-owned

### Step 5 — Create ignores the client's id (PR A)
**Goal:** the server owns the id of a new template. Create clears whatever `id` the body carries, so Mongo assigns a new one. Today `MergeWithDefaults` copies the input `Id`, and Create keeps it. Re-saving a template that already has an id (which the frontend lock flow does) hits a duplicate key, and the controller doesn't catch that, so the client gets a 500. Found by the end-of-plan architecture scan.

**Files:** `backend/Features/Rules/Services/RulesService.cs`, `backend/Http/rules.http`

**Seams (pre-agreed):**
- `POST /api/Rules/CreateRulesConfig` (HTTP): catches the id contract end to end

**Automated tests:**
- `beacon-http-test-dev`: new, red first (500). Create with the body `id` set to the id of the config created earlier → `success: true`, and the response's `rulesConfig.id` differs from the id sent.
- `beacon-xunit`: still green
- `beacon-vitest`: N/A

**Accessibility:** N/A

**Docs:** the `MergeWithDefaults` comment says Create overwrites the id as well as the timestamps.

**Manual tests (user):** N/A. The HTTP test covers it.

**Suggested commit message:** Ignore the client's id when creating a rules config

### Step 6 — Update returns the saved config (PR A)
**Goal:** `UpdateRulesConfig` returns the merged config it saved (`RulesConfig?`, null when not found) instead of `bool`, so the controller stops reading it back from Mongo. Update keeps its find-then-replace. This is a refactor with no behavior change.

**Files:** `backend/Features/Rules/Services/RulesService.cs`, `backend/Controllers/Rules/RulesController.cs`

**Seams (pre-agreed):**
- `PUT /api/Rules/UpdateRulesConfig/{id}` (HTTP): the existing Update requests pin the response, including the not-found case

**Automated tests:**
- No red step (refactor). `beacon-http-test-dev`, `beacon-xunit` and `beacon-vitest` stay green.

**Accessibility:** N/A

**Docs:** N/A

**Manual tests (user):** N/A

**Suggested commit message:** Return the saved rules config from UpdateRulesConfig

## Definition of done
Per PR:
- [x] `beacon-vitest`, `beacon-xunit` and `beacon-http-test-dev` all pass
- [x] Manual tests for the PR's steps done by the user
- [x] `beacon-code-review` against `master` done; findings fixed, ticketed or waived
- [ ] CodeRabbit review triaged

Whole plan (checked on the last PR):
- [ ] Every PR above merged
- [x] Accessibility requirements met: N/A
- [x] Every doc in "Docs to update" changed, and beacon-code-review Docs axis is clean
- [x] `improve-codebase-architecture` end-of-plan scan done; findings fixed or ticketed

## Deferred
- Values-only request, removing `Status` → #118
- One hand-written `RulesConfig.RuleOptions()` list shared by the merge and validation, with a test that it covers every `RuleKey` → #118 (end-of-plan scan)
- Locking moves to the backend: the lock sends a game id and template id, and the backend copies the template into `game.rules` and filters tech definitions → #119 (end-of-plan scan)
- Pure write-policy functions for the server-owned fields: rejected, because the HTTP tests already cover them
- Moving the merge onto `RulesConfig`: rejected as premature

## Session handoff
- **PR:** A, branch `117-rules-merge-on-write`, PR #124. All 6 steps committed (last step: 5d48923), plus the PR-review and CodeRabbit fixes.
- **Next action:** all CodeRabbit threads answered and resolved; wait for CodeRabbit's re-review, then triage it.
- **Waiting on the user:** merging PR #124. When it merges, message beacon rider (they rebase #125 onto it), then start #126.
- **Decisions not yet elsewhere in this plan:** no stacked PRs (in `execute-plan`); the #114 plan's game-persistence ADR takes the next free number, since ADR 0001 is used here.
