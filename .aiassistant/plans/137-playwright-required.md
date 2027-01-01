# Plan: Require Playwright e2e tests now, starting with the rules wizard (#137)

## Goal
Every plan decides its Playwright tests per step. A plan is done only when `beacon-playwright` is green alongside `beacon-vitest`, `beacon-xunit` and `beacon-http-test-dev`. e2e runs write to their own `beacon-e2e` database, which is wiped at the start and end of each run, so dev data is never touched. The rules wizard flow is covered end to end and saves its state for later flows to start from.

## Links
- Issue: #137 (also closes #139)
- Blocked by: #195 (disabled controls stay focusable and announce they're unavailable) — PR D's keyboard test expects that behavior, so PR D waits for it
- Related: #121 (wizard restructure, aria-disabled switches), #138 and #61 (the first flows to use the saved state), #29 (API error codes: `BeaconError` gains a required `Code`)
- ADR: `docs/adr/0003-e2e-database.md` (new, step 7)

## Out of scope
- Hosted CI: never. #103 was closed as not planned; tests run on our own hardware
- Playwright against preview: later, by setting `E2E_DATABASE_ENABLED` on preview and adding a preview `playwright` service and a `(Preview) Playwright` run config
- Planning-template lines for error codes (#29) and log lines (#24): bravo adds them after this plan merges

## Decisions
- One required-containers list: the "Test strategies" table in `.agents/DOCS-INDEX.md`, with "Required for done" and "How to read green" columns. Every other doc points to it instead of naming containers — the list was copied in six places and had already drifted
- Playwright runs only in the `beacon-playwright` container, launched from a `(Develop) Playwright` Rider run config. No host runs, no hosted CI
- e2e database: when `E2E_DATABASE_ENABLED=true` and the environment isn't Production, a request carrying `X-Beacon-E2E` uses the `beacon-e2e` database instead of `beacon`. Production always refuses, even with the flag set. Only the develop compose sets the flag. ADR 0003 — isolates e2e data without changing any domain model, and covers every collection added later
- `DELETE /api/E2e/Database` drops `beacon-e2e`. It returns 404 unless the e2e database is enabled, and follows the existing `api/[controller]` route style
- Only Playwright's global setup and global teardown call the cleanup route, and the run fails if the call fails. No `.http` test, so `backend/Http/` isn't touched
- The cleanup route has no caller check: anything that can reach the dev backend may call it, agents included. It can only ever drop `beacon-e2e`, never `beacon`, it's off in Production and wherever the flag isn't set, and the dev stack runs only on our own hardware (declined Kilo finding on PR #166)
- Flows chain through Playwright setup projects: a stage saves the browser state, and later flows load it instead of walking the earlier UI again (how: `testing-conventions.md`, Playwright → Patterns). No hand-built fixture and no single giant test
- A step that adds or changes a user flow adds or updates a Playwright test. A user flow is a path a player completes through the UI that crosses panels or pages, or saves through the API. Single-component behavior stays in vitest
- If a test exposes a bug: a small fix becomes its own test-first step in PR D, with its accessibility requirements written into this plan when it's added; anything bigger becomes a ticket and the test is marked `test.fixme('… #NNN')`
- Every element is located by role and accessible name, so the tests survive #121
- Rejected: a single script that checks all four containers (the table already says how to read each one)
- Rejected: a hand-kept list of files that trigger a Playwright re-run. It kept missing files (Kilo found gaps twice on PR #166), and agents treat examples as the whole list. Playwright runs after every step until it becomes a bottleneck
- Declined (Kilo, PR #166): proving a real write's database in PR C. PR C's wiring test proves each request gets the right database; PR D's wizard test proves a real save lands in `beacon-e2e` and not `beacon`; between PR C and PR D nothing sends the header, so dev data can't go astray; and the xUnit container has no real Mongo

## Docs to update
| Doc | Change | Step |
|---|---|---|
| `.agents/DOCS-INDEX.md` | The Test strategies table is the required-containers list, with "Required for done" and "How to read green" columns | 1 |
| `AGENTS.md` | "A plan is done only when…" points to the DOCS-INDEX table instead of naming three containers | 1 |
| `.agents/commands/vitest.md`, `xunit.md`, `http-tests.md` | Point to the DOCS-INDEX table for what a green run looks like instead of repeating it | 1 |
| `CLAUDE.md` | The push rule points to the DOCS-INDEX table for which containers must be green | 5 |
| `WORKFLOW.md` | Every container list points to the DOCS-INDEX table (step 5); the plan ships as its own first PR and branch commands point to "Git" in `CLAUDE.md` (step 6); its commit and push section points to "Git" instead of copying it (PR B review) | 5, 6, PR B review |
| `docs/worktrees.md` | Branch and first-push commands point to "Git" in `CLAUDE.md` | 6 |
| `REVIEW.md` | The Kilo retry asks for its commit and push as "Git" in `CLAUDE.md` says, instead of quoting the questions (PR B review) | PR B review |
| `.agents/skills/implementation-plan/TEMPLATE.md` | Definition of done points to the required containers; UI steps name the flows they cover | 2 |
| `.agents/skills/implementation-plan/SKILL.md` | The grill's test line points to the table | 2 |
| `.agents/skills/execute-plan/SKILL.md` | Preflight, the verifier brief and the per-PR Definition of done run every required container, playwright included | 3 |
| `.aiassistant/rules/testing-conventions.md` | When a flow needs an e2e test, and the exception for behavior only a real browser shows (PR B review); setup-project chaining; the `test.fixme` rule; the one exception to "UI only": a test may call the backend directly to check which database data landed in, while its actions and user-visible checks stay in the UI | 4 |
| `.agents/commands/playwright.md` | Points to the DOCS-INDEX table for what a green run looks like (step 1); points to testing-conventions for the test rules instead of copying them (step 4); the e2e database, flag, header and `backend-dev` dependency (step 9); global setup/teardown (step 10); the run config (step 14). Saved state isn't documented here: `testing-conventions.md` holds it (#195 step 4) | 1, 4, 9, 10, 14 |
| `.agents/skills/implementation-plan/SKILL.md`, `TEMPLATE.md` and `.agents/skills/execute-plan/SKILL.md` | Every plan ships alone as its own first PR, the PRs table's `Plan` row (code PRs lettered from A); execute-plan starts once it's on `master`, from the first unmerged PR | 6 |
| `.agents/skills/tdd/SKILL.md` | Says most containers run in watch mode, not all (PR B review) | PR B review |
| `backend/ProjectStructure.md` | New top-level `E2e/` folder and why it isn't a feature (step 7); `Controllers/E2e/` and the cleanup service (step 8) | 7, 8 |
| `.agents/commands/xunit.md` | An exception to "What NOT to Test": behavior only the running app shows, or that mustn't touch the shared dev database, is tested through `WebApplicationFactory<Program>` | 7 |
| `.agents/commands/backend-architecture.md` | `E2e/` joins the root folders in Rule 7 (step 7); a Rule 1 exception lets `Controllers/E2e/` exist without `Features/E2e/`, and Rule 6 lets it reference `E2e/`'s services (step 8); Rule 2 notes the cleanup route's 404 (PR C review) | 7, 8, PR C review |
| `.agents/commands/http-tests.md` | Coverage analysis leaves out `Controllers/E2e/`, which `xunit.md` covers (PR C review) | PR C review |
| `.agents/DOCS-INDEX.md`, `.agents/commands/storybook.md` | `beacon-storybook` joins the Test strategies table, required for done, with its pass signal | 15 |
| `docs/adr/0003-e2e-database.md` | New ADR: per-request e2e database behind a flag, never in Production | 7 |
| `README.md` | The Playwright line says it's required for done, not run on demand (PR B review); it mentions the run config and the e2e database (step 14) | PR B review, 14 |

## Accessibility requirements
No `.vue` changes are planned. The tests verify what users rely on:
- The wizard is fully usable by keyboard: Tab reaches each rule switch and the Previous, Next and Finish buttons in DOM order, including disabled ones; Space toggles a switch; Enter activates a button; focus is never trapped
- Disabled controls are a cue, not a hole: they stay in Tab order, report `aria-disabled="true"`, and do nothing when activated by Space, Enter or a click (#195 makes the components do this; PR D waits for it)
- Rule switches expose role `switch`, `aria-checked` and an accessible name

Any fix step added under the bug rule states its WCAG 2.1 AA requirements from `.agents/commands/accessibility.md` before it starts.

## PRs
| PR | Steps | Branch | Merges after | Review risk |
|---|---|---|---|---|
| A — this plan | — (the plan file only) | `137-playwright-required-a` | — | standard |
| B — docs and skills | 1–6 | `137-playwright-required-b` | A | standard |
| C — backend e2e database | 7–9 | `137-playwright-required-c` | B | high: saving and loading the game (every request's database now goes through the new factory, so a gating bug could send real saves to the wrong database or drop data) |
| D — Playwright tests | 10–15 | `137-playwright-required-d` | C and #195. Closes #137 and #139 | standard |

**Building on PR #162** (merged): it already changed the done sentence in `AGENTS.md`, added the "Review risk" grill bullet and PRs-table column to `implementation-plan`, changed the template's per-PR Definition of done, and rewrote `execute-plan` section 4. Steps 1–3 add `beacon-playwright` on top of that text and keep everything #162 added.

## Steps

### Step 1 — The required-containers table (PR B)
**Goal:** the DOCS-INDEX Test strategies table lists all four test containers with "Required for done: yes" and how to read each one as green, and `AGENTS.md`'s done rule points to it.

**Files:** `.agents/DOCS-INDEX.md`, `AGENTS.md`, and `.agents/commands/vitest.md`, `xunit.md`, `http-tests.md` and `playwright.md` (each points to the table for what green looks like instead of defining it)

**Seams (pre-agreed):**
- The DOCS-INDEX table as the single list — catches future drift; misses skills that still hardcode names (step 5 sweeps for them)

**Automated tests:**
- `beacon-vitest`: N/A (docs only)
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A

**Accessibility:** N/A (no `.vue` changes)

**Docs:** `.agents/DOCS-INDEX.md`, `AGENTS.md`

**Manual tests (user):**
N/A (docs only; the user reviews the diff)

**Suggested commit message:** #137 Make the DOCS-INDEX test table the required-containers list

### Step 2 — Plan template and implementation-plan (PR B)
**Goal:** the template's Definition of done requires every container marked required in `.agents/DOCS-INDEX.md`, UI steps name the flows they cover, and the implementation-plan grill line points to the table.

**Files:** `.agents/skills/implementation-plan/TEMPLATE.md`, `.agents/skills/implementation-plan/SKILL.md`

**Seams (pre-agreed):**
- The template's Definition of done — catches new plans skipping playwright; misses existing plans (they keep their own checklist)

**Automated tests:**
- `beacon-vitest`: N/A
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A

**Accessibility:** N/A (no `.vue` changes)

**Docs:** the two files above

**Manual tests (user):**
N/A (docs only; the user reviews the diff)

**Suggested commit message:** #137 Point the plan template's Definition of done at the required containers

### Step 3 — execute-plan runs Playwright (PR B)
**Goal:** preflight runs every required container, playwright included; the verifier runs playwright after every step, like the other required containers, with no list of trigger files to maintain (if the suite grows slow enough to bottleneck steps, open a ticket to revisit); the per-PR Definition of done runs every required container.

**Files:** `.agents/skills/execute-plan/SKILL.md`

**Seams (pre-agreed):**
- The skill text at preflight, the verifier brief and section 3 — catches a plan executed without e2e; misses nothing new

**Automated tests:**
- `beacon-vitest`: N/A
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A

**Accessibility:** N/A (no `.vue` changes)

**Docs:** `.agents/skills/execute-plan/SKILL.md`

**Manual tests (user):**
N/A (docs only; the user reviews the diff)

**Suggested commit message:** #137 Run beacon-playwright in execute-plan preflight, verifier and Definition of done

### Step 4 — When a flow needs an e2e test (PR B)
**Goal:** testing-conventions states, and playwright.md points to, the user-flow rule, setup-project chaining, the `test.fixme` rule, and the one exception to "test through the UI only": checking which database data landed in may call the backend directly.

**Files:** `.aiassistant/rules/testing-conventions.md`, `.agents/commands/playwright.md`

**Seams (pre-agreed):**
- The two docs — catches plans skipping e2e for a flow change; misses nothing new

**Automated tests:**
- `beacon-vitest`: N/A
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A

**Accessibility:** N/A (no `.vue` changes)

**Docs:** the two files above

**Manual tests (user):**
N/A (docs only; the user reviews the diff)

**Suggested commit message:** #137 Document when a flow needs a Playwright test and how flows chain

### Step 5 — Sweep for hardcoded container lists (PR B)
**Goal:** no doc under `.agents/` or at the repo root still states a three-container done list.

**Files:** whatever `grep -rn "beacon-http-test-dev" .agents AGENTS.md CLAUDE.md README.md WORKFLOW.md REVIEW.md docs` finds. After #206 that was `WORKFLOW.md`, `CLAUDE.md` (push rule), `.agents/scripts/push-ready.sh`, `.agents/scripts/git-permission-hook.sh` (no-stamp message, with the user's OK) and execute-plan section 4. The push gate now requires every required container too, Playwright included (user, 2026-12-26)

**Seams (pre-agreed):**
- The grep — catches leftovers; misses lists phrased without container names (read hits around "three containers" too)

**Automated tests:**
- `beacon-vitest`: N/A
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A

**Accessibility:** N/A (no `.vue` changes)

**Docs:** whatever the grep finds

**Manual tests (user):**
N/A (docs only; the session runs the grep, the user reviews the diff)

**Suggested commit message:** #137 Remove the remaining three-container done lists

### Step 6 — Plans get their own first PR (PR B)
**Goal:** `implementation-plan`'s hand-off commits the plan by itself on the first PR's branch (the template's `Plan` row on `<issue>-<slug>-plan`, a plan-only PR, review risk standard, with code PRs lettered from A), and the template's PRs table always starts with that plan PR; `execute-plan` starts only once the plan is on `master` and works from the first PR in the table that hasn't merged. This plan, written before the change, keeps its own A–D labels. Both skills create and first push branches with the commands in "Git" in `CLAUDE.md` (implementation-plan's step 5 hand-off and execute-plan's PR loop step 1), pointing there instead of copying them, so a branch never pushes to `master`. Later PRs then show only the code and edits to the merged plan, and the automated review reviews the plan before any code is written. The plan PR leaves the issue in Ready.

**Files:** `.agents/skills/implementation-plan/SKILL.md`, `.agents/skills/implementation-plan/TEMPLATE.md`, `.agents/skills/execute-plan/SKILL.md`, plus `WORKFLOW.md` and `docs/worktrees.md`, whose copies of the branch commands now point to `CLAUDE.md`

**Seams (pre-agreed):**
- The skill text at hand-off, the template's PRs table and execute-plan's preflight and resume — catches a plan committed with its first code PR; misses plans written before this rule (they keep their layout)

**Automated tests:**
- `beacon-vitest`: N/A
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A

**Accessibility:** N/A (no `.vue` changes)

**Docs:** the files above

**Manual tests (user):**
N/A (docs only; the user reviews the diff)

**Suggested commit message:** #137 Ship every implementation plan as its own first PR

### Step 7 — Pick the e2e database per request (PR C)
**Goal:** `backend/E2e/E2eDatabase.cs` decides whether the e2e database is enabled (flag on and not Production) and which database a request gets; the `IMongoDatabase` factory in `Program.cs` uses it, with `AddHttpContextAccessor`. Nothing else in `Program.cs` changes.

**Files:** `backend/E2e/E2eDatabase.cs` (new), `backend/Program.cs`, `backend.Tests/backend.Tests.csproj` (adds `Microsoft.AspNetCore.Mvc.Testing`), `backend.Tests/E2eDatabaseTests.cs` (new), `backend.Tests/E2eDatabaseWiringTests.cs` (new), `backend/ProjectStructure.md`, `docs/adr/0003-e2e-database.md` (new), `.agents/commands/xunit.md`, `.agents/commands/backend-architecture.md`. `public partial class Program` is added for test hosting

**Seams (pre-agreed):**
- `E2eDatabase.IsEnabled(environment, configuration)` and `E2eDatabase.DatabaseNameFor(environment, configuration, httpContext)` — catches every gating combination; misses whether the factory really calls them
- The real DI wiring through `WebApplicationFactory<Program>` with a dummy Mongo connection string (the client connects lazily): resolve `IMongoDatabase` inside a request scope — catches the factory ignoring the selector; misses the Vite proxy dropping the header (step 11 checks that)

**Automated tests:**
- `beacon-vitest`: N/A
- `beacon-xunit`: flag off with header → `beacon`; Production with flag and header → `beacon`; Development with flag, no header → `beacon`; Development with flag and header → `beacon-e2e`; Preview with flag and header → `beacon-e2e`. Wiring: with the flag on in Development, a request with the header resolves an `IMongoDatabase` named `beacon-e2e` and one without resolves `beacon`
- `beacon-http-test-dev`: N/A (existing suite stays green on `beacon`)
- `beacon-playwright`: N/A (title page test stays green)

**Accessibility:** N/A (no `.vue` changes)

**Docs:** `backend/ProjectStructure.md` E2e section; ADR 0003; `xunit.md`'s exception for tests through `WebApplicationFactory<Program>`; `E2e/` in `backend-architecture.md`'s Rule 7 table

**Manual tests (user):**
1. **Do:** lock rules through the wizard in the dev app → **Expect:** the new template is in Mongo's `beacon` database (run by the agent instead: after restarting `backend-dev`, templates saved through the API with and without the header both landed in `beacon`, and `beacon-e2e` didn't exist)

**Suggested commit message:** #137 Pick the e2e database per request behind E2E_DATABASE_ENABLED

### Step 8 — The cleanup route (PR C)
**Goal:** `DELETE /api/E2e/Database` drops `beacon-e2e` and returns 200 with `BeaconResponse` success true; it returns 404 when the e2e database isn't enabled; if the drop throws, the error isn't caught, so it's a crash and a 500 with no `BeaconResponse` body (ADR 0004: 400/500 = not processed). It returns the existing `BeaconResponse`, so there's no new response DTO and nothing new to export to TypeScript. The drop lives in `E2e/E2eDatabaseService.cs`, registered in `Program.cs`, so the controller makes no direct MongoDB call (user, 2026-12-29).

**#29 coordination:** #29's PR A has merged. This route returns no `BeaconError`: success has none, and a failed drop is a crash, so no new `ErrorCode` is added (user, 2026-12-29).

**Files:** `backend/Controllers/E2e/E2eController.cs` (new), `backend/E2e/E2eDatabaseService.cs` (new), `backend/Program.cs`, `backend.Tests/E2eControllerTests.cs` (new), `backend/ProjectStructure.md`, `.agents/commands/backend-architecture.md`, `docs/adr/0003-e2e-database.md`

**Seams (pre-agreed):**
- HTTP through `WebApplicationFactory<Program>` with a stand-in `IMongoClient` that records which databases are dropped and can be told to throw — catches the route being reachable when it must not be, dropping the wrong database, and reporting success on failure; misses a real Mongo drop (PR D's global setup and teardown exercise it every run). No test touches a shared database

**Automated tests:**
- `beacon-vitest`: N/A
- `beacon-xunit`: Production with the flag → 404; Development without the flag → 404; Development with the flag → 200, success true, and the stand-in dropped exactly `beacon-e2e` and nothing else; Development with the flag and a throwing drop → 500
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A

**Accessibility:** N/A (no `.vue` changes)

**Docs:** ADR 0003 names the route and its statuses; `ProjectStructure.md`'s E2e section names the controller and the service; `backend-architecture.md` Rule 1 gets an exception for `Controllers/E2e/` without `Features/E2e/`

**Manual tests (user):**
1. **Do:** with the dev stack up, `curl -X DELETE http://localhost:<backend port>/api/E2e/Database` → **Expect:** 404 (the flag isn't on until step 9)

(Run by the agent: 404 after restarting `backend-dev`.)

**Suggested commit message:** #137 Add the e2e database cleanup route

### Step 9 — Turn it on in the develop compose (PR C)
**Goal:** `backend-dev` sets `E2E_DATABASE_ENABLED=true` on its own line after `ASPNETCORE_ENVIRONMENT`, and `playwright` depends on `backend-dev` as well as `frontend-dev`. The preview and deploy compose files stay without the flag.

**Files:** `beacon-infra/docker-compose-develop.yml`, `.agents/commands/playwright.md`

**Seams (pre-agreed):**
- The live dev stack — catches the flag not reaching the backend; misses nothing new

**Automated tests:**
- `beacon-vitest`: N/A
- `beacon-xunit`: N/A (stays green)
- `beacon-http-test-dev`: N/A (stays green)
- `beacon-playwright`: N/A (stays green)

**Accessibility:** N/A (no `.vue` changes)

**Docs:** `.agents/commands/playwright.md` e2e database section

**Manual tests (user):**
1. **Do:** `docker compose -f beacon-infra/docker-compose-develop.yml up -d backend-dev` (recreates the container so it picks up the new flag; a plain restart keeps the old environment), wait for it to be ready, then `curl -X DELETE http://localhost:<backend port>/api/E2e/Database` → **Expect:** 200, success true
2. **Do:** `grep E2E beacon-infra/docker-compose-preview.yml beacon-infra/docker-compose-deploy.yml` → **Expect:** no output

(Both run by the agent: 200 with success true, and no output.)

**Suggested commit message:** #137 Enable the e2e database in the develop compose

### Step 10 — Playwright uses and cleans the e2e database (PR D)
**Goal:** `playwright.config.ts` sends `X-Beacon-E2E: true` on every request; `e2e/global-setup.ts` and `e2e/global-teardown.ts` call the cleanup route and throw unless it succeeds. `e2e/.auth/` is already gitignored (#195 step 4).

**Files:** `frontend/playwright.config.ts`, `frontend/e2e/global-setup.ts` (new), `frontend/e2e/global-teardown.ts` (new), `docs/adr/0003-e2e-database.md` (remove its note that the Playwright side arrives with PR D; PR C review)

**Seams (pre-agreed):**
- The Playwright run — catches a missing header or a broken cleanup; misses nothing new

**Automated tests:**
- `beacon-vitest`: N/A
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: the title page test stays green with setup and teardown in place

**Accessibility:** N/A (no `.vue` changes)

**Docs:** `.agents/commands/playwright.md`

**Manual tests (user):**
1. **Do:** run the `(Develop) Compose` stack, then `docker compose -f beacon-infra/docker-compose-develop.yml up playwright` → **Expect:** setup and teardown run; a template made by hand in the app stays in `beacon`

**Suggested commit message:** #137 Point Playwright at the e2e database and clean it each run

### Step 11 — Rules wizard happy path as a setup project (PR D)
**Goal:** `e2e/rules-locked.setup.ts` builds on #195's `scenario-started` setup project instead of starting its own scenario: it loads the saved game with `test.use({ storageState })`, clicks Settings first (the saved state opens on Dashboard), walks Basic → Summary with Next, presses Finish, sees the dashboard again with the wizard gone from settings, and saves the state to `e2e/.auth/rules-locked.json`. There's no single `setup` project to add (the config has `chromium` and `storybook`): the file gets its own project, `rules-locked` (matching only that file, with `...devices['Desktop Chrome']`, like `scenario-started`), with `dependencies: ['scenario-started']`, which orders the runs but passes no state. Only `chromium` lists it in `dependencies`. It then proves the save went through the Vite proxy into `beacon-e2e`: it reads the locked rules config's id from the saved state and calls `GET /api/Rules/GetRulesConfig/{id}` on the backend directly twice. That route returns 200 whether or not the config exists, so both checks read the body: with the header → `success: true` and the returned config's id equals the saved id; from a fresh request context with no extra headers → `success: false` and no rules config (plus `errors[0].code === "RulesConfigNotFound"` once #29 lands).

**Files:** `frontend/e2e/rules-locked.setup.ts` (new), `frontend/playwright.config.ts`

**Seams (pre-agreed):**
- The UI through roles and accessible names (the Settings button, buttons "Previous step" and "Complete wizard", the "Wizard steps" navigation) — catches the whole flow and the API save; misses rule details (steps 12–13)
- The backend API, called directly with and without the header — catches the proxy dropping the header and writes landing in `beacon`; misses nothing new

**Automated tests:**
- `beacon-vitest`: N/A
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: the happy path; the saved rules config is found in `beacon-e2e` and not in `beacon`

**Accessibility:** N/A (no `.vue` changes; any bug found follows the bug rule)

**Docs:** none: `testing-conventions.md` already says how setup projects save state and how later flows load it (#195 step 4)

**Manual tests (user):**
1. **Do:** run playwright → **Expect:** green; `frontend/e2e/.auth/rules-locked.json` exists; `beacon-e2e` is gone after teardown

**Suggested commit message:** #137 Cover the rules wizard happy path as a Playwright setup project

### Step 12 — Keyboard-only wizard (PR D)
**Goal:** `e2e/rules-wizard.spec.ts` completes the wizard using only Tab, Shift+Tab, Space and Enter, toggling one rule switch and checking that its `aria-checked` changes. On the first step, Tab reaches the disabled Previous button, which reports `aria-disabled="true"`, and Enter on it leaves the wizard on step 1. Needs #195 merged.

**Files:** `frontend/e2e/rules-wizard.spec.ts` (new)

**Seams (pre-agreed):**
- The keyboard through roles — catches the StepWizard tab-order risk, focus traps and disabled controls dropping out of Tab order; misses screen reader announcements (manual)

**Automated tests:**
- `beacon-vitest`: N/A
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: the keyboard flow

**Accessibility:** verifies the keyboard path in Accessibility requirements

**Docs:** N/A

**Manual tests (user):**
1. **Do:** with VoiceOver on, press Next in the wizard → **Expect:** "Step 2 of 5: Beacon" is announced

**Suggested commit message:** #137 Cover the rules wizard by keyboard only

### Step 13 — Rule relationship in the wizard (PR D)
**Goal:** switching on one rule of an incompatible pair (replicators and terraformingNebulae, as in `rules.http`) disables the other rule's switch, checked with `toBeDisabled()` (which accepts `aria-disabled`), and the disabled switch is still reachable with Tab, and Space, Enter and a click on it each leave `aria-checked` unchanged (`aria-disabled` announces the state but doesn't block activation, so each path is checked). The click is sent as `testing-conventions.md` (Playwright → Patterns) says for an unavailable control.

**Files:** `frontend/e2e/rules-wizard.spec.ts`

**Seams (pre-agreed):**
- The UI through roles — catches relationships not reaching the wizard; misses the backend validation (covered by `rules.http`)

**Automated tests:**
- `beacon-vitest`: N/A
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: the incompatible pair

**Accessibility:** verifies disabled switches are reported as disabled and stay in Tab order

**Docs:** N/A

**Manual tests (user):**
1. **Do:** none beyond a green run → **Expect:** —

**Suggested commit message:** #137 Cover an incompatible rule pair in the wizard

### Step 14 — Rider run config (PR D)
**Goal:** `.run/(Develop) Playwright.run.xml` runs the `playwright` service of the develop compose, with `(Setup) Compose env` as its before-launch step; the README Playwright line mentions it. The docs say the dev stack (`(Develop) Compose`) must already be running and ready: global setup calls the backend straight away. The backend is ready when its health check (`GET /api/HealthCheck/HealthCheck?database=true`, as in `backend/Http/health-check.http`) returns `payload.database: true`; the check's `success` alone isn't enough, because it's true even while Mongo is unreachable. On a cold-start failure, restart dev and run it again.

**Files:** `.run/(Develop) Playwright.run.xml` (new), `README.md`, `.agents/commands/playwright.md`

**Seams (pre-agreed):**
- Running it from Rider — catches a broken config; misses nothing new

**Automated tests:**
- `beacon-vitest`: N/A
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A (the config runs it)

**Accessibility:** N/A (no `.vue` changes)

**Docs:** `README.md`, `.agents/commands/playwright.md`

**Manual tests (user):**
1. **Do:** run `(Develop) Playwright` from Rider in this worktree → **Expect:** it ends with "N passed" and exits 0

**Suggested commit message:** #137 Add a Rider run config for Playwright

### Step 15 — Storybook builds are required (PR D)
**Goal:** `beacon-storybook` joins the Test strategies table in `.agents/DOCS-INDEX.md`, required for done on every change like the other containers, with its pass signal: no build errors in the latest log output after the change. `storybook.md` points to the table for what green looks like, as the other command docs do. The verifier and the Definition of done pick it up from the table, so `execute-plan` doesn't change. Required on every change, not only `shared/ui/` or `*.stories.ts` changes: a story breaks when anything it imports changes, and a hand-kept list of trigger files was already rejected (user, 2026-12-29, asked through Prime).

**Files:** `.agents/DOCS-INDEX.md`, `.agents/commands/storybook.md`

**Seams (pre-agreed):**
- The live `frontend-storybook` logs — catches a doc that names the wrong service or a pass signal that doesn't match the real log; misses nothing new

**Automated tests:**
- `beacon-vitest`: N/A
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A
- `beacon-storybook`: green by its new pass signal

**Accessibility:** N/A (no `.vue` changes)

**Docs:** `.agents/DOCS-INDEX.md`, `.agents/commands/storybook.md`

**Manual tests (user):**
N/A (docs only; the agent reads the Storybook logs by the new signal)

**Suggested commit message:** #137 Require a clean Storybook build for done

## Definition of done
Per PR:
- [ ] Every container marked required in `.agents/DOCS-INDEX.md` passes
- [ ] Manual tests for the PR's steps done by the user
- [ ] `beacon-code-review` against `origin/master` done; findings fixed, ticketed or waived
- [ ] Automated PR review (`REVIEW.md`) triaged
- [ ] High-risk PRs (PR C, or PRs escalated by a review finding): CodeRabbit review triaged

Whole plan (checked on the last PR):
- [ ] Every PR above merged
- [ ] Accessibility requirements met (beacon-code-review Accessibility axis: no Critical findings)
- [ ] Every doc in "Docs to update" changed, and beacon-code-review Docs axis is clean
- [ ] `improve-codebase-architecture` end-of-plan scan done; findings fixed or ticketed

## Deferred
- Preview Playwright runs → when wanted, through the flag

## Session handoff
- **PR B history:** branch `137-playwright-required-b` (from `origin/master` after PR A, #166, merged). Steps 1–6 committed (step 6: 5c9725a); origin/master merged in after #206 (8afe0ce), after #209 (09621f6) and after #210, #214 and #215 (64d8079). End-of-PR `beacon-code-review` round 1 against origin/master triaged with the user: findings 1–8 fixed in 98cb248 (commit and push rules, the DOCS-INDEX sentence and "user flow" point to their one source; the plan hand-off follows execute-plan's whole "Pull request" section; README and playwright.md stale lines; this plan's docs table, handoff and manual tests), 9–13 waived (the DOCS-INDEX / command-doc split chosen in step 1; the all-yes Required column; the repeated pointer phrase; bare issue numbers in plans; test rules ahead of the PR C and D code, as step 4 planned). On 64d8079 every required container was green: vitest 0 type errors, xunit 18/18, http 24/24, playwright 2 passed. Round 2 (after the merge) triaged with the user: findings 1–8 fixed in d8ec240 (new plans name the plan PR with a `Plan` row on `<issue>-<slug>-plan` and letter code PRs from A, as master's 114 and 168 plans already do, and execute-plan starts from the first unmerged PR; testing-conventions lets behavior only a real browser shows, like the drawer focus trap from #210, get a Playwright test inside one component; DOCS-INDEX's sentence covers governing docs, not plans; execute-plan stops quoting the retry questions and the codeword; WORKFLOW's ticket move points to "Ticket status"; worktrees.md's `--no-track`; tdd's "watch mode"; this handoff), 9–10 waived (the hook header describes the checks its own code makes; step 5's commit message differs from the plan's suggestion). This plan keeps its own A–D labels, as step 6 says older plans keep their layout. On d8ec240 every required container was green (http 24/24, playwright 2 passed, vitest 0 type errors, xunit 18/18); its review found two gaps, fixed in the commit after it: the template, the grill and WORKFLOW now ask about behavior only a real browser shows as well as user flows, and this handoff was brought up to date. PR B pushed as 76aabe9 and opened (https://github.com/kyleboehlen/beacon/pull/220), #137 moved to In Testing. Kilo's first review left three comments on this plan (step 6's Goal still named the old `-a` plan branch, this entry ended mid-clause, the docs table's Step column said 6 for review fixes), all fixed in the commit after 76aabe9
- **Promise to beacon-bravo (2026-12-29, user-arranged):** bravo is paused until this plan's last PR that edits `.agents/skills/` or `AGENTS.md` merges, so it can do the last PR of #29 on those files. That's PR B (https://github.com/kyleboehlen/beacon/pull/220): PRs C and D don't touch them. When PR B merges, message beacon-bravo. If a C or D review finding needs a skill, `AGENTS.md` or `.agents/commands/fsd.md` edit, tell bravo before making it. If this session is handed off or renamed, pass this on
- **Promise to beacon-delta (2026-12-30, user-arranged):** delta is paused until PR D merges. Message beacon-delta the moment PR D merges. Don't reorder or skip anything for it (PR C, then #195, then PR D, with every usual review). If this session is handed off or renamed, pass this on
- **PR B done:** Kilo's three comments fixed in eb1014e and answered on the PR; origin/master merged in as 8e58710 (WORKFLOW step 7 conflict: kept the "Git" and "Ticket status" pointers and master's `Worktree:` line), every required container green, Kilo passed it, the user merged it (2026-12-30 00:09 UTC) and beacon-bravo was told
- **PR C:** branch `137-playwright-required-c` from origin/master 825cbe3. Preflight green after rebuilding the frontend containers with fresh `node_modules` (master added `@floating-ui/dom`): vitest 368/368 and 0 type errors, xunit 18/18, http 24/24, playwright exit 0. #137 back to In progress. Step 7 committed (ffa6182). Step 8 committed (741514b). Step 9 committed (ce75ca7): `backend-dev` recreated with the flag; a save with the header landed in `beacon-e2e` and the route dropped it. End-of-PR `beacon-code-review` triaged with the user: everything fixed in one commit (Rule 2 exception and ADR 0003 calling the 404 the one exception to ADR 0004; the gating rule written once, in ADR 0003; ADR 0003 notes the Playwright side arrives with PR D, and PR D removes that note; `http-tests.md` leaves out `Controllers/E2e/`; clearer test names, plain strings in tests, the stand-in client in its own file without the unused sync drop, a dummy Mongo address on port 1), except the repeated test-host setup in two test files, which was waived. `Environments` constants can't go in `InlineData` (they're static readonly), so those cases keep strings. Both steps' manual tests were run by the agent (step 8: the route answers 404 with the flag off)
- **Decisions (user, 2026-12-29):** `xunit.md` gets an exception for tests through `WebApplicationFactory<Program>` (step 7); `E2e/` joins `backend-architecture.md`'s Rule 7 table (step 7) and Rule 1 gets an exception for `Controllers/E2e/` (step 8); step 8's drop lives in `E2e/E2eDatabaseService.cs` so the controller makes no Mongo call; a failed drop isn't caught (a 500 with no body, no new `ErrorCode`); a Storybook build check joins PR D as step 15, required on every change (asked through Prime). Also in step 7: the flag is read with `bool.TryParse`, so a value other than true or false counts as off instead of failing every request
- **Next action:** commit the review fixes, then every required container on that commit, ready stamp, push and open PR C, PR review, push and CodeRabbit (high risk). Then #195, then PR D. After PR D merges this slot pauses for the starship rename (Prime, 2026-12-27): leave the worktree clean and tell Prime
- **Waiting on the user:** the review-fix commit, then the push. Every PR description ends with `Worktree: beacon-alpha` (WORKFLOW "Rules across every stage")
- **Stack note (TypeGen):** generated models are gitignored, so after a merge that adds a backend type the frontend fails to build until TypeGen runs in this checkout (`docker compose -f beacon-infra/docker-compose-develop.yml run --rm typegen`; the user asked the agent to run it on 2026-12-29)
- **Stack note:** after a merge that changes `backend.csproj`, `backend-dev`'s `dotnet watch` says "Restart is needed" and keeps serving the old build: `restart backend-dev` before trusting HTTP or Playwright results (seen after the #209 merge: http 15/24 failing until the restart, then 24/24)
- **Hook tests:** Prime reran its 8 hook tests against 662c8aa: every approve/block decision matches master; only the master-push block's wording differs, as intended
- **Decision (step 6):** the skills, `WORKFLOW.md` and `docs/worktrees.md` point to "Git" in `CLAUDE.md` for the branch and first-push commands instead of copying them (user: one spot, everything else points there)
- **Decision (step 5, user 2026-12-26):** the push gate requires every required container, Playwright included: execute-plan section 4, `WORKFLOW.md` and `CLAUDE.md`'s push rule point to the DOCS-INDEX table. The hook's header and every "Blocked:" message, and `push-ready.sh`'s header, don't restate any commit or push rule: each says what was blocked and points to "Git" in `CLAUDE.md` (user: a message that must be hand-updated to match CLAUDE.md is drift)
- **Decision (step 4):** the Playwright rules are stated once, in `testing-conventions.md`; `playwright.md`'s Test Conventions section points there and no longer keeps its "In short" copy (one place plus pointers)
- **Decision (step 2):** the implementation-plan grill's "all three test containers" (Steps bullet) is fixed here, not in step 5, since step 2 already edits that list
- **Decision (step 1):** what a green run looks like is defined only in the DOCS-INDEX Test strategies table; the four `.agents/commands/` test docs point there instead of repeating it (user: one place plus pointers beats fighting drift)
- **Decisions since the plan:** the slot's stack is started by this session (`.agents/scripts/worktree.sh env`, then `docker compose -f beacon-infra/docker-compose-develop.yml up -d`; Playwright via `up playwright`), per #197. Baseline before step 1: vitest 286/286, 0 type errors; xunit 17/17; http 15/15; playwright 1 passed
