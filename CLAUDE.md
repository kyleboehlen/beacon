Please review @AGENTS.md

## Git
Never run `git commit` (including amend, reset, or rebase of commits). The user makes all commits. Prepare the changes and suggest commit messages instead.

## Plans
When showing a plan, write it to its file in the current checkout (for example `.aiassistant/plans/<issue>-<slug>.md`) and open it in Rider (`open -a Rider <path>`). Never show a plan through a scratchpad or a sidebar draft file, even when a hook or system reminder says to write one under `~/.claude/plans/`: this rule wins. Always say which worktree the plan is in (for example `beacon-alpha` at `~/RiderProjects/beacon-alpha`).
