#!/usr/bin/env bash
# Claude Code SessionStart hook: tells a dev worktree slot's session to check in with Prime. It prints nothing in any
# other checkout, and always exits 0, so a broken check-in never blocks a session.

# This checkout's own worktree.sh: main's copy would answer for main. read leaves the rest of the line, spaces and
# all, in main_root.
read -r slot main_root <<<"$("${CLAUDE_PROJECT_DIR:-}/.agents/scripts/worktree.sh" where 2> /dev/null)"
case "$slot" in
  '' | main | other) exit 0 ;;
esac

# The state file's "Prime session: <name> [<ref>]" line, which /prime-orch writes.
prime="$(sed -n -e 's/[[:space:]]*$//' -e 's/^Prime session: *//p' "$main_root/.aiassistant/prime/state.md" 2> /dev/null | head -n 1)"
# A "<" is the template's placeholder, never filled in.
if [[ -z "$prime" || "$prime" == "<"* ]]; then
  echo "You're in slot \`$slot\`. Prime isn't recorded in $main_root/.aiassistant/prime/state.md, so don't check in: tell the user."
  exit 0
fi

name="${prime% \[*\]}"
ref_hint=""
if [[ "$name" != "$prime" ]]; then
  ref_hint=" (add \` ${prime#"$name" }\` only if ListAgents shows two sessions with that name)"
fi

echo "You're in slot \`$slot\`. Message \`$name\`$ref_hint with your slot, session name, branch, ticket and PR, plan, and next action (see your ticket's file in $main_root/.aiassistant/handoff/). If the message fails because that name isn't listed, tell the user Prime isn't running."
exit 0
