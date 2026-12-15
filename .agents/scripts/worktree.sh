#!/usr/bin/env bash
# Writes the per-checkout dev settings: beacon-infra/.env, the file Docker Compose reads automatically,
# from the committed beacon-infra/build.env, and backend/Http/http-client.private.env.json. Both are
# gitignored so each checkout can have its own settings (why: docs/adr/0002-per-checkout-compose-env.md).
# The main checkout keeps today's names and ports; a dev slot (a linked worktree named beacon-<slot>)
# gets its own Compose project, container prefix and host ports. See docs/worktrees.md.
#
# Usage: .agents/scripts/worktree.sh env
#   env  regenerate the settings for this checkout; run it after cloning, and after build.env changes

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
git_directory="$(git -C "$repository_root" rev-parse --path-format=absolute --git-dir)"
git_common_directory="$(git -C "$repository_root" rev-parse --path-format=absolute --git-common-dir)"

# The slot table. A slot's host ports are main's plus 100 times its index (alpha 5273, bravo 5373, ...).
slot_names="alpha bravo charlie"

slot_index() {
  case "$1" in
    alpha) echo 1 ;;
    bravo) echo 2 ;;
    charlie) echo 3 ;;
    *) return 1 ;;
  esac
}

main_frontend_port=5173
main_storybook_port=6006
main_backend_port=5002
main_mongo_port=27017
main_mailpit_ui_port=8025
main_mailpit_smtp_port=1025

# Prints "main" for the main checkout, or the slot name for a linked worktree named beacon-<slot>.
checkout_slot() {
  if [[ "$git_directory" == "$git_common_directory" ]]; then
    echo main
    return
  fi

  local folder_name slot
  folder_name="$(basename "$repository_root")"
  slot="${folder_name#beacon-}"
  if [[ "$folder_name" != beacon-* ]] || ! slot_index "$slot" > /dev/null; then
    echo "worktree: $repository_root is a linked worktree but not a dev slot; slots are ../beacon-<slot> for one of: $slot_names" >&2
    exit 1
  fi
  echo "$slot"
}

# Prints main's port plus the slot's offset; main gets the port unchanged.
slot_port() {
  local slot="$1" main_port="$2"
  if [[ "$slot" == main ]]; then
    echo "$main_port"
  else
    echo $((main_port + 100 * $(slot_index "$slot")))
  fi
}

# Writes stdin to a temporary file and renames it, so nothing ever reads a half-written file.
write_atomically() {
  local target="$1" temporary
  temporary="$(mktemp "$target.XXXXXX")"
  cat > "$temporary"
  mv "$temporary" "$target"
  echo "$target"
}

write_env() {
  local slot
  slot="$(checkout_slot)"

  local build_env="$repository_root/beacon-infra/build.env"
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

  {
    echo "# Generated from beacon-infra/build.env by .agents/scripts/worktree.sh env."
    echo "# Don't edit it: change build.env and run the script again."
    echo "$settings"
    # Main leaves these unset so the compose defaults (today's names and ports) apply.
    if [[ "$slot" != main ]]; then
      echo "COMPOSE_PROJECT_NAME=beacon-$slot"
      echo "BEACON_PREFIX=beacon-$slot"
      echo "FRONTEND_PORT=$(slot_port "$slot" "$main_frontend_port")"
      echo "STORYBOOK_PORT=$(slot_port "$slot" "$main_storybook_port")"
      echo "BACKEND_PORT=$(slot_port "$slot" "$main_backend_port")"
      echo "MONGO_PORT=$(slot_port "$slot" "$main_mongo_port")"
      echo "MAILPIT_UI_PORT=$(slot_port "$slot" "$main_mailpit_ui_port")"
      echo "MAILPIT_SMTP_PORT=$(slot_port "$slot" "$main_mailpit_smtp_port")"
    fi
  } | write_atomically "$repository_root/beacon-infra/.env"

  # Rider and ijhttp read this next to http-client.env.json and let it override the dev baseUrl,
  # so the `dev` env always points at this checkout's backend.
  cat <<JSON | write_atomically "$repository_root/backend/Http/http-client.private.env.json"
{
  "dev": {
    "baseUrl": "http://localhost:$(slot_port "$slot" "$main_backend_port")"
  }
}
JSON
}

case "$command_name" in
  env) write_env ;;
  -h|--help) usage ;;
  *) echo "worktree: unknown command $command_name" >&2; usage; exit 2 ;;
esac
