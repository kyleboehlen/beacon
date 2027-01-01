# Workflow

How a ticket goes from idea to merged, in order: the stages, how `execute-plan`'s loops work, how commits and pushes
are gated, and the rules that cut across stages. Each stage points to the doc that defines it, and that doc is the
source of truth. When a stage changes, change its own doc and this summary in the same change.

## The sessions

- **Prime**: the session in the main checkout (`~/RiderProjects/beacon`). The user starts it with `/prime-orch`,
  which states its role (`.agents/skills/prime-orch/SKILL.md`).
- **Lanes**: one dev worktree slot each (alpha, bravo, charlie, delta, echo; see `docs/worktrees.md`). A lane is a
  queue worked one ticket at a time, in the order in the roadmap's Lanes section. A slot session that starts, resumes
  or is cleared checks in with Prime in its first turn: a SessionStart hook (`.agents/scripts/session-check-in.sh`)
  tells it what to send. Prime can pause a lane, and Close-out then gives no prompt (`execute-plan`, "A paused lane").
- **Model and effort**: the main thread and every sub-agent run on the model and effort `.agents/MODELS.md` gives
  their row.

## The order

1. **Worktree.** The slot exists (`.agents/scripts/worktree.sh init <slot>`, asked for first) and its stack is up:
   `worktree.sh env`, then `docker compose -f beacon-infra/docker-compose-develop.yml up -d` (`docs/worktrees.md`).
   Every ticket branches from the latest `origin/master` (the commands are in "Git" in `CLAUDE.md`), only after the
   lane's previous ticket has merged. No stacked PRs.
2. **Ticket scoping.** The ticket is on the BEACON board (project #2) with a Phase and, for MVP work, the `MVP`
   milestone. Questions only the user or the rulebook can answer go through `to-questionnaire`.
3. **Writing the plan.** The user types `/implementation-plan <issue>` in the slot. See "Inside implementation-plan"
   below: architecture scan, grilling against the docs, then the plan file `.aiassistant/plans/<issue>-<slug>.md`. UI
   work also goes through Impeccable (#169, once it lands). **The issue's first PR is the plan, with no code**, on the
   first branch in the plan's PRs table (see `implementation-plan`); code PRs start after it merges.
4. **Executing the plan.** The user starts `execute-plan` with the plan path (`.agents/skills/execute-plan/`).
   See "Inside execute-plan" below for its loops. The plan is split into the smallest PRs; they are worked one at a
   time, each on its own branch from `origin/master` after the previous one merged.
5. **Edits in Rider.** While the user reviews a step, `/edit-wt on` lets the session re-open each file in Rider as it
   edits it (`.agents/skills/edit-wt/`). Off by default.
6. **Review cycles, before each PR.** On the plan's last PR, an architecture scan of everything the plan changed
   (`improve-codebase-architecture`). Then `beacon-code-review` against `origin/master`: Standards, Spec, Docs and
   Accessibility, each in its own sub-agent, aimed at what spans steps. Its findings are triaged as `execute-plan`'s
   "PR review" step 3 says. Then the plan's definition of done, item by item, with every required test container green
   (`.agents/DOCS-INDEX.md`, Test strategies). UI changes also get `/polish` (#169, once it lands).
7. **Ready stamp, push and PR.** The session stamps the reviewed code (see "Git" in `CLAUDE.md`), then ends its
   message with "Can I push this branch and open the PR?". The PR opens with `Part of #<issue>`, or
   `Closes #<issue>` on the plan's last PR, ends with its `Worktree:` line (see "Rules across every stage"), and the
   ticket moves as `execute-plan`'s "Ticket status" says.
8. **Automated review.** Kilo reviews every push using `REVIEW.md`. Its comments, and CodeRabbit's when a PR gets
   one, are triaged and fixed as `execute-plan`'s "Pull request" steps 3–7 say.
9. **Merge.** The user merges, always. What happens next (the ticket's status, the roadmap's Lanes section, and the
   plan's next PR or the lane's next ticket) is `execute-plan`'s Close-out.

## Inside implementation-plan

1. **Load the issue:** first, any existing plan: a merged one ends the run with its `/execute-plan` prompt, and a
   started one (a `-plan` branch or an open plan PR) is resumed, or started fresh on that branch if it has no plan file
   yet. Anything else starts fresh on the latest `origin/master`. Then the ticket with its comments, parent and
   sub-issues; the parent's plan; where it sits in `roadmap.md`; questionnaire answers that already decided something
   (never re-asked); and every doc in `.agents/DOCS-INDEX.md`.
2. **Architecture scan (start):** `improve-codebase-architecture` looks at the issue's area. Each candidate the user
   picks becomes a plan step, a new issue, or a rejection; scope only grows if the user says so.
3. **Grill:** the session creates the plan branch and a skeleton plan, and records each round's decisions in it,
   uncommitted, with its handoff notes. `grill-with-docs` questions the user against the docs until every step has
   settled:
   - **Scope**, in and explicitly out (deferred items become issues).
   - **Steps** as the smallest possible commits: one behavior or one refactor move, never "and", each leaving every
     required test container green and the app working.
   - **PRs** as the smallest mergeable groups of steps, refactors separate from behavior changes, each marked
     **standard** or **high** risk. High (saving and loading, CP rule math, device keys, `_game` coordinating stores,
     or too broad to review in one sitting) also gets CodeRabbit.
   - **Seams** each step tests through, and the **automated tests per container** (each container in the Test
     strategies table of `.agents/DOCS-INDEX.md`; a step that changes a user flow, or behavior only a real browser
     shows, as `testing-conventions.md` defines them, names it and its Playwright test).
   - **Error codes** for every step that adds or changes an endpoint: which it returns, and when.
   - **Real-use checks** the session runs wherever a container can't prove the behavior, and **manual tests** only
     for what a session can't do.
   - **Accessibility requirements** for every step that touches a `.vue` file (a UI step without them isn't ready).
   - **Docs to update**, in the same step as the code, and any **ADRs**.
4. **Write the plan:** a plan-writer sub-agent completes the skeleton from `TEMPLATE.md`, in
   `.aiassistant/plans/<issue>-<slug>.md`: goal, links, out of scope, decisions, docs to update, accessibility
   requirements, the PRs table, the steps (each readable by a sub-agent with no conversation history), the definition
   of done, and what's deferred. It decides nothing: the session asks the user its questions, checks the file against
   the grilling, and makes any roadmap.md edit. Which PR ships a roadmap order change is in `execute-plan`'s
   Close-out.
5. **Hand off:** the user reviews the plan, which is committed on the plan branch, with no code, as the issue's first
   PR. That PR is reviewed and stamped before its push like any other, and its automated review is triaged the same
   way. The planned issue moves to **Ready**, new issues to **Backlog** with a Phase. What comes after that PR merges
   is `execute-plan`'s Close-out.

## Inside execute-plan

**Preflight**, at the start of each session, on the PR's branch (created first if need be): the plan is on `master` (its
plan PR merged) and has seams, automated tests and (for UI) accessibility requirements, or it goes back to
`implementation-plan`; the working tree is clean; the stack is up (started by the session if it's down) and every test
container marked required in `.agents/DOCS-INDEX.md` (Test strategies) is green. A red baseline stops the run. The
ticket moves to **In progress**. A session resuming a PR that's under way expects the unfinished step's changes and
failing tests, and leaves the ticket where it is (`execute-plan`'s Preflight).

**The step loop**, for each step of the current PR:

1. **Lookahead (step N+1), in the background.** A fresh sub-agent works one step ahead: proposed tests, a suggested
   diff and drift notes (anything in the code that makes the next step wrong, harder or already done), all under
   `.scratch/plans/<issue>/`, so the watch-mode containers don't run them early. The first lookahead, before the
   session's first step, is also the drift check between the plan and today's code.
2. **Implement step N, test-first, in the main thread.** The session adopts the proposed tests one at a time (each
   must fail before code is written for it), makes small Edit calls the user sees as IDE diffs, updates the docs the
   step lists, and reads the container logs after each change.
3. **Re-check the lookahead.** The lookahead gets step N's real diff and updates its proposals.
4. **Verifier and test containers (step N).** Two fresh sub-agents, spawned together. One checks every required test
   container (running Playwright again for the step). The verifier, with none of the conversation, reviews the step's
   diff along the four `beacon-code-review` axes with step N as the spec, and checks the new tests for anti-patterns.
   The step is **ready for commit** only when the verifier says so and every container is green. The session fixes what
   blocks it and runs both again if a container was red or the fixes were more than trivial; a finding that says the
   plan is wrong goes to the user first.
5. **Pause.** The session shows what changed, the verifier's verdict, each container's result, the docs updated, the
   real-use checks it ran and what each showed, the manual tests to run (Do → Expect; only what a session can't do) and
   the suggested commit message, then **stops**. A failed manual test becomes a new red test, a fix and another run of
   item 4. The message ends with "Can I make this scoped commit?". The next step starts only after the step is committed
   (the user answers "make it so", or commits it themselves) and reports the manual test results, if there were any.

The session keeps live notes in a gitignored handoff file in the main checkout, so a new session in any checkout can
resume where the last one stopped. What goes in it rather than the plan, and checking its facts on resume, are in
`execute-plan`'s "Session handoff".

## Commits, pushes and the ready stamp

Every commit and push needs the user's codeword, and every push also needs a ready stamp. "Git" in `CLAUDE.md` is the
one place those rules are written, and a hook (`.agents/scripts/git-permission-hook.sh`) enforces them.

## Rules across every stage

- **Commits and pushes need the codeword, and pushes need the ready stamp** (see "Git" in `CLAUDE.md`).
- **Never push to `master`.** Every change goes through a PR.
- **A session working a plan ends when its PR merges**, and hands off with the prompt to type after `/clear`, when
  there is one (`execute-plan`'s Close-out).
- **Ask before posting to GitHub** (comments, replies, resolving threads), and before opening a file in Rider (for the
  exceptions, see "Showing files and plans" in `CLAUDE.md`).
- **Ticket and PR references** always carry a short title and the full URL.
- **Every PR description ends with the checkout it came from**, as its last line: `Worktree: <folder>`, the
  checkout's folder name (`basename "$(git rev-parse --show-toplevel)"`), for example `Worktree: beacon-alpha`, or
  `Worktree: beacon` for Prime.
- **Docs change with the code** they describe (`AGENTS.md`, `.agents/DOCS-INDEX.md`). WCAG 2.1 AA is mandatory for
  every `.vue` change.
- **Board status** moves as work happens: Ready → In progress → In Testing → Done (`execute-plan`'s "Ticket
  status").
- **Lost?** The user types `/wait-what`. To see something as slides, `/show-me`.
