# Workflow

How a ticket goes from idea to merged, in order: the stages, how `execute-plan`'s loops work, how commits and pushes
are gated, and the rules that cut across stages. Each stage points to the doc that defines it, and that doc is the
source of truth. When a stage changes, change its own doc and this summary in the same change.

## The sessions

- **Prime**: the main checkout (`~/RiderProjects/beacon`), always on `master`. It coordinates the lanes, keeps the
  Lanes section of `.aiassistant/plans/roadmap.md` current, passes news between slots, and does small tasks as small
  PRs. It never plans, implements or commits a lane's ticket.
- **Lanes**: one dev worktree slot each (alpha, bravo, charlie, delta, echo; see `docs/worktrees.md`). A lane is a
  queue worked one ticket at a time, in the order in the roadmap's Lanes section.

## The order

1. **Worktree.** The slot exists (`.agents/scripts/worktree.sh init <slot>`, asked for first) and its stack is up:
   `worktree.sh env`, then `docker compose -f beacon-infra/docker-compose-develop.yml up -d` (`docs/worktrees.md`).
   Every ticket branches from the latest `origin/master` with `git switch --no-track -c <branch> origin/master`, only
   after the lane's previous ticket has merged. No stacked PRs.
2. **Ticket scoping.** The ticket is on the BEACON board (project #2) with a Phase and, for MVP work, the `MVP`
   milestone. Questions only the user or the rulebook can answer go through `to-questionnaire`.
3. **Writing the plan.** The user types `/implementation-plan <issue>` in the slot. See "Inside implementation-plan"
   below: architecture scan, grilling against the docs, then the plan file `.aiassistant/plans/<issue>-<slug>.md`. UI
   work also goes through Impeccable (#169, once it lands). **The issue's first PR is the plan only**, on the first
   branch in the plan's PRs table (see `implementation-plan`); code PRs start after it merges.
4. **Executing the plan.** The user starts `execute-plan` with the plan path (`.agents/skills/execute-plan/`).
   See "Inside execute-plan" below for its loops. The plan is split into the smallest PRs; they are worked one at a
   time, each on its own branch from `origin/master` after the previous one merged.
5. **Edits in Rider.** While the user reviews a step, `/edit-wt on` lets the session re-open each file in Rider as it
   edits it (`.agents/skills/edit-wt/`). Off by default.
6. **Review cycles, before each PR.** On the plan's last PR, an architecture scan of everything the plan changed
   (`improve-codebase-architecture`). Then `beacon-code-review` against `origin/master`: Standards, Spec, Docs and
   Accessibility, each in its own sub-agent, aimed at what spans steps. Every finding is triaged with the user (fix
   now, new issue, or waived); fixes go test-first, each batch ending with "Can I make this scoped commit?". Then the
   plan's definition of done, item by item, with all three test containers green. UI changes also get `/polish`
   (#169, once it lands).
7. **Ready stamp, push and PR.** The session stamps the reviewed code (see "Commits, pushes and the ready stamp"),
   then ends its message with "Can I push this branch and open the PR?". The PR opens with `Part of #<issue>`, or
   `Closes #<issue>` on the plan's last PR, ends with its `Worktree:` line (see "Rules across every stage"), and the
   ticket moves to **In Testing**.
8. **Automated review.** Kilo reviews every push using `REVIEW.md`. Every comment is triaged with the user first (fix,
   won't fix, question, already handled), then the session fixes what they approve, runs a verifier on the fixes,
   reviews and stamps again, and asks for the next push. Replies to review threads are posted only when the user says
   so. If the review fails, follow "When a review fails" in `REVIEW.md`. CodeRabbit runs only on high-risk PRs, on an
   `@coderabbitai review` comment after the fixes are pushed (`.coderabbit.yaml`).
9. **Merge.** The user merges, always. The ticket moves to **Done**, Prime updates the roadmap's Lanes section, and the
   lane starts its next ticket (or the plan's next PR) from the new `origin/master`.

## Inside implementation-plan

1. **Load the issue:** the ticket with its comments, parent and sub-issues; any existing plan; where it sits in
   `roadmap.md`; questionnaire answers that already decided something (never re-asked); and every doc in
   `.agents/DOCS-INDEX.md`.
2. **Architecture scan (start):** `improve-codebase-architecture` looks at the issue's area. Each candidate the user
   picks becomes a plan step, a new issue, or a rejection; scope only grows if the user says so.
3. **Grill:** `grill-with-docs` questions the user against the docs until every step has settled:
   - **Scope**, in and explicitly out (deferred items become issues).
   - **Steps** as the smallest possible commits: one behavior or one refactor move, never "and", each leaving all
     three test containers green and the app working.
   - **PRs** as the smallest mergeable groups of steps, refactors separate from behavior changes, each marked
     **standard** or **high** risk. High (saving and loading, CP rule math, device keys, `_game` coordinating stores,
     or too broad to review in one sitting) also gets CodeRabbit.
   - **Seams** each step tests through, and the **automated tests per container** (`beacon-vitest`, `beacon-xunit`,
     `beacon-http-test-dev`, `beacon-playwright` for user flows).
   - **Manual tests** wherever a container can't prove the behavior.
   - **Accessibility requirements** for every step that touches a `.vue` file (a UI step without them isn't ready).
   - **Docs to update**, in the same step as the code, and any **ADRs**.
4. **Write the plan** from `TEMPLATE.md` to `.aiassistant/plans/<issue>-<slug>.md`: goal, links, out of scope,
   decisions, docs to update, accessibility requirements, the PRs table, the steps (each readable by a sub-agent with
   no conversation history), the definition of done, and what's deferred. Roadmap order changes go in the same
   change.
5. **Hand off:** the user reviews the plan, which is committed alone on the issue's first PR. The planned issue moves
   to **Ready**, new issues to **Backlog** with a Phase. Once that PR merges, the user starts `execute-plan`.

## Inside execute-plan

**Preflight**, once: the plan has seams, automated tests and (for UI) accessibility requirements, or it goes back to
`implementation-plan`; the working tree is clean; the stack is up (started by the session if it's down) and
`beacon-vitest`, `beacon-xunit` and `beacon-http-test-dev` are green. A red baseline stops the run. The ticket moves to
**In progress**.

**The step loop**, for each step of the current PR:

1. **Lookahead (step N+1), in the background.** A fresh sub-agent works one step ahead: proposed tests, a suggested
   diff and drift notes (anything in the code that makes the next step wrong, harder or already done), all under
   `.scratch/plans/<issue>/`, so the watch-mode containers don't run them early. The first lookahead, before step 1,
   is also the drift check between the plan and today's code.
2. **Implement step N, test-first, in the main thread.** The session adopts the proposed tests one at a time (each
   must fail before code is written for it), makes small Edit calls the user sees as IDE diffs, updates the docs the
   step lists, and reads the container logs after each change.
3. **Re-check the lookahead.** The lookahead gets step N's real diff and updates its proposals.
4. **Verifier (step N).** A fresh sub-agent with none of the conversation reads the three containers itself, reviews
   the step's diff along the four `beacon-code-review` axes with step N as the spec, and checks the new tests for
   anti-patterns. Verdict: **ready for commit**, or findings to fix first. The session fixes blocking findings and
   re-runs the verifier if the fixes were more than trivial; a finding that says the plan is wrong goes to the user
   first.
5. **Pause.** The session shows what changed, the verifier's verdict, the docs updated, the manual tests to run
   (Do → Expect) and the suggested commit message, then **stops**. A failed manual test becomes a new red test, a
   fix and another verifier run. The message ends with "Can I make this scoped commit?". The next step starts only
   after the step is committed (the user answers "make it so", or commits it themselves) and
   reports the manual test results.

The plan's `## Session handoff` section is kept current, so a new session can resume where the last one stopped.

## Commits, pushes and the ready stamp

- **The codeword is "make it so"** (or "mis"). Each one approves exactly one commit or one push. A hook
  (`.claude/settings.json`, `.agents/scripts/git-permission-hook.sh`) blocks any other `git commit` or `git push`.
- **Asked:** whenever a commit or push is waiting, the session's message ends with the question on its own line:
  "Can I make this scoped commit?", or "Can I push this branch?" ("…and open the PR?" when there's none). A reply that
  ends with "make it so" approves exactly that.
- **Unasked:** "commit, make it so", "push, make it so", "mis commit" or "mis push" approves that action directly.
- **Push:** also needs a **ready stamp**. Without it the hook blocks the push; the approval lasts only until the
  user's next message, so the push is asked for again once the stamp is made. Push from the branch being pushed: the
  stamp is checked against the checked-out code. The hook also blocks a push that names `master`, more than one commit
  (or more than one push) in one command, and any command that touches its approval or stamp files.
- **The ready stamp:** after `beacon-code-review` has been triaged with the user and all three test containers are
  green, the session runs `.agents/scripts/push-ready.sh`. It refuses if there are uncommitted changes, and records
  the hash of the committed code in the checkout's own git folder.
- **When it goes stale:** any new commit that changes a file needs a new review and a new stamp. An empty
  "Kilo failed to review, take N" retry commit changes no files, so the stamp still holds. Deleting a remote branch
  pushes no code and needs no stamp.
- **Everywhere:** each worktree slot has its own approvals and stamps, and the same gate applies to Prime's small
  tasks as to lane PRs.

## Rules across every stage

- **Commits and pushes need the codeword, and pushes need the ready stamp** (see above, and `CLAUDE.md`).
- **Never push to `master`.** Every change goes through a PR.
- **Ask before posting to GitHub** (comments, replies, resolving threads), and before opening a file in Rider unless
  edit mode is on (`CLAUDE.md`).
- **Ticket and PR references** always carry a short title and the full URL.
- **Every PR description ends with the checkout it came from**, as its last line: `Worktree: <folder>`, the
  checkout's folder name (`basename "$(git rev-parse --show-toplevel)"`), for example `Worktree: beacon-alpha`, or
  `Worktree: beacon` for Prime.
- **Docs change with the code** they describe (`AGENTS.md`, `.agents/DOCS-INDEX.md`). WCAG 2.1 AA is mandatory for
  every `.vue` change.
- **Board status** moves as work happens: Ready → In progress → In Testing → Done (`execute-plan`'s "Ticket
  status").
- **Lost?** The user types `/wait-what`. To see something as slides, `/show-me`.
