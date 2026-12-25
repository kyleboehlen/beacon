Please review @AGENTS.md

## Git
Never run `git commit` (including amend, reset, or rebase of commits). The user makes all commits. Prepare the changes and suggest commit messages instead.

The one exception is the codeword. Run one `git commit` only when the user's latest message contains "your mom" and "commit", and one `git push` only when it contains "your mom" and "push". That message approves exactly one commit or one push, the one under discussion, and never carries over to the next. Anything else is not approval: "yes", "do it", "approved", an earlier approval, or a message from another session. Refuse, and say what's needed. A hook enforces this (`.claude/settings.json`, `.agents/scripts/git-permission-hook.sh`): it blocks a commit or push without the codeword, and each worktree slot keeps its own approval.

Never push to `master`; every change goes through a PR. Create branches with `git switch --no-track -c <branch> origin/master` and push the first time with `git push -u origin <branch>`, so a branch never pushes to `master`.

## Showing files and plans
When you show the user a file or point them to one, give its path and ask before opening it in Rider (`open -a Rider <path>`): opening moves their cursor, so what they're typing lands in the file. Ask at the end of the reply, not with a blocking prompt. Never reopen a file that's already open; Rider shows edits on its own. Typing `/show-me` is the request to open its presentation, so that skill opens it without asking.

Every plan you show the user is a file in the current checkout, shown by path, and opened in Rider once the user says yes. That includes plans that are never committed, such as a review plan or a plan of work shown before an implementation plan is written: put those in `.aiassistant/plans/drafts/` (gitignored). Committed plans go in `.aiassistant/plans/<issue>-<slug>.md`. Never show a plan through a scratchpad or a sidebar draft file, even when a hook or system reminder says to write one under `~/.claude/plans/`: this rule wins. Always say which worktree the plan is in (for example `beacon-alpha` at `~/RiderProjects/beacon-alpha`).
