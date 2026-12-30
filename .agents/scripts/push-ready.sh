#!/usr/bin/env bash
# Stamps this checkout's committed code as ready to push. git-permission-hook.sh blocks `git push` unless the stamp
# matches the code being pushed (see "Git" in CLAUDE.md).
#
# Run it only once the code as committed now has met everything "Git" in CLAUDE.md asks of a push.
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

echo "Linting the frontend in beacon-vitest (pnpm run lint:check)..."
if ! docker compose -f "$(git rev-parse --show-toplevel)/beacon-infra/docker-compose-develop.yml" \
  exec -T frontend-test pnpm run lint:check; then
  echo "Lint failed, or beacon-vitest isn't running: fix it, commit, then review and stamp again." >&2
  exit 1
fi

git_dir="$(git rev-parse --absolute-git-dir)"
tree="$(git rev-parse 'HEAD^{tree}')"
echo "$tree" > "$git_dir/claude-push-ready"
echo "Ready to push: $(git rev-parse --short HEAD) on $(git branch --show-current)"
