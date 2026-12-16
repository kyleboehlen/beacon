# Plan: Dev worktrees — named alpha/bravo/charlie slots with their own Docker stacks (#129)

## Goal
Besides the main checkout (`beacon`), there are three long-lived git worktrees, called **slots**: `beacon-alpha`, `beacon-bravo` and `beacon-charlie`, as sibling folders. Each slot runs its own full development Docker stack, with its own Compose project, container names and host ports, and opens as its own Rider project, so its diffs and commits stay separate. Branches are switched inside a slot rather than checked out into new folders. Any plain `docker compose` command (Rider, terminal, agent docs) acts on the stack of the checkout it runs in, never on main's. Playwright end-to-end tests run in a container on each slot's own network. The main checkout keeps today's ports, container names, Compose project (`beacon-infra`) and Mongo volume.

## Links
- Issue: #129. Child issues, one per PR: see the PRs table
- ADR: `docs/adr/0002-per-checkout-compose-env.md`
- Follows #125 (PR #130), which introduced the committed `beacon-infra/.env` with `DOTNET_VERSION`
- Related: `.agents/scripts/scratch.sh` (script conventions)

## Out of scope
- Sharing one Mongo/Mailpit across slots. Every slot runs a full stack.
- Compose profiles to skip Storybook or Mailpit in slots
- Slot support in `docker-compose-preview.yml` and `docker-compose-deploy.yml`. Preview and deploy only run from main. (They do read `DOTNET_VERSION` from the generated `.env`, step 4.)
- Running the backend outside Docker from Rider in a slot (`backend/.env.develop` stays pointed at main's Mongo)
- WebStorm setup for slots. Slots are worked on in Rider only.
- Running Playwright on the host or in CI → #137
- Making Playwright part of the Definition of done → #137; backfilling tests → #138, #139
- A `/worktree` skill wrapping the script. The script is the interface; `docs/worktrees.md` documents it.

## Decisions
- **Slot identity lives in a generated, gitignored `beacon-infra/.env`.** Shared build settings move to a committed `beacon-infra/build.env`. `.agents/scripts/worktree.sh env` writes `.env` as `build.env`'s lines plus, in a slot, `COMPOSE_PROJECT_NAME`, `BEACON_PREFIX` and every host port. `.env` is the only file Compose loads on its own, so a bare `docker compose` always targets the checkout it runs in. Compose files use `${DOTNET_VERSION:?run .agents/scripts/worktree.sh env}`, so a missing `.env` fails loudly. ADR: `docs/adr/0002-per-checkout-compose-env.md`.
- **Main's `.env` has only `build.env`'s lines.** Main keeps Compose project `beacon-infra`, container prefix `beacon`, today's ports and the `beacon-infra_beacon_mongodb_data` volume.
- **The slot table lives only inside `worktree.sh`.** No separate registry file. Ports are derived there, and only there, as today's port + 100 × index:

  | Slot | Index | Folder | Frontend | Backend | Storybook | Mongo | Mailpit UI | Mailpit SMTP |
  |---|---|---|---|---|---|---|---|---|
  | main | 0 | `beacon` | 5173 | 5002 | 6006 | 27017 | 8025 | 1025 |
  | alpha | 1 | `beacon-alpha` | 5273 | 5102 | 6106 | 27117 | 8125 | 1125 |
  | bravo | 2 | `beacon-bravo` | 5373 | 5202 | 6206 | 27217 | 8225 | 1225 |
  | charlie | 3 | `beacon-charlie` | 5473 | 5302 | 6306 | 27317 | 8325 | 1325 |

- **`worktree.sh env` identifies the checkout by git, not by a flag.** The git main worktree (`--git-dir` equals `--git-common-dir`) is main. A linked worktree whose folder is `beacon-<slot>`, with `<slot>` in the table, is that slot. Any other linked worktree is an error.
- **`worktree.sh` has four commands: `env`, `init <slot>`, `destroy <slot>`, `status`.** There is no `up`/`down`/`switch`: plain `docker compose … up -d` or Rider's `(Develop) Compose` already targets the right stack, and `git -C ../beacon-<slot> switch <branch>` already refuses a branch checked out elsewhere.
- **Sibling folders `../beacon-<slot>`**, not nested in the repo. Claude Code loads `CLAUDE.md` from parent folders, and Rider would index nested copies.
- **A new slot starts on a detached `master`**, because git refuses to check out one branch in two worktrees. `init` copies the gitignored dev env files (`frontend/.env.develop*` and `backend/.env.develop*` present in main) unchanged.
- **Every slot-specific compose value is a `${VAR:-<main's value>}` default.** With main's `.env`, `docker compose config` output doesn't change, except where a step says so.
- **Container names stay `${BEACON_PREFIX:-beacon}-<suffix>`** (main: `beacon-vitest`, alpha: `beacon-alpha-vitest`). Container names are global in Docker, so the prefix is required, and it keeps Docker Desktop readable.
- **The dev frontend reaches the API through a Vite proxy.** `vite.config.ts` proxies `/api` to `http://backend-dev:8080`, and `frontend-dev` gets `VITE_BEACON_API_URL=/api` in compose. The browser only talks to the frontend origin, so any slot port works, the Playwright container works, and no slot needs its own CORS origin. Trade-off: dev no longer exercises CORS, but preview still calls the backend directly. Recorded in `docs/worktrees.md` and a `vite.config.ts` comment; it is easy to reverse, so there is no ADR.
- **Playwright runs as a `playwright` compose service**, container `${BEACON_PREFIX:-beacon}-playwright`, image `mcr.microsoft.com/playwright:v1.56.1-noble` (matching `@playwright/test` 1.56.1 in the lockfile). It runs on demand like `http-test`, against `http://frontend-dev:5173` on the slot's own network, so it needs no host port. `playwright.config.ts` reads `baseURL` only from `PLAYWRIGHT_BASE_URL` and drops `webServer` and the `CI` branches.
- **Agent docs use Compose service names**, for example `docker compose -f beacon-infra/docker-compose-develop.yml logs --tail 100 frontend-test`. They work in any checkout because of the generated `.env`. Services keep their names (`backend-dev` is a DNS name `http-client.env.json` uses), and docs say once which container a service is ("the vitest container, `frontend-test` service").
- **Rider uses the shared `.run/` configs unchanged in every slot.** A new shared Sh config `(Setup) Compose env` runs `worktree.sh env` and is a before-launch step of `(Develop) Compose`, `(Preview) Compose` and `(Deploy) Compose`.
- **`.idea/.idea.beacon/.idea/dataSources.xml` stays tracked and points at main's Mongo (27017).** In a slot, add a local, untracked data source on the slot's Mongo port.
- **The HTTP client's `dev` env in a slot comes from a generated, gitignored `backend/Http/http-client.private.env.json`**, written by `worktree.sh env` with the slot's backend port. Main's gets the same file pointing at 5002.
- **"Slot" is defined in `docs/worktrees.md`, not `GLOSSARY.md`**, which only holds game-domain terms.

## Docs to update
| Doc | Change | Step |
|---|---|---|
| `backend/Http/README.md` | Remove the nonexistent `./run-tests.sh` section; preview container DNS name is `backend-preview` | 1 |
| `frontend/.env.develop.sample` | API URL is `http://localhost:5002/api` | 2 |
| `README.md` | Hosting is Cloudflare Workers static assets, not Cloudflare Pages (line 47 and the frontend deploy section) | 3 |
| `README.md` | `DOTNET_VERSION` is set once in `beacon-infra/build.env`; run `.agents/scripts/worktree.sh env` once after cloning or pulling | 4 |
| `docs/adr/0002-per-checkout-compose-env.md` | Already written during planning; step 4 makes the code match it | 4 |
| `README.md` | Rider's compose run configs regenerate `.env` first | 5 |
| `frontend/.env.develop.sample` | API URL is `/api` (Vite proxy) | 8 |
| `.agents/commands/playwright.md` (new) | How to run and read the Playwright container | 9 |
| `.agents/DOCS-INDEX.md` | List `playwright.md` | 9 |
| `.agents/skills/implementation-plan/SKILL.md`, `TEMPLATE.md`, `.agents/skills/tdd/SKILL.md` | `beacon-playwright` is one of the test containers a plan step can add tests to | 9 |
| `frontend/vite.config.ts` (comment) | The `/api` proxy targets `backend-dev`, which only resolves inside compose; `pnpm dev` on the host has no backend | 8 |
| `docs/worktrees.md` (new) | What a slot is, slot table, `worktree.sh env`, the Vite-proxy trade-off (including no backend for `pnpm dev` on the host), the HTTP private env | 10 |
| `.agents/DOCS-INDEX.md` | List `docs/worktrees.md` | 10 |
| `backend/Http/README.md` | `dev` env base URL comes from the generated `http-client.private.env.json` | 10 |
| `docs/worktrees.md` | `init`/`destroy`, Rider per slot, local data source, one branch per worktree | 11 |
| `docs/worktrees.md` | `status` | 12 |
| `README.md` | Development section links `docs/worktrees.md`; the URL table is labelled "main checkout" | 12 |
| `AGENTS.md`, `.agents/commands/vitest.md`, `xunit.md`, `http-tests.md`, `storybook.md`, `playwright.md`, `.agents/skills/execute-plan/SKILL.md`, `.agents/skills/tdd/SKILL.md`, `.agents/skills/implementation-plan/SKILL.md` + `TEMPLATE.md` | Docker commands use Compose service names; `http-tests.md`'s `dev` URL is "main checkout, see `docs/worktrees.md` for slots" | 13 |

## Accessibility requirements
N/A. No `.vue` files change.

## PRs
Smallest possible PRs, in merge order. Each one merges to `master` on its own and leaves it green and shippable. Beacon doesn't stack PRs: each branch is created from `master` after the previous PR merges. Each PR says `Closes #<child>` and `Part of #129`; PR E also says `Closes #129`.

| PR | Child issue | Steps | Branch | Merges after |
|---|---|---|---|---|
| A — Doc drift and per-checkout compose `.env` | #132 | 1–5 | `132-compose-env` | — |
| B — Parameterized dev compose | #133 | 6–8 | `133-parameterized-dev-compose` | A |
| C — Playwright container | #134 | 9 | `134-playwright-container` | B |
| D — Slot tooling | #135 | 10–12 | `135-slot-tooling` | C |
| E — Agent docs use Compose service names | #136 | 13 | `136-agent-docs-service-names` | D |

## Steps
None of these steps change application logic, so no step adds tests to `beacon-vitest`, `beacon-xunit` or `beacon-http-test-dev`. Each step must leave all three passing on main. Step 9 adds the `beacon-playwright` container, which must pass from then on.

**"Main is unchanged" check**, used by most steps. Before step 1, on `master`, run `mkdir -p .scratch/129` and save `docker compose -f beacon-infra/docker-compose-develop.yml config > .scratch/129/compose-before.yml`. After a step, run the same command into `.scratch/129/compose-after.yml` and `diff` the two. The diff must be empty unless the step lists an expected difference. Update `compose-before.yml` after each expected difference is approved.

### Step 1 — HTTP test README matches the repo (PR A)
**Goal:** `backend/Http/README.md` no longer documents the nonexistent `./run-tests.sh`, and names the preview backend `backend-preview`, as `http-client.env.json` does.

**Files:** `backend/Http/README.md`

**Seams (pre-agreed):**
- Reading the README against `ls backend/Http` and `http-client.env.json` — catches doc claims with no file or wrong names; misses nothing else

**Automated tests:** N/A (docs only). All three containers stay green.

**Accessibility:** N/A (no `.vue` changes)

**Docs:** `backend/Http/README.md`

**Manual tests (user):**
1. **Do:** Read the "From Command Line" and "Environments" sections → **Expect:** no `run-tests.sh`; `docker-preview` points at `http://backend-preview:8080`

**Suggested commit message:** `#129 Fix stale script and preview name in the HTTP test README`

### Step 2 — Dev env sample has the right API URL (PR A)
**Goal:** `frontend/.env.develop.sample` sets `VITE_BEACON_API_URL=http://localhost:5002/api`, matching what `useBeaconApi.ts` needs (it prepends the value to each endpoint).

**Files:** `frontend/.env.develop.sample`

**Seams (pre-agreed):**
- Comparing the sample with `frontend/.env.develop` key for key — catches a wrong default; misses nothing else

**Automated tests:** N/A. All three containers stay green.

**Accessibility:** N/A (no `.vue` changes)

**Docs:** `frontend/.env.develop.sample`

**Manual tests (user):**
1. **Do:** Compare the sample's `VITE_BEACON_API_URL` with your `frontend/.env.develop` → **Expect:** identical

**Suggested commit message:** `#129 Add the /api path to the dev env sample`

### Step 3 — README says Cloudflare Workers (PR A)
**Goal:** `README.md` describes frontend hosting as Cloudflare Workers static assets in both places it mentions it: the Infrastructure list (already edited, uncommitted, in main) and the frontend deploy section around line 168.

**Files:** `README.md`, `frontend/Dockerfile` (deploy-stage comment made the same claim)

**Seams (pre-agreed):**
- `grep -n "Cloudflare Pages" README.md` — catches leftovers; misses nothing else

**Automated tests:** N/A

**Accessibility:** N/A (no `.vue` changes)

**Docs:** `README.md`

**Manual tests (user):**
1. **Do:** `grep -n "Cloudflare Pages" README.md` → **Expect:** no output

**Suggested commit message:** `#129 Describe frontend hosting as Cloudflare Workers in the README`

### Step 4 — Compose `.env` is generated per checkout (PR A)
**Goal:** `beacon-infra/.env` is gitignored and generated by `.agents/scripts/worktree.sh env` from the committed `beacon-infra/build.env`, with `DOTNET_VERSION` set once there. At this step `env` only knows main, and refuses in any linked worktree.

**Files:**
- `beacon-infra/build.env` (new, committed: today's `.env` comment header and `DOTNET_VERSION=10.0`)
- `beacon-infra/.env`: untracked with `git rm --cached` (the user stages it; the file stays on disk)
- `.gitignore`: add `beacon-infra/.env`
- `.agents/scripts/worktree.sh` (new): the `env` command writes `.env` with a "generated by worktree.sh env, do not edit" header followed by `build.env`'s lines. It follows `.agents/scripts/scratch.sh`'s conventions.
- `beacon-infra/docker-compose-develop.yml`, `docker-compose-preview.yml`, `docker-compose-deploy.yml`: `${DOTNET_VERSION}` becomes `${DOTNET_VERSION:?run .agents/scripts/worktree.sh env}`
- `docker-build-and-push.sh`: reads `DOTNET_VERSION` from `beacon-infra/build.env`
- `backend/Dockerfile`, `backend/DockerfileTypeGen`: the comments name `beacon-infra/build.env`
- `README.md`: the `DOTNET_VERSION` paragraph (around line 105) and a one-time `worktree.sh env` setup line

**Seams (pre-agreed):**
- `.agents/scripts/worktree.sh env` then the "main is unchanged" check — catches a wrong or missing generated value; misses runtime behavior
- `docker compose … config` with `.env` moved aside — catches a missing `.env` silently falling back; misses nothing else
- `docker-build-and-push.sh`'s `DOTNET_VERSION` read. The user runs deploys from Rider, so this is checked by reading the script and the next deploy's log — catches a script still reading `.env`

**Automated tests:** N/A (shell and compose). All three containers stay green after the stack is restarted.

**Accessibility:** N/A (no `.vue` changes)

**Docs:** `README.md`; makes `docs/adr/0002-per-checkout-compose-env.md` true

**Manual tests (user):**
1. **Do:** `.agents/scripts/worktree.sh env`, then the "main is unchanged" check → **Expect:** no diff
2. **Do:** `mkdir -p .scratch/129 && mv beacon-infra/.env .scratch/129/env-aside && docker compose -f beacon-infra/docker-compose-develop.yml config; mv .scratch/129/env-aside beacon-infra/.env` → **Expect:** fails with "run .agents/scripts/worktree.sh env"
3. **Do:** `git status` → **Expect:** `beacon-infra/.env` deleted from the index and not listed as untracked
4. **Do:** Restart the dev stack → **Expect:** all three test containers green

**Suggested commit message:** `#129 Generate the compose .env per checkout from build.env`

### Step 5 — Rider regenerates `.env` before compose runs (PR A)
**Goal:** A new shared Sh run configuration `(Setup) Compose env` runs `.agents/scripts/worktree.sh env`, and is the first before-launch step of `(Develop) Compose`, `(Preview) Compose` and `(Deploy) Compose`.

**Files:** `.run/(Setup) Compose env.run.xml` (new, modelled on `.run/(Deploy) Build and push backend.run.xml`), `.run/(Develop) Compose.run.xml`, `.run/(Preview) Compose.run.xml`, `.run/(Deploy) Compose.run.xml`, `README.md`

**Seams (pre-agreed):**
- Rider run configurations — catches a missing or misordered before-launch step; misses nothing the compose checks would

**Automated tests:** N/A

**Accessibility:** N/A (no `.vue` changes)

**Docs:** `README.md` (Rider runs `worktree.sh env` first)

**Manual tests (user):**
1. **Do:** Delete `beacon-infra/.env`, then run `(Develop) Compose` in Rider → **Expect:** `.env` is recreated and the stack starts
2. **Do:** Open `(Deploy) Compose`'s settings → **Expect:** before-launch order is `(Setup) Compose env`, then `(Deploy) Build and push backend`

**Suggested commit message:** `#129 Regenerate the compose .env before Rider compose runs`

### Step 6 — Container names take a prefix (PR B)
**Goal:** Every `container_name` in `docker-compose-develop.yml` becomes `${BEACON_PREFIX:-beacon}-<suffix>`, with today's suffixes.

**Files:** `beacon-infra/docker-compose-develop.yml`

**Seams (pre-agreed):**
- "Main is unchanged" check — catches changed defaults and typos; misses runtime behavior
- `BEACON_PREFIX=beacon-test docker compose … config | grep container_name` — catches services that missed the prefix

**Automated tests:** N/A. All three containers stay green.

**Accessibility:** N/A (no `.vue` changes)

**Docs:** N/A (documented in step 10)

**Manual tests (user):**
1. **Do:** "Main is unchanged" check → **Expect:** no diff
2. **Do:** `BEACON_PREFIX=beacon-test docker compose -f beacon-infra/docker-compose-develop.yml config | grep container_name` → **Expect:** every name starts with `beacon-test-`

**Suggested commit message:** `#129 Prefix dev container names with BEACON_PREFIX`

### Step 7 — Host ports are variables (PR B)
**Goal:** Every published host port in `docker-compose-develop.yml` becomes `${FRONTEND_PORT:-5173}`, `${STORYBOOK_PORT:-6006}`, `${BACKEND_PORT:-5002}`, `${MONGO_PORT:-27017}`, `${MAILPIT_UI_PORT:-8025}` or `${MAILPIT_SMTP_PORT:-1025}`, quoted, with container ports unchanged.

**Files:** `beacon-infra/docker-compose-develop.yml`

**Seams (pre-agreed):**
- "Main is unchanged" check — catches changed defaults; misses port collisions at runtime
- The config with every port variable set — catches a port that missed its variable

**Automated tests:** N/A. All three containers stay green.

**Accessibility:** N/A (no `.vue` changes)

**Docs:** N/A (step 10)

**Manual tests (user):**
1. **Do:** "Main is unchanged" check → **Expect:** no diff
2. **Do:** `FRONTEND_PORT=5273 STORYBOOK_PORT=6106 BACKEND_PORT=5102 MONGO_PORT=27117 MAILPIT_UI_PORT=8125 MAILPIT_SMTP_PORT=1125 docker compose -f beacon-infra/docker-compose-develop.yml config | grep published` → **Expect:** only the alpha ports

**Suggested commit message:** `#129 Make dev host ports configurable`

### Step 8 — The dev frontend calls the API through a Vite proxy (PR B)
**Goal:** `vite.config.ts` proxies `/api` to `http://backend-dev:8080` in dev mode, and `frontend-dev` gets `VITE_BEACON_API_URL=/api` in compose, so the browser only talks to the frontend origin.

**Files:** `frontend/vite.config.ts` (a `server.proxy` entry plus a one-line comment on the trade-off), `beacon-infra/docker-compose-develop.yml` (`frontend-dev` environment), `frontend/.env.develop.sample`

**Seams (pre-agreed):**
- The running app in the browser — catches a broken proxy or a wrong path; misses nothing the containers would
- `vue-tsc` in `beacon-vitest` — catches a mistyped Vite config; misses runtime proxy behavior
- `beacon-http-test-dev` — catches a backend that no longer starts; it calls `backend-dev` directly, so it can't catch the proxy

**Automated tests:** N/A. `beacon-vitest` (including vue-tsc), `beacon-xunit` and `beacon-http-test-dev` stay green.

**Accessibility:** N/A (no `.vue` changes)

**Docs:** `frontend/.env.develop.sample`; the `vite.config.ts` comment also says the proxy target `backend-dev` only resolves inside the compose network, so `pnpm dev` run on the host has no backend (repeated in `docs/worktrees.md` in step 10)

**Manual tests (user):**
1. **Do:** Restart the dev stack, open http://localhost:5173 and open a screen that calls the API (dashboard, rules config) → **Expect:** it loads; DevTools Network shows requests to `http://localhost:5173/api/...`, with no CORS errors
2. **Do:** "Main is unchanged" check → **Expect:** the only diff is `VITE_BEACON_API_URL: /api` on `frontend-dev`

**Suggested commit message:** `#129 Proxy dev API calls through Vite`

### Step 9 — Playwright runs in a container (PR C)
**Goal:** A `playwright` compose service (`${BEACON_PREFIX:-beacon}-playwright`) runs the e2e suite on demand against `http://frontend-dev:5173`, and the Vue scaffold test becomes a real smoke test that passes.

**Files:**
- `beacon-infra/docker-compose-develop.yml`: a new `playwright` service.
  - Image `mcr.microsoft.com/playwright:v1.56.1-noble`.
  - Mounts `../frontend:/app` with an anonymous `/app/node_modules`, installs with pnpm, and runs `pnpm run test:e2e`. Confirm the exact pnpm install approach in that image when executing.
  - `PLAYWRIGHT_BASE_URL=http://frontend-dev:5173`, `restart: "no"`, `depends_on: frontend-dev`, on `beacon-network`.
- `frontend/playwright.config.ts`: `baseURL` comes only from `process.env.PLAYWRIGHT_BASE_URL`. Remove `webServer` and every `process.env.CI` branch.
- `frontend/e2e/vue.spec.ts`: replace the scaffold assertion ("You did it!") with a smoke test of Beacon's landing page, for example its main heading found with `getByRole`
- `.agents/commands/playwright.md` (new), `.agents/DOCS-INDEX.md`
- `.agents/skills/implementation-plan/SKILL.md` and `TEMPLATE.md`: `beacon-playwright` joins the "automated tests per container" list, so plans decide Playwright tests per step
- `.agents/skills/tdd/SKILL.md`: Playwright e2e is an available seam for user flows, run in `beacon-playwright`

**Seams (pre-agreed):**
- `docker compose … up playwright` (the `beacon-playwright` container's exit code and logs) — catches a broken image, install, base URL or app root; misses anything beyond the smoke test
- `vue-tsc` in `beacon-vitest` — catches type errors in the config and spec

**Automated tests:**
- `beacon-playwright` (new): the landing-page smoke test passes
- `beacon-vitest`, `beacon-xunit`, `beacon-http-test-dev`: stay green

**Accessibility:** N/A (no `.vue` changes; the smoke test locates elements by role)

**Docs:** `.agents/commands/playwright.md`, `.agents/DOCS-INDEX.md`, `.agents/skills/implementation-plan/SKILL.md`, `TEMPLATE.md`, `.agents/skills/tdd/SKILL.md`

**Manual tests (user):**
1. **Do:** With the dev stack up, `docker compose -f beacon-infra/docker-compose-develop.yml up playwright` → **Expect:** 1 passed, and the container exits 0
2. **Do:** "Main is unchanged" check → **Expect:** the only diff is the new `playwright` service

**Suggested commit message:** `#129 Run Playwright in a dev compose container`

### Step 10 — `worktree.sh env` knows the slots (PR D)
**Goal:** The slot table lives in `worktree.sh`. In a slot's checkout, `env` also writes `COMPOSE_PROJECT_NAME=beacon-<slot>`, `BEACON_PREFIX=beacon-<slot>` and the six host ports derived from the index. In main and in every slot, it writes `backend/Http/http-client.private.env.json` with the `dev` env's `baseUrl` at that checkout's backend port. Unknown linked worktrees are refused.

**Files:** `.agents/scripts/worktree.sh`, `.gitignore` (`backend/Http/http-client.private.env.json`), `backend/Http/README.md`, `docs/worktrees.md` (new), `.agents/DOCS-INDEX.md`

**Seams (pre-agreed):**
- `worktree.sh env` run in main and in a throwaway `git worktree add ../beacon-alpha --detach master` — catches wrong identity detection, ports or file contents; misses Docker runtime
- "Main is unchanged" check — catches main's `.env` gaining slot lines

**Automated tests:** N/A. All containers stay green on main.

**Accessibility:** N/A (no `.vue` changes)

**Docs:** `docs/worktrees.md` (what a slot is, the slot table, `env`, the Vite-proxy trade-off, the HTTP private env), `.agents/DOCS-INDEX.md`, `backend/Http/README.md`

**Manual tests (user):**
1. **Do:** `worktree.sh env` in main, then the "main is unchanged" check → **Expect:** no diff; the private HTTP env has `http://localhost:5002`
2. **Do:** `git worktree add ../beacon-alpha --detach master`, then `cd ../beacon-alpha && .agents/scripts/worktree.sh env && cat beacon-infra/.env` → **Expect:** `beacon-alpha` project and prefix, and the alpha row's ports
3. **Do:** `git worktree add ../beacon-scratch --detach master`, then run `env` there → **Expect:** refuses with a message. Then remove both test worktrees with `git worktree remove`

**Suggested commit message:** `#129 Teach worktree.sh env the slot table`

### Step 11 — `worktree.sh init` and `destroy` (PR D)
**Goal:** `init <slot>` creates `../beacon-<slot>` on a detached `master`, copies main's gitignored dev env files (`frontend/.env.develop*`, `backend/.env.develop*`) and runs `env` there. It refuses if the folder exists, the slot is unknown or one of the slot's host ports is in use. `destroy <slot>` runs the slot's `docker compose down -v`, then `git worktree remove`, and refuses if the slot has uncommitted changes.

**Files:** `.agents/scripts/worktree.sh`, `docs/worktrees.md`

**Seams (pre-agreed):**
- `worktree.sh init alpha` / `destroy alpha` — catches wrong paths, copies and refusals; misses IDE behavior
- Main's and alpha's stacks running side by side — catches collisions in names, ports, networks and volumes

**Automated tests:** N/A. Main's and alpha's test containers are all green at the same time.

**Accessibility:** N/A (no `.vue` changes)

**Docs:** `docs/worktrees.md` (`init`/`destroy`, Rider per slot, adding a local Mongo data source, one branch per worktree)

**Manual tests (user):**
1. **Do:** With main's stack running, `worktree.sh init alpha` → **Expect:** `../beacon-alpha` on a detached `master`, with `frontend/.env.develop` copied and a generated `beacon-infra/.env`
2. **Do:** `worktree.sh init alpha` again → **Expect:** refuses, nothing changed
3. **Do:** Open `../beacon-alpha/beacon.sln` in Rider and run `(Develop) Compose` → **Expect:** `beacon-alpha-*` containers start; main's are untouched; alpha's Commit window shows only alpha's changes
4. **Do:** Open http://localhost:5273 and use a screen that calls the API, then edit a `.vue` file in alpha → **Expect:** data loads, and the page hot-reloads on the remapped port
5. **Do:** From `../beacon-alpha`, `docker compose -f beacon-infra/docker-compose-develop.yml logs --tail 50 frontend-test` → **Expect:** alpha's vitest output, green
6. **Do:** Make an uncommitted change in alpha, then `worktree.sh destroy alpha` → **Expect:** refuses. Revert and run it again → the folder is gone, and no `beacon-alpha` containers or volumes remain

**Suggested commit message:** `#129 Add worktree.sh init and destroy`

### Step 12 — `worktree.sh status` (PR D)
**Goal:** `status` lists main and each initialized slot with its branch (or "detached"), whether its stack is running, and its frontend, backend, Storybook and Mailpit URLs.

**Files:** `.agents/scripts/worktree.sh`, `docs/worktrees.md`, `README.md`

**Seams (pre-agreed):**
- `worktree.sh status` with main running and alpha initialized but stopped — catches wrong state or URLs; misses nothing else

**Automated tests:** N/A

**Accessibility:** N/A (no `.vue` changes)

**Docs:** `docs/worktrees.md` (`status`); `README.md` (the Development section links `docs/worktrees.md`, and the URL table says "main checkout")

**Manual tests (user):**
1. **Do:** `worktree.sh init alpha` (leave it stopped), then `worktree.sh status` → **Expect:** main running with today's URLs; alpha stopped, on a detached `master`, with 5273/5102/6106/8125 URLs
2. **Do:** Start alpha's stack and rerun `status` → **Expect:** alpha shows running

**Suggested commit message:** `#129 Add worktree.sh status`

### Step 13 — Agent docs use Compose service names (PR E)
**Goal:** Every agent doc that runs `docker logs`, `docker ps`, `docker exec` or `docker compose … restart/up` against a dev container uses `docker compose -f beacon-infra/docker-compose-develop.yml <command> <service>`. Each doc names the container role once ("the vitest container, `frontend-test` service").

**Files:** `AGENTS.md`, `.agents/commands/vitest.md`, `xunit.md`, `http-tests.md`, `storybook.md`, `playwright.md`, `.agents/skills/execute-plan/SKILL.md`, `.agents/skills/tdd/SKILL.md`, `.agents/skills/implementation-plan/SKILL.md` and `TEMPLATE.md`, and `.agents/DOCS-INDEX.md` if it names containers. First run `grep -rn "docker logs\|docker ps\|docker exec\|beacon-vitest\|beacon-xunit\|beacon-http-test" AGENTS.md .agents` and cover every hit.

**Seams (pre-agreed):**
- `/command vitest` in a Claude session started in `../beacon-alpha` — catches docs still pinned to main's containers; misses nothing else
- The grep above — catches leftovers

**Automated tests:** N/A

**Accessibility:** N/A (no `.vue` changes)

**Docs:** all files listed above

**Manual tests (user):**
1. **Do:** Start Claude in `../beacon-alpha` and run `/command vitest` → **Expect:** it reads alpha's vitest logs
2. **Do:** The same in main → **Expect:** it reads main's
3. **Do:** Rerun the grep → **Expect:** the remaining hits are role labels, not commands

**Suggested commit message:** `#129 Agent docs address dev containers by Compose service`

## Definition of done
Per PR:
- [ ] `beacon-vitest`, `beacon-xunit` and `beacon-http-test-dev` all pass (from PR C on, `beacon-playwright` too)
- [ ] Manual tests for the PR's steps done by the user
- [ ] `beacon-code-review` against `master` done; findings fixed, ticketed or waived
- [ ] CodeRabbit review triaged

Whole plan (checked on the last PR):
- [ ] Every PR above merged
- [ ] Accessibility requirements met — N/A, no `.vue` changes
- [ ] Every doc in "Docs to update" changed, and beacon-code-review Docs axis is clean
- [ ] `improve-codebase-architecture` end-of-plan scan done; findings fixed or ticketed
- [ ] alpha, bravo and charlie initialized and running side by side with main

## Deferred
- Make Playwright part of the Definition of done (`AGENTS.md`, the plan TEMPLATE's Definition of done, `execute-plan`), and decide on host/CI runs. Step 9 already makes it available to `implementation-plan` and `tdd` → #137
- Backfill Playwright tests for the dashboard → #138
- Backfill Playwright tests for the rules config wizard and templates → #139
- Compose profiles to skip Storybook/Mailpit per slot → open an issue if memory becomes a problem
- Running the backend from Rider outside Docker in a slot (`backend/.env.develop` per slot)

## Session handoff
- **PR A (#132):** merged as #140 (c7e0aae); #132 Done.
- **PR B (#133):** merged as #141 (2e5df76); #133 Done.
- **PR C (#134):** merged as #142 (518beb8); #134 Done.
- **PR D (#135):** merged as #143 (f1ad716); #135 Done. Last fix before merge: `destroy` pins `-p beacon-<slot>` (c83e7e2, CodeRabbit).
- **PR:** E (#136), branch `136-agent-docs-service-names`, created from master at f1ad716. PR #144 open, #136 In Testing. CodeRabbit review requested on a 60-minute timer (user).
- **Step 13 committed (8551a0c):** AGENTS.md (new "Dev containers" section mapping role labels to services), vitest/xunit/http-tests/storybook/playwright command docs, tdd skill table. Every command is `docker compose -f beacon-infra/docker-compose-develop.yml … <service>` (logs use `--no-log-prefix`; playwright docs pass `--profile e2e`; inspect goes through `ps -q backend-dev`). Remaining `beacon-*` names are role labels.
- **Follow-up agreed with the user (5789ea9):** the skills branch from `origin/master` (a slot can't check out `master`, which main holds); plans are committed on the first PR's branch; beacon-code-review, the PR review and the end-of-plan scan use `origin/master`.
- **PR E review fixes (user agreed):** command docs scope from `origin/master`; TEMPLATE's code-review line; `http-tests.md` `dev` URL note (step 13's Docs row); this handoff; `worktrees.md` branching rule; AGENTS.md labels for backend-dev, frontend-dev and storybook; DOCS-INDEX's AGENTS.md row; preview and deploy run only from main (their compose `name:` requires `BEACON_MAIN_PROJECT`, written only in main's `.env`); `init` starts from `origin/master`. Rejected by the user: a compose pass-through for the 34 repeated prefixes, and a single settings function in `worktree.sh` (KISS), and tests for `worktree.sh` (the user will notice if slots break).
- **#129 closes when PR E merges,** before the "slots side by side" Definition of done item is checked; the alpha test checks it, and its fixes go in a separate PR.
- **Agreed order after PR E (user):** after PR E merges, Claude runs `worktree.sh init alpha`; the user works in alpha with its own Claude session, which reports any worktree problems to this session; Claude fixes them in a separate PR (not PR E). The alpha test covers, in this order: step 11 manual tests 3–5, step 12 manual test 2, step 13 manual test 1, and last step 11 manual test 6 (it destroys alpha, which the others need). Since `init` now starts from `origin/master`, step 11 manual test 1 expects a detached `origin/master`, not local `master`.
- **PR D notes:**
- **Committed:** step 10 (ac311e9), step 11 (de4633b), step 12 (a433d4c), then the PR D review fixes, one commit each: slot index from list position, comment on main's ports, full `--help`, one exact-match `slot_initialized`, refuse init without `nc`, `unknown` state when Docker is unreachable, roll back a half-built slot on init failure, ADR 0002 slot wording, source-of-truth wording, Limits section. Waived: a `beacon-<slot>` worktree outside main's parent gets settings but is invisible to status/destroy (slots are made with init).
- **In progress:** PR D ready for push and PR. After merge: the user's alpha test (step 11 manual tests 3–6, step 12 manual test 2).
- **Step 11 notes:** Tested with charlie (stack not started): init creates `../beacon-charlie` on detached master, copies `frontend/.env.develop`, writes settings; refuses an existing folder, an unknown slot and a busy port; destroy refuses uncommitted/untracked changes, then removes folder, containers and volumes, and refuses an uninitialized slot. **Pre-merge only:** a slot checks out master, whose `.gitignore` doesn't ignore `http-client.private.env.json` and whose `worktree.sh` doesn't know slots yet, so destroy sees the file as untracked and Rider's `(Setup) Compose env` in a slot fails until PR D merges. That's why the alpha test waits for the merge. **User: don't create `../beacon-alpha` until PR D is fully built; Claude's checks use charlie or throwaway worktrees.** The alpha side-by-side test (step 11 manual tests 3–6) is the user's final real-use test.
- **PR C notes:** step 9 committed (15f6477). PR C review fixes: smoke test renamed to `frontend/e2e/title-page.spec.ts` and asserts a visible level-1 heading (not its text); `playwright.md` aligned with the other command docs (Test Conventions, Workflow); Playwright section added to `.aiassistant/rules/testing-conventions.md`; `headless` default dropped; README Development Notes bullet on running e2e. Deferred to #137 (commented there): execute-plan should run `beacon-playwright`.
- **Step 9 notes:** `up playwright` → passes in Chromium only (user: Chrome is the only supported browser, for the touchscreen consoles), exit 0; other containers green; default config unchanged.
- **Step 9 deviations from the plan text:** the service is in compose profile `e2e` (so "on demand": plain `up` and Rider's `(Develop) Compose` don't run it; `up playwright` does), so the "main unchanged" diff is empty rather than showing the new service. `frontend/vite.config.ts` also changed: `server.allowedHosts: ['frontend-dev']` (the first run failed on Vite's host check) and `server.watch.ignored` for `playwright-report/` and `test-results/` (each run reloaded the open app). Docs also touched: `.agents/skills/beacon-command/SKILL.md`, `README.md` tech list.
- **After pulling a merge that untracks `.env`,** run `worktree.sh env` again (happened at the start of PR B).
- **HTTP startup race:** after a cold start, http-test can run before the backend listens (connection refused). User decided not to fix it; just rerun `http-test`.
- **Rider rewrote `.run/(Deploy) Compose.run.xml`** at 10:59 (user didn't touch it), dropping the build-and-push before-launch step; restored from git. Watch for it again in step 5 (same mechanism).
- **Baseline:** vitest 286/286 + vue-tsc 0 errors, xunit 17/17, HTTP 15/15. `.scratch/129/compose-before.yml` saved from master.
- **CodeRabbit (changes requested, 4 minor):** all fixed, one commit each: deploy script refuses outside main before pushing (e749d79), implementation-plan reuses an existing first PR branch (bcb13cc), README regenerates the env after every pull (29a5fc2), alpha test order (this handoff).
- **Waiting on user:** push of the CodeRabbit fixes, replies to the CodeRabbit threads, then the merge. Don't start the after-merge alpha work until the user says so. Leave the untracked `126-mvp-clarification.md` and `questionnaires/` alone.
- **PR D manual test (user request):** Claude runs `worktree.sh init alpha` and the user does real work in `beacon-alpha` while main's stack keeps running.
- **Manual tests:** Claude runs the command-line ones itself; only hand the user what needs Rider or a browser.
- **Plan changes agreed during execution:** step 8 and step 10 docs say `pnpm dev` on the host has no backend once the Vite proxy lands.
- **Decisions since the plan:** the user's uncommitted `README.md` line 47 hosting edit is carried on this branch for step 3. #132 and #129 are In progress.
