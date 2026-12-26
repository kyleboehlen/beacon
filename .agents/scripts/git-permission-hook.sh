#!/usr/bin/env bash
# Claude Code hook: Claude may run one `git commit` or `git push` only after the user's latest message gives the
# codeword "make it so" (or "mis"), either with "commit" or "push" in it, or alone in answer to Claude's question
# "Can I make this scoped commit?" / "Can I push this branch?". See "Git" in CLAUDE.md.
#   prompt mode (UserPromptSubmit): clears unused approvals, then sets one for each action the message approves.
#   bash mode (PreToolUse, Bash): blocks a commit or push with no approval, and a push whose code has no ready stamp
#   (push-ready.sh); otherwise uses the approval up.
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
  # "make it so", or "mis" as a word of its own (so "mist" or "mis-click" don't count).
  codeword='(^|[^a-z0-9-])(make it so|mis)([^a-z0-9-]|$)'
  [[ "$prompt" =~ $codeword ]] || exit 0

  # Named in the message: "commit, make it so", "mis push".
  named=false
  [[ "$prompt" == *"commit"* ]] && { touch "$commit_token"; named=true; }
  [[ "$prompt" == *"push"* ]] && { touch "$push_token"; named=true; }
  $named && exit 0

  # The bare codeword, alone in the message, answers the question that ended Claude's last message, for example
  # "Can I make this scoped commit?" or "Can I push this branch and open the PR?".
  bare='^[[:space:][:punct:]]*(make it so|mis)[[:space:][:punct:]]*$'
  [[ "$prompt" =~ $bare ]] || exit 0
  transcript="$(jq -r '.transcript_path // empty' <<<"$input")"
  [[ -f "$transcript" ]] || exit 0
  question="$(tail -c 3000000 "$transcript" \
    | jq -Rnr '[inputs | fromjson? | select(.type == "assistant") | .message.content[]? | select(.type == "text") | .text] | last // ""' \
    | grep -v '^[[:space:]]*$' | tail -n 1 | tr '[:upper:]' '[:lower:]')"
  if [[ "$question" == *"?"* ]]; then
    [[ "$question" == *"commit"* ]] && touch "$commit_token"
    [[ "$question" == *"push"* ]] && touch "$push_token"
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
    echo 'Blocked: commits need the user'"'"'s latest message to say "make it so" (or "mis") with "commit", or "make it so" alone in answer to your question. Refuse, show the diff and a suggested commit message, and end your message with "Can I make this scoped commit?" on its own line.' >&2
    exit 2
  fi
  if $needs_push && [[ ! -f "$push_token" ]]; then
    echo 'Blocked: pushes need the user'"'"'s latest message to say "make it so" (or "mis") with "push", or "make it so" alone in answer to your question. Refuse, and end your message with "Can I push this branch?" (or "...and open the PR?") on its own line.' >&2
    exit 2
  fi

  # A push also needs a ready stamp (push-ready.sh) matching HEAD's tree. Deleting a remote branch pushes no code.
  if $needs_push && ! grep -Eq "${git_verb}push[[:space:]].*(--delete|[[:space:]]-d[[:space:]]|[[:space:]]:[^[:space:]])" <<<"$command"; then
    ready_stamp="$git_dir/claude-push-ready"
    head_tree="$(git -C "${cwd:-.}" rev-parse 'HEAD^{tree}' 2>/dev/null)"
    if [[ ! -f "$ready_stamp" || "$(cat "$ready_stamp")" != "$head_tree" ]]; then
      echo 'Blocked: this code has no ready stamp. Run beacon-code-review against origin/master, triage its findings with the user, check beacon-vitest, beacon-xunit and beacon-http-test-dev are green, then run .agents/scripts/push-ready.sh. The push approval is kept.' >&2
      exit 2
    fi
  fi

  $needs_commit && rm -f "$commit_token"
  $needs_push && rm -f "$push_token"
fi

exit 0
