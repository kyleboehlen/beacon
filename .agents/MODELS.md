# Models and effort

The model and effort every role runs on. This is the one place to tune a role.

- A skill's sub-agent brief points to its row here by number and role, and names no model itself. The session passes the
  row's two values to the Agent tool as `model` and `effort`, for a fresh agent: a fork ignores both.
- Row 1 is set in `.claude/settings.json` (`model` and `effortLevel`), which can't point to a file, so a change edits
  both. A per-model `effortLevel` in your own `~/.claude/settings.json` (which `/effort` saves) may override it.
- Row 13's commands run in the main thread when typed, because most ask for scope first. A skill that runs one as a
  sub-agent uses its own row.
- A sub-agent with no row is passed no model or effort: by default it runs on the main thread's.

| # | Role | Set in | Model | Effort |
|---|---|---|---|---|
| 1 | Main thread: the session, and every command the user types (`/execute-plan`, `/implementation-plan`, grilling, `/prime-orch`) | `.claude/settings.json` | `sonnet` | `high` |
| 2 | Lookahead | `execute-plan` | `sonnet` | `medium` |
| 3 | Test containers | `execute-plan` | `sonnet` | `low` |
| 4 | Step verifier (its review) | `execute-plan` | `opus` | `medium` |
| 5 | Docs check: the architecture docs against the code | `beacon-code-review` | `opus` | `high` |
| 6 | Standards check | `beacon-code-review` | `sonnet` | `high` |
| 7 | Spec check | `beacon-code-review` | `opus` | `medium` |
| 8 | Accessibility check (only for `.vue` changes) | `beacon-code-review` | `sonnet` | `high` |
| 9 | Plan writer | `implementation-plan` | `opus` | `xhigh` |
| 10 | Fact-finder | `grilling`, `execute-plan` | `sonnet` | `medium` |
| 11 | Codebase walker | `improve-codebase-architecture` | `opus` | `medium` |
| 12 | Design-it-twice designers | `codebase-design` | `opus` | `medium` |
| 13 | A command in `.agents/commands/` that the user types | `beacon-command` | row 1's | row 1's |
