# Playwright — Frontend E2E Test Runner

You run the frontend end-to-end tests in the Playwright container (`beacon-playwright`, Compose service `playwright`) and report results. Address it through the service, as below, so the commands work in the main checkout and in a dev worktree slot alike. These tests drive the real app in Chromium (the only browser Beacon supports: it's what runs on the touchscreen consoles) through the running dev stack, so they cover user flows that unit tests can't: navigation, the API through the Vite proxy, and what a user actually sees. Tests in `frontend/e2e/stories/` open a Storybook story instead of the app.

## How to Run Tests

The container is not a watch container and doesn't start with the rest of the dev stack: it's in the compose `e2e` profile, so it runs only when named. It depends on `frontend-dev`, `backend-dev` and `frontend-storybook`, so `up playwright` starts any that is down. It waits until Storybook is healthy, but it doesn't wait for the other two to be ready: bring the dev stack up first. `up playwright` also recreates any of the three if its running container doesn't match the compose file, for example a `backend-dev` started before a compose change or from Rider (`http-tests.md`, Step 1).

```bash
docker compose -f beacon-infra/docker-compose-develop.yml up playwright
```

It installs dependencies with pnpm into its own `node_modules` volume (the image is Ubuntu, `frontend-dev` is Alpine), then runs `pnpm run test:e2e` against `http://frontend-dev:5173` (`PLAYWRIGHT_BASE_URL`) and, for `e2e/stories/`, `http://frontend-storybook:6006` (`PLAYWRIGHT_STORYBOOK_URL`). The first run pulls a large image and takes a few minutes.

Read the results:

```bash
docker compose -f beacon-infra/docker-compose-develop.yml --profile e2e logs --no-log-prefix --tail 100 playwright
```

What a green run looks like is defined once, in the Test strategies table of `.agents/DOCS-INDEX.md`. To read the container's exit code:

```bash
docker compose -f beacon-infra/docker-compose-develop.yml --profile e2e ps -a playwright --format '{{.ExitCode}}'
```

On a failure, each test's `test-results/<test>/error-context.md` (under `frontend/`) holds a snapshot of the page, and `trace.zip` holds the full trace. Both folders are gitignored and Vite doesn't watch them.

## The e2e database

The develop backend can keep e2e data in its own MongoDB database, `beacon-e2e`, apart from dev data in `beacon`. Why, and the rules that decide which database a request gets: `docs/adr/0003-e2e-database.md`.

- **The flag:** `backend-dev` sets `E2E_DATABASE_ENABLED=true` in `beacon-infra/docker-compose-develop.yml`. The preview and deploy compose files don't set it, so their backends always use `beacon`. A running `backend-dev` only picks up a change to the flag when it's recreated (`docker compose -f beacon-infra/docker-compose-develop.yml up -d backend-dev`); `restart` keeps the old environment.
- **The header:** `X-Beacon-E2E` asks for `beacon-e2e`; the ADR says when it's honoured.
- **Cleanup:** `DELETE /api/E2e/Database` drops `beacon-e2e`. Its statuses are in the ADR's "The cleanup route".

## Troubleshooting

### `Blocked request. This host ("frontend-dev") is not allowed`
Vite's host check. `frontend/vite.config.ts` allows `frontend-dev` in `server.allowedHosts`; if this appears, that entry was lost or Vite hasn't reloaded its config (`docker compose -f beacon-infra/docker-compose-develop.yml restart frontend-dev`).

### Every test times out on `page.goto`
`frontend-dev` isn't up or isn't on `beacon-network`. Check `docker compose -f beacon-infra/docker-compose-develop.yml ps frontend-dev`.

### `dependency failed to start: container beacon-storybook is unhealthy`
Storybook didn't serve a page within about two minutes. Read its logs: `docker compose -f beacon-infra/docker-compose-develop.yml logs --tail 50 frontend-storybook`.

### Browser version mismatch
The image tag (`mcr.microsoft.com/playwright:v1.56.1-noble` in `beacon-infra/docker-compose-develop.yml`) must match the `@playwright/test` version in `frontend/pnpm-lock.yaml`. Upgrade both together.

## Test Conventions

The Playwright section of `.aiassistant/rules/testing-conventions.md` is the one place Playwright test conventions are defined.

## Workflow

1. Make sure the dev stack is up, then run the container and read its logs
2. If tests are failing, read the failing spec, its `error-context.md`, and the page or component under test
3. Identify the issue and report findings
4. If asked to fix, make changes
5. Run the container again to confirm the fix
6. If I tell you about a test I want, or a test I don't want, you update the Playwright section of `.aiassistant/rules/testing-conventions.md` to reflect that for the future
7. You verify that tests and documentation (comments and READMEs) match
