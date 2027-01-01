# Plan: Start a fresh session after every PR, with a hand-off prompt, and let Prime restart without losing anything (#235)

## Goal
After each merged PR, every session starts fresh with `/clear` and still loses nothing. Each session keeps live notes in a gitignored handoff file in the main checkout, so writing them never disturbs a commit or a stamp. After a merge, close-out works out what comes next and gives the user the exact prompt to type after `/clear`: `/execute-plan <plan>` for the next PR, or the next ticket in the lane. `/implementation-plan` picks up a plan another session started instead of starting over. A cleared or new session in a slot checks in with Prime on its own. Prime keeps everything it knows in a gitignored state file, so `/clear` and `/prime-orch` can restart it at any time. The steps that come after a merge, and the steps for triaging a review, are each written in one place that the other docs point to. Since every checkout has its own ports, `/ports` opens a pane listing this checkout's dev URLs (`Storybook: http://localhost:6006`), closed with Esc. Each sub-agent role runs on the model and effort the user chose for it, all listed in one table the user tunes (`.agents/MODELS.md`), a sub-agent writes each plan once grilling is done, and the main thread defaults to Sonnet at high effort.

## Links
- Issue: Start a fresh session after every PR, with a hand-off prompt, and let Prime restart without losing anything https://github.com/kyleboehlen/beacon/issues/235
- Goes in before the rename: Rename the dev worktree slots to starships, and grow them to nine https://github.com/kyleboehlen/beacon/issues/216
- Builds on #137's rule that plans ship as their own first PR (Require Playwright e2e tests now, starting with the rules wizard https://github.com/kyleboehlen/beacon/issues/137)

## Out of scope
- Making any review lighter. Fresh sessions make long tickets cheaper; reviews stay as they are. The one exception is the models table, which the user asked for: PR F, and the main thread's default, set in PR A and changed in PR B (see Decisions, "Models and effort per role").
- One slot list (the slot names are repeated in `worktree.sh`, WORKFLOW and `docs/worktrees.md`) → done in the rename, #216.
- The architecture report opening in Rider instead of the browser: not part of #235. It is Prime's next small PR, right after this plan PR, so it needs no ticket.

## Decisions
- **Order:** #235 goes in before the rename, so every slot restarts on the new workflow (user, 2026-12-30). While #235 is open, its files are an exception to alpha's ownership of `.agents/skills/`. The ownership rule itself lives in roadmap.md's Lanes section.
- **The Plan PR carries a roadmap edit:** TEMPLATE.md says the Plan row is "this plan alone", but implementation-plan's "Write the plan" has a plan update roadmap.md when it changes the order. implementation-plan wins, and step 2's Close-out says so once.
- **Fresh means `/clear`:** a session starts fresh by typing `/clear` in the same terminal, not by opening a new one (user, 2026-12-31). `/clear` keeps a name set with `/rename` or `--name`, but not an AI-generated title, and `/clear <name>` starts the new session unnamed (Claude Code docs, "Manage sessions"). So sessions are named with `/rename`, and cleared with a bare `/clear`. Names are the address both ways: a slot messages Prime by name, and Prime replies to the check-in's sender, so no session ref has to survive a `/clear`.
- **Live notes stay out of git** (user, 2026-12-31, during PR C). The plan file is committed, reviewed and stamped, but much of a session's state changes after that: approvals, the push, triage, the merge. Writing it there meant a new commit and stamp each time, or an edit stranded on a dead branch. So:
  - Where the work stands, the next action and what's waiting on the user go in `.aiassistant/handoff/<issue>.md`, gitignored.
  - Every handoff lives in the main checkout, one file per ticket, found with `worktree.sh where` (user, 2026-12-31, PR C's review). Notes survive a removed worktree or a ticket moving between slots, and a note for another ticket goes straight into its file, with nothing relayed through Prime. `implementation-plan` reads the ticket's file even when starting fresh. Not yet tried: whether a slot session writing there makes Claude Code ask for permission; if the first one does, allow that folder.
  - Anything durable (a decision, a promise, something a later PR or lane needs) goes in the plan, committed with the work. The handoff file is only for what changes at moments the commit and PR flow can't carry.
  - A durable item that turns up when no commit can carry it waits in the handoff's notes, and the next session to read them adds it to the plan (user, 2026-12-31, PR C's review; not a ticket).
  - Every fact in any handoff is checked before a new session relies on it, because it may no longer be true. The file says so itself, and Prime's state file does the same (step 11).
  - No line predicts what comes after a merge. Close-out works it out from the plan's PRs table, roadmap.md and GitHub, and commits nothing.
  - This replaces the earlier choices of a `## Session handoff` section with fixed labels in TEMPLATE.md, and an "After this PR merges" line written before the merge (user, 2026-12-30). It departs from the issue's §1, which has the session update the plan's handoff.
  - Older plans keep their section: it's read as notes and no longer updated.
- **Handoff file labels, one source:** execute-plan's "Session handoff" (Where, Next action, Waiting on the user, Notes). implementation-plan points to it.
- **One copy of close-out and triage:** close-out is a new section of execute-plan. Triage lives in execute-plan's section 3 step 3 (the `beacon-code-review` findings) and "Pull request" steps 3–7 (the PR's review comments: the automated review and CodeRabbit), each for its own review. WORKFLOW and implementation-plan point to them instead of restating them.
- **When roadmap.md changes ship:** today implementation-plan says the plan PR and execute-plan says the last PR. They cover different times, so both stay true. A change found while planning ships in the plan PR, and a change found while executing ships in the last PR, before it merges. Close-out states both, once.
- **How the next ticket is found:** the slot's lane in roadmap.md, the ticket after the current one, with a blocked-by link still winning. If `origin/master:.aiassistant/plans/<n>-*.md` exists, the prompt is `/execute-plan <path>`, otherwise `/implementation-plan <n>`.
- **Prime's own tickets:** Prime's session in the main checkout also runs `/execute-plan` for tickets outside the lanes, such as #235. After a `/clear` it needs both its role and the plan back. So for a ticket outside the lanes, close-out's prompt is `/prime-orch`, then `/execute-plan <plan path>` while PRs remain, and `/prime-orch` alone after the last PR. The two commands go in two code blocks, the second typed after `/prime-orch` has reported. Until PR D merges, `/prime-orch` doesn't exist, so Prime's prompt is `/execute-plan` alone.
- **Pausing lives in Prime's state, not in the plan:** when Prime asks a lane to pause, it marks that slot's row "pause requested" in its state file. On a lane's last PR, close-out reads that row from the main checkout's `.aiassistant/prime/state.md` (found with `worktree.sh where`). When it says pause, close-out gives no prompt and tells Prime the lane is paused and clean, and Prime sets the row to "paused". A pause only takes effect after a lane's last PR, matching the issue and the roadmap ("finished its current plan and paused"). The check is skipped in the main checkout, which has no slot row. Prime lifts the pause by editing the row and giving the lane its next prompt. The lane's working tree stays clean, so execute-plan's clean-tree preflight and `push-ready.sh` are never in the way, and a `/clear` loses nothing.
- **The prompt's format:** the close-out reply ends with "Type `/clear`, then:" and the prompt alone in a code block, one code block per command when there are two. No commit or push question is waiting at that point.
- **Why slots never switch to `master`:** today `docs/worktrees.md` and both skills say it's because `master` stays checked out in main. That stops being true while Prime works one of its own tickets on a branch in main, as it does now. The rule stays, with a reason that always holds: `master` belongs to main, and slots branch from `origin/master`.
- **Findings that show the plan is wrong, stale or missing something:** they are triaged with the user as usual. If accepted, the plan file is fixed in the same PR and the code follows the plan. A finding is never waived because the plan says otherwise. The issue's text says such findings are "never dismissed"; the user kept the right to waive one for other reasons (user, 2026-12-30).
- **`/implementation-plan` resumes:**
  - If the plan is already on `origin/master`, it gives `/execute-plan <path>` and stops.
  - If a `<n>-*-plan` branch exists (locally or on origin) or a plan PR is open, it switches to that branch and continues from the handoff file.
  - It creates the plan branch and a skeleton plan file when grilling starts. After each round it records the decisions in the skeleton, uncommitted, and updates the handoff file.
  - When it starts fresh, it first detaches at `origin/master`, so the scan and the grill read the latest code (user, 2026-12-31, PR C's review).
  - The last two points go beyond the issue's §2; the user asked for them (2026-12-30).
- **`worktree.sh where`:** prints one line, `<kind> <main checkout path>`, where the kind is `main`, the slot's name (such as `alpha`), or `other`. It exits 0 in every checkout; extra arguments print usage and exit 2, like the other commands. It reuses `checkout_slot`, except that a linked worktree which isn't a slot prints `other` instead of failing. It answers for the checkout its own copy of `worktree.sh` lives in, not the current folder. The issue's hook finds the main checkout with `git rev-parse --git-common-dir`; `worktree.sh` already does that, so the hook calls the slot's own `worktree.sh where` (under `$CLAUDE_PROJECT_DIR`, never main's copy) instead of copying the logic out of `worktree.sh`.
- **The check-in:** a SessionStart hook on `startup`, `resume` and `clear`, not `compact`, because a compacted session is the same session. Claude Code adds a SessionStart hook's output to the session's context. The hook does the lookups itself: `where`, then Prime's name from the state file. It prints one instruction, and the session sends one message in its first turn: its slot, session name, branch, ticket and PR, plan and next action. A hook's output is only context, so that turn starts when something is typed. Tried with charlie (2026-12-31): a running session picked up the hook that a branch switch added on its next `/clear`, with no restart. The hook prints nothing in the main checkout or in a worktree that isn't a slot. If there's no state file, or the message fails because Prime's name isn't listed, the session tells the user.
- **Prime's name:** `/prime-orch` reads it from ListAgents ("This session is <name> [<ref>]") and writes both into the state file. The hook prints both. Slots message Prime by name, and add the ref only when ListAgents shows two sessions with that name.
- **Prime's state:** `.aiassistant/prime/state.md`, gitignored. The template lives in the `prime-orch` skill. Lane order isn't copied into it: it points to roadmap.md's Lanes section. Prime overwrites the file after any change: a slot reporting (a check-in or a pause), a pause request, a PR opening or merging, a watch-list item firing, a decision by the user, and just before it gives its own restart prompt. When it starts, Prime checks the file against git, `gh pr list` and the board, and git and GitHub win. Only main has a state file, so `/prime-orch` stops in any other checkout (found at step 11).
- **Replies to check-ins:** Prime records every check-in, but replies only when the watch list or a promise has something for that slot. The issue says Prime always replies; the user chose this instead, to save a message per session (user, 2026-12-30).
- **Restart triggers for Prime:** after one of Prime's own PRs merges (close-out's prompt, above) and after a big coordination event (such as the rename). Not after a compaction: a session restarts when its PR merges (user, 2026-12-31, PR D's review). The issue's text also lists compaction.
- **Prime owns tickets outside the lanes:** #235 is Prime's own ticket, with a branch for each PR like any lane's ticket. `/prime-orch`'s role is the one place that says so. WORKFLOW's Prime bullet points to it and stops saying "always on master".
- **`/ports`:** added to #235 by the user during PR A (2026-12-31), as PR E after D. It isn't in the issue's text.
  - It's a Claude Code mod (a plugin Claude Code runs itself), not a skill: a skill's answer is a model turn in the chat, and a mod opens a pane at once, with no model involved.
  - The mod draws what `worktree.sh ports` prints and works out no port itself: the script stays the source of truth for ports (`docs/worktrees.md`'s table is its documented copy). `ports` and `status` share one list of the URLs they print. `write_env` and `init`'s port check keep their own lists, as today: making them read it too is a bigger refactor than PR E needs.
  - After trying it, the user asked for a tidier pane (2026-12-31): each resource dimmed, in one column, its URL a link, and `/ports` runs while a turn is in flight. A line that isn't a URL line, such as the script's error, is drawn as it is.
  - No `tsconfig.json` is committed (found at step 18): neither the project load nor `/reload-plugins` wrote `.claude-plugin/types/`, so one would point at nothing. The mod is type-checked with the types header's `tsconfig.json`, kept outside the mod folder (step 18's fallback); its README says how. The plugin directory's `LICENSE_MISSING` note from `validate` doesn't apply: the mod isn't published.
  - The mod has no test file (user, 2026-12-31, PR E's review): they won't run one.
  - It lives, committed, in `.agents/skills/ports/`. Claude Code loads a plugin from the project's `.claude/skills/<name>/` (a symlink to `.agents/skills/`) by itself, so every checkout has it and each shows its own ports. That loading is from the plugin docs, not yet tried here: step 18 checks it first and stops if it doesn't hold.
- **Models and effort per role:** added to #235 by the user during PR A (2026-12-31), as PR F after E, and revised by the user during PR B (2026-12-31). It goes against the issue's Out of scope ("Making any review, verifier or test run lighter") and this plan's ("Making any review lighter"): the main thread, the lookahead, the container runs and the Standards and Accessibility checks move to Sonnet, and the verifier and the Spec check drop to medium effort. The user chose that override, and comments on the issue record it. Today every sub-agent inherits the main thread's model and runs at its agent type's default effort. The user chose:

  | # | Role | Set in | Model | Effort |
  |---|---|---|---|---|
  | 1 | Main thread: the session, and every command the user types (`/execute-plan`, `/implementation-plan`, grilling, `/prime-orch`) | `.claude/settings.json` | Sonnet | high |
  | 2 | Lookahead | `execute-plan` | Sonnet | medium |
  | 3 | Test containers, a new sub-agent split out of the verifier | `execute-plan` | Sonnet | low |
  | 4 | Step verifier (its review) | `execute-plan` | Opus | medium |
  | 5 | Docs review: architecture docs vs the code (DOCS-INDEX's Architecture section) | `beacon-code-review` | Opus | high |
  | 6 | Standards check | `beacon-code-review` | Sonnet | high |
  | 7 | Spec check | `beacon-code-review` | Opus | medium |
  | 8 | Accessibility check (only for `.vue` changes) | `beacon-code-review` | Sonnet | high |
  | 9 | Plan writer, a new sub-agent that writes the plan file after grilling | `implementation-plan` | Opus | xhigh (the user's "very high") |
  | 10 | Fact-finder | `grilling`, `execute-plan` | Sonnet | medium |
  | 11 | Codebase walker | `improve-codebase-architecture` | Opus | medium |
  | 12 | Design-it-twice designers | `codebase-design` | Opus | medium |
  | 13 | DOCS-INDEX commands when the user types them (`.agents/commands/`) | `beacon-command` | the main thread's (row 1) | — |

  - **One table to tune:** in the repo the table lives in `.agents/MODELS.md` (step 19), listed in DOCS-INDEX, so the user tunes every role in one place (user, 2026-12-31). It replaces the earlier choice that each skill names its own roles. Each skill's sub-agent brief points to its row by number and role and names no model itself. This plan's table records the values chosen; `MODELS.md` is the source once it exists.
  - **Row 1** is set in `.claude/settings.json`, which can't point to a file. `MODELS.md`'s row 1 says so, and a change edits both.
  - **Row 13:** most commands in `.agents/commands/` ask the user for scope first, and a sub-agent can't ask the user anything, so they run in the main thread when typed. When a skill runs one as a sub-agent and picks its scope, it uses that skill's row: the container commands use row 3, and `accessibility.md` uses row 8.
  - **Rows that cover more** (user, 2026-12-31, found at step 19): row 10 is every fact-finding sub-agent, the one `execute-plan` allows included, and any sub-agent with no row, such as the optional agents `AGENTS.md` names, runs on the main thread's by default. Nothing passes row 1's values to it (user, 2026-12-31, PR F's review: that's overcomplicated).
  - The Agent tool takes `model` and `effort` per sub-agent, and allows `effort` when a skill asks for it. When the verifier runs the review checks itself (a single step's diff), they run at the verifier's model and effort (row 4).
  - The plan writer: grilling stays in the main thread, because the user answers there. Once it's done, a fresh sub-agent writes the plan file from the skeleton plan (step 10) and the issue, at the effort the user chose for planning, while the main thread stays on its own setting. It writes only the plan file, with the Edit and Write tools, so the user sees it as an IDE diff. Anything grilling didn't settle comes back as a question for the user; it never decides. The session makes any roadmap.md edit, and every later fix to the plan (review rounds) itself.
  - The main thread is the session, so no skill can set it. At the user's request it was set in PR A to Opus medium, and changed in PR B, when the table was revised, to `"model": "sonnet"` and `"effortLevel": "high"` (both keys in Claude Code's settings schema). Project settings override a user's top-level ones, but a per-model `effortLevel` in a user's own `~/.claude/settings.json` (which `/effort` saves) may still win; that's the user's own file to change. The user's file has per-model entries only for Opus, so Sonnet takes the project's high.
- **`implementation-plan` can start `grill-with-docs`, and a session can start `wait-what`** (user, 2026-12-31): both were user-only, so the skills that call them would be refused. Found during PR C and fixed at its review, outside the numbered steps.
- **Close-out puts no prompt on the clipboard**, and a slash command can't be chained after `/clear`, so the prompt stays alone in a code block (user, 2026-12-31).
- **Delta's pause:** #114's plan says not to start #207 before the slot rename, and until step 12 only that plan holds the pause. Step 12 marks delta's row "pause requested".
- **Waived at review, not to be raised again** (user): trimming the real-use rule in implementation-plan and execute-plan to pointers; `MODELS.md` row 1 repeating `.claude/settings.json`'s values; the roadmap-shipping rule sitting in Close-out; "one session per PR" said in more than one place in execute-plan; two ways to test that a plan is merged; renaming `checkout_slot` to `checkout_kind`; plan 129's "four commands"; a title and URL for "added to #235"; a `README.md` pointer to `/ports`; dropping the Mongo row; roadmap.md's ownership exception naming only "the files its plan's steps list"; Close-out not knowing about delta's pause before step 12; `WORKFLOW.md` restating how `implementation-plan` picks between resuming and starting fresh; execute-plan's "PR loop" heading and its Preflight "steps 2 and 3"; the handoff's update triggers not naming the push, triage or merge; WORKFLOW's Grill item and `/wait-what` line; TEMPLATE.md's promise placeholder; implementation-plan's frontmatter description; the durable-item decision above not naming the last-PR exception; Close-out not updating the handoff; a note found after a plan's last merge reaching no plan unless another ticket needs it; a slot's handoff showing as untracked in a main checkout that lacks the `.gitignore` line; the commit hook (`git-permission-hook.sh prompt`) also running on other sessions' messages and sub-agent reports, where it can clear an approval or create one from their text (found by step 15's lookahead in the Claude Code hooks docs, not run live); two ticket numbers in these Decisions without a title and URL; `implementation-plan` saying only the user calls `wait-what`; a new PR's branch creation described in both "Resuming" and PR loop step 1; "Resuming" not naming older plans' handoff sections for the no-file case; resuming a plan with no handoff file having no stated next action; `implementation-plan` repeating two sentences from `execute-plan`'s "Resuming"; a split lane entry not checking for a pause (a lane pauses after a whole ticket); `prime-orch`'s "an empty one says none" and the table sections; the mod's `register` having no TSDoc; `ports` and `status` each formatting a URL; the `/ports` script running on every render, and its rows having no `key` (user, 2026-12-31, PR E's Kilo review); all five candidates of the end-of-plan architecture scan (one reader for Prime's state file, the session lifecycle in its own doc, one port table, the handoff naming its checkout, model rows by role name only) and 2d's rerun rule being said twice (PR F's review) (user, 2026-12-31).
- **PR D's review** (user, 2026-12-31): two of Kilo's suggestions on #235 PR D: /prime-orch, lane pauses and the slot check-in (https://github.com/kyleboehlen/beacon/pull/246) are PR E's work, outside the numbered steps. Step 15's manual test no longer asks for something "The check-in" already records, and `.agents/skills/CREDITS.md`, "Beacon skills", names `edit-wt`, `scratch` and `show-me`.
- **Another ticket between two PRs** (user, 2026-12-31; found at PR C's review): the lane's bullet wins. Where a bullet splits a ticket around another, as alpha's does (Require Playwright e2e tests now, starting with the rules wizard https://github.com/kyleboehlen/beacon/issues/137, then Disabled controls stay focusable and announce they're unavailable https://github.com/kyleboehlen/beacon/issues/195, then the first ticket's PR D), merging the last PR a split entry names finishes that entry, and Close-out gives the lane's next one.
- **Sub-issues of a lane ticket** (user, 2026-12-31; found at PR C's review): a sub-issue that needs its own plan is listed in its lane in roadmap.md, as Name the color palette, then improve it https://github.com/kyleboehlen/beacon/issues/230 now is in echo's. A slot gets no prompt for a ticket no lane lists, and `/prime-orch` prompts are for the main checkout only. Where an entry has no plan or PR, as the UI audits don't, the lane says what to type and Close-out gives that (user, 2026-12-31, PR D's review).
- **Main moves off a merged branch** (user, 2026-12-31): Prime's own PRs leave the main checkout on a merged branch, where `/prime-orch` would read old skill text and an old roadmap. So its start-up fast-forwards main to `origin/master` when the tree is clean and the branch is `master` or has merged, then reads the skill again.
- No ADR. Each decision lives in the skill or script it governs.

## Docs to update
| Doc | Change | Step |
|---|---|---|
| `docs/worktrees.md` | Documents `worktree.sh where` and what it prints | 1 |
| `WORKFLOW.md` | "The sessions": every session starts on the model and effort `.claude/settings.json` sets, and a personal per-model effort may override it. Done in PR A with the settings change, at the user's request | PR A |
| `.agents/skills/execute-plan/SKILL.md` | A new "Close-out" section holds everything after a merge, including when roadmap.md changes ship; the PR loop, "Pull request" and "Ticket status" point to it | 2 |
| `WORKFLOW.md` | Step 9 (Merge), and the roadmap sentence in "Inside implementation-plan" item 4, point to execute-plan's Close-out | 2 |
| `.agents/skills/implementation-plan/SKILL.md` | The hand-off and the roadmap sentence in "Write the plan" point to execute-plan's Close-out | 2 |
| `.agents/skills/implementation-plan/TEMPLATE.md` | The PRs table's note says the Plan row may carry a roadmap.md edit, pointing to Close-out | 2 |
| `WORKFLOW.md` | Steps 6 (Review cycles) and 8 (Automated review) point to execute-plan's triage instead of restating it | 3 |
| `.agents/skills/implementation-plan/TEMPLATE.md` | Replaced in PR C (the live-notes row below). Was: a `## Session handoff` section with the fixed labels | 4 |
| `.agents/skills/execute-plan/SKILL.md` | Replaced in PR C. Was: "Session handoff" points to the template's labels instead of listing its own | 4 |
| `WORKFLOW.md` | Replaced in PR C. Was: the list of plan parts in "Inside implementation-plan" item 4 includes the session handoff | 4 |
| `.agents/skills/implementation-plan/TEMPLATE.md` | Each step block gains a `**Real-use checks (session):**` line, just before `**Manual tests (user):**`: the checks the session runs itself, never handed to the user | 5 |
| `.agents/skills/implementation-plan/SKILL.md` | The intro and the grill settle real-use checks; manual tests are only what a session can't do | 5 |
| `WORKFLOW.md` | "Inside implementation-plan", item 3 (Grill): real-use checks, and manual tests only for what a session can't do | 5 |
| `.agents/skills/execute-plan/SKILL.md` | 2a runs the step's real-use checks; 2e reports them above the manual tests | 5 |
| `WORKFLOW.md` | "Inside execute-plan", item 5 (Pause): shows the real-use checks run, and manual tests only for what a session can't do | 5 |
| `.agents/skills/tdd/SKILL.md` | "Beacon: real-use checks and manual tests": the session checks the running app, keyboard, announcements, reload, live HTTP and any changed script, skill or hook itself, and hands the user only what it can't do (never a screen-reader pass: the user has none) | 5 |
| `AGENTS.md` | The execute-plan bullet: the user's manual tests only when a step has any (PR B's review) | 5 |
| `.agents/skills/CREDITS.md` | The `tdd` row names real-use checks (PR B's review) | 5 |
| `.agents/skills/implementation-plan/TEMPLATE.md` | The per-PR Definition of done gains "Real-use checks for the PR's steps run by the session" (PR B's review) | 5 |
| `.agents/skills/execute-plan/SKILL.md`, `.agents/skills/implementation-plan/SKILL.md`, `TEMPLATE.md`, `WORKFLOW.md`, `.gitignore` | Live notes move to a gitignored handoff file; the template loses its handoff section. Replaces what steps 4 and 6 said | 6, PR C review |
| `.agents/skills/execute-plan/SKILL.md`, `WORKFLOW.md` | A session resuming a PR under way expects its unfinished work and leaves the ticket where it is | PR C review |
| `.agents/skills/execute-plan/SKILL.md` | Close-out gives the prompt to type after `/clear` | 7 |
| `.agents/skills/implementation-plan/SKILL.md` | The hand-off ends with close-out's prompt after the plan PR merges | 7 |
| `WORKFLOW.md` | One rule: a session ends when its PR merges, and hands off with a prompt for after `/clear` | 7 |
| `.agents/skills/execute-plan/SKILL.md` | Triage: findings that show the plan is wrong are fixed in the plan | 8 |
| `.agents/skills/implementation-plan/SKILL.md` | Load step: resume a merged or started plan | 9 |
| `WORKFLOW.md` | "Inside implementation-plan", item 1 (Load): resumes a merged or started plan | 9 |
| `.agents/skills/implementation-plan/SKILL.md` | Grill step: skeleton plan and handoff after each round | 10 |
| `WORKFLOW.md` | "Inside implementation-plan", items 3 (Grill) and 5 (Hand off): the branch and skeleton plan come at the grill, and the hand-off only commits | 10 |
| `.agents/skills/prime-orch/SKILL.md`, `STATE.md` | New: starting up, recording Prime's name, the state template and keeping it current | 11 |
| `.agents/skills/prime-orch/SKILL.md`, `STATE.md` | A pause request is marked in the slot's row, and set to paused when the lane reports; "pause requested" is one of the template's Status values | 12 |
| `.agents/skills/execute-plan/SKILL.md` | Close-out reads Prime's state for a pause on a lane's last PR | 12 |
| `.agents/skills/prime-orch/SKILL.md` | Prime's role, including owning tickets outside the lanes | 13 |
| `WORKFLOW.md` | "The sessions", the Prime bullet: points to `/prime-orch`, no longer "always on master" | 13 |
| `docs/worktrees.md` | Slots never switch to `master` because it belongs to main and slots branch from `origin/master`, not because main always has it checked out; the next sentence ("the skills branch from `origin/master` for this reason") is reworded so it isn't circular | 13 |
| `.agents/skills/execute-plan/SKILL.md`, `.agents/skills/implementation-plan/SKILL.md` | Their own reasons ("`master` is checked out in the main checkout", "a dev worktree slot can't check `master` out") are dropped; they point to `docs/worktrees.md` instead | 13 |
| `.agents/skills/prime-orch/SKILL.md` | When Prime restarts outside close-out; start-up first gets main onto the latest code | 14 |
| `.agents/skills/execute-plan/SKILL.md` | Close-out's row for a ticket outside the lanes becomes `/prime-orch`, then `/execute-plan`, in main only; split entries, listed sub-issues and two-command prompts | 14 |
| `WORKFLOW.md` | "The sessions", the Lanes bullet: a new or cleared slot session checks in with Prime | 15 |
| `.agents/DOCS-INDEX.md` | WORKFLOW's "Governs" cell mentions the sessions and the check-in (only if the Docs axis finds it out of date) | 15 |
| `.agents/skills/prime-orch/SKILL.md` | How Prime handles a check-in | 16 |
| `docs/worktrees.md` | Documents `worktree.sh ports`, what it prints and where it refuses | 17 |
| `.agents/skills/ports/README.md` | New: what the `/ports` mod does, that it draws `worktree.sh ports`, and how to check it | 18 |
| `.agents/DOCS-INDEX.md` | The Architecture table lists the mod's README (its re-scan of `*README.md` would find it), and `docs/worktrees.md`'s "Governs" cell mentions `/ports` | 18 |
| `docs/worktrees.md` | "Working in a slot", the Browser bullet: `/ports` lists the slot's URLs | 18 |
| `AGENTS.md` | "Skills live in `.agents/skills/`" also says the folder holds Beacon's mods (`ports`), each with a README instead of a `SKILL.md` | 18 |
| `.agents/MODELS.md` | New: the numbered table of every role's model and effort (Decisions, "Models and effort per role"), the one place to tune them; row 1 says it's set in `.claude/settings.json` | 19 |
| `.agents/DOCS-INDEX.md` | Lists `MODELS.md` in the Rules table | 19 |
| `WORKFLOW.md` | "The sessions", the Model and effort bullet: the main thread and every sub-agent run on the model and effort `.agents/MODELS.md` gives their row | 19 |
| `.agents/skills/execute-plan/SKILL.md` | The lookahead, a new test-container sub-agent and the verifier each point to their `MODELS.md` row; the verifier no longer runs the containers | 20 |
| `WORKFLOW.md` | "Inside execute-plan", item 4: a test-container sub-agent runs the containers, in parallel with the verifier's review; item 5's rerun wording follows | 20 |
| `.agents/MODELS.md` | Row 10 is the "Fact-finder", set in `grilling` and `execute-plan`; a sub-agent with no row runs on the main thread's by default | 20 |
| `.agents/skills/beacon-code-review/SKILL.md` | Each check's sub-agent points to its `MODELS.md` row | 21 |
| `.agents/skills/CREDITS.md` | The `beacon-code-review` row names that change | 21 |
| `.agents/skills/implementation-plan/SKILL.md` | "Write the plan": a plan-writer sub-agent writes the file, with its brief and its `MODELS.md` row | 22 |
| `WORKFLOW.md` | "Inside implementation-plan", item 4 (Write the plan): a sub-agent writes it | 22 |
| `.agents/skills/CREDITS.md` | "Beacon skills" names `edit-wt`, `scratch` and `show-me` | PR D review, in PR E |
| `.agents/skills/grill-with-docs/SKILL.md`, `.agents/skills/wait-what/SKILL.md`, `.agents/skills/CREDITS.md` | The model may start `grill-with-docs` and `wait-what`, and their credit rows say so | PR C review |
| `.agents/skills/grilling/SKILL.md`, `.agents/skills/improve-codebase-architecture/SKILL.md`, `.agents/skills/codebase-design/DESIGN-IT-TWICE.md` | Each sub-agent they spawn points to its `MODELS.md` row | 23 |
| `.agents/skills/CREDITS.md` | The `grilling`, `codebase-design` and `improve-codebase-architecture` rows name that change | 23 |
| `.aiassistant/plans/roadmap.md` | The starship rename also waits for #241 (Lean docs: a plain-English docs check, DOCS-INDEX as a router, and a pre-push check of changed docs https://github.com/kyleboehlen/beacon/issues/241) to close | PR F review |

## Accessibility requirements
N/A: no step touches a `.vue` file.

## PRs
Smallest possible PRs, in merge order. Each one merges to `master` on its own and leaves it green and shippable. The Plan row is this plan, plus any roadmap.md edit (see Decisions); the code PRs are lettered from A.

| PR | Steps | Branch | Merges after | Review risk |
|---|---|---|---|---|
| Plan | this file, plus roadmap.md's Lanes section (#235 before the rename, and #235's exception to alpha's file ownership) | `235-fresh-sessions-plan` | — | standard |
| A — `worktree.sh where`, plus the session defaults and the plan's PRs E and F, all at the user's request | 1, plus `.claude/settings.json`'s defaults and its WORKFLOW pointer (Decisions, "Models and effort per role") and the text of PRs E and F | `235-fresh-sessions-a` | Plan | standard |
| B — One close-out, one triage, fixed handoff labels, real-use checks in the template (docs only, no behavior change), plus the main thread's new default and the revised models table, at the user's request | 2–5, plus `.claude/settings.json`'s new defaults and this plan's revised "Models and effort per role" | `235-fresh-sessions-b` | A | standard |
| C — Hand-off prompts and resuming plans | 6–10 | `235-fresh-sessions-c` | B | standard |
| D — `/prime-orch`, pauses and the check-in | 11–16 | `235-fresh-sessions-d` | C | standard |
| E — `worktree.sh ports` and a `/ports` pane, plus two suggestions from PR D's review (Decisions, "PR D's review") | 17–18 | `235-fresh-sessions-e` | D | standard |
| F — One models table, every sub-agent on its row, and a plan-writer sub-agent | 19–23 | `235-fresh-sessions-f` | E | standard |

## Steps
Smallest possible commits: one behavior or one refactor move per step. No test container covers scripts, skills, hooks or mods. Every step still leaves every required container green. The session runs every real-use check itself. Only typing in the interface is left to the user, because a session can't type into its own: `/clear` in steps 11, 13 and 15, and `/ports` and Esc in step 18.

### Step 1 — `worktree.sh where` (PR A)
**Goal:** `.agents/scripts/worktree.sh where` prints `<kind> <main checkout path>` on one line and exits 0 in every checkout (extra arguments print usage and exit 2). The kind is `main`, the slot's name, or `other` for a linked worktree that isn't a slot.

**Files:** `.agents/scripts/worktree.sh` (a `where` command in `usage()` and the `case`; `checkout_slot`'s non-slot branch becomes reachable as `other` without changing what `env` does), `docs/worktrees.md`

**Seams (pre-agreed):**
- The `where` command's output line. Catches the wrong kind or path in each checkout type. Misses callers that parse it wrongly (steps 12 and 15 check their own).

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
- an initialized slot → `<slot name> <path>`
- a subfolder of a slot → `<slot name> <path>`
- a throwaway `git worktree add` folder that isn't a slot → `other <path>`, exit 0

Before removing the throwaway folder, run `worktree.sh env` in it and check it still refuses (the linked-worktree-but-not-a-slot error, exit 1): that's the behaviour the `checkout_slot` change could break. Then remove it, and run `worktree.sh env` and `status` in main and in a slot and check they behave as before.

**Manual tests (user):** none; the session runs every check above.

**Suggested commit message:** #235 Add worktree.sh where: which checkout this is, and where main is

### Step 2 — One close-out section (PR B)
**Goal:** a new `## 5. Close-out (after each merge)` section of execute-plan holds everything that happens after a PR merges: the ticket moving, Prime updating the Lanes section, which PR or ticket comes next, and when roadmap.md changes ship (a change found while planning ships in the plan PR, one found while executing in the last PR). Nothing behaves differently: the two roadmap rules it brings together already apply at different times.

**Files:**
- `.agents/skills/execute-plan/SKILL.md`: the new section 5. PR loop step 4, "Pull request" step 8 and "Ticket status"'s roadmap sentence point to it.
- `WORKFLOW.md`: step 9, and the roadmap sentence in "Inside implementation-plan" item 4 ("Roadmap order changes go in the same change"), point to it.
- `.agents/skills/implementation-plan/SKILL.md`: the hand-off's "`execute-plan` starts only after this PR merges" and the roadmap sentence in "Write the plan" point to it.
- `.agents/skills/implementation-plan/TEMPLATE.md`: the PRs table's note says the Plan row may carry a roadmap.md edit, pointing to Close-out.
- Because the Plan row may carry a roadmap.md edit, "plan only", "committed alone" and "plan-only PR" become "with no code" or "plan PR" in WORKFLOW steps 3 and 5, WORKFLOW's and execute-plan's Preflight, and implementation-plan's hand-off (added during PR B, when the step was done).

**Seams (pre-agreed):**
- execute-plan's Close-out section, the one copy. Catches the after-merge rules drifting apart. Misses behavior (step 7 adds it).

**Automated tests** (one line per container):
- `beacon-vitest`: N/A (docs only)
- `beacon-xunit`: N/A (docs only)
- `beacon-http-test-dev`: N/A (docs only)
- `beacon-playwright`: N/A (docs only)

**Error codes:** N/A

**Accessibility:** N/A

**Docs:** execute-plan, WORKFLOW, implementation-plan, TEMPLATE.md, as listed

**Real-use checks (session):** `grep -n -i -E "user merges|after .*merge|next PR|next ticket|roadmap" WORKFLOW.md .agents/skills/*/SKILL.md .agents/skills/implementation-plan/TEMPLATE.md` finds each after-merge rule, and each rule for when roadmap.md changes ship, only in Close-out. Any other such hit is a pointer to Close-out; hits that aren't those rules (such as "where the issue sits in the phase order") are ignored.

**Manual tests (user):** none.

**Suggested commit message:** #235 Write what happens after a merge once, in execute-plan's Close-out

### Step 3 — Triage written once (PR B)
**Goal:** WORKFLOW step 6 points to execute-plan's section 3 step 3 for how `beacon-code-review` findings are triaged, and WORKFLOW step 8 points to execute-plan's "Pull request" steps 3–7 for the PR's review comments (the automated review and CodeRabbit), instead of restating either.

**Files:** `WORKFLOW.md`

**Seams (pre-agreed):**
- execute-plan's section 3 step 3 and "Pull request" steps 3–7, one copy for each review. Catches WORKFLOW's triage text drifting from execute-plan's. Misses nothing new (no behavior change).

**Automated tests** (one line per container):
- `beacon-vitest`: N/A (docs only)
- `beacon-xunit`: N/A (docs only)
- `beacon-http-test-dev`: N/A (docs only)
- `beacon-playwright`: N/A (docs only)

**Error codes:** N/A

**Accessibility:** N/A

**Docs:** `WORKFLOW.md`

**Real-use checks (session):** WORKFLOW steps 6 and 8 keep only what execute-plan doesn't say (for example, that Kilo reviews every push using `REVIEW.md`) and point to execute-plan for the rest.

**Manual tests (user):** none.

**Suggested commit message:** #235 WORKFLOW points to execute-plan for review triage

### Step 4 — Fixed handoff labels (PR B)
**Replaced in PR C** (Decisions, "Live notes stay out of git"). The rest of this step is the record of what PR B shipped.

**Goal:** TEMPLATE.md ends with a `## Session handoff` section with fixed labels:
- **Where:** PR, branch, step in progress and what's done in it, last commit
- **Next action**
- **Waiting on the user**
- **Decisions:** ones not recorded elsewhere in the plan yet
- **Promises to other lanes**
- **After this PR merges**

execute-plan's "Session handoff" paragraph points to these labels instead of listing its own four. Its four items all fit under the new labels, so nothing is dropped. The list of plan parts in WORKFLOW's "Inside implementation-plan" item 4 adds the session handoff; implementation-plan's "Write the plan" already says to use TEMPLATE.md, so it needs no edit.

**Files:** `.agents/skills/implementation-plan/TEMPLATE.md`, `.agents/skills/execute-plan/SKILL.md`, `WORKFLOW.md`

**Seams (pre-agreed):**
- The template's handoff section, the one copy of the labels. Catches plans inventing their own labels. Misses plans written before (they keep theirs until next edited).

**Automated tests** (one line per container):
- `beacon-vitest`: N/A (docs only)
- `beacon-xunit`: N/A (docs only)
- `beacon-http-test-dev`: N/A (docs only)
- `beacon-playwright`: N/A (docs only)

**Error codes:** N/A

**Accessibility:** N/A

**Docs:** TEMPLATE.md, execute-plan, `WORKFLOW.md`

**Real-use checks (session):** this plan's own handoff already uses the labels; check it matches the template word for word.

**Manual tests (user):** none.

**Suggested commit message:** #235 Give the plan's session handoff fixed labels

### Step 5 — Every plan step lists the checks the session runs (PR B)
**Goal:** TEMPLATE.md's step block gains a `**Real-use checks (session):**` line, just before `**Manual tests (user):**`: the checks the session runs itself, never handed to the user. Manual tests then hold only what a session can't do. This plan's steps already use the line in that place. The docs that settle and run a step's checks follow the template (widened by the user during PR B, 2026-12-31, after the lookahead found they'd disagree with it):
- `implementation-plan` settles real-use checks in the grill, next to manual tests, which become only what a session can't do (typing into Claude Code's own prompt; the user has no screen reader, so announcements are a session check);
- WORKFLOW's grill list says the same;
- `execute-plan` runs the step's real-use checks in 2a, and 2e reports what each showed, above the manual tests.

**Files:**
- `.agents/skills/implementation-plan/TEMPLATE.md`: the step block.
- `.agents/skills/implementation-plan/SKILL.md`: the intro's list of decisions a step needs, and the grill's Manual tests bullet, split into Real-use checks and Manual tests.
- `WORKFLOW.md`: "Inside implementation-plan", item 3 (Grill), the Manual tests bullet, and "Inside execute-plan", item 5 (Pause).
- `.agents/skills/execute-plan/SKILL.md`: 2a and 2e, and the PR body in "Pull request" step 2 lists the real-use checks run. From PR B's review: the frontmatter description, "Ticket status"'s In Testing row and 2e's gate say manual tests happen only when a step has any.
- `.agents/skills/tdd/SKILL.md`: "Beacon: manual tests" becomes "Beacon: real-use checks and manual tests", and the report in "Beacon: commits only with the codeword" lists the real-use checks (found by this step's own grep). Its running-app bullet drops "Rider start config" (a session uses the `frontend-dev` service), and a bullet for running a changed script, skill or hook is added.
- From PR B's review: `AGENTS.md`'s execute-plan bullet (manual tests only when a step has any), `.agents/skills/CREDITS.md`'s `tdd` row, TEMPLATE's Definition of done (a real-use item), and WORKFLOW's Pause item (manual test results, if there were any).

**Seams (pre-agreed):**
- The template's step block. Catches plans that hand the user a check the session could run. Misses plans written before (they keep their own blocks until next edited).
- execute-plan's 2a and 2e. Catch a real-use check written into a plan and never run.

**Automated tests** (one line per container):
- `beacon-vitest`: N/A (docs only)
- `beacon-xunit`: N/A (docs only)
- `beacon-http-test-dev`: N/A (docs only)
- `beacon-playwright`: N/A (docs only)

**Error codes:** N/A

**Accessibility:** N/A

**Docs:** TEMPLATE.md, implementation-plan, `WORKFLOW.md`, execute-plan, tdd

**Real-use checks (session):** `grep -n "Real-use checks (session)\|Manual tests (user)" .agents/skills/implementation-plan/TEMPLATE.md` shows the new line directly before the Manual tests line, with the same label this plan uses. `grep -n -i "manual test\|real-use" WORKFLOW.md .agents/skills/*/SKILL.md` finds no place that still hands the user a check a session can run.

**Manual tests (user):** none.

**Suggested commit message:** #235 Every plan step lists the checks the session runs itself

### Step 6 — Live notes stay out of git (PR C)
**Replaced at PR C's review** (Decisions, "Live notes stay out of git"). The step first shipped as "write 'After this PR merges' before the merge" (`b0ad8c8`), and the review's findings showed that design couldn't work.

**Goal:** execute-plan keeps a session's live notes in the main checkout's `.aiassistant/handoff/<issue>.md`, gitignored, with its labels defined once in "Session handoff". No line in the plan predicts what comes after the merge. implementation-plan and WORKFLOW point to it, TEMPLATE.md has no handoff section, and older plans' sections are read as notes.

**Files:** `.agents/skills/execute-plan/SKILL.md`, `.agents/skills/implementation-plan/SKILL.md`, `TEMPLATE.md`, `WORKFLOW.md`, `.gitignore`

**Seams (pre-agreed):**
- The handoff file. Catches a session's position being lost, and notes dirtying the tree or a stamp. Misses a slot session that isn't allowed to write outside its own folder (Decisions).

**Automated tests** (one line per container):
- `beacon-vitest`: N/A (skill text)
- `beacon-xunit`: N/A (skill text)
- `beacon-http-test-dev`: N/A (skill text)
- `beacon-playwright`: N/A (skill text)

**Error codes:** N/A

**Accessibility:** N/A

**Docs:** execute-plan, implementation-plan, TEMPLATE.md, `WORKFLOW.md`

**Real-use checks (session):** `git check-ignore .aiassistant/handoff/235.md` succeeds, writing the file leaves `git status` unchanged, and `grep -rn -i "after this pr merges" .agents WORKFLOW.md` finds nothing.

**Manual tests (user):** none.

**Suggested commit message:** #235 Keep a session's live notes out of git

### Step 7 — Close-out gives the prompt to type after `/clear` (PR C)
**Goal:** after the user says a PR merged, close-out works out what comes next from the plan and roadmap.md on `origin/master` and from GitHub. For the last PR, it checks the lane in roadmap.md, blocked-by links, and whether `origin/master:.aiassistant/plans/<n>-*.md` exists. Then it ends the reply with "Type `/clear`, then:" and the prompt alone in a code block:

| What just merged | The prompt |
|---|---|
| The plan PR, or a code PR with more left, of a lane's ticket | `/execute-plan <plan path>` |
| The last PR of a lane's ticket | `/implementation-plan <next ticket>` if it has no merged plan, else `/execute-plan <its plan path>` |
| Any PR of a ticket outside the lanes (Prime's own), the plan PR included | `/execute-plan <plan path>` while PRs remain; nothing after the last PR. Step 14 adds `/prime-orch` first, once it exists |

When the next ticket has to wait (a blocked-by link, or a condition written in its lane), there's no prompt: close-out says what it's waiting for, so the lane keeps its order (user, 2026-12-31).
Step 12 adds the pause case. WORKFLOW gets the one rule that sums it up: a session ends when its PR merges, and hands off with the prompt to type after `/clear`. Both skills stay user-only (`disable-model-invocation`), so the user types the prompt.

**Files:** `.agents/skills/execute-plan/SKILL.md` (Close-out), `.agents/skills/implementation-plan/SKILL.md` (its hand-off ends with close-out's prompt after the plan PR merges), `WORKFLOW.md` (the rule)

**Seams (pre-agreed):**
- The close-out reply's last lines. Catches a missing or wrong prompt. Misses whether the user actually types `/clear` (their choice).

**Automated tests** (one line per container):
- `beacon-vitest`: N/A (skill text)
- `beacon-xunit`: N/A (skill text)
- `beacon-http-test-dev`: N/A (skill text)
- `beacon-playwright`: N/A (skill text)

**Error codes:** N/A

**Accessibility:** N/A

**Docs:** execute-plan, implementation-plan, `WORKFLOW.md`

**Real-use checks (session):** before PR C's stamp, walk the new Close-out against this plan for each row:
- after PR C merges → `/execute-plan .aiassistant/plans/235-fresh-sessions.md`;
- after PR D, with PRs E and F left → `/execute-plan .aiassistant/plans/235-fresh-sessions.md` (step 14 adds `/prime-orch` first);
- after PR E, with PR F left → `/execute-plan .aiassistant/plans/235-fresh-sessions.md` (step 14 adds `/prime-orch` first);
- after PR F, the last PR of a ticket outside the lanes → no `/execute-plan` (step 14 adds `/prime-orch`);
- after the last PR of a lane's ticket, using delta's lane as the example → its next ticket's prompt.

**Manual tests (user):** none.

**Suggested commit message:** #235 Close-out ends with the prompt to type after /clear

### Step 8 — Findings that show the plan is wrong are fixed in the plan (PR C)
**Goal:** execute-plan's triage (section 3 step 3 and "Pull request" step 4) says: a Kilo or `beacon-code-review` finding that shows the plan is wrong, stale or missing something (the issue's wording) is triaged as usual. If the user accepts it, the plan file is fixed in the same PR and the code follows the plan. A finding is never waived because the plan says otherwise.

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

### Step 9 — `/implementation-plan` resumes a plan (PR C)
**Goal:** implementation-plan's load step checks, in order:
1. If `origin/master:.aiassistant/plans/<n>-*.md` exists, it says the plan is merged and gives `/execute-plan <path>`, and stops.
2. If a `<n>-*-plan` branch exists (locally or on origin) or a plan PR is open, it switches to the branch, reads the handoff file, and checks it against git and GitHub (git and GitHub win). Then it tells the user where it's resuming and continues from the next action.
3. Otherwise it starts fresh.

A plan branch with no plan file yet (such as one made when a slot was set up) starts fresh on that branch, brought up to `origin/master` first.

**Files:** `.agents/skills/implementation-plan/SKILL.md`, `WORKFLOW.md` ("Inside implementation-plan", item 1)

**Seams (pre-agreed):**
- The load step's three outcomes. Catches a second plan being written for an issue. Misses a plan file on a branch named outside the convention.

**Automated tests** (one line per container):
- `beacon-vitest`: N/A (skill text)
- `beacon-xunit`: N/A (skill text)
- `beacon-http-test-dev`: N/A (skill text)
- `beacon-playwright`: N/A (skill text)

**Error codes:** N/A

**Accessibility:** N/A

**Docs:** implementation-plan, `WORKFLOW.md`

**Real-use checks (session):** walk the three cases against this repo:
- #235: its plan is merged, after the Plan PR.
- A throwaway local branch `9999-resume-check-plan` that the session creates and deletes afterwards.
- An issue with no plan.

**Manual tests (user):** none.

**Suggested commit message:** #235 implementation-plan resumes a plan that's merged or started

### Step 10 — Skeleton plan and a handoff after every grilling round (PR C)
**Goal:** when grilling starts, implementation-plan writes a skeleton plan from TEMPLATE.md with what's decided so far, on the plan branch, which it now creates at that point instead of at hand-off. After each grilling round it records the decisions in the skeleton, uncommitted, and overwrites the handoff file (rounds done, the next questions), so a session that is cleared or dies mid-grilling loses nothing.

**Files:** `.agents/skills/implementation-plan/SKILL.md` (steps 3–5: the branch is created at step 3, so step 5 only commits on it), `WORKFLOW.md` ("Inside implementation-plan", items 3 and 5)

**Seams (pre-agreed):**
- The skeleton plan file in the slot's working tree. Catches lost grilling answers. Misses answers given in the middle of a round (the handoff updates per round).

**Automated tests** (one line per container):
- `beacon-vitest`: N/A (skill text)
- `beacon-xunit`: N/A (skill text)
- `beacon-http-test-dev`: N/A (skill text)
- `beacon-playwright`: N/A (skill text)

**Error codes:** N/A

**Accessibility:** N/A

**Docs:** implementation-plan, `WORKFLOW.md`

**Real-use checks (session):** none beyond review; the next plan written after PR C merges uses it.

**Manual tests (user):** none.

**Suggested commit message:** #235 implementation-plan writes the plan and its handoff as grilling goes

### Step 11 — `/prime-orch` starts Prime from its state file (PR D)
**Goal:** a user-typed `/prime-orch` skill starts Prime from `.aiassistant/prime/state.md`. On start-up it does these, in order:
- reads its own name and ref from ListAgents and writes them into the state file, creating the file from `STATE.md` if it's missing;
- checks every fact in the state before relying on it, because it may no longer be true: against git, `gh pr list` and the board, and by asking the slot or the user about what those can't show; where they disagree, git and GitHub win and the file is fixed;
- lists the sessions with ListAgents and asks each slot that hasn't checked in since the restart where it stands; a session it can't match to a slot gets named to the user;
- reports to the user where it's picking up: slots, watch list, what's waiting on the user.

From then on it overwrites the state file after any change: a slot reporting (a check-in or a pause), a pause request, a PR opening or merging, a watch-list item firing, or a decision by the user.

**Files:**
- `.agents/skills/prime-orch/SKILL.md`, with `disable-model-invocation: true`. This step adds only the start-up and state sections.
- `.agents/skills/prime-orch/STATE.md`: the template. Its sections are Updated; Prime session `<name> [<ref>]`; Restart when; Prime's open PRs; Slots (Session, Status, Ticket and PR now, Waiting on, Last heard); Watch list; Waiting on the user; Decisions not recorded elsewhere; Older items. Lane order is a pointer to roadmap.md's Lanes, never a copy. Its first line says every fact in it is checked before it's relied on.
- `.gitignore`: `.aiassistant/prime/`

The one-off move of today's `.aiassistant/plans/drafts/prime-state.md` into `.aiassistant/prime/state.md` is done once by the session in this step, not written into the skill.

**Seams (pre-agreed):**
- The state file's Prime session line. Catches slots messaging a dead or renamed Prime. Misses a Prime that never ran `/prime-orch` (the hook says so, step 15).
- The state template. Catches state Prime would otherwise keep only in its context.

**Automated tests** (one line per container):
- `beacon-vitest`: N/A (skill text)
- `beacon-xunit`: N/A (skill text)
- `beacon-http-test-dev`: N/A (skill text)
- `beacon-playwright`: N/A (skill text)

**Error codes:** N/A

**Accessibility:** N/A

**Docs:** `.agents/skills/prime-orch/SKILL.md`, `STATE.md`

**Real-use checks (session):** `git check-ignore .aiassistant/prime/state.md` succeeds, and the moved state file matches the draft.

**Manual tests (user):**
1. **Do:** after step 11's commit, in Prime's terminal (`~/RiderProjects/beacon`), type `/rename beacon prime` (an AI-generated title doesn't survive `/clear`), then `/clear`, then `/prime-orch` → **Expect:** it writes its own name into `.aiassistant/prime/state.md` and reports where it's picking up (slots, watch list, what's waiting on you) without you re-explaining anything. Then type `/execute-plan .aiassistant/plans/235-fresh-sessions.md` to carry on with PR D.

**Suggested commit message:** #235 Add /prime-orch's start-up and its gitignored state file

### Step 12 — A pause request lives in Prime's state (PR D)
**Goal:** when Prime asks a lane to pause, `/prime-orch` has it mark that slot's row "pause requested" in its state file. On a lane's last PR, close-out (step 7) reads the slot's row from the main checkout's `.aiassistant/prime/state.md`, found with `worktree.sh where`, before choosing a prompt. If the row says "pause requested", close-out gives no prompt and tells Prime the lane is paused and clean, and Prime sets the row to "paused". Close-out skips the check when `where` prints `main`. Prime lifts a pause by editing the row and giving the lane its next prompt.

**Files:** `.agents/skills/prime-orch/SKILL.md` (pausing a lane), `.agents/skills/prime-orch/STATE.md` ("pause requested" among the Slots table's Status values: working, waiting, pause requested, paused), `.agents/skills/execute-plan/SKILL.md` (Close-out: the pause check and its row in the table)

**Seams (pre-agreed):**
- The slot's row in Prime's state file. Catches a pause lost to a `/clear`, or a pause that would dirty the lane's working tree. Misses a lane whose Prime state file is missing (close-out then gives the normal prompt and says it couldn't check for a pause).

**Automated tests** (one line per container):
- `beacon-vitest`: N/A (skill text)
- `beacon-xunit`: N/A (skill text)
- `beacon-http-test-dev`: N/A (skill text)
- `beacon-playwright`: N/A (skill text)

**Error codes:** N/A

**Accessibility:** N/A

**Docs:** `.agents/skills/prime-orch/SKILL.md`, `STATE.md`, execute-plan

**Real-use checks (session):** mark a paused slot's row (charlie) "pause requested" and walk Close-out for a last PR from charlie's checkout: no prompt, tell Prime, row becomes "paused". Then clear the mark and get the normal prompt. Walk it from the main checkout: no pause check.

**Manual tests (user):** none.

**Suggested commit message:** #235 A lane's pause lives in Prime's state, and close-out honours it

### Step 13 — `/prime-orch` loads Prime's role (PR D)
**Goal:** `/prime-orch` also loads Prime's role, and is the one place that states it:
- coordinate the lanes, and keep the roadmap's Lanes section current;
- answer questions, and do small tasks as the smallest possible PR;
- own tickets outside the lanes (such as #235), with a branch for each PR;
- never plan, implement or commit a lane's ticket;
- never ask a slot to do what was denied here;
- flag file overlaps between lanes.

Git and Rider rules are pointers to `CLAUDE.md`, and PR and ticket-link rules are pointers to WORKFLOW.md's "Rules across every stage", not copies. WORKFLOW's Prime bullet points to `/prime-orch` instead of restating the role, and no longer says "always on master". Because main can now be on a branch, `docs/worktrees.md` gives a reason for "slots never switch to `master`" that always holds: `master` belongs to main, and slots branch from `origin/master`. Its next sentence, which says the skills branch from `origin/master` "for this reason", is reworded so it isn't circular. execute-plan's PR loop step 1 ("`master` is checked out in the main checkout") and implementation-plan's hand-off ("a dev worktree slot can't check `master` out") drop their own reasons and point there.

**Files:** `.agents/skills/prime-orch/SKILL.md` (role section), `WORKFLOW.md` ("The sessions", the Prime bullet), `docs/worktrees.md`, `.agents/skills/execute-plan/SKILL.md` (PR loop step 1), `.agents/skills/implementation-plan/SKILL.md` (hand-off)

While in `WORKFLOW.md`, re-wrap lines 85 and 96, which run past 120 columns (left from PR C, user agreed).

**Seams (pre-agreed):**
- The skill's role section. Catches a restarted Prime that has forgotten its limits. Misses rules only in the user's memory files (those load on their own).

**Automated tests** (one line per container):
- `beacon-vitest`: N/A (skill text)
- `beacon-xunit`: N/A (skill text)
- `beacon-http-test-dev`: N/A (skill text)
- `beacon-playwright`: N/A (skill text)

**Error codes:** N/A

**Accessibility:** N/A

**Docs:** `.agents/skills/prime-orch/SKILL.md`, `WORKFLOW.md`, `docs/worktrees.md`, execute-plan, implementation-plan

**Real-use checks (session):** WORKFLOW's Prime bullet no longer says "always on master" or restates the role, and `grep -rn "checked out in the main checkout\|stays checked out in main\|can't check .master. out" docs .agents WORKFLOW.md` finds nothing.

**Manual tests (user):**
1. **Do:** after step 13's commit, in Prime's terminal, type `/clear`, then `/prime-orch`, then ask "what are your rules?" → **Expect:** it gives the role above and points to `CLAUDE.md` and WORKFLOW.md for the rest. Then type `/execute-plan .aiassistant/plans/235-fresh-sessions.md` to carry on with PR D.

**Suggested commit message:** #235 /prime-orch loads Prime's role

### Step 14 — Prime restarts with its role and its plan (PR D)
**Goal:** Prime always restarts with `/clear`, then `/prime-orch`, after first updating its state file. Close-out also covers split entries and sub-issues, and `/prime-orch` starts from the latest code (Decisions).
- After one of Prime's own PRs merges, close-out's row for a ticket outside the lanes (step 7) becomes `/prime-orch`, then `/execute-plan <plan path>` while PRs remain, and `/prime-orch` alone after the last PR.
- After a big coordination event (such as the rename), `/prime-orch`'s restart section gives the same prompt, plus `/execute-plan <plan path>` if one of Prime's own plans is in progress.

**Files:** `.agents/skills/prime-orch/SKILL.md` (restart section, and the start-up step that gets main onto the latest code), `.agents/skills/execute-plan/SKILL.md` (Close-out: the rows for tickets outside the lanes, split entries, sub-issues and two-command prompts)

**Seams (pre-agreed):**
- Prime's restart prompt. Catches a restart that loses Prime's role, its plan, or what happened since the last state update. Misses a restart the user does without being asked (start-up still checks against git and GitHub, step 11).

**Automated tests** (one line per container):
- `beacon-vitest`: N/A (skill text)
- `beacon-xunit`: N/A (skill text)
- `beacon-http-test-dev`: N/A (skill text)
- `beacon-playwright`: N/A (skill text)

**Error codes:** N/A

**Accessibility:** N/A

**Docs:** `.agents/skills/prime-orch/SKILL.md`, execute-plan

**Real-use checks (session):** walk Close-out for a mid-plan PR of a ticket outside the lanes → `/prime-orch`, then `/execute-plan <plan path>`; for the last → `/prime-orch`. Walk it for alpha's split entry → the entry after it, and for an unlisted ticket in a slot → no prompt. Run the start-up step's commands on a merged branch in a throwaway clone → it lands on an up-to-date `master`; on PR D's unmerged branch → it stays. After PR D merges, Prime follows it for its own restart; that's the first real use.

**Manual tests (user):** none.

**Suggested commit message:** #235 Prime restarts with /prime-orch, then its plan

### Step 15 — Slots check in with Prime (PR D)
**Goal:** `.agents/scripts/session-check-in.sh` runs on SessionStart (`startup`, `resume`, `clear`) and calls this checkout's own `worktree.sh where` (`$CLAUDE_PROJECT_DIR/.agents/scripts/worktree.sh`; main's copy would answer for main):
- If the kind isn't a slot's name, it prints nothing.
- In a slot, it reads Prime's name and ref from the main checkout's `.aiassistant/prime/state.md` and prints: "You're in slot `<slot>`. Message `<Prime name>` (add ` [<ref>]` only if ListAgents shows two sessions with that name) with your slot, session name, branch, ticket and PR, plan, and next action (see your ticket's file in `<main>/.aiassistant/handoff/`). If the message fails because that name isn't listed, tell the user Prime isn't running."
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
1. **Do:** after step 15's commit, the session switches the paused charlie slot (`~/RiderProjects/beacon-charlie`) to the local PR D branch (`git -C ~/RiderProjects/beacon-charlie switch --detach 235-fresh-sessions-d`; worktrees share branches, so no push is needed). Then you type `/clear` in charlie's session, and any prompt that doesn't mention Prime → **Expect:** in that first turn, charlie messages Prime its slot and work. Afterwards the session switches charlie back to its branch.

**Suggested commit message:** #235 Slot sessions check in with Prime when they start or clear

### Step 16 — Prime handles a check-in (PR D)
**Goal:** `/prime-orch` says what Prime does with a check-in: it records the slot's session name, ticket, PR and next action in the Slots table. It replies to the sender only when the watch list or a promise has something for that slot.

**Files:** `.agents/skills/prime-orch/SKILL.md` (check-ins section)

**Seams (pre-agreed):**
- The Slots table row after a check-in. Catches a check-in Prime reads but doesn't keep. Misses a check-in that never arrives (step 15's hook tells the slot to tell the user).

**Automated tests** (one line per container):
- `beacon-vitest`: N/A (skill text)
- `beacon-xunit`: N/A (skill text)
- `beacon-http-test-dev`: N/A (skill text)
- `beacon-playwright`: N/A (skill text)

**Error codes:** N/A

**Accessibility:** N/A

**Docs:** `.agents/skills/prime-orch/SKILL.md`

**Real-use checks (session):** after step 15's manual test, charlie's row in `.aiassistant/prime/state.md` shows the check-in, and Prime sent no reply unless it had something for charlie.

**Manual tests (user):** none; step 15's manual test drives it.

**Suggested commit message:** #235 Prime records each check-in and replies only when it has something

### Step 17 — `worktree.sh ports` (PR E)
**Goal:** `.agents/scripts/worktree.sh ports` prints this checkout's dev URLs, one `<resource>: <link>` line each, in this order:
- `Frontend: http://localhost:<port>`
- `Backend: http://localhost:<port>`
- `Storybook: http://localhost:<port>`
- `Mailpit: http://localhost:<port>`
- `Mongo: mongodb://localhost:<port>`

The ports come from `slot_port`, so main gets its own and a slot gets its slot's. `ports` and `status` read one list of the URLs they print. Each entry carries its label, main port, scheme (`http` or `mongodb`), and whether `status` shows it (Mongo isn't shown there). `status` keeps its own output format. In a linked worktree that isn't a slot, `ports` refuses with `env`'s message and exits 1: no stack can run there. Extra arguments print usage and exit 2, like the other commands.

**Files:** `.agents/scripts/worktree.sh`:
- a `ports` command in `usage()` and the `case`;
- the list of URLs that `ports` and `print_checkout_status` both read (`write_env` and `slot_ports` are unchanged);
- `env`'s refusal moved out of `write_env` into a function that `write_env` and `ports` both call, so its message exists once.

Also `docs/worktrees.md`.

**Seams (pre-agreed):**
- The `ports` command's output lines. Catches a wrong port, resource or order in each checkout type. Misses how the pane draws them (step 18).

**Automated tests** (one line per container):
- `beacon-vitest`: N/A (no frontend change)
- `beacon-xunit`: N/A (no backend change)
- `beacon-http-test-dev`: N/A (no endpoint change)
- `beacon-playwright`: N/A (no user flow changes)

**Error codes:** N/A

**Accessibility:** N/A

**Docs:** `docs/worktrees.md`

**Real-use checks (session):** run `ports`:
- in the main checkout → main's five URLs, the same ports as `status` and the slot table in `docs/worktrees.md`;
- in a slot → that slot's ports from the table. The slot's own `worktree.sh` doesn't have `ports` yet, and the script answers for the checkout its copy lives in, so copy the new script into the slot's gitignored `.scratch/`, run it from there, and delete the copy afterwards;
- in a throwaway `git worktree add` folder that isn't a slot, with the new script copied over its own → `env`'s refusal, exit 1;
- after the change, `status` in main prints the same lines as before it.

With main's stack up, `curl` the frontend, backend, Storybook and Mailpit URLs main prints: each must answer with an HTTP status, any status (the backend's root may answer 404).

**Manual tests (user):** none.

**Suggested commit message:** #235 Add worktree.sh ports: this checkout's dev URLs

### Step 18 — `/ports` opens a pane of this checkout's URLs (PR E)
**Goal:** a Claude Code mod in `.agents/skills/ports/` registers `/ports`. Running it opens a pane titled "Ports" with `focus: true` and `closeOnEscape: true`, which runs this checkout's own `worktree.sh ports` (the session's project folder) and draws each line it prints as a row. If the script fails, the pane shows its error instead. No model turn runs.

Before writing the mod, check that Claude Code loads a plugin from the project's `.claude/skills/<name>/`: add only `.claude-plugin/plugin.json` and `hooks/hooks.json` with a module that registers the command, and check the session lists `/ports`. If it doesn't load, stop and bring it to the user before going on: the mod's home is then a decision for them. Once it loads, check two more things:
- whether Claude Code wrote type files into `.claude-plugin/types/`. If it didn't, `tsconfig.json` uses the one in the header of the plugin types file instead, kept outside the mod folder, as the plugin docs describe;
- that `git status` shows nothing new. The plugin docs say Claude Code writes a `.gitignore` inside `.claude-plugin/types/`; if anything still shows, step 18 adds that folder to `.gitignore`, so no checkout is left with untracked files.

**Files:**
- `.agents/skills/ports/.claude-plugin/plugin.json`, `hooks/hooks.json`, `hooks/register.tsx`: the mod
- no `tsconfig.json`: `tsc` uses the fallback in the first check above, kept outside the mod folder (Decisions, "`/ports`")
- `.gitignore`: only if the second check (`git status` shows nothing new) finds `.claude-plugin/types/` isn't ignored
- no test file (Decisions, "`/ports`")
- `.agents/skills/ports/README.md`: what it does, that it draws `worktree.sh ports` and works out no port itself, and how to check it
- `.agents/DOCS-INDEX.md`: the Architecture table lists the README, and `docs/worktrees.md`'s "Governs" cell mentions `/ports`
- `docs/worktrees.md`: the "Working in a slot" Browser bullet points to `/ports`
- `AGENTS.md`: "Skills live in `.agents/skills/`" also says the folder holds Beacon's mods, each with a README instead of a `SKILL.md`

**Seams (pre-agreed):**
- None: the mod has no automated tests (Decisions, "`/ports`"). The manual tests cover the pane, its ports and Esc.

**Automated tests** (one line per container):
- `beacon-vitest`: N/A (no frontend change)
- `beacon-xunit`: N/A (no backend change)
- `beacon-http-test-dev`: N/A (no endpoint change)
- `beacon-playwright`: N/A (no user flow changes)

**Error codes:** N/A

**Accessibility:** N/A (no `.vue` changes; the pane is Claude Code's own UI)

**Docs:** `.agents/skills/ports/README.md`, `.agents/DOCS-INDEX.md`, `docs/worktrees.md`, `AGENTS.md`

**Real-use checks (session):** `claude plugin validate .agents/skills/ports` passes, and `tsc` with the types header's `tsconfig.json` reports no errors. If `tsc` isn't on the host, run the `typescript` package already in `frontend/` (`pnpm --dir frontend exec tsc -p <that tsconfig>`); anything that must be installed goes through pnpm, never npm.

**Manual tests (user):**
1. **Do:** in Prime's terminal (`~/RiderProjects/beacon`), type `/ports` → **Expect:** a pane with main's five URLs (Storybook `http://localhost:6006`), with no reply from Claude. Press Esc → **Expect:** the pane closes.
2. **Do:** the session switches the paused charlie slot to the local PR E branch (`git -C ~/RiderProjects/beacon-charlie switch --detach 235-fresh-sessions-e`). In charlie's session, type `/ports` → **Expect:** charlie's URLs (Storybook `http://localhost:6306`). This is the check that the pane runs the slot's own script, not main's. If `/ports` isn't listed, the running session didn't pick up the new plugin: quit charlie's session and start `claude` again in the slot, and the plan's Decisions record which one loaded it. Afterwards the session switches charlie back to its branch.

**Suggested commit message:** #235 /ports opens a pane of this checkout's dev URLs

### Step 19 — One table of models and effort (PR F)
**Goal:** a new `.agents/MODELS.md` holds the numbered table in Decisions ("Models and effort per role"), with the values as chosen then or as the user has tuned them since. It's the one place to tune a role. It says:
- each skill's sub-agent brief points to its row by number and role, and names no model itself;
- row 1 is set in `.claude/settings.json`, which can't point to a file, so a change edits both, and a per-model `effortLevel` in the user's own `~/.claude/settings.json` may override it;
- row 13's commands run in the main thread when typed, because most ask for scope first; a skill that runs one as a sub-agent uses its own row.

DOCS-INDEX lists it in the Rules table, and WORKFLOW's Model and effort bullet points to it. Rows 2–12 take effect as steps 20–23 point each skill to them; rows 1 and 13 are already true.

**Files:** `.agents/MODELS.md` (new), `.agents/DOCS-INDEX.md`, `WORKFLOW.md` ("The sessions", the Model and effort bullet)

**Seams (pre-agreed):**
- `MODELS.md`, the one copy. Catches a model or effort written in two places. Misses a skill that ignores its row (steps 20–23 point each one to it).

**Automated tests** (one line per container):
- `beacon-vitest`: N/A (docs only)
- `beacon-xunit`: N/A (docs only)
- `beacon-http-test-dev`: N/A (docs only)
- `beacon-playwright`: N/A (docs only)

**Error codes:** N/A

**Accessibility:** N/A

**Docs:** `.agents/MODELS.md`, `.agents/DOCS-INDEX.md`, `WORKFLOW.md`

**Real-use checks (session):** row 1 matches `.claude/settings.json`'s `model` and `effortLevel`. DOCS-INDEX's re-scan command doesn't list `MODELS.md` by itself, so check the Rules table has it. After step 23, `grep -rn -i -E "sonnet|opus|haiku|fable|xhigh" .agents/skills WORKFLOW.md` finds no model or effort named outside `MODELS.md` (row-number pointers only).

**Manual tests (user):** none.

**Suggested commit message:** #235 One table of every role's model and effort, in .agents/MODELS.md

### Step 20 — `execute-plan`'s sub-agents run on their rows (PR F)
**Goal:** `execute-plan` spawns each of its sub-agents with the model and effort of its `MODELS.md` row:
- the lookahead (2b);
- a new test-container sub-agent, split out of the verifier. It checks every required container with the command doc DOCS-INDEX names, runs `beacon-playwright` again, and reports each result. Like the verifier, it writes nothing. It's spawned in parallel with the verifier in 2d, wherever the verifier is run again, and for section 3 step 4's definition of done;
- the verifier (2d), which keeps the review, the tests check and the verdict. Its brief no longer runs the containers. Its tests check judges the tests themselves, so it doesn't need the container results;
- the fact-finding sub-agent "Throughout" allows (row 10).

`MODELS.md` names row 10 "Fact-finder", set in `grilling` and `execute-plan`, and says a sub-agent with no row runs on the main thread's by default.

The session combines the two reports in 2e: the step is ready for commit only when the verifier says so and every container is green.

**Files:**
- `.agents/skills/execute-plan/SKILL.md`:
  - the frontmatter `description` ("checks the containers");
  - the list of roles at the top ("independent review of the step and of the containers");
  - the sub-agent rules ("The verifier writes nothing");
  - 2b, 2d and 2e;
  - section 3 step 4, the verifier runs after fixes in 2d and in "Pull request" step 5, and "Throughout".
- `.agents/MODELS.md`: row 10, and the line for a sub-agent with no row.
- `WORKFLOW.md`: "Inside execute-plan", item 4 (Verifier), and item 5's rerun wording.

**Seams (pre-agreed):**
- Each sub-agent's spawn line in the skill, pointing to its `MODELS.md` row (2, 3, 4 and 10). Catches a role spawned on the wrong model or effort, and a verifier still running containers. Misses whether the Sonnet lookahead and test-container sub-agent, and the verifier at medium, do the job well enough: no trial covers them, so the user judges them in use. The lookahead only proposes, and the container runs are mechanical.

**Automated tests** (one line per container):
- `beacon-vitest`: N/A (skill text)
- `beacon-xunit`: N/A (skill text)
- `beacon-http-test-dev`: N/A (skill text)
- `beacon-playwright`: N/A (skill text)

**Error codes:** N/A

**Accessibility:** N/A

**Docs:** execute-plan, `.agents/MODELS.md`, `WORKFLOW.md`

**Real-use checks (session):** step 21 is run with the new skill: its lookahead, test-container sub-agent and verifier are spawned with the model and effort their `MODELS.md` rows give, and the test-container report covers all four required containers.

**Manual tests (user):** none.

**Suggested commit message:** #235 execute-plan's sub-agents run on the model and effort chosen for each

### Step 21 — `beacon-code-review`'s checks run on their rows (PR F)
**Goal:** `beacon-code-review` spawns its Docs, Standards, Spec and Accessibility checks with the model and effort of their `MODELS.md` rows (5 to 8). Its exception for the per-step verifier, which runs the checks itself, says they run at the verifier's row (4).

**Files:** `.agents/skills/beacon-code-review/SKILL.md` (step 4, and the verifier exception), `.agents/skills/CREDITS.md` (`beacon-code-review`'s "Beacon changes" names the row pointers)

**Seams (pre-agreed):**
- Each check's spawn line in the skill. Catches a check spawned on the wrong model or effort. Misses whether the Sonnet Standards check finds what an Opus one would (the trial below), and the same for the Sonnet Accessibility check, which PR F can't try (no `.vue` changes).

**Automated tests** (one line per container):
- `beacon-vitest`: N/A (skill text)
- `beacon-xunit`: N/A (skill text)
- `beacon-http-test-dev`: N/A (skill text)
- `beacon-playwright`: N/A (skill text)

**Error codes:** N/A

**Accessibility:** N/A

**Docs:** `beacon-code-review`, `CREDITS.md`

**Real-use checks (session):** the trial, run at PR F's review (section 3), after step 23, not during this step. PR F's own `beacon-code-review` runs with the new skill, and also runs the Standards check a second time on Opus medium over the same diff. The PR description records what each found. If the Sonnet check misses a blocking finding the Opus one caught, the session brings it to the user, who decides whether row 6 goes back to Opus (user, 2026-12-31: the trial moved from the Docs check when Docs moved to Opus).

**Manual tests (user):** none.

**Suggested commit message:** #235 beacon-code-review's checks run on the model and effort chosen for each

### Step 22 — A sub-agent writes the plan (PR F)
**Goal:** `implementation-plan`'s "Write the plan" spawns a plan-writer sub-agent, with the model and effort of its `MODELS.md` row (9), instead of the session writing the plan.
- **Its brief:**
  - the issue with its comments;
  - the skeleton plan file with every decision grilling settled (step 10);
  - the skeleton's copy, if an earlier writer ran, as the source of those decisions;
  - the architecture scan's picks, as the skeleton plan's Decisions and Out of scope record them;
  - `TEMPLATE.md` and `.agents/DOCS-INDEX.md`.
- **What it does:** it writes the whole plan file with the Edit and Write tools, and nothing else: no other file, no shell edits, no git commands that change state.
- **What it reports back:** any point a step needs that grilling didn't settle, as a question, never a decision.
- **What the session does:** before spawning it, it copies the skeleton plan to `.scratch/plans/<issue>/`, because the writer overwrites it and it isn't committed. It never overwrites a copy that's already there, and it records in the handoff file that the writer is running, so a session that dies meanwhile keeps the original. Decisions from grilling that reopens go into the copy too. Afterwards it asks those questions, checks every grilling decision made it into the file against that copy, makes any roadmap.md edit, and then hands off as today. Later fixes to the plan, from review rounds, are the session's.

**Files:** `.agents/skills/implementation-plan/SKILL.md` ("Write the plan"), `WORKFLOW.md` ("Inside implementation-plan", item 4)

**Seams (pre-agreed):**
- The plan writer's spawn line and brief in the skill. Catches a plan written at the main thread's effort, and a writer that wasn't handed the skeleton plan, so decisions get lost. Misses how good the written plan is (its review rounds judge that).
- The writer's report of unsettled points. Catches a writer that decides something the user should have.

**Automated tests** (one line per container):
- `beacon-vitest`: N/A (skill text)
- `beacon-xunit`: N/A (skill text)
- `beacon-http-test-dev`: N/A (skill text)
- `beacon-playwright`: N/A (skill text)

**Error codes:** N/A

**Accessibility:** N/A

**Docs:** `implementation-plan`, `WORKFLOW.md`

**Real-use checks (session):** walk the new "Write the plan" against this plan: everything the writer needs for step 20 is in its brief (the skeleton plan's Decisions table, the issue, TEMPLATE.md). The first real use is the next plan written after PR F merges.

**Manual tests (user):** none.

**Suggested commit message:** #235 A sub-agent writes the plan, at the effort chosen for planning

### Step 23 — The other skills' sub-agents run on their rows (PR F)
**Goal:** the three other skills that spawn sub-agents spawn each one with the model and effort of its `MODELS.md` row: `grilling`'s fact-finder (row 10), `improve-codebase-architecture`'s codebase walker (row 11), and `codebase-design`'s design-it-twice designers (row 12).

**Files:** `.agents/skills/grilling/SKILL.md` (the fact-finding sub-agent), `.agents/skills/improve-codebase-architecture/SKILL.md` (the walker), `.agents/skills/codebase-design/DESIGN-IT-TWICE.md` (step 2, "Spawn sub-agents"), `.agents/skills/CREDITS.md` (`grilling`'s, `codebase-design`'s and `improve-codebase-architecture`'s "Beacon changes" now name the row pointer)

**Seams (pre-agreed):**
- Each sub-agent's spawn line in its skill. Catches a role spawned on the main thread's model. Misses how well each does at its row's setting (the user judges them in use).

**Automated tests** (one line per container):
- `beacon-vitest`: N/A (skill text)
- `beacon-xunit`: N/A (skill text)
- `beacon-http-test-dev`: N/A (skill text)
- `beacon-playwright`: N/A (skill text)

**Error codes:** N/A

**Accessibility:** N/A

**Docs:** `grilling`, `improve-codebase-architecture`, `codebase-design`, `CREDITS.md`

**Real-use checks (session):** `grep -rn -i -E "sub-?agent" .agents/skills` lists every spawn; each one points to a `MODELS.md` row, or is the per-step verifier running checks itself (row 4). Then step 19's grep: no model or effort named outside `MODELS.md`.

**Manual tests (user):** none.

**Suggested commit message:** #235 Grilling, the architecture scan and design-it-twice run their sub-agents on their rows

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
- One slot list → #216 (the rename)
