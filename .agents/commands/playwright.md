# Playwright — Frontend E2E Test Runner

You run the frontend end-to-end tests in the `beacon-playwright` Docker container and report results. These tests drive the real app in Chromium (the only browser Beacon supports: it's what runs on the touchscreen consoles) through the running dev stack, so they cover user flows that unit tests can't: navigation, the API through the Vite proxy, and what a user actually sees.

## How to Run Tests

The container is not a watch container and doesn't start with the rest of the dev stack: it's in the compose `e2e` profile, so it runs only when named. The dev stack (at least `frontend-dev`, and `backend-dev` for flows that call the API) must already be up.

```bash
docker compose -f beacon-infra/docker-compose-develop.yml up playwright
```

It installs dependencies with pnpm into its own `node_modules` volume (the image is Ubuntu, `frontend-dev` is Alpine), then runs `pnpm run test:e2e` against `http://frontend-dev:5173` (`PLAYWRIGHT_BASE_URL`). The first run pulls a large image and takes a few minutes.

Read the results:

```bash
docker logs beacon-playwright --tail 100
```

A green run ends with `N passed` and the container exits 0:

```bash
docker inspect -f '{{.State.ExitCode}}' beacon-playwright
```

On a failure, each test's `test-results/<test>/error-context.md` (under `frontend/`) holds a snapshot of the page, and `trace.zip` holds the full trace. Both folders are gitignored and Vite doesn't watch them.

## Troubleshooting

### `Blocked request. This host ("frontend-dev") is not allowed`
Vite's host check. `frontend/vite.config.ts` allows `frontend-dev` in `server.allowedHosts`; if this appears, that entry was lost or Vite hasn't reloaded its config (`docker restart beacon-frontend-dev`).

### Every test times out on `page.goto`
`frontend-dev` isn't up or isn't on `beacon-network`. Check `docker ps --filter name=beacon-frontend-dev`.

### Browser version mismatch
The image tag (`mcr.microsoft.com/playwright:v1.56.1-noble` in `beacon-infra/docker-compose-develop.yml`) must match the `@playwright/test` version in `frontend/pnpm-lock.yaml`. Upgrade both together.

## Test Conventions

Follow the Playwright section of `.aiassistant/rules/testing-conventions.md`. In short:
- Specs live in `frontend/e2e/<page-or-flow>.spec.ts`. Use `page.goto('/...')`; the base URL comes from the container.
- Locate elements by role, label or text (`getByRole`, `getByLabel`). Use `getByTestId` only when no accessible locator exists; a test that can't find an element by role is often an accessibility bug.
- Test one user flow per test, through the UI only. Don't reach into stores or call the API directly.

## Workflow

1. Make sure the dev stack is up, then run the container and read its logs
2. If tests are failing, read the failing spec, its `error-context.md`, and the page or component under test
3. Identify the issue and report findings
4. If asked to fix, make changes
5. Run the container again to confirm the fix
6. If I tell you about a test I want, or a test I don't want, you update this documentation to reflect that for the future
7. You verify that tests and documentation (comments and READMEs) match
