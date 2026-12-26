#!/usr/bin/env bash
# Stamps this checkout's committed code as ready to push. git-permission-hook.sh blocks `git push` unless the stamp
# matches the code being pushed (see "Git" in CLAUDE.md).
#
# Run it only after, for the code as committed now:
#   - beacon-code-review ran against origin/master and every finding was triaged with the user
#   - beacon-vitest (tests and type check), beacon-xunit and beacon-http-test-dev are all green
#
# The stamp is the hash of HEAD's tree, so a new commit that changes any file makes it stale, while an empty commit
# (the "Kilo failed to review, take N" retry in REVIEW.md) keeps it valid.
#
# Usage: .agents/scripts/push-ready.sh

set -euo pipefail

if [[ -n "$(git status --porcelain --untracked-files=no)" ]]; then
  echo "Uncommitted changes to tracked files: commit them first, then review and stamp what will be pushed." >&2
  exit 1
fi

git_dir="$(git rev-parse --absolute-git-dir)"
tree="$(git rev-parse 'HEAD^{tree}')"
echo "$tree" > "$git_dir/claude-push-ready"
echo "Ready to push: $(git rev-parse --short HEAD) on $(git branch --show-current)"
