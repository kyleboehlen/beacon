# Plan: API error codes (#29)

## Goal
Every error the API returns in a `BeaconResponse` carries a machine-readable code from one enum shared with the frontend. A rejected request always says why, and callers of `useBeaconApi` can react to the codes (retry, show their own message, stay quiet) instead of getting the default toast.

## Links
- Issue: #29 (no parent). MVP phase 0, questionnaire B19 (`.aiassistant/plans/questionnaires/mvp-clarification.md`)
- First later consumers: #119 (Game API save rejections), #24 (log lines reuse the codes)
- Runs beside #137 (Playwright, slot alpha) and #114 (stores, slot delta); see "Working beside other branches"

## Out of scope
- Error codes for saving a game (history changed, invalid new transaction, locked rules edited) → #119 adds them with the endpoints that return them. Questionnaire B19 says to start with these, but the Game API doesn't exist yet. So this plan builds what they need (`ErrorCode`, `BeaconException`, `onError`) and proves it on the Rules API; the user agreed to this scope on 2026-12-22
- Retrying failed calls → #119. This plan only makes it possible
- Changing the Pinia stores or existing `entities/*/api` files → not needed; #114 owns the stores
- Changing the toast default → stays as it is for now

## Decisions
- **Keep `BeaconResponse<T>`; no `ProblemDetails`.** The issue text suggested `ProblemDetails`. Every endpoint, the generated types and `.agents/commands/backend-architecture.md` already use `BeaconResponse<T>`, and it can carry several errors at once. A second error shape would mainly help outside API consumers, which Beacon doesn't have. ADR: `docs/adr/0004-coded-errors-in-beacon-response.md` (0003 is taken by #137).
- **Keep today's HTTP status convention, and write it down.** 200 means the backend finished processing the request; `success` says whether the answer was yes or no. Any other status means it did not: 400 for a malformed request, 500 for a crash. A crash can happen after data was saved, so a 500 doesn't mean nothing changed. Same ADR.
- **One `ErrorCode` enum, sent as names** (`"RulesConfigNotFound"`), not numbers. Names are readable in responses and logs, and reordering the enum can't change their meaning. Other enums stay numeric.
- **`Code` is `required` on `BeaconError`**, so an error without a code doesn't compile.
- **Codes are only added with an endpoint that returns them.** No speculative codes.
- **`BeaconError`, `ErrorCode` and `BeaconException` live in `backend/Common/Models/`**, because services need them and can't import from `Controllers/`.
- **Services reject a request by throwing `BeaconException`**, which carries the coded errors. Controllers catch only that type. Today they catch every `InvalidOperationException`, so an unrelated bug could show its internal message to a player.
- **One error per broken rule.** Today violations are joined into one string. A player with two problems gets two toasts.
- **`beaconApiCall` takes an optional `onError`.** Without it, toasts work as today. With it, the caller gets the errors and no toast is shown. The call still returns `false`.
- **Every `/api` response is `Cache-Control: no-store`.** Rejections are 200s, so a cache could store a "not found" as if it were a normal page. Added after the plan merged; the user agreed on 2026-12-24. Reason in full: step 6 and the ADR.

### The codes

| Code | Returned by | Today | HTTP status |
|---|---|---|---|
| `InvalidRequest` | Any endpoint, request fails model validation (`Program.cs`) | Message, no code | 400 |
| `RulesConfigNotFound` | Rules Update | Message, no code | 200 |
| `RulesConfigNotFound` | Rules Get and Delete | `success: false` with no error | 200 |
| `RulesConfigNotFound` | Rules Get, Update and Delete, badly formed id | Crashes with a `FormatException` | 200 |
| `RuleNotSupported` | Rules Create and Update | Message, no code | 200 |
| `RuleRelationshipViolated` | Rules Create and Update | Message, no code | 200 |

## Docs to update
| Doc | Change | Step |
|---|---|---|
| `backend/ProjectStructure.md` | `Common/Models/` also holds the shared error types | 1 |
| `.agents/commands/backend-architecture.md` | Services reject with `BeaconException`; controllers catch only that | 2 |
| `docs/adr/0004-coded-errors-in-beacon-response.md` | New: `BeaconResponse` over `ProblemDetails`, and what the HTTP statuses mean | 3 |
| `.agents/commands/backend-architecture.md` | "Response wrapping" rule: the status convention, every error has an `ErrorCode`, codes are added with the endpoint that returns them | 3 |
| `.agents/commands/http-tests.md` | Tests for a rejected request assert `errors[].code`, not only the message | 3 |
| `docs/adr/0004-coded-errors-in-beacon-response.md` | Why every `/api` response is `no-store`: a rejection is a 200, so a cache can't tell it from a normal page | 6 |
| `.agents/commands/backend-architecture.md` | "Response wrapping" rule: `/api` responses are `no-store`, set in one place in `Program.cs`, with a link to the ADR | 6 |
| `frontend/src/entities/README.md` | API layer: failures return `false` and toast by default; an API function may accept and pass on `onError`; an empty error list means the outcome is unknown, so only retry requests that are safe to repeat | 8 |
| `.agents/skills/implementation-plan/SKILL.md`, `TEMPLATE.md`, `WORKFLOW.md` | Each step decides its error codes | 9 |
| `AGENTS.md`, `.agents/commands/fsd.md`, `frontend/src/entities/README.md` | The types every API response shares come from `@/shared/models`, not from an entity | 9 |

## Accessibility requirements
N/A: no `.vue` changes. Errors keep using the existing toast component.

## Working beside other branches
- **#137 (alpha)** adds `backend/Controllers/E2e/` returning `BeaconResponse<T>`. If it merges before PR A, step 3 also gives a code to any error that controller returns (the compiler finds them, because `Code` is `required`). If PR A merges first, alpha rebases onto this shape. That controller has no `.http` test, so if step 3 has to add a code there, settle with the user how to test it.
- **#137 also edits `backend/Program.cs`** (the `IMongoDatabase` factory and one route block). Step 3 only touches the `InvalidModelStateResponseFactory` block, and step 6 adds one middleware before `app.UseCors()`.
- **#137 owns `.agents/skills/` and `AGENTS.md`** until its PR B (#220) merges, so step 9 waits for that PR.
- **#114 (delta)** owns the stores. This plan doesn't touch them. Delta also edits the store sections of `frontend/src/entities/README.md`, so step 8 changes only its API layer section. Whoever merges second rebases.

## PRs
Smallest possible PRs, in merge order. Each one merges to `master` on its own and leaves it green and shippable.

| PR | Steps | Branch | Merges after | Review risk |
|---|---|---|---|---|
| Plan — this file only, no code | — | `29-api-error-codes-plan` | — | standard |
| A — Backend error codes | 1–6 | `29-api-error-codes-a` | Plan | standard |
| B — Frontend `onError` | 7–8 | `29-api-error-codes-b` | A | standard |
| C — Planning skill asks for error codes | 9 | `29-api-error-codes-c` | B and #137's PR B (#220) | standard |

All of them are standard risk: they change how errors are reported, not how a game is saved, loaded or validated, nor any rule math, device keys or `_game` coordination.

## Steps
Smallest possible commits: one behavior or one refactor move per step.

### Step 1 — Move `BeaconError` to `Common/Models` (PR A)
**Goal:** `BeaconError` lives where services can use it. No behavior change.

**Files:** `backend/Common/Models/BeaconError.cs` (new), `backend/Controllers/BeaconResponse.cs`, `backend/Controllers/Rules/RulesController.cs`, `backend/Program.cs`, `backend/ProjectStructure.md`

**Seams (pre-agreed):**
- The existing Rules endpoints (HTTP) — catch a changed response shape; miss nothing relevant, since this is a move

**Automated tests:**
- `beacon-vitest`: no new tests; `vue-tsc` stays at 0 errors after the types are regenerated
- `beacon-xunit`: no new tests; stays green
- `beacon-http-test-dev`: no new tests; stays green
- `beacon-playwright`: N/A

**Accessibility:** N/A (no `.vue` changes)

**Docs:** `backend/ProjectStructure.md`

**Manual tests (user):** N/A. The containers prove a move.

**Suggested commit message:** `#29 Move BeaconError to Common so services can use it`

### Step 2 — Reject broken rules with one error each (PR A)
**Goal:** Saving a rules template with several broken rules returns one error per broken rule, carried by a new `BeaconException`.

**Files:** `backend/Common/Models/BeaconException.cs` (new), `backend/Features/Rules/Services/RulesService.cs`, `backend/Controllers/Rules/RulesController.cs`, `backend.Tests/RulesServiceTests.cs`, `backend/Http/rules.http`, `.agents/commands/backend-architecture.md`

`ValidateRuleRelationships` returns `BeaconError[]` instead of `string[]`. Create and Update throw `BeaconException` with those errors, and the controller catches `BeaconException` in place of `InvalidOperationException`.

**Seams (pre-agreed):**
- `RulesService.ValidateRuleRelationships(RulesConfig)` (xunit) — catches which rules are reported; misses whether Create and Update use it
- `POST /api/Rules/CreateRulesConfig`, `PUT /api/Rules/UpdateRulesConfig/{id}` (HTTP) — catch the errors reaching the client; miss single-rule detail (xunit covers it)

**Automated tests:**
- `beacon-vitest`: N/A
- `beacon-xunit`: red first: a config with an unsupported rule and an incompatible pair returns two errors. Existing violation tests move to `violations[0].Message`
- `beacon-http-test-dev`: red first: Create with `replicators` + `terraformingNebulae` on and `securityForces` on without `boardingShips` returns two entries in `errors` (today: one joined message). Add an Update with incompatible rules on an existing config, which has no test today
- `beacon-playwright`: N/A

**Accessibility:** N/A (no `.vue` changes)

**Docs:** `.agents/commands/backend-architecture.md`: services reject with `BeaconException`, controllers catch only that

**Manual tests (user):** N/A. The rules wizard stops a player from picking conflicting rules, so this can't be reached from the UI.

**Suggested commit message:** `#29 Return one error per broken rule`

### Step 3 — Add a required code to every error (PR A)
**Goal:** Every error the API returns today carries an `ErrorCode`.

**Files:** `backend/Common/Models/ErrorCode.cs` (new), `backend/Common/Models/BeaconError.cs`, `backend/Features/Rules/Services/RulesService.cs`, `backend/Controllers/Rules/RulesController.cs`, `backend/Program.cs`, `backend.Tests/RulesServiceTests.cs`, `backend/Http/rules.http`, `docs/adr/0004-coded-errors-in-beacon-response.md` (new), `.agents/commands/backend-architecture.md`, `.agents/commands/http-tests.md`; `backend/Controllers/E2e/` if #137 has merged and it returns errors

`ErrorCode` has the four codes from "The codes". It gets `[ExportTsEnum]` and `[TsStringInitializers]` for TypeGen, and `[JsonConverter(typeof(JsonStringEnumConverter<ErrorCode>))]` for the API.

**Check before building on it:** regenerate the types (`docker compose -f beacon-infra/docker-compose-develop.yml up typegen`) and open `frontend/src/shared/models/generated/error-code.ts`. Its string values must match what the API sends, including upper and lower case. TypeGen can convert the case of these strings (`enumStringInitializersConverters`), so if they differ, fix it in both `typegen-docker.config.json` and `typegen-local.config.json`.

**Seams (pre-agreed):**
- `RulesService.ValidateRuleRelationships(RulesConfig)` (xunit) — catches the right code per kind of violation; misses how the code is sent as JSON
- The Rules endpoints (HTTP) — catch the code's exact text in the response; miss a mismatch with the generated TypeScript (the check above covers it)

**Automated tests:**
- `beacon-vitest`: no new tests; `vue-tsc` stays at 0 errors after the types are regenerated
- `beacon-xunit`: red first: an unsupported rule gives `RuleNotSupported`; an incompatible pair and a missing required rule each give `RuleRelationshipViolated`
- `beacon-http-test-dev`: red first:
  - Create without `rulesConfig` → 400, `success: false`, `errors[0].code === "InvalidRequest"` (new request; malformed requests have no test today)
  - Create with `instantUpgrades` on → 200, `"RuleNotSupported"` (new request)
  - Create with incompatible rules, and with a missing required rule → 200, `"RuleRelationshipViolated"`
  - Update for an unknown id → 200, `"RulesConfigNotFound"`
- `beacon-playwright`: N/A

**Accessibility:** N/A (no `.vue` changes)

**Docs:** the ADR, `.agents/commands/backend-architecture.md`, `.agents/commands/http-tests.md`

**Manual tests (user):** N/A. The HTTP tests send the same requests and check the same things.

**Suggested commit message:** `#29 Add an error code to every API error`

### Step 4 — Say when a rules template isn't found (PR A)
**Goal:** Get and Delete return a `RulesConfigNotFound` error for an unknown id, as Update does.

**Files:** `backend/Controllers/Rules/RulesController.cs`, `backend/Http/rules.http`

Get, Update and Delete use the same error. The payloads of Get and Delete don't change.

**Seams (pre-agreed):**
- `GET /api/Rules/GetRulesConfig/{id}`, `DELETE /api/Rules/DeleteRulesConfig/{id}` (HTTP) — catch a rejection with no reason; miss nothing relevant

**Automated tests:**
- `beacon-vitest`: N/A
- `beacon-xunit`: N/A (controllers and database calls are covered over HTTP)
- `beacon-http-test-dev`: red first: Get and Delete for `000000000000000000000000` → 200, `success: false`, `errors[0].code === "RulesConfigNotFound"`
- `beacon-playwright`: N/A

**Accessibility:** N/A (no `.vue` changes)

**Docs:** N/A (step 3 documents that every rejection has a coded error)

**Manual tests (user):** N/A. No screen loads or deletes a template by id yet.

**Suggested commit message:** `#29 Return a not-found error from rules Get and Delete`

### Step 5 — Treat a badly formed id as not found (PR A)
**Goal:** Get, Update and Delete return `RulesConfigNotFound` for an id that isn't a valid MongoDB id, instead of crashing.

**Files:** `backend/Features/Rules/Services/RulesService.cs`, `backend/Http/rules.http`

Today `GetRulesConfig/abc` throws an unhandled `FormatException` (confirmed on the dev backend, 2026-12-23). Update and Delete look up the id the same way. An id that `ObjectId.TryParse` rejects can't match any template, so the service gives its existing not-found result without querying MongoDB.

**Seams (pre-agreed):**
- `GET /api/Rules/GetRulesConfig/{id}`, `PUT /api/Rules/UpdateRulesConfig/{id}`, `DELETE /api/Rules/DeleteRulesConfig/{id}` (HTTP) — catch the crash and the wrong error; miss nothing relevant

**Automated tests:**
- `beacon-vitest`: N/A
- `beacon-xunit`: N/A (these methods query MongoDB, so HTTP covers them)
- `beacon-http-test-dev`: red first: Get, Update and Delete for `abc` → 200, `success: false`, `errors[0].code === "RulesConfigNotFound"`
- `beacon-playwright`: N/A

**Accessibility:** N/A (no `.vue` changes)

**Docs:** N/A

**Manual tests (user):** N/A. The HTTP tests prove it.

**Suggested commit message:** `#29 Treat a badly formed rules config id as not found`

### Step 6 — Tell caches not to store API responses (PR A)
**Goal:** Every `/api` response is sent with `Cache-Control: no-store`.

**Why:** This API answers "not found" and other rejections with HTTP 200, so a cache in front of the backend can't tell them from a normal page by their status. If it stored our responses, a player could keep being told that a rules template doesn't exist after it does, or see an old copy of saved data. Before this step the backend sent no `Cache-Control` header. This is cheap insurance, not a fix for a problem we have seen.

**Files:** `backend/Program.cs`, `backend/Http/rules.http`, `docs/adr/0004-coded-errors-in-beacon-response.md`, `.agents/commands/backend-architecture.md`

One small middleware before `app.UseCors()` sets the header on requests under `/api`, so new endpoints get it without doing anything. A short comment gives the reason and points to the ADR.

**Seams (pre-agreed):**
- The API's response headers (HTTP) — catch a missing header on each kind of answer; miss a 500, which no endpoint returns on purpose

**Automated tests:**
- `beacon-vitest`: N/A
- `beacon-xunit`: N/A (the HTTP tests see the header the backend really sends; the user agreed on 2026-12-24)
- `beacon-http-test-dev`: red first: `Cache-Control` is `no-store` on a successful Hydrate, on Get for an unknown id (200, `success: false`), and on Create without `rulesConfig` (400)
- `beacon-playwright`: N/A

**Accessibility:** N/A (no `.vue` changes)

**Docs:** the ADR (the why above, next to the 200 convention that causes it), `.agents/commands/backend-architecture.md`

**Manual tests (user):** N/A. The HTTP tests prove it.

**Suggested commit message:** `#29 Tell caches not to store API responses`

### Step 7 — Handle an unreachable backend (PR B)
**Goal:** When the backend can't be reached, `beaconApiCall` shows the generic toast and returns `false` instead of throwing.

**Files:** `frontend/src/shared/api/useBeaconApi.ts`, `frontend/src/shared/api/useBeaconApi.spec.ts` (new)

A 200 response whose body isn't JSON is handled the same way.

**Seams (pre-agreed):**
- `useBeaconApi().beaconApiCall` with `fetch` mocked (vitest) — catches what callers and the player get for each kind of response; misses the real network (a one-off browser check covered it, see below)

**Automated tests:**
- `beacon-vitest`: first pin today's behavior: success returns the payload; `success: false` toasts each error and returns `false`; a 400 or 500 shows the generic toast and returns `false`. Then red first: a rejected `fetch` shows the generic toast and returns `false`
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A (no change to a user flow)

**Accessibility:** N/A (no `.vue` changes)

**Docs:** N/A (step 8 updates the README for the finished behavior)

**Manual tests (user):** N/A. The executing session opened the rules wizard in Chromium with the backend stopped, unreachable, and answering with HTML. Each time the generic toast showed, next to the wizard's own "Failed to load rules configuration" toast, and there was no uncaught error.

**Suggested commit message:** `#29 Treat an unreachable backend as a failed API call`

### Step 8 — Let callers react to errors with `onError` (PR B)
**Goal:** A caller that passes `onError` to `beaconApiCall` gets the coded errors, and no toast is shown.

**Files:** `frontend/src/shared/api/useBeaconApi.ts`, `frontend/src/shared/api/useBeaconApi.spec.ts`, `frontend/src/shared/models/index.ts`, `frontend/src/entities/README.md`

- New optional last argument: `{ onError?: (errors: BeaconError[]) => void }`. The call still returns `false` on failure.
- For a non-2xx response, read the `BeaconResponse` body so a 400's `InvalidRequest` reaches `onError`. If the body isn't ours (a crash), or there was no response at all, `onError` gets an empty list. So an empty list means we don't know whether the request worked: the backend may have saved the data before it crashed or the response was lost. A caller may only retry a request that is safe to repeat. Creating a rules template isn't, because each call makes a new one. The README says this too.
- Without `onError` nothing changes, including the generic toast for a 400.
- `shared/models/index.ts` exports the `BeaconError` type and the `ErrorCode` enum. `ErrorCode` is a value, so it needs `export`, not `export type`.

**Seams (pre-agreed):**
- `useBeaconApi().beaconApiCall` with `fetch` mocked (vitest) — catches which errors reach the caller and whether a toast shows; misses a backend that sends different codes (step 3's HTTP tests cover that)

**Automated tests:**
- `beacon-vitest`: red first, each asserting that no toast shows and the call returns `false`:
  - `success: false` → `onError` gets every error with its code
  - 400 with a `BeaconResponse` body → `onError` gets `InvalidRequest`
  - 500 with a body that isn't JSON → `onError` gets an empty list
  - a rejected `fetch` → `onError` gets an empty list
  - and on success, `onError` isn't called
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A (nothing uses `onError` until #119)

**Accessibility:** N/A (no `.vue` changes)

**Docs:** `frontend/src/entities/README.md`

**Manual tests (user):** N/A. Nothing in the app uses `onError` until #119.

**Suggested commit message:** `#29 Let API callers handle errors by code`

### Step 9 — Plans decide their error codes (PR C)
**Goal:** The `implementation-plan` skill settles each step's error codes, as it does tests.

**Unblocked:** it waited for #137's last PR that edits `.agents/skills/` and `AGENTS.md` (#220), which merged on 2026-12-29.

**Files:** `.agents/skills/implementation-plan/SKILL.md`, `.agents/skills/implementation-plan/TEMPLATE.md`, `WORKFLOW.md`, `AGENTS.md`, `.agents/commands/fsd.md`, `frontend/src/entities/README.md`

- `SKILL.md`, grilling checklist: for every step that adds or changes an endpoint, which `ErrorCode`s it returns and when. A new code ships with the endpoint that returns it.
- `TEMPLATE.md`, each step: an `**Error codes:**` line, or N/A.
- `WORKFLOW.md`, "Inside implementation-plan": error codes join its summary of what every step settles. Added in step 9's review.
- `AGENTS.md` ("Frontend type re-exports") and `fsd.md` ("Entities") say generated types always come from an entity. Both now name the exception: the types every API response shares (`BeaconResponse`, `BeaconError`, `ErrorCode`) come from `@/shared/models`. `frontend/src/entities/README.md` gets the same wording. Added in PR B's review.

**Seams (pre-agreed):** N/A (docs only)

**Automated tests:** N/A for all four containers (docs only)

**Accessibility:** N/A (no `.vue` changes)

**Docs:** the six files above

**Manual tests (user):**
1. **Do:** read the `SKILL.md` and `TEMPLATE.md` changes → **Expect:** they read like the existing test and accessibility lines

**Suggested commit message:** `#29 Plans decide each step's error codes`

## Definition of done
Per PR:
- [ ] Every test container marked required in `.agents/DOCS-INDEX.md` (Test strategies) passes
- [ ] Manual tests for the PR's steps done by the user
- [ ] `beacon-code-review` against `origin/master` done; findings fixed, ticketed or waived
- [ ] Automated PR review (`REVIEW.md`) triaged
- [ ] High-risk PRs (or PRs escalated by a review finding): CodeRabbit review triaged

Whole plan (checked on the last PR):
- [ ] Every PR above merged
- [ ] Accessibility requirements met (N/A: no `.vue` changes)
- [ ] Every doc in "Docs to update" changed, and beacon-code-review Docs axis is clean
- [ ] `improve-codebase-architecture` end-of-plan scan done; findings fixed or ticketed

## Deferred
- Game API save rejection codes → #119
- Retrying failed saves with `onError` → #119. It must first make saves safe to repeat: a save that looks failed may have worked, and retrying it could store the same thing twice

## Session handoff
- **Where:** PR C, the plan's last, branch `29-api-error-codes-c`, worktree `beacon-bravo`. The plan PR (#163), PR A (#209, steps 1–6) and PR B (#217, steps 7–8) are merged. Step 9 is written.
- **Architecture scan (end):** done, nothing to fix in this plan. Its two ideas are for #119: let an `onError` caller keep the default toasts for codes it doesn't handle, and decide how a store passes error codes on to features.
- **Next action:** once step 9 is committed, run `beacon-code-review` against `origin/master`, triage it with the user, run `.agents/scripts/push-ready.sh`, then ask to push and open PR C (`Closes #29`, last line `Worktree: beacon-bravo`). Once PR C has merged, this slot pauses, because the slots are being renamed; don't start another ticket.
- **Waiting on the user:** the review triage, then the push.
- **Decided in PR A's review:** the repeated catch blocks and id checks stay as they are. A shared helper for the catch blocks is harder to read.
- **Plan changed since it merged:** step 6 (`no-store`) added to PR A; the old steps 6–8 are now 7–9. A failed call's outcome is unknown, so step 8 and "Deferred" now limit retries to requests that are safe to repeat.
- **Running the stack:** started with plain compose, so `backend-dev` runs `dotnet watch`. When its log asks "Do you want to restart your app?", restart the `backend-dev` service.
