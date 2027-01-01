#!/usr/bin/env bash
# Manages dev slots: linked worktrees next to the main checkout (../beacon-<slot>), each with its own dev
# Docker stack. `env` writes a checkout's gitignored settings: beacon-infra/.env, the file Docker Compose
# reads automatically, from the committed beacon-infra/build.env, and backend/Http/http-client.private.env.json
# (why: docs/adr/0002-per-checkout-compose-env.md). The main checkout keeps today's names and ports; a slot
# gets its own Compose project, container prefix and host ports. See docs/worktrees.md.
# Commands are listed in usage() below (`worktree.sh --help`).

set -euo pipefail

# The slot table. A slot's index is its position in this list (alpha is 1), and its host ports are main's
# plus 100 times its index (alpha 5273, bravo 5373, ...). Add a slot by appending its name
# (never main or other: checkout_slot and `where` use those for the main checkout and non-slot worktrees).
slot_names="alpha bravo charlie delta echo"

usage() {
  cat >&2 <<USAGE
Usage: .agents/scripts/worktree.sh <command>
  env             regenerate this checkout's settings; run it after cloning, and after build.env changes
  init <slot>     create ../beacon-<slot> on a detached master, with its own settings
  destroy <slot>  stop the slot's stack, delete its volumes and remove the worktree
  status          list main and each initialized slot: branch, whether its stack runs, and its URLs
  ports           print this checkout's dev URLs, one "<resource>: <link>" line each
  where           print "<kind> <main checkout path>": kind is main, the slot's name, or other
Slots: $slot_names. See docs/worktrees.md.
USAGE
}

if [[ $# -lt 1 ]]; then
  usage
  exit 2
fi

command_name="$1"

script_root="$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
# The main checkout is the folder that holds the shared .git directory; slots sit next to it.
main_root="$(dirname "$(git -C "$script_root" rev-parse --path-format=absolute --git-common-dir)")"

slot_index() {
  local index=1 name
  for name in $slot_names; do
    if [[ "$name" == "$1" ]]; then
      echo "$index"
      return
    fi
    index=$((index + 1))
  done
  return 1
}

# Main's ports. These must match the `${*_PORT:-...}` defaults in beacon-infra/docker-compose-develop.yml
# (and the README's services table), since main's .env leaves the port variables unset.
main_frontend_port=5173
main_storybook_port=6006
main_backend_port=5002
main_mongo_port=27017
main_mailpit_ui_port=8025
main_mailpit_smtp_port=1025

require_slot() {
  if ! slot_index "$1" > /dev/null; then
    echo "worktree: unknown slot '$1'; slots are: $slot_names" >&2
    exit 1
  fi
}

slot_root() {
  echo "$(dirname "$main_root")/beacon-$1"
}

# True when the slot's folder is a registered worktree of this repo (matched as a fixed string, not a pattern).
slot_initialized() {
  git -C "$main_root" worktree list --porcelain | grep -qxF "worktree $(slot_root "$1")"
}

# Prints "main" for the main checkout at $1, the slot name for a linked worktree named beacon-<slot>, or "other"
# for any other linked worktree.
checkout_slot() {
  local root="$1"
  # Both resolve to the same .git directory in the main checkout and differ in a linked worktree.
  if [[ "$(git -C "$root" rev-parse --path-format=absolute --git-dir)" == "$(git -C "$root" rev-parse --path-format=absolute --git-common-dir)" ]]; then
    echo main
    return
  fi

  local folder_name slot
  folder_name="$(basename "$root")"
  slot="${folder_name#beacon-}"
  if [[ "$folder_name" != beacon-* ]] || ! slot_index "$slot" > /dev/null; then
    echo other
    return
  fi
  echo "$slot"
}

# Stops when the checkout at $1 is of kind "other" ($2, from checkout_slot): no stack can run there.
require_stack_checkout() {
  local root="$1" slot="$2"
  if [[ "$slot" == other ]]; then
    echo "worktree: $root is a linked worktree but not a dev slot; slots are ../beacon-<slot> for one of: $slot_names" >&2
    exit 1
  fi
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

slot_ports() {
  local slot="$1" main_port
  for main_port in "$main_frontend_port" "$main_storybook_port" "$main_backend_port" "$main_mongo_port" \
    "$main_mailpit_ui_port" "$main_mailpit_smtp_port"; do
    slot_port "$slot" "$main_port"
  done
}

# The URLs `ports` and `status` print, in order: label, main's port, scheme, and whether `status` shows it.
checkout_urls() {
  cat <<URLS
Frontend $main_frontend_port http yes
Backend $main_backend_port http yes
Storybook $main_storybook_port http yes
Mailpit $main_mailpit_ui_port http yes
Mongo $main_mongo_port mongodb no
URLS
}

# Writes stdin to a temporary file and renames it, so nothing ever reads a half-written file.
write_atomically() {
  local target="$1" temporary
  temporary="$(mktemp "$target.XXXXXX")"
  cat > "$temporary"
  mv "$temporary" "$target"
  echo "$target"
}

# Writes the settings for the checkout at $1.
write_env() {
  local root="$1" slot
  slot="$(checkout_slot "$root")"
  require_stack_checkout "$root" "$slot"

  local build_env="$root/beacon-infra/build.env"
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
    # Main leaves the slot settings unset so the compose defaults (today's names and ports) apply.
    # Preview and deploy require BEACON_MAIN_PROJECT, so they refuse to run from a slot.
    if [[ "$slot" == main ]]; then
      echo "BEACON_MAIN_PROJECT=beacon-infra"
    else
      echo "COMPOSE_PROJECT_NAME=beacon-$slot"
      echo "BEACON_PREFIX=beacon-$slot"
      echo "FRONTEND_PORT=$(slot_port "$slot" "$main_frontend_port")"
      echo "STORYBOOK_PORT=$(slot_port "$slot" "$main_storybook_port")"
      echo "BACKEND_PORT=$(slot_port "$slot" "$main_backend_port")"
      echo "MONGO_PORT=$(slot_port "$slot" "$main_mongo_port")"
      echo "MAILPIT_UI_PORT=$(slot_port "$slot" "$main_mailpit_ui_port")"
      echo "MAILPIT_SMTP_PORT=$(slot_port "$slot" "$main_mailpit_smtp_port")"
    fi
  } | write_atomically "$root/beacon-infra/.env"

  # Rider and ijhttp read this next to http-client.env.json and let it override the dev baseUrl,
  # so the `dev` env always points at this checkout's backend.
  cat <<JSON | write_atomically "$root/backend/Http/http-client.private.env.json"
{
  "dev": {
    "baseUrl": "http://localhost:$(slot_port "$slot" "$main_backend_port")"
  }
}
JSON
}

remove_failed_slot() {
  git -C "$main_root" worktree remove --force "$1" > /dev/null 2>&1 || true
  echo "worktree: init failed; removed $1" >&2
}

init_slot() {
  local slot="$1"
  require_slot "$slot"
  local root
  root="$(slot_root "$slot")"

  if [[ -e "$root" ]]; then
    echo "worktree: $root already exists" >&2
    exit 1
  fi

  # Anything already listening (another stack, a local Mongo) would make the slot's stack fail to start.
  # Without nc every port would look free, so stop instead of skipping the check.
  if ! command -v nc > /dev/null 2>&1; then
    echo "worktree: nc not found; it's needed to check that $slot's ports are free" >&2
    exit 1
  fi
  local port
  for port in $(slot_ports "$slot"); do
    if nc -z localhost "$port" 2> /dev/null; then
      echo "worktree: port $port, which $slot needs, is already in use" >&2
      exit 1
    fi
  done

  git -C "$main_root" fetch --quiet origin
  git -C "$main_root" worktree add --detach "$root" origin/master
  # If anything below fails, remove the half-built slot so `init` can simply be run again.
  trap "remove_failed_slot $(printf '%q' "$root")" EXIT

  # Copy main's dev env files that git doesn't track (tracked ones are already in the new worktree).
  local file relative_path
  for file in "$main_root"/frontend/.env.develop* "$main_root"/backend/.env.develop*; do
    [[ -f "$file" ]] || continue
    relative_path="${file#"$main_root"/}"
    if ! git -C "$main_root" ls-files --error-unmatch "$relative_path" > /dev/null 2>&1; then
      cp "$file" "$root/$relative_path"
      echo "copied $relative_path"
    fi
  done

  write_env "$root"
  trap - EXIT
  echo "worktree: $slot is ready at $root; open beacon.sln there in Rider, or start its stack with compose"
}

destroy_slot() {
  local slot="$1"
  require_slot "$slot"
  local root
  root="$(slot_root "$slot")"

  if ! slot_initialized "$slot"; then
    echo "worktree: $slot isn't initialized ($root is not a worktree)" >&2
    exit 1
  fi

  # Untracked files count too: anything git doesn't ignore would be lost with the folder.
  if [[ -n "$(git -C "$root" status --porcelain)" ]]; then
    echo "worktree: $root has uncommitted changes; commit, stash or discard them first" >&2
    exit 1
  fi

  # The e2e profile is included so the Playwright container is removed too. -p pins the slot's project, so a
  # COMPOSE_PROJECT_NAME exported in the shell can't point the teardown at another stack.
  docker compose -p "beacon-$slot" -f "$root/beacon-infra/docker-compose-develop.yml" --profile e2e down --volumes --remove-orphans
  git -C "$main_root" worktree remove "$root"
  echo "worktree: $slot removed"
}

print_checkout_status() {
  local name="$1" root="$2" project="$3" branch state containers
  branch="$(git -C "$root" symbolic-ref --short -q HEAD || echo detached)"
  # Any running container labelled with the checkout's Compose project counts as a running stack.
  # When Docker can't be reached the state is unknown, not stopped.
  if ! containers="$(docker ps -q --filter "label=com.docker.compose.project=$project" 2> /dev/null)"; then
    state=unknown
  elif [[ -n "$containers" ]]; then
    state=running
  else
    state=stopped
  fi
  printf '%-8s %-32s %-8s' "$name" "$branch" "$state"
  # One space before the first URL, two between the rest.
  local label main_port scheme in_status separator=" "
  while read -r label main_port scheme in_status; do
    [[ "$in_status" == yes ]] || continue
    printf '%s%s %s://localhost:%s' "$separator" "$(echo "$label" | tr '[:upper:]' '[:lower:]')" \
      "$scheme" "$(slot_port "$name" "$main_port")"
    separator="  "
  done < <(checkout_urls)
  printf '\n'
}

show_status() {
  # Main's Compose project is named after its compose folder, as it always has been.
  print_checkout_status main "$main_root" beacon-infra
  local slot
  for slot in $slot_names; do
    if slot_initialized "$slot"; then
      print_checkout_status "$slot" "$(slot_root "$slot")" "beacon-$slot"
    fi
  done
}

show_ports() {
  local slot label main_port scheme in_status
  slot="$(checkout_slot "$script_root")"
  require_stack_checkout "$script_root" "$slot"
  while read -r label main_port scheme in_status; do
    echo "$label: $scheme://localhost:$(slot_port "$slot" "$main_port")"
  done < <(checkout_urls)
}

case "$command_name" in
  env)
    [[ $# -eq 1 ]] || { usage; exit 2; }
    write_env "$script_root"
    ;;
  status)
    [[ $# -eq 1 ]] || { usage; exit 2; }
    show_status
    ;;
  ports)
    [[ $# -eq 1 ]] || { usage; exit 2; }
    show_ports
    ;;
  where)
    [[ $# -eq 1 ]] || { usage; exit 2; }
    echo "$(checkout_slot "$script_root") $main_root"
    ;;
  init|destroy)
    [[ $# -eq 2 ]] || { usage; exit 2; }
    "${command_name}_slot" "$2"
    ;;
  -h|--help) usage ;;
  *) echo "worktree: unknown command $command_name" >&2; usage; exit 2 ;;
esac
