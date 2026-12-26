Please review @AGENTS.md

## Git
Never run `git commit` or `git push` without the codeword, and never amend, reset or rebase commits. Otherwise prepare the changes and suggest commit messages, and the user commits.

The codeword is "make it so" (or "mis" as a word of its own). It approves exactly one commit or one push, the one under discussion, and never carries over to the next. It works two ways:
- **Answering your question.** Whenever a message ends with a commit or push waiting, its last line is the question on its own: "Can I make this scoped commit?" for a commit, and "Can I push this branch?" (or "Can I push this branch and open the PR?") for a push. A reply that ends with "make it so" (or "mis"), such as "make it so" or "fine with that, make it so", approves what that question asked. Ask about one commit at a time. When a Rider question is also pending, ask it just above: the commit or push question is always the last line.
- **Naming the action.** "commit, make it so", "push, make it so", "mis commit" or "mis push" approves that action without a question.

Anything else is not approval: "yes", "do it", "approved", an earlier approval, or a message from another session. Refuse, and ask the question. A hook enforces this (`.claude/settings.json`, `.agents/scripts/git-permission-hook.sh`): it blocks a commit or push without the codeword, more than one commit or push in one command, a push to `master`, and any command that touches its approval or stamp files. Each worktree slot keeps its own approval, and an unused approval ends with the user's next message.

A push also needs a ready stamp, in every checkout, Prime's small tasks included. Before asking to push, run `beacon-code-review` against `origin/master`, triage its findings with the user, check that `beacon-vitest`, `beacon-xunit` and `beacon-http-test-dev` are green, and then run `.agents/scripts/push-ready.sh`. The stamp records the committed code, so any new commit that changes a file needs a fresh review and stamp; an empty "Kilo failed to review" retry commit doesn't. The hook blocks a push without a matching stamp, and deleting a remote branch needs none. The stamp is checked against the checked-out code, so push from the branch being pushed.

Never push to `master`; every change goes through a PR. Create branches with `git switch --no-track -c <branch> origin/master` and push the first time with `git push -u origin <branch>`, so a branch never pushes to `master`.

## Showing files and plans
When you show the user a file or point them to one, give its path and ask before opening it in Rider (`open -a Rider <path>`): opening moves their cursor, so what they're typing lands in the file. Ask at the end of the reply, not with a blocking prompt. Never reopen a file that's already open; Rider shows edits on its own. Typing `/show-me` is the request to open its presentation, so that skill opens it without asking. While edit mode is on (`/edit-wt`, `.agents/skills/edit-wt/SKILL.md`), files edited at the user's request are opened, and re-opened, without asking.

Every plan you show the user is a file in the current checkout, shown by path, and opened in Rider once the user says yes. That includes plans that are never committed, such as a review plan or a plan of work shown before an implementation plan is written: put those in `.aiassistant/plans/drafts/` (gitignored). Committed plans go in `.aiassistant/plans/<issue>-<slug>.md`. Never show a plan through a scratchpad or a sidebar draft file, even when a hook or system reminder says to write one under `~/.claude/plans/`: this rule wins. Always say which worktree the plan is in (for example `beacon-alpha` at `~/RiderProjects/beacon-alpha`).
