# Plan: Start a fresh session after every PR, with a hand-off prompt, and let Prime restart without losing anything (#235)

## Goal
Every session starts fresh after each merged PR and still loses nothing. Before a PR merges, its plan's handoff says what comes next. After the merge, close-out gives the user the exact prompt for a new session: `/execute-plan <plan>` for the next PR, or the next ticket in the lane. `/implementation-plan` picks up a plan another session started instead of starting over. A new session in a slot checks in with Prime on its own. Prime keeps everything it knows in a gitignored state file, so `/prime-orch` can restart it at any time. The steps that come after a merge, and the steps for triaging a review, are each written in one place that the other docs point to.

## Links
- Issue: Start a fresh session after every PR, with a hand-off prompt, and let Prime restart without losing anything https://github.com/kyleboehlen/beacon/issues/235
- Goes in before the rename: Rename the dev worktree slots to starships, and grow them to nine https://github.com/kyleboehlen/beacon/issues/216
- Builds on #137's rule that plans ship as their own first PR (Require every test container, Playwright included, and ship plans as their own PR https://github.com/kyleboehlen/beacon/issues/137)

## Out of scope
- Making any review lighter. Fresh sessions make long tickets cheaper; reviews stay as they are.
- One slot list (the slot names are repeated in `worktree.sh`, WORKFLOW and `docs/worktrees.md`) → done in the rename, #216.
- The architecture report opening in Rider instead of the browser: not part of #235. It is Prime's next small PR, right after this plan PR, so it needs no ticket.

## Decisions
- **Order:** #235 goes in before the rename, so every slot restarts on the new workflow (user, 2026-12-30). While #235 is open, its files are an exception to alpha's ownership of `.agents/skills/`; roadmap.md's Lanes section is the one place that records it.
- **"After this PR merges" is written before the merge.** The handoff line naming the next PR and its prompt, or the next ticket, is committed in the PR itself. After the merge, the next session branches from `origin/master`, so a handoff edited after the merge would be left uncommitted on a dead branch. Close-out after the merge only reads that line and checks it against git and GitHub; it edits no files.
- **Fixed handoff labels, one source:** TEMPLATE.md's `## Session handoff` defines the labels (Where, Next action, Waiting on the user, Decisions, Promises to other lanes, After this PR merges). execute-plan and implementation-plan point to it.
- **One copy of close-out and triage:** close-out is a new section of execute-plan, and triage lives in execute-plan's "Pull request" section. WORKFLOW and implementation-plan point to both. Close-out is also the one place that says when roadmap.md changes ship: implementation-plan says the plan PR, execute-plan says the last PR, and today the two disagree.
- **How the next ticket is found:** the slot's lane in roadmap.md, the ticket after the current one, with a blocked-by link still winning. If `origin/master:.aiassistant/plans/<n>-*.md` exists, the prompt is `/execute-plan <path>`, otherwise `/implementation-plan <n>`. When Prime asks a lane to pause, the lane writes that into "After this PR merges", and close-out gives no prompt and tells Prime instead.
- **The prompt's format:** the close-out reply ends with "Start a new session in `<worktree>` (`<path>`) and type:" and then the prompt alone in a code block. No commit or push question is waiting at that point.
- **Findings that show the plan is wrong:** they are triaged with the user as usual. If accepted, the plan file is fixed in the same PR and the code follows the plan. A finding is never waived because the plan says otherwise. The issue's text says such findings are "never dismissed". The user kept the right to waive one for other reasons (user, 2026-12-30).
- **`/implementation-plan` resumes:**
  - If the plan is already on `origin/master`, it gives `/execute-plan <path>` and stops.
  - If a `<n>-*-plan` branch exists (locally or on origin) or a plan PR is open, it switches to that branch and continues from the plan's handoff.
  - It creates the plan branch and a skeleton plan file when grilling starts, and updates the handoff, uncommitted, after each round.
  - The last two points go beyond the issue's §2; the user asked for them (2026-12-30).
- **`worktree.sh where`:** prints one line, `<main|slot|other> <main checkout path>`, and always exits 0. It reuses `checkout_slot`, except that a linked worktree which isn't a slot prints `other` instead of failing. The issue's hook finds the main checkout with `git rev-parse --git-common-dir`. `where` already does that internally, and the hook calls `where` instead of being a fifth copy of the checkout logic.
- **The check-in:** a SessionStart hook on `startup`, `resume` and `clear`, not `compact`, because a compacted session is the same session. The hook does the lookups itself: `where`, then Prime's name from the state file. It prints one instruction into the new session's context, and the session sends one message: its slot, session name, branch, plan and next action. The hook prints nothing in the main checkout or in a worktree that isn't a slot. If there's no state file, or the message fails because Prime's name isn't listed, the session tells the user.
- **Prime's name:** `/prime-orch` reads it from ListAgents ("This session is <name> [<ref>]") and writes it into the state file, so the user never names the session. Slots message Prime by name, and add the ref only when two sessions share the name.
- **Prime's state:** `.aiassistant/prime/state.md`, gitignored. The template lives in the `prime-orch` skill. Prime overwrites the file after any change: a check-in, a pause, a merge, a watch-list item firing, or a decision by the user. When it starts, Prime checks the file against git, `gh pr list` and the board, and git and GitHub win.
- **Replies to check-ins:** Prime records every check-in, but replies only when the watch list or a promise has something for that slot. The issue says Prime always replies; the user chose this instead, to save a message per session (user, 2026-12-30).
- **Restart triggers for Prime:** after one of Prime's own PRs merges, after a big coordination event (such as the rename), and after a compaction.
- No ADR. Each decision lives in the skill or script it governs.

## Docs to update
| Doc | Change | Step |
|---|---|---|
| `docs/worktrees.md` | Documents `worktree.sh where` and what it prints | 1 |
| `.agents/skills/execute-plan/SKILL.md` | A new "Close-out" section holds everything after a merge, including when roadmap.md changes ship; the PR loop, "Pull request" and "Ticket status" point to it | 2 |
| `WORKFLOW.md` | Step 9 (Merge) points to execute-plan's Close-out | 2 |
| `.agents/skills/implementation-plan/SKILL.md` | The hand-off and the roadmap sentence in "Write the plan" point to execute-plan's Close-out | 2 |
| `WORKFLOW.md` | Step 8 (Automated review) points to execute-plan's "Pull request" triage instead of restating it | 3 |
| `.agents/skills/implementation-plan/TEMPLATE.md` | A `## Session handoff` section with the fixed labels | 4 |
| `.agents/skills/execute-plan/SKILL.md` | "Session handoff" points to the template's labels instead of listing its own | 4 |
| `.agents/skills/execute-plan/SKILL.md` | "After this PR merges" is written before the last stamp | 5 |
| `.agents/skills/execute-plan/SKILL.md` | Close-out gives the next-session prompt; a pause request from Prime is written into the handoff | 6 |
| `.agents/skills/execute-plan/SKILL.md` | Triage: findings that show the plan is wrong are fixed in the plan | 7 |
| `.agents/skills/implementation-plan/SKILL.md` | Load step: resume a merged or started plan | 8 |
| `.agents/skills/implementation-plan/SKILL.md` | Grill step: skeleton plan and handoff after each round | 9 |
| `.gitignore` | `.aiassistant/prime/` | 10 |
| `.agents/skills/prime-orch/SKILL.md`, `STATE.md` | New: starting up, recording Prime's name, the state template and keeping it current | 10 |
| `.agents/skills/prime-orch/SKILL.md` | Prime's role and restart triggers | 11 |
| `WORKFLOW.md` | "The sessions": Prime runs `/prime-orch`, and restarts on its triggers | 11 |
| `.claude/settings.json`, `.agents/scripts/session-check-in.sh` | New: the SessionStart check-in hook | 12 |
| `WORKFLOW.md` | "The sessions": a new slot session checks in with Prime | 12 |
| `.agents/DOCS-INDEX.md` | WORKFLOW's "Governs" cell mentions the sessions and the check-in (only if the Docs axis finds it out of date) | 12 |

## Accessibility requirements
N/A: no step touches a `.vue` file.

## PRs
Smallest possible PRs, in merge order. Each one merges to `master` on its own and leaves it green and shippable. The Plan row is always this plan alone (`implementation-plan`, "Hand off"); the code PRs are lettered from A.

| PR | Steps | Branch | Merges after | Review risk |
|---|---|---|---|---|
| Plan | this file, plus roadmap.md's Lanes section (#235 before the rename, and #235's exception to alpha's file ownership) | `235-fresh-sessions-plan` | — | standard |
| A — `worktree.sh where` | 1 | `235-fresh-sessions-a` | Plan | standard |
| B — One close-out, one triage, fixed handoff labels (docs only, no behavior change) | 2–4 | `235-fresh-sessions-b` | A | standard |
| C — Hand-off prompts and resuming plans | 5–9 | `235-fresh-sessions-c` | B | standard |
| D — `/prime-orch` and the check-in | 10–12 | `235-fresh-sessions-d` | C | standard |

## Steps
Smallest possible commits: one behavior or one refactor move per step. No test container covers scripts, skills or hooks. Every step still leaves every required container green. The session runs every real-use check itself. Only starting a fresh session is left to the user, in steps 10 to 12, because a session can't start one.

### Step 1 — `worktree.sh where` (PR A)
**Goal:** `.agents/scripts/worktree.sh where` prints `<kind> <main checkout path>` on one line and exits 0. The kind is `main`, the slot name, or `other` for a linked worktree that isn't a slot.

**Files:** `.agents/scripts/worktree.sh` (a `where` command in `usage()` and the `case`; `checkout_slot`'s non-slot branch becomes reachable as `other` without changing what `env` does), `docs/worktrees.md`

**Seams (pre-agreed):**
- The `where` command's output line. Catches the wrong kind or path in each checkout type. Misses callers that parse it wrongly (step 12 checks its own caller).

**Automated tests** (one line per container in `.agents/DOCS-INDEX.md`, Test strategies):
- `beacon-vitest`: N/A (no frontend change)
- `beacon-xunit`: N/A (no backend change)
- `beacon-http-test-dev`: N/A (no endpoint change)
- `beacon-playwright`: N/A (no user flow changes)

**Error codes:** N/A (no endpoint changes)

**Accessibility:** N/A (no `.vue` changes)

**Docs:** `docs/worktrees.md`

**Real-use checks (session):** run `where` in:
- the main checkout → `main <path>`
- an initialized slot → `<slot> <path>`
- a subfolder of a slot → `<slot> <path>`
- a throwaway `git worktree add` folder that isn't a slot → `other <path>`, exit 0; then remove the folder

Afterwards, run `worktree.sh env` and `status` and check they behave as before.

**Manual tests (user):** none; the session runs every check above.

**Suggested commit message:** #235 Add worktree.sh where: which checkout this is, and where main is

### Step 2 — One close-out section (PR B)
**Goal:** a new `## 5. Close-out (after each merge)` section of execute-plan holds everything that happens after a PR merges: the ticket moving, Prime updating the Lanes section, which PR or ticket comes next, and when roadmap.md changes ship. Nothing behaves differently yet, except that the roadmap rule is stated once.

**Files:**
- `.agents/skills/execute-plan/SKILL.md`: the new section 5. PR loop step 4, "Pull request" step 8 and "Ticket status"'s roadmap sentence point to it.
- `WORKFLOW.md`: step 9 points to it.
- `.agents/skills/implementation-plan/SKILL.md`: the hand-off's "`execute-plan` starts only after this PR merges" and the roadmap sentence in "Write the plan" point to it.

**Seams (pre-agreed):**
- execute-plan's Close-out section, the one copy. Catches the after-merge rules drifting apart. Misses behavior (step 6 adds it).

**Automated tests** (one line per container):
- `beacon-vitest`: N/A (docs only)
- `beacon-xunit`: N/A (docs only)
- `beacon-http-test-dev`: N/A (docs only)
- `beacon-playwright`: N/A (docs only)

**Error codes:** N/A

**Accessibility:** N/A

**Docs:** execute-plan, WORKFLOW, implementation-plan, as listed

**Real-use checks (session):** `grep -n -i -E "user merges|after .*merge|next PR|next ticket|roadmap" WORKFLOW.md .agents/skills/*/SKILL.md` finds each after-merge rule only in Close-out. Any other hit is a pointer to Close-out.

**Manual tests (user):** none.

**Suggested commit message:** #235 Write what happens after a merge once, in execute-plan's Close-out

### Step 3 — Triage written once (PR B)
**Goal:** WORKFLOW step 8 points to execute-plan's "Pull request" section for how review comments are triaged and fixed, instead of restating it.

**Files:** `WORKFLOW.md`

**Seams (pre-agreed):**
- execute-plan "Pull request" steps 3–7, the one copy. Catches the two triage descriptions drifting apart. Misses nothing new (no behavior change).

**Automated tests** (one line per container):
- `beacon-vitest`: N/A (docs only)
- `beacon-xunit`: N/A (docs only)
- `beacon-http-test-dev`: N/A (docs only)
- `beacon-playwright`: N/A (docs only)

**Error codes:** N/A

**Accessibility:** N/A

**Docs:** `WORKFLOW.md`

**Real-use checks (session):** WORKFLOW step 8 keeps only what execute-plan doesn't say (that Kilo reviews every push using `REVIEW.md`) and points to execute-plan for the rest.

**Manual tests (user):** none.

**Suggested commit message:** #235 WORKFLOW points to execute-plan for review triage

### Step 4 — Fixed handoff labels (PR B)
**Goal:** TEMPLATE.md ends with a `## Session handoff` section with fixed labels:
- **Where:** PR, branch, step, last commit
- **Next action**
- **Waiting on the user**
- **Decisions:** ones not recorded elsewhere in the plan yet
- **Promises to other lanes**
- **After this PR merges**

execute-plan's "Session handoff" paragraph points to these labels instead of listing its own four.

**Files:** `.agents/skills/implementation-plan/TEMPLATE.md`, `.agents/skills/execute-plan/SKILL.md`

**Seams (pre-agreed):**
- The template's handoff section, the one copy of the labels. Catches plans inventing their own labels. Misses plans written before (they keep theirs until next edited).

**Automated tests** (one line per container):
- `beacon-vitest`: N/A (docs only)
- `beacon-xunit`: N/A (docs only)
- `beacon-http-test-dev`: N/A (docs only)
- `beacon-playwright`: N/A (docs only)

**Error codes:** N/A

**Accessibility:** N/A

**Docs:** TEMPLATE.md, execute-plan

**Real-use checks (session):** this plan's own handoff already uses the labels; check it matches the template word for word.

**Manual tests (user):** none.

**Suggested commit message:** #235 Give the plan's session handoff fixed labels

### Step 5 — "After this PR merges" is written before the merge (PR C)
**Goal:** before the PR's final stamp, execute-plan fills in the handoff's "After this PR merges" line. It names the next PR and `/execute-plan <plan path>`, or, on the last PR, the next ticket and its prompt as found by step 6's rule. It's re-checked before every later stamp (after review fixes), so the merged plan always says what comes next.

**Files:** `.agents/skills/execute-plan/SKILL.md` ("Pull request" step 1)

**Seams (pre-agreed):**
- The merged plan file on `origin/master`. Catches a merge that leaves the next session guessing. Misses a next ticket that changes after the merge (close-out re-checks it, step 6).

**Automated tests** (one line per container):
- `beacon-vitest`: N/A (skill text)
- `beacon-xunit`: N/A (skill text)
- `beacon-http-test-dev`: N/A (skill text)
- `beacon-playwright`: N/A (skill text)

**Error codes:** N/A

**Accessibility:** N/A

**Docs:** execute-plan

**Real-use checks (session):** PR C's own plan handoff carries an "After this PR merges" line naming PR D and its prompt before PR C's stamp.

**Manual tests (user):** none.

**Suggested commit message:** #235 Write what comes after the merge into the handoff before the PR merges

### Step 6 — Close-out gives the next-session prompt (PR C)
**Goal:** after the user says a PR merged, close-out reads "After this PR merges" from `origin/master`'s plan and checks it against git and GitHub. For the last PR, it re-checks the lane in roadmap.md, blocked-by links, and whether `origin/master:.aiassistant/plans/<n>-*.md` exists. Then it ends the reply with "Start a new session in `<worktree>` (`<path>`) and type:" and the prompt alone in a code block:

| What just merged | The prompt |
|---|---|
| The plan PR, or a code PR with more left | `/execute-plan <plan path>` |
| The last PR | `/implementation-plan <next ticket>` if it has no merged plan, else `/execute-plan <its plan path>` |
| The last PR, and Prime asked the lane to pause | No prompt; tell Prime the lane has paused |

A pause request from Prime is written into "After this PR merges" when it arrives, so close-out finds it even in a fresh session. Both skills stay user-only (`disable-model-invocation`), so the user types the prompt.

**Files:** `.agents/skills/execute-plan/SKILL.md` (Close-out, and "Session handoff" for the pause request), `.agents/skills/implementation-plan/SKILL.md` (its hand-off ends with close-out's prompt after the plan PR merges)

**Seams (pre-agreed):**
- The close-out reply's last lines. Catches a missing or wrong prompt. Misses whether the user actually starts a fresh session (their choice).

**Automated tests** (one line per container):
- `beacon-vitest`: N/A (skill text)
- `beacon-xunit`: N/A (skill text)
- `beacon-http-test-dev`: N/A (skill text)
- `beacon-playwright`: N/A (skill text)

**Error codes:** N/A

**Accessibility:** N/A

**Docs:** execute-plan, implementation-plan

**Real-use checks (session):** after PR C merges, Prime's own close-out for this plan gives `/execute-plan .aiassistant/plans/235-fresh-sessions.md` for PR D.

**Manual tests (user):** none.

**Suggested commit message:** #235 Close-out ends with the prompt for the next session

### Step 7 — Findings that show the plan is wrong are fixed in the plan (PR C)
**Goal:** execute-plan's triage (section 3 step 3 and "Pull request" step 4) says: a Kilo or `beacon-code-review` finding that shows the plan is wrong is triaged as usual. If the user accepts it, the plan file is fixed in the same PR and the code follows the plan. A finding is never waived because the plan says otherwise.

**Files:** `.agents/skills/execute-plan/SKILL.md`

**Seams (pre-agreed):**
- The triage table's recommendation. Catches "the plan says so" used as a reason to waive. Misses findings the user waives for other reasons (their call).

**Automated tests** (one line per container):
- `beacon-vitest`: N/A (skill text)
- `beacon-xunit`: N/A (skill text)
- `beacon-http-test-dev`: N/A (skill text)
- `beacon-playwright`: N/A (skill text)

**Error codes:** N/A

**Accessibility:** N/A

**Docs:** execute-plan

**Real-use checks (session):** none beyond review.

**Manual tests (user):** none.

**Suggested commit message:** #235 A review finding that shows the plan is wrong fixes the plan

### Step 8 — `/implementation-plan` resumes a plan (PR C)
**Goal:** implementation-plan's load step checks, in order:
1. If `origin/master:.aiassistant/plans/<n>-*.md` exists, it says the plan is merged and gives `/execute-plan <path>`, and stops.
2. If a `<n>-*-plan` branch exists (locally or on origin) or a plan PR is open, it switches to the branch, reads the plan's handoff, and checks it against git and GitHub (git and GitHub win). Then it tells the user where it's resuming and continues from the next action.
3. Otherwise it starts fresh.

**Files:** `.agents/skills/implementation-plan/SKILL.md`

**Seams (pre-agreed):**
- The load step's three outcomes. Catches a second plan being written for an issue. Misses a plan file on a branch named outside the convention.

**Automated tests** (one line per container):
- `beacon-vitest`: N/A (skill text)
- `beacon-xunit`: N/A (skill text)
- `beacon-http-test-dev`: N/A (skill text)
- `beacon-playwright`: N/A (skill text)

**Error codes:** N/A

**Accessibility:** N/A

**Docs:** implementation-plan

**Real-use checks (session):** walk the three cases against this repo:
- #235: its plan is merged, after the Plan PR.
- An issue with a `<n>-*-plan` branch and no merged plan, such as #195 while its plan branch is unmerged.
- An issue with no plan.

**Manual tests (user):** none.

**Suggested commit message:** #235 implementation-plan resumes a plan that's merged or started

### Step 9 — Skeleton plan and a handoff after every grilling round (PR C)
**Goal:** when grilling starts, implementation-plan creates the plan branch (as its hand-off does today) and writes a skeleton plan from TEMPLATE.md with what's decided so far. After each grilling round it overwrites the plan's handoff (rounds done, decisions so far, the next questions), uncommitted, so a session that dies mid-grilling loses nothing.

**Files:** `.agents/skills/implementation-plan/SKILL.md` (steps 3–5: the branch is created at step 3, so step 5 only commits on it)

**Seams (pre-agreed):**
- The skeleton plan file in the slot's working tree. Catches lost grilling answers. Misses answers given in the middle of a round (the handoff updates per round).

**Automated tests** (one line per container):
- `beacon-vitest`: N/A (skill text)
- `beacon-xunit`: N/A (skill text)
- `beacon-http-test-dev`: N/A (skill text)
- `beacon-playwright`: N/A (skill text)

**Error codes:** N/A

**Accessibility:** N/A

**Docs:** implementation-plan

**Real-use checks (session):** none beyond review; the next plan written after PR C merges uses it.

**Manual tests (user):** none.

**Suggested commit message:** #235 implementation-plan writes the plan and its handoff as grilling goes

### Step 10 — Prime's state file (PR D)
**Goal:** a user-typed `/prime-orch` skill starts Prime from `.aiassistant/prime/state.md`:
- It reads its own name and ref from ListAgents and writes them into the state file. On first run, it creates the file from `STATE.md`, and moves `.aiassistant/plans/drafts/prime-state.md` in if it exists.
- It checks the state against git, `gh pr list` and the board; where they disagree, git and GitHub win and the file is fixed.
- It asks each slot that hasn't checked in since the restart where it stands.
- It overwrites the state file after any change: a check-in, a pause, a merge, a watch-list item firing, or a decision by the user.
- It records every check-in in the Slots table, and replies only when the watch list or a promise has something for that slot.

**Files:**
- `.agents/skills/prime-orch/SKILL.md`, with `disable-model-invocation: true`. This step adds only the start-up and state sections.
- `.agents/skills/prime-orch/STATE.md`: the template, with these sections: Updated; Prime session `<name> [<ref>]`; Restart when; Prime's open PRs; Slots (Session, Status, Ticket and PR now, Waiting on, Last heard); Watch list; Waiting on the user; Decisions not recorded elsewhere; Older items.
- `.gitignore`

**Seams (pre-agreed):**
- The state file's Prime session line. Catches slots messaging a dead or renamed Prime. Misses a Prime that never ran `/prime-orch` (the hook says so, step 12).
- The state template. Catches state Prime would otherwise keep only in its context.

**Automated tests** (one line per container):
- `beacon-vitest`: N/A (skill text)
- `beacon-xunit`: N/A (skill text)
- `beacon-http-test-dev`: N/A (skill text)
- `beacon-playwright`: N/A (skill text)

**Error codes:** N/A

**Accessibility:** N/A

**Docs:** `.gitignore`

**Real-use checks (session):** `git check-ignore .aiassistant/prime/state.md` succeeds.

**Manual tests (user):**
1. **Do:** start a new session in `~/RiderProjects/beacon` and type `/prime-orch`. **Expect:**
   - it writes its own name into `.aiassistant/prime/state.md` and moves the draft state in;
   - it reports the slots, the watch list and what's waiting on you, without you re-explaining anything.

**Suggested commit message:** #235 Add /prime-orch's start-up and its gitignored state file

### Step 11 — Prime's role and restart triggers (PR D)
**Goal:** `/prime-orch` also loads Prime's role and when to restart.

The role:
- coordinate the lanes, and keep the roadmap's Lanes section current;
- answer questions, and do small tasks as the smallest possible PR;
- never plan, implement or commit a lane's ticket;
- never ask a slot to do what was denied here;
- flag file overlaps between lanes.

Git, Rider and ticket-link rules are pointers to `CLAUDE.md`, not copies.

The restart triggers: Prime tells the user to start a new session and type `/prime-orch` after one of Prime's own PRs merges, after a big coordination event (such as the rename), and after a compaction.

**Files:** `.agents/skills/prime-orch/SKILL.md` (role and restart sections), `WORKFLOW.md` ("The sessions", the Prime bullet)

**Seams (pre-agreed):**
- The skill's role section. Catches a restarted Prime that has forgotten its limits. Misses rules only in the user's memory files (those load on their own).

**Automated tests** (one line per container):
- `beacon-vitest`: N/A (skill text)
- `beacon-xunit`: N/A (skill text)
- `beacon-http-test-dev`: N/A (skill text)
- `beacon-playwright`: N/A (skill text)

**Error codes:** N/A

**Accessibility:** N/A

**Docs:** `WORKFLOW.md`

**Real-use checks (session):** WORKFLOW's Prime bullet points to `/prime-orch` instead of restating the role.

**Manual tests (user):**
1. **Do:** in the new Prime session from step 10, ask "what are your rules?" → **Expect:** it gives the role above and points to `CLAUDE.md` for git.

**Suggested commit message:** #235 /prime-orch loads Prime's role and when to restart

### Step 12 — Slots check in with Prime (PR D)
**Goal:** `.agents/scripts/session-check-in.sh` runs on SessionStart (`startup`, `resume`, `clear`) and calls `worktree.sh where`:
- If the kind isn't a slot, it prints nothing.
- In a slot, it reads Prime's name from the main checkout's `.aiassistant/prime/state.md` and prints: "You're in slot `<slot>`. Message `<Prime name>` with your slot, session name, branch, and your plan's next action from its handoff. If the message fails because that name isn't listed, tell the user Prime isn't running."
- With no state file, it prints that Prime isn't recorded and tells the session to tell the user.

It always exits 0, so a broken check-in never blocks a session.

**Files:** `.agents/scripts/session-check-in.sh` (new), `.claude/settings.json` (a `SessionStart` hook with matcher `startup|resume|clear`), `WORKFLOW.md` ("The sessions", the Lanes bullet)

**Seams (pre-agreed):**
- The hook's printed line, per checkout type. Catches the wrong slot, the wrong Prime, or noise in main. Misses the session not sending the message (manual test).

**Automated tests** (one line per container):
- `beacon-vitest`: N/A (hook script)
- `beacon-xunit`: N/A (hook script)
- `beacon-http-test-dev`: N/A (hook script)
- `beacon-playwright`: N/A (hook script)

**Error codes:** N/A

**Accessibility:** N/A

**Docs:** `WORKFLOW.md`, and `.agents/DOCS-INDEX.md` only if WORKFLOW's "Governs" cell is out of date

**Real-use checks (session):** run the script:
- in main → prints nothing;
- in a slot with the state file, and in a slot without it;
- in a throwaway non-slot worktree → prints nothing.

Then validate `.claude/settings.json` with `jq`.

**Manual tests (user):**
1. **Do:** after PR D merges and the slot is on the new master, start a new session in a paused slot (`~/RiderProjects/beacon-charlie`). **Expect:**
   - without you typing anything about Prime, it messages Prime its slot and work;
   - Prime's state file shows the check-in.

**Suggested commit message:** #235 New slot sessions check in with Prime

## Definition of done
Per PR:
- [ ] Every test container marked required in `.agents/DOCS-INDEX.md` (Test strategies) passes
- [ ] Manual tests for the PR's steps done by the user
- [ ] `beacon-code-review` against `origin/master` done; findings fixed, ticketed or waived
- [ ] Automated PR review (`REVIEW.md`) triaged
- [ ] High-risk PRs (or PRs escalated by a review finding): CodeRabbit review triaged

Whole plan (checked on the last PR):
- [ ] Every PR above merged
- [ ] Accessibility requirements met (beacon-code-review Accessibility axis: no Critical findings)
- [ ] Every doc in "Docs to update" changed, and beacon-code-review Docs axis is clean
- [ ] `improve-codebase-architecture` end-of-plan scan done; findings fixed or ticketed

## Deferred
- One slot list → #216 (the rename)

## Session handoff
- **Where:** Plan PR, branch `235-fresh-sessions-plan` in the main checkout (`beacon`). Plan committed in 8c31225. The fixes from the first `beacon-code-review` aren't committed yet.
- **Next action:** commit the review fixes, review again, stamp, then push and open the PR (`Part of #235`, `Worktree: beacon`). #235 moves to Ready.
- **Waiting on the user:** the codeword for the review-fix commit.
- **Decisions:** all in "Decisions" above.
- **Promises to other lanes:** alpha keeps off this plan's files while #235 is open, and tells Prime first if it needs one.
- **After this PR merges:** the Rider fix for the architecture report (Prime's next PR), then PR A with `/execute-plan .aiassistant/plans/235-fresh-sessions.md`.
