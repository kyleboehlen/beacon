---
name: execute-plan
description: Execute a plan written by implementation-plan, one step at a time. You implement each step test-first in the main thread while a lookahead sub-agent prepares the next step, then a fresh verifier sub-agent reviews the step while another checks the test containers; the session runs each step's real-use checks, and the user runs any manual tests and approves each step's commit. Ends with an architecture scan, code review, PR and review triage (CodeRabbit on high-risk PRs only). Use when the user wants to execute or implement a plan file.
disable-model-invocation: true
---

# Execute Plan

**You implement every step yourself, in the main thread**, so the user sees and approves each change in the IDE, can redirect you mid-step, and nothing the user decided gets lost in a handoff. Sub-agents do only the work that benefits from a fresh, unbiased context:

- **Lookahead** (one step ahead): proposed tests, a suggested diff, and drift notes for the next step.
- **Test containers** (after each step): runs every required test container and reports each result.
- **Verifier** (after each step): independent review of the step.

Every sub-agent starts with a fresh context window and gets everything it needs in its prompt, including: never modify repo files outside `.scratch/`, and never run git commands that change state. The lookahead writes its proposals under `.scratch/plans/<issue>/` by whatever means is quickest (shell, scripts or Write). Those are scratch proposals the user doesn't review there, so they shouldn't produce IDE diffs. The verifier and the test-container sub-agent write nothing.

**You** make every real change to repo files with the Edit/Write tools (never python, sed, shell redirection or scripts), so the user sees each change exactly once, as an IDE diff. Commit or push only with the user's codeword, "make it so" (see "Git" in `CLAUDE.md`). Never merge.

**Session handoff.** A session covers one PR (Close-out, section 5), and auto-compaction keeps it going, but a session can die or be handed off, so it keeps live notes in `.aiassistant/handoff/<issue>.md` **in the main checkout**, whichever checkout the session is in: `.agents/scripts/worktree.sh where` prints the main checkout's path as its second word. The files are gitignored, so writing one never dirties a tree or makes a stamp stale, and they outlive a removed worktree. After anything that changes where the work stands (a step committed, a test turned red or green, the user approving, deciding or rejecting something, a rebuild or manual test requested), read the file and overwrite it, filling in every label:

```markdown
# Handoff: <title> (#<issue>)
Check every fact here before relying on it: it was true when written and may not be now.
- **Where:** <the PR and its branch, the step in progress and what's done in it, the last commit>
- **Next action:** <what the session does next>
- **Waiting on the user:** <a rebuild, manual tests, a commit approval or an open question, or nothing>
- **Notes:** <anything else a resumed session needs that isn't in the plan or on GitHub, or none>
```

**What goes where.** Anything durable (a decision, a promise, something a later PR or lane needs to know) goes into the plan and is committed with the work. The handoff file is for what changes at moments the commit and PR flow can't carry: where the work stands, approvals, the push, review triage, the merge. A durable item that turns up when no commit can carry it (after the PR's last review, or after the merge) goes in **Notes**, and stays there until it's in the plan: the next session to read the file adds it, to go in with its next commit. On the plan's last PR no later session of this ticket will, so before the merge, commit it then, with a fresh review and stamp. A note another ticket needs goes in that ticket's file (create it from the template above if there isn't one). Another session may have written in yours, so when you overwrite it, keep the **Notes** that aren't in the plan yet. Older plans end with a `## Session handoff` section: read it as notes, including any instruction to stop, and don't update it.

**Resuming** (a new session, or after a session died): read the ticket's handoff file, if there is one. **Every fact in a handoff may be out of date, so check each one before relying on it**, whether it's in the file or an older plan's section: the branch, commits and uncommitted changes with git (`git status`, `git fetch origin && git log origin/master..HEAD`), PRs and reviews with `gh` (`gh pr list --state all`), containers by reading them, and anything else where it lives. Ask the user about what nothing can confirm, such as a manual test result. Where they disagree, git and GitHub win; with no file, they and the plan's PRs table are all you need. Fix the file and tell the user where you're resuming. Get onto the PR's branch before Preflight: switch to it if it exists, and create it as PR loop step 1 says if it doesn't, so the containers and the lookahead see the latest code. Add a durable item waiting in **Notes** to the plan only after Preflight, so it doesn't make a new PR look under way. Then continue from the next action. A plan that isn't in the working tree yet is read with `git show origin/master:<plan path>`.

## Inputs

The plan path (`.aiassistant/plans/<issue>-*.md`). If the user didn't give one, list the plans and ask.

## 0. Preflight

**Resuming a PR that's under way** (its branch has commits or uncommitted changes, or it's open): expect the unfinished step's changes and failing tests, and plan additions from the handoff's **Notes**. Steps 2 and 3 don't stop for those, and still stop for anything they don't explain. Skip step 4: the ticket stays where it is.

1. Read the plan and `.agents/DOCS-INDEX.md`. If any step is missing seams, automated tests, or (for UI steps) accessibility requirements, stop. Send the user back to `implementation-plan` instead of guessing. The plan must already be on `master`, its plan PR merged: if `git fetch origin && git cat-file -e origin/master:<plan path>` fails, stop and finish `implementation-plan`'s hand-off first.
2. The working tree should be clean. If it isn't, ask the user to commit or stash first.
3. Every test container marked required in `.agents/DOCS-INDEX.md` (Test strategies) is green, with `beacon-backend-dev` up. In a dev worktree slot the user doesn't start the stack from Rider, so if this checkout's stack is down, start it yourself from the checkout root: `.agents/scripts/worktree.sh env`, then `docker compose -f beacon-infra/docker-compose-develop.yml up -d` (see "Starting the stack without Rider" in `docs/worktrees.md`). Wait for the test containers' first run to finish before reading them. `beacon-http-test-dev` often runs before `beacon-backend-dev` is ready and fails every request with "Connection refused": wait for "Now listening on" in the `backend-dev` log, then rerun it with `docker compose -f beacon-infra/docker-compose-develop.yml restart http-test` (`http-tests.md` Steps 1 and 2). Don't rerun it with `up http-test`: that can recreate `backend-dev` and fail the same way. `beacon-playwright` isn't part of `up -d` (it's in the `e2e` profile and runs once): run it after `backend-dev` is ready (`playwright.md`). Read each container with the command doc the table names. If a container still won't start, or is red before any change, stop and tell the user. Don't start on a red baseline. **One exception:** when the plan exists to fix those exact failures and lists them (for example, #117's failing `rules.http` requests). Confirm the red results match the plan's list exactly; any other failure still stops the run.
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
| A code PR for the issue is opened (the plan PR leaves the issue in **Ready**) | **In Testing** (manual tests, if any, and review triage happen here) |
| Work resumes on the next PR of a multi-PR plan | Back to **In progress** |
| The last PR merges | **Done**: the PR body says `Closes #<issue>`, so GitHub closes the issue. Check that the board moved it; if not, move it. |

Which PR ships a change to `.aiassistant/plans/roadmap.md` is in Close-out (section 5).

A parent epic (for example #74) only moves to **In progress** while any child is open. A child's PR never moves its parent to In Testing or Done, and its PR body never says `Closes #<parent>`. GitHub doesn't close a parent when its sub-issues close: when the last child reaches Done, close the parent (`gh issue close <parent-number>`) and check the board moved it to Done; if not, move it.

Before execution, `implementation-plan` has already put the planned issue in **Ready**, and any issues it created in **Backlog**.

- If the issue isn't on the board yet, add it (`gh project item-add <project-number> --owner kyleboehlen --url <issue-url>`) and say so.
- Use the board's real option names. If none of them means "in progress", list the options and ask.
- If `gh` lacks the `project` scope, stop and ask the user to run `! gh auth refresh -s project`. Don't skip the status change silently.
- Also assign the issue to the user (`gh issue edit <n> --add-assignee @me`) when moving it to In Progress.

## 1. First lookahead

Before the session's first step, run a **lookahead** sub-agent (see below) for it. Time may have passed since planning, so this is also the drift check between the plan and the current code.

## 2. PR loop

Plans are split into the smallest possible PRs (the plan's PRs table). The plan PR has already merged (preflight checks it), so start from the first PR in the table that hasn't merged. Work one PR at a time, in merge order:

1. Wait until the previous PR is merged; Beacon doesn't stack PRs. Then run `git fetch origin` and create the PR's branch yourself from `origin/master` as "Git" in `CLAUDE.md` says, using the branch name in the plan's PRs table. Never switch a slot to `master` (`docs/worktrees.md`).
2. Run the step loop (section 2.1) for that PR's steps only.
3. Run the PR review (section 3) and pull request (section 4) for that PR.
4. When the user says this one is merged, follow Close-out (section 5). The next PR starts in a fresh session.

Keep each PR as small as the plan says. If a step is growing beyond one behavior or one refactor move, stop and propose splitting it, and the PR too if needed.

## 2.1 Step loop

For each step N in the current PR:

### 2a. Implement step N (you, main thread)

Implement step N test-first, following `.agents/skills/tdd/SKILL.md` including its Beacon sections. The seams listed in step N are pre-agreed.

- The lookahead package for step N (`.scratch/plans/<issue>/step-<N>/`: `tests/`, `suggested.diff`, `drift.md`) is a **proposal**. Adopt its tests one at a time: each must fail before you write code for it, and a proposed test that passes before any code is suspect. Treat `suggested.diff` as a reference. Check every shortcut it takes against the plan's Decisions; for example, don't bypass an existing function just to make something static.
- Make small, focused Edit calls so each IDE diff is easy to review. If the user rejects an edit, stop and ask why before trying anything else.
- Update every doc step N lists, in this step. Don't touch work belonging to other steps or edit files under `.scratch/`.
- Read the container logs after each change, as the strategy files describe.
- Once step N is implemented, run every one of its **Real-use checks (session)** yourself, in the real setup, and note what each showed. A failing check is fixed like a failing test. Never hand one to the user.

### 2b. Lookahead (step N+1), in parallel with 2a

Spawn a fresh sub-agent **when you start step N**, in the background, with the model and effort of row 2
(Lookahead) in `.agents/MODELS.md`. It gets:

- The plan path and the full text of step N+1 (skip this if N is the PR's last step).
- The brief:
  > You are one step ahead. **Don't modify the working tree.** The main thread is editing it while you work, so any change you make there, an undo included, can destroy its work.
  > - Write only under `.scratch/plans/<issue>/step-<N+1>/`, and name every path you write, move or delete in full (absolute), never relative to a `cd`.
  > - To try out a diff, copy the current files into that folder first (`cp`, so the main thread's uncommitted edits come along) and edit the copies, or check it with `git apply --check`. Never move, rename, `sed` or apply a patch to a file in the repo.
  > - If you change a repo file by mistake, don't restore or delete anything: stop and say which files, so the main thread can sort it out.
  >
  > Write there:
  > - `tests/`: proposed test files for step N+1, mirroring their repo paths, written at the step's pre-agreed seams per `.agents/skills/tdd/SKILL.md` and the Beacon test strategy files.
  > - `suggested.diff`: a suggested unified diff implementing step N+1 against the current code.
  > - `drift.md`: anything in the current codebase that makes step N+1 wrong, harder or already done: changed interfaces, files that moved, assumptions that no longer hold, conflicts with the docs in `.agents/DOCS-INDEX.md`. Mark each item **blocking** or **note**.

Proposed tests stay in `.scratch/` so the watch-mode containers don't run them early.

### 2c. Re-check the lookahead

When step N is implemented, send the lookahead agent your actual diff (`git diff`). Ask it to update all three outputs for anything step N changed. Use SendMessage so it keeps its context.

### 2d. Verifier and test containers (step N)

Spawn two fresh sub-agents together, each with the model and effort of its row in `.agents/MODELS.md`: a
**verifier** (row 4, Step verifier) and a **test-container sub-agent** (row 3, Test containers). Whenever the verifier
runs again, so does the other.

The verifier gets **only** the plan path, the full text of step N, the plan's Decisions and Docs to update sections, the step's diff (`git diff` plus untracked files), and `.agents/DOCS-INDEX.md`. It gets none of the conversation, so our reasoning doesn't bias it. Its brief:

> You are the independent verifier for step N. Don't modify any files, and don't run the test containers: another
> sub-agent does.
> 1. **Review:** follow `.agents/skills/beacon-code-review/SKILL.md` with the step's diff as the change and step N's text as the spec: Standards, Spec, Docs, and Accessibility (only when `.vue` files changed). Run the axes yourself rather than spawning more sub-agents.
> 2. **Tests:** check each new or changed test against the anti-patterns in `.agents/skills/tdd/SKILL.md`: tautological expected values, tests tied to implementation details, mocks that drift from reality, and tests at seams step N doesn't list.
> 3. **Verdict:** either **ready for commit**, or a numbered list of findings to fix first. Each finding gets a file:line, the rule or spec line it breaks, and whether it's **blocking**. Flag separately anything suggesting the **plan itself** is wrong. Under 400 words.

The test-container sub-agent gets the full text of step N and `.agents/DOCS-INDEX.md`. Its brief:

> You check the test containers for step N. Don't modify any files.
> - Check every test container marked required in `.agents/DOCS-INDEX.md` (Test strategies), with the command doc the
>   table names. Run and read all the tests, and no more: skip the doc's scope question, coverage and new tests.
> - `beacon-playwright` runs once, so run it again, whatever files changed, rather than reading an earlier run.
> - Report each container's result, with any failing tests. Expected failures are only those step N's text says
>   remain.
> - If a container needs the user first (such as a backend rebuild in Rider), report it as not checked, and why.

With no step (review fixes and section 3), it gets no step text, and no failure is expected.

Then:
- Fix the verifier's blocking findings and any unexpected red container yourself, test-first where behavior changes.
  Run both again if you fixed a red container or the fixes were more than trivial. A container not checked isn't
  green: sort out what it needs, then run the test-container sub-agent again.
- Findings that are really separate problems become tickets (ask first), not fixes in this step.
- If the verifier says the plan is wrong, bring that to the user before fixing anything.
- If running `beacon-playwright` after every step gets slow enough to hold steps up, offer the user a ticket to revisit it. Don't skip it or keep a list of files that trigger it.

### 2e. Pause for the user

Present, then **stop and wait**:

- What step N changed (`git diff --stat`) and which tests were added, per container
- The verifier's verdict and each container's result, plus what you fixed in response. The step is ready for commit
  only when the verifier says so and every container is green, apart from failures step N says remain.
- Docs updated
- **Real-use checks**: each one you ran, and what it showed
- **Manual tests**: the Do → Expect list for the user to run now, only what a session can't do
- The lookahead's `drift.md` for step N+1, blocking items first
- The plan's suggested commit message for step N (no attribution trailers)
- As the message's last line, on its own: "Can I make this scoped commit?"

If the user answers "make it so" (or "mis"), make that one commit. Continue only when step N is committed (by you or the user) and the user has reported manual test results, if the step had any.

- A failed manual test becomes a new red test where a container can catch it. You fix it, 2d's two sub-agents run again, then you pause again.
- Confirm with `git status` that step N's changes are committed before continuing.
- If `drift.md` has a **blocking** item, settle it with the user before step N+1. If the plan must change, show the edit and make it only after the user agrees.

## 3. PR review (every PR)

1. **Architecture scan (end), last PR only:** call the Skill tool with "improve-codebase-architecture" in its end-of-plan stage, scoped to everything the plan changed. Findings become fixes only if the user says so, in a separate small PR where possible. Otherwise they become issues.
2. **Code review:** run `git fetch origin`, then call the Skill tool with "beacon-code-review" with `origin/master` as the fixed point (local `master` can be stale, especially in a dev worktree slot). That runs all four axes: Standards, Spec, Docs, Accessibility. Every step already had a verifier, so this review focuses on what spans steps: Spec against all of this PR's steps, Docs consistency across steps, and duplication between steps.
3. **Triage review findings with the user:** fix now, new issue, or waived. You make the fixes yourself (test-first), then pause after each batch, ending with "Can I make this scoped commit?".

   A finding that shows the plan is wrong, stale or missing something is triaged like any other, but is never waived (or marked **won't fix**) because the plan says otherwise. If the user accepts it, fix the plan file in the same PR, and the code follows the plan.
4. **Definition of done:** go through the plan's per-PR checklist (and, on the last PR, the whole-plan checklist) item by item. Every required test container (`.agents/DOCS-INDEX.md`, Test strategies) green, with `beacon-playwright` run against the code as committed. A fresh test-container sub-agent (2d) checks them.

## 4. Pull request (every PR)

1. Once the PR review above is done, do everything "Git" in `CLAUDE.md` asks of a push, ending with `.agents/scripts/push-ready.sh` to stamp the code as committed (the hook blocks a push without the stamp). Then end your message with "Can I push this branch?" on its own line ("Can I push this branch and open the PR?" when it has no PR yet). After fixes from a review (steps 4 and 5 below), review and stamp again before the next push.
2. If the branch has no PR, offer to open one with `gh pr create`: title, link to the issue and plan, summary of steps, the real-use checks run, and the manual tests run. Use `Part of #<issue>` on every PR except the plan's last one, which says `Closes #<issue>`. No attribution lines. Then update the ticket status (see "Ticket status").
3. Wait for the automated PR review (`REVIEW.md`; it runs on its own when the PR opens and on each push). Read its comments and check (`gh pr view <number> --comments`, `gh pr checks <number>` and `gh api repos/kyleboehlen/beacon/pulls/<number>/comments`). Don't poll in a tight loop. If it didn't run (for example the check says it's out of credits), tell the user and pause. If its check failed without leaving a review, follow "When a review fails" in `REVIEW.md`.
4. **Triage first. Don't fix anything yet.** Present a table of every review comment: file:line, its point, and your recommendation (**fix**, **won't fix** with a reason, **question**, or **already handled**). The user decides each one. A finding that shows the plan is wrong, stale or missing something follows section 3 step 3's rule.
5. You make the fixes the user approves (test-first), then run 2d's two sub-agents on them. Pause and ask "Can I make this scoped commit?"; then review and stamp again (step 1) and ask "Can I push this branch?".
6. **CodeRabbit, high-risk PRs only.** CodeRabbit reviews are scarce and never run automatically (`.coderabbit.yaml`). Ask for one only when the plan's PRs table marks this PR **high** risk, or when `beacon-code-review` or the automated review found a blocking issue in one of `implementation-plan`'s risk areas (say which, and ask the user first). Ask after the fixes above are pushed, so it reviews the final version once: comment `@coderabbitai review`, wait for the review to land, then triage and fix as in steps 4 and 5.
7. Ask before replying to or resolving review threads.
8. Stop there. **The user merges.** Then follow Close-out (section 5).

## 5. Close-out (after each merge)

This section is the one place that says what happens after a PR merges, the plan PR included. Other docs point here. Close-out ends the session, and commits nothing.

1. **The ticket** moves as "Ticket status" says.
2. **The roadmap:** Prime updates the Lanes section of `.aiassistant/plans/roadmap.md`.
3. **What comes next:** after a ticket's last PR in a slot, first check for a pause ("A paused lane", below). Then run `git fetch origin` and work it out from the table below, `gh pr list --state all`, and the plan's PRs table and roadmap.md as they are on `origin/master` (not in the working tree).
4. **The prompt:** end the reply with "Type `/clear`, then:" and the prompt alone in a code block. With two commands, each gets its own block, and the second is typed once the first has reported. When there's none, say why instead. Before a `/prime-orch` prompt, update Prime's state as "Restarting" in `.agents/skills/prime-orch/SKILL.md` says.

A lane's ticket is one that a slot's bullet in roadmap.md's Lanes section lists, and a sub-issue that needs its own plan is listed there too. Any other ticket is outside the lanes. A bullet can split a ticket around another, as in `#137 (PRs A–C) → #195 → #137 PR D`: merging the last PR a split entry names finishes that entry, even with PRs left in the plan.

| What just merged | The prompt |
|---|---|
| The plan PR, or a code PR that leaves the entry unfinished, of a lane's ticket | `/execute-plan <plan path>` |
| The last PR of a lane's ticket, or of a split entry | `/implementation-plan <next ticket>` if it has no merged plan, else `/execute-plan <its plan path>` |
| Any PR of a ticket outside the lanes, in the main checkout (Prime's own), the plan PR included | `/prime-orch`, then `/execute-plan <plan path>` while PRs remain; `/prime-orch` alone after the last PR |
| Any PR of a ticket outside the lanes, in any other checkout | none: say that no lane lists the ticket, so Prime can add it |
| The last PR of any ticket, in a slot whose lane is paused | none, whatever the rows above say |

**The next ticket** is the lane's next entry after the one just finished. An open blocked-by issue (`gh api repos/kyleboehlen/beacon/issues/<n>/dependencies/blocked_by`) or a condition written in the lane still wins: if the ticket has to wait, give no prompt and name what it waits for, so the lane keeps its order. Its plan is merged if `git ls-tree --name-only origin/master .aiassistant/plans/` lists `<n>-*.md`. Where a lane says what to type for an entry (one with no plan or PR), give that instead.

**A paused lane.** Check only after a ticket's last PR, and only in a slot (`.agents/scripts/worktree.sh where` answers a slot's name, not `main` or `other`). Read this slot's row in `.aiassistant/prime/state.md` in the main checkout (`where`'s second word), and don't edit the file: Prime does.

- **Status** is `pause requested` or `paused`: give no prompt. Send Prime a message that the lane is paused and whether `git status` is clean, and tell the user the same. Prime's name is on the file's **Prime session** line (add the ref only when ListAgents shows that name twice). If the message can't be sent, tell the user that Prime hasn't been told.
- The file or the slot's row is missing: give the usual prompt, and say you couldn't check for a pause.

**When roadmap.md changes ship.** A plan that changes roadmap.md commits that change in a PR, before it merges, so nothing is left uncommitted after the merge. A change found while planning ships in the plan PR (so the Plan row may carry a roadmap.md edit), and a change found while executing ships in the plan's last PR.

## Throughout

- If the user says "wait what" or seems lost, call the Skill tool with "wait-what".
- Keep the user's attention on decisions and manual tests. Facts you can look up yourself (or with a sub-agent, on row 10 (Fact-finder) of `.agents/MODELS.md`), you look up.
