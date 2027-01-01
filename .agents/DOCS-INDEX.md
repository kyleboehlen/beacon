# Beacon Docs Index

Every file that documents how this repo must be built. Skills that plan, grill, implement or review work read this index instead of keeping their own lists.

Always re-scan for files this list has missed before relying on it:

```bash
git ls-files '*README.md' 'docs/adr/*.md' '.aiassistant/rules/*.md' '.agents/commands/*.md'
```

If the scan finds a doc that is not listed here, add it to this index in the same change.

## Rules (must be followed)

| File | Governs |
|---|---|
| `AGENTS.md` | Project-wide agent rules: pnpm, test containers, dev containers addressed by Compose service, type re-exports, README upkeep |
| `CLAUDE.md` | Claude-specific rules (no commits or pushes without the codeword, enforced by a hook; showing files and plans) |
| `.agents/MODELS.md` | The model and effort each role runs on, main thread and sub-agents: the one place to tune them |
| `WORKFLOW.md` | The sessions (Prime, the lanes and their check-in), the order a ticket goes through (worktree, scoping, plan, execute, review, PR, merge) and the rules across every stage; points to the docs that define each stage |
| `REVIEW.md` | The automated pull request reviewer's guide: which docs it loads before reviewing, its four axes and severity. Currently run by Kilo Code Reviews, which reads it from the PR's base branch, so changes take effect after they merge |
| `PRODUCT.md` | What Beacon is, who plays with it and where, and what it promises them |
| `.aiassistant/rules/testing-conventions.md` | What to test and how, per stack |
| `.aiassistant/rules/in-person-play-notes.md` | Product constraints: physical dice, cards and chits stay physical; one active session; supported screens, zoom and text size |

## Architecture (must stay accurate)

| File | Governs |
|---|---|
| `frontend/src/entities/README.md` | Entity API/store layering, barrel rule, transaction-driven store state |
| `frontend/src/entities/_game/README.md` | `_game` orchestrator rules: the only store allowed to coordinate other stores |
| `frontend/src/shared/lib/utils/README.md` | Shared utilities |
| `backend/ProjectStructure.md` | Backend folder layout, cross-feature import rules, Game as orchestrator |
| `backend/Http/README.md` | HTTP test layout and environments |
| `backend/Features/Rules/README.md` | Rules templates and which rules config fields the client and server own |
| `docs/adr/*.md` | Recorded architecture decisions (created lazily by `domain-modeling`) |
| `GLOSSARY.md` | Domain language (created lazily by `domain-modeling`) |
| `DESIGN.md` | How the UI looks: the star rule, colors, glow, type, shapes, contrast minimums and known accessibility failures |
| `README.md` | Project overview and setup |
| `docs/worktrees.md` | Dev worktree slots: the slot table, `.agents/scripts/worktree.sh`, per-checkout compose and HTTP settings, and `/ports`, which draws the script's URLs |
| `.agents/skills/ports/README.md` | The `/ports` mod: what its pane draws and how to check it |

When a change makes an architectural decision, the matching file above is updated **in the same change**. Code that no longer matches its architecture doc is a review failure, whichever of the two is wrong.

## Planning (order and decisions)

| File | Governs |
|---|---|
| `.aiassistant/plans/roadmap.md` | MVP destination, phase order, open decisions, post-MVP order. Status lives on GitHub (`MVP` milestone, `Phase` field), never here |
| `.aiassistant/plans/questionnaires/*.md` | Answered questionnaires (`to-questionnaire`): product and rulebook decisions that tickets and plans cite |

## Checklists (must pass)

| File | Applies to |
|---|---|
| `.agents/commands/accessibility.md` | Every `.vue` change. WCAG 2.1 AA is mandatory, not best effort |
| `.agents/commands/fsd.md` | Frontend layer placement (Feature-Sliced Design) |
| `.agents/commands/backend-architecture.md` | Backend structure |
| `.agents/commands/storybook.md` | Shared UI components need stories |
| `.agents/commands/docs.md` | Code comments and markdown docs stay accurate |

## Test strategies (how tests run here)

This table is the one list of test containers a plan must pass. Every other governing doc points here instead of listing which containers must pass.

| File | Container | Required for done | How to read green |
|---|---|---|---|
| `.agents/commands/vitest.md` | `beacon-vitest` (frontend unit and `vue-tsc`, watch mode) | yes | `Tests  N passed (N)` and the latest `Found 0 errors` |
| `.agents/commands/xunit.md` | `beacon-xunit` (backend unit, watch mode) | yes | the latest test summary line is `Passed!` with `Failed: 0` |
| `.agents/commands/http-tests.md` | `beacon-http-test-dev` (backend HTTP integration, runs once) | yes | `RUN SUCCESSFUL`, `0 have failed tests` |
| `.agents/commands/playwright.md` | `beacon-playwright` (frontend e2e user flows, and component behavior only a real browser shows; runs once) | yes | `N passed` and the container exits 0 |

Never run `npx vitest` or `dotnet test` directly. Read container logs as the command files describe.
