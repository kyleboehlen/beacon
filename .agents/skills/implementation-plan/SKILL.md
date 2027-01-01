---
name: implementation-plan
description: Turn a GitHub issue into an implementation plan that execute-plan can run step by step. Runs an architecture scan, grills the user against the repo's docs, then writes the plan to .aiassistant/plans/. Use when the user wants to plan an issue, phase or ticket.
disable-model-invocation: true
---

# Implementation Plan

Produce a plan file that `execute-plan` can run without guessing. Plans aim for the **smallest possible commits and PRs**: a plan is a sequence of small PRs, each made of small commits. Every decision a step needs (seams, tests, error codes, real-use checks, manual tests, accessibility, docs) is settled with the user here, so executing a step doesn't stop to re-decide it, and the per-step verifier (a fresh sub-agent with no conversation history) can check the step against the plan.

Don't write code. Commit the plan file only with the user's codeword (see "Git" in `CLAUDE.md`).

## Process

### 1. Load the issue

The user names an issue number. If they didn't, ask.

First run `git fetch origin` and look for an existing plan, in this order:

1. **Merged** (`execute-plan`'s "Close-out" says how to tell): say so, give `/execute-plan <plan path>`, and stop.
2. **Started** (a `<number>-*-plan` branch, local or on origin, or an open plan PR): switch to that branch, and fast-forward it if origin is ahead. If git refuses, say why and stop. With a plan file in the working tree, committed or not, load the issue as below, then resume: check the handoff file's facts and fix the file as `execute-plan`'s "Resuming" says, add any durable item waiting in its **Notes** to the plan, tell the user where you're resuming, and continue from the next action. The rest of "Resuming" (the PR branch, Preflight) is for execution. With none, bring the branch up to `origin/master` (`git merge --ff-only origin/master`; if it can't fast-forward, say so and stop), then start fresh on it.
3. **Neither:** start fresh, on the latest code: `git switch --detach origin/master` (if git refuses, say why and stop).

Then load:

- The ticket's handoff file (`execute-plan`'s "Session handoff"), even when starting fresh: other sessions leave notes for this ticket there.
- `gh issue view <number> --comments`, plus its parent and sub-issues (`gh api repos/kyleboehlen/beacon/issues/<number>/sub_issues`).
- The parent's plan, if this is a phase of a larger issue.
- `.aiassistant/plans/roadmap.md` (where the issue sits in the phase order) and any questionnaire answers that cite the issue (`.aiassistant/plans/questionnaires/`). Don't re-ask what a questionnaire already decided.
- `.agents/DOCS-INDEX.md` and every file it lists. Run its re-scan command.

### 2. Architecture scan (start)

Call the Skill tool with "improve-codebase-architecture". The direction is the issue's area (see that skill's "plan stages" section). Each candidate the user picks becomes a plan step, a new issue, or a rejection. The plan's scope only grows if the user says so.

### 3. Grill

Before the first round, be on the plan's branch, `<issue>-<slug>-plan`: if step 1 didn't switch you to one, run `git fetch origin` and create it from `origin/master` as "Git" in `CLAUDE.md` says. Then, unless step 1 found a plan file, write the skeleton plan, `.aiassistant/plans/<issue>-<slug>.md`, with the branch's slug: [TEMPLATE.md](TEMPLATE.md) filled with what's decided so far, the architecture scan's picks included, and "not settled yet" everywhere else.

Keep the session's handoff file (`execute-plan`'s "Session handoff") current: write it with the skeleton, and again after each round, before asking the next one. Put what the round decided into the skeleton plan's own sections, uncommitted. The handoff's **Where** gives the rounds done, and **Next action** the next round's questions, or writing the plan after the last round. A session that's cleared or dies then loses only the round in progress.

Call the Skill tool with "grill-with-docs". Beyond the design itself, the grilling is not done until every item below is settled for every step:

- **Scope**: what's in, and what's explicitly out (deferred items become issues, not silent omissions).
- **Steps**: the **smallest possible commits**. One step is one behavior or one refactor move, never "and". Each step leaves every required test container (`.agents/DOCS-INDEX.md`, Test strategies) green and the app working. If a step's description needs "and", split it.
- **PRs**: group steps into the **smallest possible PRs**. Each PR can be merged to `master` on its own, leaves `master` green and shippable, and is reviewable in one sitting. Prefer several small PRs over one large one. Structural refactors go in their own PR, separate from behavior changes. If an issue needs more than a few PRs, propose splitting it into sub-issues.
- **Review risk**: mark each PR **standard** or **high**. High-risk PRs also get a CodeRabbit review, which is scarce, so mark a PR high only when it touches one of these:
  - saving, loading or validating the game: anything that could lose a player's data or corrupt their transaction history;
  - rule math that moves CP: income, purchases, maintenance, refits;
  - device keys and request signing;
  - `_game` coordinating other stores;
  - a change too broad to review well in one sitting, by judgement, not a line count.
- **Seams**: the public interfaces each step tests through, with a one-line note on what each catches and misses (see the `tdd` skill). These are the pre-agreed seams `execute-plan` will use.
- **Automated tests per container**: for each test container in `.agents/DOCS-INDEX.md` (Test strategies), the tests each step adds, following that container's command doc. A step that changes a user flow, or behavior only a real browser shows (`.aiassistant/rules/testing-conventions.md`, "When a Flow Needs a Test"), names it and decides its Playwright e2e test here.
- **Error codes**: for every step that adds or changes an endpoint, which `ErrorCode`s it returns and when. A new code ships in the same step as the endpoint that returns it (`.agents/commands/backend-architecture.md`, "Response wrapping").
- **Real-use checks**: what the session checks itself after each step, in the real setup. Add one wherever a container can't prove the behavior.
- **Manual tests**: only what a session can't do itself. Never hand the user a check the session can run. Which checks are which is in the `tdd` skill's "Beacon: real-use checks and manual tests".
- **Accessibility requirements**: for every step that touches a `.vue` file, the concrete WCAG 2.1 AA requirements from `.agents/commands/accessibility.md` (keyboard path, focus, labels, ARIA states, announcements, contrast). This is mandatory. A step with UI and no accessibility requirements is not ready.
- **Docs to update**: every architecture doc the work changes (see `domain-modeling`'s Beacon section), and in which step. Docs change in the same step as the code they describe.
- **ADRs**: decisions that meet the ADR bar.

### 4. Write the plan

Don't write it yourself. First copy the skeleton plan to `.scratch/plans/<issue>/skeleton.md`, because the writer overwrites it and it isn't committed. Never overwrite a copy that's already there: an earlier writer may have half-written the plan. If grilling reopens after the copy is made, add its decisions to the copy too. Record in the handoff file that the writer is running and where the copy is. Then spawn a fresh `general-purpose` sub-agent, the plan writer, with the model and effort of row 9 (Plan writer) in `.agents/MODELS.md`. It gets:

- The issue with its comments.
- The skeleton plan's path. The file holds every decision grilling settled, with the architecture scan's picks in its Decisions and Out of scope.
- The copy's path, if a copy was already there. The plan file may be half-written then, so the copy is the source of grilling's decisions.
- The paths of [TEMPLATE.md](TEMPLATE.md) and `.agents/DOCS-INDEX.md`.
- The brief:
  > Complete the skeleton plan, following TEMPLATE.md. Write it so a sub-agent with no conversation history (the lookahead and the verifier) can understand and check any single step from the plan file alone.
  > - Write only the plan file, with the Edit and Write tools. Change no other file, make no shell edits, and run no git commands that change state.
  > - Don't decide anything grilling didn't settle. If a step needs it, mark it "not settled yet" and report it as a question.

When it reports back:

1. Ask the user its questions, and put the answers in the plan.
2. Check against the copy that every grilling decision made it into the file.
3. The phase order lives in `.aiassistant/plans/roadmap.md`: if the plan changes the order or adds tickets, update it (never with status text). Which PR ships that change is in `execute-plan`'s "Close-out".
4. Update the handoff file, with the hand-off (step 5) as **Next action**, so a resume doesn't go back to grilling.

Later fixes to the plan, from review rounds, are yours, not the writer's.

### 5. Hand off

- Show the user the plan path and a summary of the steps.
- Offer to link the plan from the issue (a `gh issue comment`). Post only after the user says yes.
- The plan ships as the issue's first PR, with no code: the Plan row in the plan's PRs table, review risk standard. Commit it on that row's branch, which you've been on since step 3. End your message with "Can I make this scoped commit?"; the user answers "make it so" or commits it themselves. Before pushing, do everything "Git" in `CLAUDE.md` asks of a push (its `beacon-code-review` checks the plan against the issue and the docs). Then open the PR (`Part of #<issue>`) and see it through as `execute-plan`'s "Pull request" section does, so the plan is reviewed before any code is written. Don't commit plans on `master`, and never switch a dev worktree slot to it (`docs/worktrees.md`). Set board statuses on the BEACON board (project #2, see `execute-plan`'s "Ticket status" for the `gh project` commands): the planned issue → **Ready**; any issues created during planning → **Backlog**, added to the board if missing, each with a `Phase` (field on the board) and the `MVP` milestone when it is MVP work (post-MVP issues get the `Post-MVP` phase and no milestone). `execute-plan` moves the ticket to **In progress** when it starts. When the plan PR has merged, follow `execute-plan`'s "Close-out", which ends with the prompt to type after `/clear`.

If anything you say doesn't land, the user may call `wait-what`.
