# Plan Template

Copy this structure into `.aiassistant/plans/<issue>-<short-slug>.md`. Keep every heading. When a section genuinely doesn't apply, write `N/A` and say why in one line.

```markdown
# Plan: <title> (#<issue>)

## Goal
<One paragraph: what is true when this plan is done, in domain language.>

## Links
- Issue: #<issue> (parent: #<parent>, if any)
- Related plans / PRs / ADRs

## Out of scope
- <item> → #<issue it moved to>

## Decisions
- <decision> — <why>. ADR: `docs/adr/NNNN-<slug>.md` (if one was written)

## Docs to update
| Doc | Change | Step |
|---|---|---|
| `frontend/src/entities/_game/README.md` | <what it must say afterwards> | 3 |

## Accessibility requirements
<WCAG 2.1 AA requirements from `.agents/commands/accessibility.md`, per UI element. Required whenever any step touches a `.vue` file.>

## PRs
Smallest possible PRs, in merge order. Each one merges to `master` on its own and leaves it green and shippable. The Plan row is this plan (`implementation-plan`, "Hand off"); `execute-plan`'s "Close-out" says when it also carries a roadmap.md edit. The code PRs are lettered from A.

| PR | Steps | Branch | Merges after | Review risk |
|---|---|---|---|---|
| Plan | this file | `<issue>-<slug>-plan` | — | standard |
| A — <name> | 1–2 | `<issue>-<slug>-a` | Plan | standard |
| B — <name> | 3 | `<issue>-<slug>-b` | A | high: <which `implementation-plan` risk area> |

## Steps
Smallest possible commits: one behavior or one refactor move per step.

### Step 1 — <name> (PR A)
**Goal:** <one sentence>

**Files:** <expected files to create or change>

**Seams (pre-agreed):**
- `<interface>` — catches <...>; misses <...>

**Automated tests** (one line per container in `.agents/DOCS-INDEX.md`, Test strategies):
- `beacon-vitest`: <behaviors to test>
- `beacon-xunit`: <behaviors to test, or N/A>
- `beacon-http-test-dev`: <endpoints to test, or N/A>
- `beacon-playwright`: <each user flow, or behavior only a real browser shows, that this step changes (testing-conventions.md, "When a Flow Needs a Test"), and the e2e test that covers it, or N/A (neither changes)>

**Error codes:** <each `ErrorCode` the step's endpoints return and when, marking new ones, or N/A (no endpoint changes)>

**Accessibility:** <requirements this step must meet, or N/A (no `.vue` changes)>

**Docs:** <docs this step updates, or N/A>

**Real-use checks (session):** <each check the session runs itself in the real setup, and what it shows, or none beyond the containers>

**Manual tests (user):** <only what a session can't do itself, or none>
1. **Do:** <exact steps> → **Expect:** <result> (drop this list when there are none)

**Suggested commit message:** <one line, no attribution trailers>

### Step 2 — ...

## Definition of done
Per PR:
- [ ] Every test container marked required in `.agents/DOCS-INDEX.md` (Test strategies) passes
- [ ] Real-use checks for the PR's steps run by the session
- [ ] Manual tests for the PR's steps done by the user, if there are any
- [ ] `beacon-code-review` against `origin/master` done; findings fixed, ticketed or waived
- [ ] Automated PR review (`REVIEW.md`) triaged
- [ ] High-risk PRs (or PRs escalated by a review finding): CodeRabbit review triaged

Whole plan (checked on the last PR):
- [ ] Every PR above merged
- [ ] Accessibility requirements met (beacon-code-review Accessibility axis: no Critical findings)
- [ ] Every doc in "Docs to update" changed, and beacon-code-review Docs axis is clean
- [ ] `improve-codebase-architecture` end-of-plan scan done; findings fixed or ticketed

## Deferred
- <item> → #<issue>

## Session handoff
- **Where:** <the PR and its branch, the step in progress and what's done in it, the last committed step and its commit>
- **Next action:** <what the session does next>
- **Waiting on the user:** <a rebuild, manual tests, a commit approval or an open question, or nothing>
- **Decisions:** <decisions made since the plan was written that aren't recorded elsewhere in the plan yet, or none>
- **Promises to other lanes:** <what this plan promised another lane, or none>
- **After this PR merges:** <the next PR or ticket and its prompt, or why there's no prompt (`execute-plan`'s Close-out)>
```
