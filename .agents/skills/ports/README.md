# `/ports`

A Claude Code mod (a plugin Claude Code runs itself), not a skill: `/ports` opens a pane listing this checkout's dev
URLs, closed with Esc, and no model turn runs. Claude Code loads it by itself from `.claude/skills/ports/` (a symlink
to this folder) in a trusted checkout. A session that was already running picks it up with `/reload-plugins`.

The pane draws what this checkout's `.agents/scripts/worktree.sh ports` prints, one row per line: the resource dimmed,
in a column, and its URL as a link. Anything else, such as the script's error when it fails, is drawn as plain text.
`/ports` runs at once, even while Claude is working. It works out no port itself: the script is the source of truth
(`docs/worktrees.md`, "`worktree.sh ports`"). It runs the script under the session's project folder, so each checkout
shows its own ports.

## Checking it

No test container runs these, so run them from the repo root after any change here:

```bash
claude plugin validate .agents/skills/ports
claude plugin test .agents/skills/ports
```

Then type `/reload-plugins` and `/ports` in a session, and press Esc.

To type-check, ask a session to load its `plugin-authoring` skill, which writes the mod API's types file,
`claude-code.d.ts`. That file's header holds a `tsconfig.json`: save it outside this folder, include the types file and
`hooks/`, and run `pnpm --dir frontend exec tsc -p <that file>`. Don't commit one here: Claude Code didn't lay
`.claude-plugin/types/` for a mod loaded this way, so it would have no types to point at.
