# BEACON

You should always reference any README.md files and follow them.
If README.md files are out of date, or can be improved, you should suggest that along with changes.
When working in the frontend you may use the fsd agent to verify architecture.
When working with shared frontend components you may use the storybook, vitest, and accessibility agents to verify the components are being created properly.

## Docs are part of the change
Every doc that governs this repo is listed in `.agents/DOCS-INDEX.md`.
Any time a change makes an architectural decision (ownership, layering, persistence, orchestration, cross-feature dependencies), the README that governs that code is updated in the same change. Code and its architecture doc must never disagree.
Accessibility (WCAG 2.1 AA, `.agents/commands/accessibility.md`) is mandatory for every `.vue` change.

## Planning and executing work
Skills live in `.agents/skills/` (`.claude/skills` is a symlink to it). Third-party skill credits are in `.agents/skills/CREDITS.md`. The folder also holds Beacon's mods (`ports`), each with a README instead of a `SKILL.md`.
- Plan an issue with the `implementation-plan` skill. Plans are written to `.aiassistant/plans/<issue>-<slug>.md` and committed.
- Execute a plan with the `execute-plan` skill: one test-first step at a time, pausing for the user's approval of each commit, and for their manual tests when a step has any (`WORKFLOW.md` gives the whole order).
- A plan is done only when every test container marked required in `.agents/DOCS-INDEX.md` (Test strategies) passes, `beacon-code-review` is clean, the automated PR review (`REVIEW.md`) has been triaged, and, on high-risk PRs only, CodeRabbit's review has been triaged. CodeRabbit reviews are scarce and never run automatically (`.coderabbit.yaml`); `implementation-plan` decides which PRs are high risk.

## Frontend package management
This project uses **pnpm** as its package manager. Never use `npm` or `yarn`. Always use `pnpm` for installing dependencies, running scripts, etc:
```bash
pnpm install
pnpm add <package>
pnpm run <script>
```

## Frontend testing
Frontend tests and the `vue-tsc` type-check both run inside the `beacon-vitest` Docker container (watch mode). Type errors fail the deploy build, so treat them like failing tests. **Never run `npx vitest` directly.** Use the `/vitest` skill or read container logs manually:
```bash
docker compose -f beacon-infra/docker-compose-develop.yml logs --no-log-prefix --tail 100 frontend-test
```
Wait a few seconds after file changes for tests to re-run, then read logs again.

## Dev containers
Address dev containers by their Compose service, never by container name: `docker compose -f beacon-infra/docker-compose-develop.yml <logs|ps|restart|exec|up> <service>`, run from the repo root. Compose then picks this checkout's stack, so the same command works in the main checkout (containers named `beacon-*`) and in a dev worktree slot (`beacon-<slot>-*`, see `docs/worktrees.md`). The test containers are `beacon-vitest` (service `frontend-test`), `beacon-xunit` (`backend-test`), `beacon-http-test-dev` (`http-test`) and `beacon-playwright` (`playwright`); the app containers they test are `beacon-backend-dev` (`backend-dev`), `beacon-frontend-dev` (`frontend-dev`) and `beacon-storybook` (`frontend-storybook`). Those names are used as role labels in the docs.

## Frontend type re-exports
When adding or modifying generated TypeScript types (from `shared/models/generated/`), always re-export them from the owning entity's `models/types.ts` file.
Consumers should import from the entity barrel (`@/entities/<entity>`) rather than directly from `shared/models/generated/`.
This includes the store within the entity the type belongs to.
The types every API response shares (`BeaconResponse`, `BeaconError`, `ErrorCode`) are the exception: import them from `@/shared/models`.

## Frontend architecture
@frontend/src/entities/README.md
@frontend/src/entities/_game/README.md

## Backend architecture
@backend/ProjectStructure.md
@backend/Http/README.md

## Project specs
@.aiassistant/rules/*.md
