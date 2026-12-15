# Dev worktrees (slots)

A **slot** is a second checkout of this repo with its own dev Docker stack, so you can work on two branches at once
without one stack taking over the other's containers, ports or database. Slots are git linked worktrees, created next
to the main checkout as `../beacon-<slot>`.

The **main checkout** is the one you cloned. It keeps today's container names and ports, so nothing changes for it.

All of this is driven by `.agents/scripts/worktree.sh`. Why the settings live in a generated, gitignored `.env`:
[ADR 0002](adr/0002-per-checkout-compose-env.md).

## The slot table

The table lives only in `worktree.sh`. Each slot's host ports are main's plus 100 times its index.

| Checkout | Folder | Compose project | Container prefix | Frontend | Backend | Storybook | Mongo | Mailpit UI | Mailpit SMTP |
|---|---|---|---|---|---|---|---|---|---|
| main | (your clone) | `beacon-infra` | `beacon` | 5173 | 5002 | 6006 | 27017 | 8025 | 1025 |
| alpha | `../beacon-alpha` | `beacon-alpha` | `beacon-alpha` | 5273 | 5102 | 6106 | 27117 | 8125 | 1125 |
| bravo | `../beacon-bravo` | `beacon-bravo` | `beacon-bravo` | 5373 | 5202 | 6206 | 27217 | 8225 | 1225 |
| charlie | `../beacon-charlie` | `beacon-charlie` | `beacon-charlie` | 5473 | 5302 | 6306 | 27317 | 8325 | 1325 |

Each slot also gets its own Compose network and volumes (Compose names them after the project), so its MongoDB data is
separate from main's.

## `worktree.sh env`

Run in any checkout. It works out which checkout it's in from git (the main checkout, or a linked worktree whose folder
is `beacon-<slot>`) and writes two gitignored files:

- `beacon-infra/.env`: the build settings from `beacon-infra/build.env`. In a slot it also sets `COMPOSE_PROJECT_NAME`,
  `BEACON_PREFIX` and the six host ports from the table, which `docker-compose-develop.yml` reads. In main it sets only
  the build settings, so the compose defaults apply.
- `backend/Http/http-client.private.env.json`: overrides the `dev` HTTP environment's `baseUrl` with this checkout's
  backend port, so running `.http` files in Rider with the `dev` environment hits this checkout's backend.

It refuses in a linked worktree that isn't named after a slot. Rider's compose run configurations run it before every
start (`(Setup) Compose env`), so you rarely need to run it by hand.

## The dev API goes through the Vite proxy

In every checkout the dev frontend calls the API at `/api` on its own origin, and Vite proxies it to `backend-dev`
inside the compose network. That's what lets a slot's frontend on port 5273 reach its own backend with no CORS setup.
The trade-off: `backend-dev` only resolves inside the compose network, so `pnpm dev` run on the host has no backend.
Run the frontend through compose.
