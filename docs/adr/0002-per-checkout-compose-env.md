# Each checkout generates its own compose `.env`

`beacon-infra/.env` is gitignored and generated per checkout by `.agents/scripts/worktree.sh env`. Shared build settings (such as `DOTNET_VERSION`) live in the committed `beacon-infra/build.env`, and `env` copies them in. A linked worktree (a dev slot such as `beacon-alpha`) also gets its Compose project name, container prefix and host ports from the slot table in `worktree.sh` (see `docs/worktrees.md`); `env` refuses to run in a linked worktree that isn't named after a slot. `.env` is the only file Docker Compose loads on its own, so this is the only place where a plain `docker compose` command run from Rider, a terminal or an agent always targets the checkout it runs in, and never takes over main's stack. Compose files reference `${DOTNET_VERSION:?…}`, so a checkout without a generated `.env` fails loudly instead of quietly behaving like main. The preview and deploy compose files take their project name from `BEACON_MAIN_PROJECT`, which only main's `.env` sets, so they run only from the main checkout.

## Considered Options

- **Committed `.env` plus a gitignored `.env.slot` loaded through `COMPOSE_ENV_FILES`**: rejected. Compose only reads `COMPOSE_ENV_FILES` from the shell environment, not from `.env`, so any command run without it (Rider run configs, README commands, agent docs) silently acted on main's project, because every checkout's compose folder is named `beacon-infra`.
- **Committed `.env` with slot lines appended and `git update-index --skip-worktree`**: rejected. Every upstream change to `.env` (such as a .NET bump) conflicts in each slot, and the hidden local edit is easy to lose.

## Consequences

- A fresh clone, or a checkout that pulls the commit that untracked `.env`, must run `worktree.sh env` once. Rider's compose run configs do this as a before-launch step.
- `docker-build-and-push.sh` reads `DOTNET_VERSION` from `build.env`, not `.env`.
