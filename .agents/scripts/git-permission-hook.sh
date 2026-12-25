#!/usr/bin/env bash
# Claude Code hook: Claude may run one `git commit` or `git push` only after the user's latest message contains
# "your mom" and "commit" (or "push"). See "Git" in CLAUDE.md.
#   prompt mode (UserPromptSubmit): clears unused approvals, then sets one for each word the message approves.
#   bash mode (PreToolUse, Bash): blocks a commit or push with no approval, and uses the approval up.
# Approvals live in this checkout's own git folder, so each dev worktree slot has its own.
set -u

mode="${1:-}"
input="$(cat)"
cwd="$(jq -r '.cwd // empty' <<<"$input")"
git_dir="$(git -C "${cwd:-.}" rev-parse --absolute-git-dir 2>/dev/null)" || exit 0

commit_token="$git_dir/claude-allow-commit"
push_token="$git_dir/claude-allow-push"

if [[ "$mode" == "prompt" ]]; then
  rm -f "$commit_token" "$push_token"
  prompt="$(jq -r '.prompt // empty' <<<"$input" | tr '[:upper:]' '[:lower:]' | tr -s '[:space:]' ' ')"
  if [[ "$prompt" == *"your mom"* ]]; then
    [[ "$prompt" == *"commit"* ]] && touch "$commit_token"
    [[ "$prompt" == *"push"* ]] && touch "$push_token"
  fi
  exit 0
fi

if [[ "$mode" == "bash" ]]; then
  command="$(jq -r '.tool_input.command // empty' <<<"$input")"
  git_verb='(^|[;&|({[:space:]])git(([[:space:]]+-[Cc][[:space:]]+[^[:space:]]+)|([[:space:]]+--?[A-Za-z-]+(=[^[:space:]]+)?))*[[:space:]]+'

  needs_commit=false
  needs_push=false
  grep -Eq "${git_verb}commit([[:space:]]|$)" <<<"$command" && needs_commit=true
  grep -Eq "${git_verb}push([[:space:]]|$)" <<<"$command" && needs_push=true

  if $needs_commit && [[ ! -f "$commit_token" ]]; then
    echo 'Blocked: commits need the user'"'"'s latest message to contain "your mom" and "commit". Refuse, show the diff and a suggested commit message, and say what is needed.' >&2
    exit 2
  fi
  if $needs_push && [[ ! -f "$push_token" ]]; then
    echo 'Blocked: pushes need the user'"'"'s latest message to contain "your mom" and "push". Refuse and say what is needed.' >&2
    exit 2
  fi

  $needs_commit && rm -f "$commit_token"
  $needs_push && rm -f "$push_token"
fi

exit 0
