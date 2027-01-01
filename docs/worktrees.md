# Dev worktrees (slots)

A **slot** is a second checkout of this repo with its own dev Docker stack, so you can work on two branches at once
without one stack taking over the other's containers, ports or database. Slots are git linked worktrees, created next
to the main checkout as `../beacon-<slot>`.

The **main checkout** is the one you cloned. It keeps today's container names and ports, so nothing changes for it.

All of this is driven by `.agents/scripts/worktree.sh`. Why the settings live in a generated, gitignored `.env`:
[ADR 0002](adr/0002-per-checkout-compose-env.md).

## The slot table

`worktree.sh` is the source of truth; this copy must match it. A slot's index is its position in the script's slot
list, and its host ports are main's plus 100 times its index.

| Checkout | Folder | Compose project | Container prefix | Frontend | Backend | Storybook | Mongo | Mailpit UI | Mailpit SMTP |
|---|---|---|---|---|---|---|---|---|---|
| main | (your clone) | `beacon-infra` | `beacon` | 5173 | 5002 | 6006 | 27017 | 8025 | 1025 |
| alpha | `../beacon-alpha` | `beacon-alpha` | `beacon-alpha` | 5273 | 5102 | 6106 | 27117 | 8125 | 1125 |
| bravo | `../beacon-bravo` | `beacon-bravo` | `beacon-bravo` | 5373 | 5202 | 6206 | 27217 | 8225 | 1225 |
| charlie | `../beacon-charlie` | `beacon-charlie` | `beacon-charlie` | 5473 | 5302 | 6306 | 27317 | 8325 | 1325 |
| delta | `../beacon-delta` | `beacon-delta` | `beacon-delta` | 5573 | 5402 | 6406 | 27417 | 8425 | 1425 |
| echo | `../beacon-echo` | `beacon-echo` | `beacon-echo` | 5673 | 5502 | 6506 | 27517 | 8525 | 1525 |

Each slot also gets its own Compose network and volumes (Compose names them after the project), so its MongoDB data is
separate from main's.

## `worktree.sh env`

Run in any checkout. It works out which checkout it's in from git (the main checkout, or a linked worktree whose folder
is `beacon-<slot>`) and writes two gitignored files:

- `beacon-infra/.env`: the build settings from `beacon-infra/build.env`. In a slot it also sets `COMPOSE_PROJECT_NAME`,
  `BEACON_PREFIX` and the six host ports from the table, which `docker-compose-develop.yml` reads. In main it sets the
  build settings plus `BEACON_MAIN_PROJECT=beacon-infra`, so the compose defaults apply.
- `backend/Http/http-client.private.env.json`: overrides the `dev` HTTP environment's `baseUrl` with this checkout's
  backend port, so running `.http` files in Rider with the `dev` environment hits this checkout's backend.

It refuses in a linked worktree that isn't named after a slot. Rider's compose run configurations run it before every
start (`(Setup) Compose env`). Without Rider, run it by hand before starting the stack (see "Starting the stack
without Rider").

## `worktree.sh init <slot>`

Fetches `origin` and creates `../beacon-<slot>` from the latest `origin/master`, in a detached state, then:

- copies main's dev env files that git doesn't track (`frontend/.env.develop` today), so the slot's stack starts the
  same way main's does
- writes the slot's settings, as `env` does

It refuses if the folder already exists, the slot isn't in the table, or any of the slot's host ports is already in
use.

Then run `git fetch origin`, create a branch in the slot from `origin/master` and push it the first time, with the
commands in "Git" in `CLAUDE.md`. Without their `--no-track` the branch's upstream is `origin/master`, so Rider's
push goes to master (a plain `git push` refuses). A branch can only be checked out in one worktree at a time, so work
on each branch in exactly one checkout. A slot never switches to `master`: it belongs to the main checkout, and slots
branch from `origin/master`. The `execute-plan` and `implementation-plan` skills create their branches that way.

## Working in a slot

- **Rider:** open `../beacon-<slot>/beacon.sln` as its own project. The shared run configurations in `.run/` work as in
  main: `(Develop) Compose` runs `(Setup) Compose env` first, then starts the slot's stack under its own project name,
  so main's containers are untouched. The Commit window shows only that worktree's changes.
- **Starting the stack without Rider:** from the slot's root, run `.agents/scripts/worktree.sh env`, then
  `docker compose -f beacon-infra/docker-compose-develop.yml up -d`. Run `env` first: without the slot's
  `beacon-infra/.env`, every compose command fails with "run .agents/scripts/worktree.sh env" (ADR 0002). The
  `execute-plan` skill does this itself when the stack is down.
- **Browser:** use the slot's ports from the table, for example http://localhost:5273 for alpha's frontend. Hot reload
  works on the remapped port. In a Claude Code session, `/ports` lists this checkout's URLs
  (`.agents/skills/ports/README.md`).
- **Containers:** names carry the slot's prefix (`beacon-alpha-vitest`, ...). From inside the slot, compose commands
  find the right project on their own, for example
  `docker compose -f beacon-infra/docker-compose-develop.yml logs --tail 50 frontend-test`.
- **MongoDB:** the slot has its own database. To browse it in Rider, add a MongoDB data source at
  `localhost:<slot Mongo port>` (27117 for alpha) with the same credentials as main's.

## `worktree.sh destroy <slot>`

Stops the slot's stack and deletes its containers and volumes (including its MongoDB data), then removes the worktree
folder. It refuses if the slot has uncommitted changes or untracked files, since those would be lost with the folder.
Branches you created in the slot stay in the repo.

## `worktree.sh status`

Lists main and each initialized slot with its branch (or `detached`), whether its stack is running, and its frontend,
backend, Storybook and Mailpit URLs.

## `worktree.sh ports`

Prints the dev URLs of the checkout the script belongs to, one `<resource>: <link>` line each: Frontend, Backend,
Storybook, Mailpit, then Mongo as a `mongodb://` link. The ports are the ones in the slot table, and it prints them
whether or not the stack is running. In a linked worktree that isn't a slot it refuses, as `env` does, and exits 1.

## `worktree.sh where`

Prints one line, `<kind> <main checkout path>`, for the checkout the script belongs to. The kind is `main`, the slot's
name (such as `alpha`), or `other` for a linked worktree that isn't a slot. Called with no other arguments, it exits 0
in every checkout, so scripts and hooks can call it anywhere and decide from the kind; unlike `env`, it doesn't refuse
in a non-slot worktree. It answers for the checkout its own copy lives in, not the current folder, so call that
checkout's `worktree.sh`.

## Limits

- Preview and deploy run only from the main checkout. Their compose files take their project name from
  `BEACON_MAIN_PROJECT`, which only main's `.env` sets, so `(Preview) Compose` and `(Deploy) Compose` fail in a slot
  with "runs only from the main checkout" instead of colliding with main's `beacon-*` containers.
- `init` checks that the slot's ports are free (with `nc`) only when it creates the slot. A port taken later shows up
  as a failed container start.
- `destroy` needs Docker running, and also removes the Playwright container (compose profile `e2e`).
- `status` counts a stack as running when any container in its Compose project is up, and shows `unknown` when Docker
  can't be reached.
- Always remove a slot with `destroy`. Deleting the folder by hand leaves its Docker volumes behind (named
  `beacon-<slot>_...`), and a slot created later with the same name would reuse that old MongoDB data. Clean them up
  with `docker volume ls` and `docker volume rm`, and run `git worktree prune` for the stale worktree entry.

## The dev API goes through the Vite proxy

In every checkout the dev frontend calls the API at `/api` on its own origin, and Vite proxies it to `backend-dev`
inside the compose network. That's what lets a slot's frontend on port 5273 reach its own backend with no CORS setup.
The trade-off: `backend-dev` only resolves inside the compose network, so `pnpm dev` run on the host has no backend.
Run the frontend through compose.
