#!/usr/bin/env bash
# Writes the macOS clipboard to a private file under .scratch/paste/ and prints only
# its path and size, so the pasted contents never reach the terminal or an agent session.
#
# Usage: .agents/scripts/scratch.sh [name] [--clear]
#   name     optional file name (letters, digits, . _ -); defaults to paste-<timestamp>.txt
#   --clear  empty the clipboard after saving (use for secrets)

set -euo pipefail

name=""
clear_clipboard=false
for argument in "$@"; do
  case "$argument" in
    --clear) clear_clipboard=true ;;
    -*) echo "scratch: unknown option $argument" >&2; exit 2 ;;
    *) name="$argument" ;;
  esac
done

if ! command -v pbpaste >/dev/null 2>&1; then
  echo "scratch: pbpaste not found (macOS only)" >&2
  exit 1
fi

repository_root="$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
scratch_directory="$repository_root/.scratch/paste"

umask 077
mkdir -p "$scratch_directory"
chmod 700 "$repository_root/.scratch" "$scratch_directory"

if [[ -z "$name" ]]; then
  name="paste-$(date +%Y%m%d-%H%M%S).txt"
fi
name="$(basename -- "$name")"
if [[ ! "$name" =~ ^[A-Za-z0-9._-]+$ || "$name" == "." || "$name" == ".." ]]; then
  echo "scratch: invalid file name (use letters, digits, . _ -)" >&2
  exit 2
fi

target="$scratch_directory/$name"
if [[ -e "$target" ]]; then
  stem="${name%.*}"
  extension=""
  [[ "$name" == *.* ]] && extension=".${name##*.}"
  counter=2
  while [[ -e "$scratch_directory/$stem-$counter$extension" ]]; do
    counter=$((counter + 1))
  done
  target="$scratch_directory/$stem-$counter$extension"
fi

pbpaste > "$target"

if [[ ! -s "$target" ]]; then
  rm -f "$target"
  echo "scratch: clipboard is empty, nothing written" >&2
  exit 1
fi

if [[ "$clear_clipboard" == true ]]; then
  pbcopy < /dev/null
fi

bytes=$(wc -c < "$target" | tr -d ' ')
lines=$(wc -l < "$target" | tr -d ' ')
echo "$target"
echo "bytes=$bytes lines=$lines clipboard_cleared=$clear_clipboard"
