---
name: execute-plan
description: Execute a plan written by implementation-plan, one step at a time. Each step runs test-first in a fresh sub-agent while a lookahead sub-agent prepares the next step; the user commits and runs manual tests between steps. Ends with an architecture scan, code review, PR and CodeRabbit triage. Use when the user wants to execute or implement a plan file.
disable-model-invocation: true
---

# Execute Plan

You are the **orchestrator**. You don't write production code yourself. You run sub-agents, check their work against the containers, and pause for the user. Every sub-agent starts with a fresh context window and gets everything it needs in its prompt.

Never commit (see `CLAUDE.md`). Never merge.

## Inputs

The plan path (`.aiassistant/plans/<issue>-*.md`). If the user didn't give one, list the plans and ask.

## 0. Preflight

1. Read the plan and `.agents/DOCS-INDEX.md`. If any step is missing seams, automated tests, or (for UI steps) accessibility requirements, stop. Send the user back to `implementation-plan` instead of guessing.
2. The working tree should be clean. If it isn't, ask the user to commit or stash first.
3. All three containers are running and green: `beacon-vitest`, `beacon-xunit`, `beacon-http-test-dev` (with `beacon-backend-dev` up). Use the commands in `.agents/commands/vitest.md`, `xunit.md` and `http-tests.md`. If a container is down or red before any change, stop and tell the user. Don't start on a red baseline. **One exception:** when the plan exists to fix those exact failures and lists them (for example, #117's failing `rules.http` requests). Confirm the red results match the plan's list exactly; any other failure still stops the run.
4. Move the ticket to **In Progress** (see "Ticket status" below).
5. Create the scratch area `.scratch/plans/<issue>/` (gitignored).

## Ticket status

Tickets move on the GitHub project board as work happens. Find the board, the item and the Status field at runtime instead of hardcoding IDs:

```bash
gh project list --owner kyleboehlen
gh project field-list <project-number> --owner kyleboehlen --format json   # Status field id and option ids
gh project item-list <project-number> --owner kyleboehlen --format json    # item id for the issue
gh project item-edit --project-id <project-id> --id <item-id> --field-id <status-field-id> --single-select-option-id <option-id>
```

The board is **BEACON** (project #2 for `kyleboehlen`). Its Status options are Backlog → Ready → In progress → In Testing → Done.

| When | Move to |
|---|---|
| Preflight passes, before the first step | **In progress**: the plan's issue, and its parent issue if the parent isn't already In progress |
| A PR for the issue is opened | **In Testing** (manual tests and CodeRabbit triage happen here) |
| Work resumes on the next PR of a multi-PR plan | Back to **In progress** |
| The last PR merges | **Done**: the PR body says `Closes #<issue>`, so GitHub closes the issue. Check that the board moved it; if not, move it. |

Before execution, `implementation-plan` has already put the planned issue in **Ready**, and any issues it created in **Backlog**.

- If the issue isn't on the board yet, add it (`gh project item-add <project-number> --owner kyleboehlen --url <issue-url>`) and say so.
- Use the board's real option names. If none of them means "in progress", list the options and ask.
- If `gh` lacks the `project` scope, stop and ask the user to run `! gh auth refresh -s project`. Don't skip the status change silently.
- Also assign the issue to the user (`gh issue edit <n> --add-assignee @me`) when moving it to In Progress.

## 1. First lookahead

Before step 1, run a **lookahead** sub-agent (see below) for step 1. Time may have passed since planning, so this is also the drift check between the plan and the current code.

## 2. PR loop

Plans are split into the smallest possible PRs (the plan's PRs table). Work one PR at a time, in merge order:

1. Create the PR's branch from `master` (ask the user first if they create branches themselves). If the previous PR isn't merged yet, ask the user whether to wait or stack this branch on the previous one.
2. Run the step loop (section 2.1) for that PR's steps only.
3. Run the PR review (section 3) and pull request (section 4) for that PR.
4. Move to the next PR only after the user says this one is merged, or that they chose to stack.

Keep each PR as small as the plan says. If a step is growing beyond one behavior or one refactor move, stop and propose splitting it, and the PR too if needed.

## 2.1 Step loop

For each step N in the current PR:

### 2a. Executor (step N)

Spawn a fresh sub-agent with:

- The plan path, the full text of step N, and the plan's Goal, Decisions, Accessibility requirements and Docs to update sections.
- The lookahead package for step N: `.scratch/plans/<issue>/step-<N>/` (`tests/`, `suggested.diff`, `drift.md`).
- The brief:
  > Implement step N test-first. Read and follow `.agents/skills/tdd/SKILL.md`, including its Beacon sections. The seams listed in step N are pre-agreed, so don't ask about them. The lookahead package is a **proposal**: adopt its tests one at a time (each must fail before you write code for it; a proposed test that passes before any code is suspect, so report it). Use `suggested.diff` as a reference, not a patch to apply blindly. Update every doc step N lists, in this step. Don't touch work belonging to other steps. Never run `git commit`. Don't edit files under `.scratch/`.
  > Report back: files changed; each test added and the container it runs in; container status (from logs); docs updated; anything in the plan that turned out wrong; manual tests for the user (Do → Expect), starting from the plan's list and adding any you discovered.

### 2b. Lookahead (step N+1), in parallel with 2a

Spawn a second fresh sub-agent **at the same time as the executor**, in the background, with:

- The plan path and the full text of step N+1 (skip this if N is the last step).
- The brief:
  > You are one step ahead. **Don't modify the working tree.** Write only under `.scratch/plans/<issue>/step-<N+1>/`:
  > - `tests/`: proposed test files for step N+1, mirroring their repo paths, written at the step's pre-agreed seams per `.agents/skills/tdd/SKILL.md` and the Beacon test strategy files.
  > - `suggested.diff`: a suggested unified diff implementing step N+1 against the current code.
  > - `drift.md`: anything in the current codebase that makes step N+1 wrong, harder or already done: changed interfaces, files that moved, assumptions that no longer hold, conflicts with the docs in `.agents/DOCS-INDEX.md`. Mark each item **blocking** or **note**.

Proposed tests stay in `.scratch/` so the watch-mode containers don't run them early.

### 2c. Re-check the lookahead

When the executor finishes, send the lookahead agent the executor's actual diff (`git diff`). Ask it to update all three outputs for anything step N changed. Use SendMessage so it keeps its context.

### 2d. Verify

Don't trust the reports alone. Read the container logs yourself. All three must be green. Check that every doc step N lists was actually changed. If something is red or missing, send it back to a fresh executor sub-agent with the failure, and repeat until it's fixed.

### 2e. Pause for the user

Present, then **stop and wait**:

- What step N changed (`git diff --stat`) and which tests were added, per container
- Container status
- Docs updated
- **Manual tests**: the Do → Expect list for the user to run now
- The lookahead's `drift.md` for step N+1, blocking items first
- The plan's suggested commit message for step N (no attribution trailers)

Continue only when the user says the step is committed and reports manual test results.

- A failed manual test goes back to a fresh executor sub-agent (it becomes a new red test where a container can catch it), then you pause again.
- Confirm with `git status` that step N's changes are committed before continuing.
- If `drift.md` has a **blocking** item, settle it with the user before step N+1. If the plan must change, show the edit and make it only after the user agrees.

## 3. PR review (every PR)

1. **Architecture scan (end), last PR only:** call the Skill tool with "improve-codebase-architecture" in its end-of-plan stage, scoped to everything the plan changed. Findings become fixes only if the user says so, in a separate small PR where possible. Otherwise they become issues.
2. **Code review:** call the Skill tool with "beacon-code-review" with `master` as the fixed point (or the previous PR's branch, when stacked). That runs all four axes: Standards, Spec, Docs, Accessibility. The Spec axis reviews against this PR's steps, not the whole plan.
3. **Triage review findings with the user:** fix now, new issue, or waived. Fixes run through fresh executor sub-agents (test-first), with a pause for the user's commit after each batch.
4. **Definition of done:** go through the plan's per-PR checklist (and, on the last PR, the whole-plan checklist) item by item. All three containers green.

## 4. Pull request (every PR)

1. Ask the user to push (or ask for permission to push).
2. If the branch has no PR, offer to open one with `gh pr create`: title, link to the issue and plan, summary of steps, and the manual tests run. Use `Part of #<issue>` on every PR except the plan's last one, which says `Closes #<issue>`. No attribution lines. Then update the ticket status (see "Ticket status").
3. Comment `@coderabbitai review` on the PR.
4. Wait for CodeRabbit's review to land (`gh pr view <number> --comments` and `gh api repos/kyleboehlen/beacon/pulls/<number>/comments`). Don't poll in a tight loop.
5. **Triage first. Don't fix anything yet.** Present a table of every CodeRabbit comment: file:line, its point, and your recommendation (**fix**, **won't fix** with a reason, **question**, or **already handled**). The user decides each one.
6. Fixes the user approves run through fresh executor sub-agents (test-first). Pause for the user's commit and push.
7. Ask before replying to or resolving CodeRabbit threads.
8. Stop there. **The user merges.** Then return to the PR loop for the next PR.

## Throughout

- If the user says "wait what" or seems lost, call the Skill tool with "wait-what".
- Keep the user's attention on decisions and manual tests. Facts you can look up yourself (or with a sub-agent), you look up.
