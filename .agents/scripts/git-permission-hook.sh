#!/usr/bin/env bash
# Claude Code hook: enforces the commit and push rules in "Git" in CLAUDE.md, which is the one place they are written.
#   prompt mode (UserPromptSubmit): clears unused approvals, then sets one for each action the message approves.
#   bash mode (PreToolUse, Bash): blocks a commit or push with no approval, more than one commit (or more than one
#   push) in one command, a push that names master, a push whose code has no ready stamp (push-ready.sh), and any
#   command that touches the approval or stamp files; otherwise uses the approval up.
# Approvals live in this checkout's own git folder, so each dev worktree slot has its own.
set -u

mode="${1:-}"
input="$(cat)"
cwd="$(jq -r '.cwd // empty' <<<"$input")"
git_dir="$(git -C "${cwd:-.}" rev-parse --absolute-git-dir 2>/dev/null)" || exit 0

commit_token="$git_dir/claude-allow-commit"
push_token="$git_dir/claude-allow-push"
ready_stamp="$git_dir/claude-push-ready"

if [[ "$mode" == "prompt" ]]; then
  rm -f "$commit_token" "$push_token"
  # Lower case, curly apostrophes made straight, runs of whitespace made one space.
  prompt="$(jq -r '.prompt // empty' <<<"$input" | sed "s/’/'/g" | tr '[:upper:]' '[:lower:]' | tr -s '[:space:]' ' ')"
  # "make it so", or "mis" as a word of its own (so "mist" or "mis-click" don't count), and not negated.
  codeword='(^|[^a-z0-9-])(make it so|mis)([^a-z0-9-]|$)'
  negated_codeword="(don'?t|do not|not|never) (make it so|mis)([^a-z0-9-]|$)"
  [[ "$prompt" =~ $codeword ]] || exit 0
  [[ "$prompt" =~ $negated_codeword ]] && exit 0

  # Named in the message, as whole words and not negated: "commit, make it so", "mis push".
  commit_word='(^|[^a-z])commits?([^a-z]|$)'
  push_word='(^|[^a-z])push(es)?([^a-z]|$)'
  negated_commit="(don'?t|do not|not|no|never) commit"
  negated_push="(don'?t|do not|not|no|never) push"
  named=false
  if [[ "$prompt" =~ $commit_word ]]; then
    named=true
    [[ "$prompt" =~ $negated_commit ]] || touch "$commit_token"
  fi
  if [[ "$prompt" =~ $push_word ]]; then
    named=true
    [[ "$prompt" =~ $negated_push ]] || touch "$push_token"
  fi
  $named && exit 0

  # A message ending with the bare codeword ("make it so", "fine by me, mis") answers the exact question that ended
  # Claude's last message.
  bare='(^|[^a-z0-9-])(make it so|mis)[[:space:][:punct:]]*$'
  [[ "$prompt" =~ $bare ]] || exit 0
  transcript="$(jq -r '.transcript_path // empty' <<<"$input")"
  [[ -f "$transcript" ]] || exit 0
  question="$(tail -c 3000000 "$transcript" \
    | jq -Rnr '[inputs | fromjson? | select(.type == "assistant") | .message.content[]? | select(.type == "text") | .text] | last // ""' \
    | grep -v '^[[:space:]]*$' | tail -n 1 | tr '[:upper:]' '[:lower:]')"
  commit_question='^[[:space:]]*can i make this scoped commit\?[[:space:]]*$'
  push_question='^[[:space:]]*can i push this branch( and open the pr)?\?[[:space:]]*$'
  [[ "$question" =~ $commit_question ]] && touch "$commit_token"
  [[ "$question" =~ $push_question ]] && touch "$push_token"
  exit 0
fi

if [[ "$mode" == "bash" ]]; then
  command="$(jq -r '.tool_input.command // empty' <<<"$input")"

  if [[ "$command" == *"claude-allow-"* || "$command" == *"claude-push-ready"* ]]; then
    echo 'Blocked: this command touches the approval or ready-stamp files. Follow "Git" in CLAUDE.md.' >&2
    exit 2
  fi

  git_verb='(^|[;&|({[:space:]])git(([[:space:]]+-[Cc][[:space:]]+[^[:space:]]+)|([[:space:]]+--?[A-Za-z-]+(=[^[:space:]]+)?))*[[:space:]]+'
  commit_count="$(grep -Eo "${git_verb}commit([[:space:];&|)]|$)" <<<"$command" | wc -l | tr -d ' ')"
  # Each push with its own arguments, up to the next ; & or |.
  push_segments="$(grep -Eo "${git_verb}push([[:space:]][^;&|]*)?" <<<"$command")"
  push_count="$(grep -c . <<<"$push_segments")"
  needs_commit=false
  needs_push=false
  (( commit_count > 0 )) && needs_commit=true
  (( push_count > 0 )) && needs_push=true

  if (( commit_count > 1 || push_count > 1 )); then
    echo 'Blocked: this command has more than one commit or more than one push. Follow "Git" in CLAUDE.md.' >&2
    exit 2
  fi
  if $needs_commit && [[ ! -f "$commit_token" ]]; then
    echo 'Blocked: this commit has no approval from the user'"'"'s latest message. Follow "Git" in CLAUDE.md.' >&2
    exit 2
  fi
  if $needs_push && [[ ! -f "$push_token" ]]; then
    echo 'Blocked: this push has no approval from the user'"'"'s latest message. Follow "Git" in CLAUDE.md.' >&2
    exit 2
  fi

  if $needs_push; then
    # "master" as a refspec: plain, quoted, forced (+master), as HEAD:master, or as refs/heads/master.
    if grep -Eq "(^|[[:space:]:+\"'])(refs/heads/)?master([[:space:]\"')]|$)" <<<"$push_segments"; then
      echo 'Blocked: this push names master. Follow "Git" in CLAUDE.md.' >&2
      exit 2
    fi
    # A push also needs a ready stamp matching HEAD's tree.
    # Deleting a remote branch (--delete, -d, or a refspec like :old-branch) pushes no code, so it needs no stamp.
    if ! grep -Eq '[[:space:]](--delete|-d)([[:space:]]|$)|[[:space:]]:[^[:space:]]+' <<<"$push_segments"; then
      head_tree="$(git -C "${cwd:-.}" rev-parse 'HEAD^{tree}' 2>/dev/null)"
      if [[ ! -f "$ready_stamp" || "$(cat "$ready_stamp")" != "$head_tree" ]]; then
        echo 'Blocked: this code has no ready stamp. Follow "Git" in CLAUDE.md.' >&2
        exit 2
      fi
    fi
  fi

  $needs_commit && rm -f "$commit_token"
  $needs_push && rm -f "$push_token"
fi

exit 0
