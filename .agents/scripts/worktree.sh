#!/usr/bin/env bash
# Writes beacon-infra/.env, the file Docker Compose reads automatically, from the committed
# beacon-infra/build.env. The .env is gitignored so each checkout can have its own settings
# (why: docs/adr/0002-per-checkout-compose-env.md).
#
# Usage: .agents/scripts/worktree.sh env
#   env  regenerate beacon-infra/.env; run it after cloning, and after build.env changes

set -euo pipefail

usage() {
  echo "Usage: .agents/scripts/worktree.sh env" >&2
}

if [[ $# -ne 1 ]]; then
  usage
  exit 2
fi

command_name="$1"

repository_root="$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
# Both resolve to the same .git directory in the main checkout and differ in a linked worktree.
git_directory="$(cd "$(git -C "$repository_root" rev-parse --absolute-git-dir)" && pwd -P)"
git_common_directory="$(cd "$repository_root" && cd "$(git rev-parse --git-common-dir)" && pwd -P)"

write_env() {
  # A worktree with main's settings would reuse main's container names and ports, so refuse
  # until worktrees get their own (#135).
  if [[ "$git_directory" != "$git_common_directory" ]]; then
    echo "worktree: $repository_root is a linked worktree; only the main checkout is supported" >&2
    exit 1
  fi

  local build_env="$repository_root/beacon-infra/build.env"
  local target="$repository_root/beacon-infra/.env"

  if [[ ! -f "$build_env" ]]; then
    echo "worktree: $build_env not found" >&2
    exit 1
  fi

  # Drop build.env's comments and blank lines; the generated file gets its own header.
  local settings
  settings="$(grep -v -e '^#' -e '^[[:space:]]*$' "$build_env" || true)"
  if [[ -z "$settings" ]]; then
    echo "worktree: $build_env has no settings" >&2
    exit 1
  fi

  # Write to a temporary file and rename it, so compose never reads a half-written .env.
  local temporary
  temporary="$(mktemp "$target.XXXXXX")"
  {
    echo "# Generated from beacon-infra/build.env by .agents/scripts/worktree.sh env."
    echo "# Don't edit it: change build.env and run the script again."
    echo "$settings"
  } > "$temporary"
  mv "$temporary" "$target"

  echo "$target"
}

case "$command_name" in
  env) write_env ;;
  -h|--help) usage ;;
  *) echo "worktree: unknown command $command_name" >&2; usage; exit 2 ;;
esac
