# Review guide

How to review a Beacon pull request. Beacon is a Vue 3 + TypeScript frontend (Feature-Sliced Design, Pinia) and an ASP.NET Core + MongoDB backend that tracks one player's empire in an in-person Space Empires 4X game.

## 1. Load the docs before reading the diff

This repo's rules live in its docs, not in general best practice. Before you review any hunk, read these files in full from the PR's base branch:

1. `AGENTS.md`: project-wide rules.
2. `.agents/DOCS-INDEX.md`: the list of every doc that governs this repo, and what each one governs.
3. Every doc the index marks as governing a path the diff touches. Use this map, and add any `README.md` in a folder the diff touches or in one of its parents:

| The diff touches | Also read |
|---|---|
| `frontend/src/entities/**` | `frontend/src/entities/README.md`, `frontend/src/entities/_game/README.md` |
| Any `frontend/src/**` layer placement | `.agents/commands/fsd.md` |
| `frontend/src/shared/ui/**` | `.agents/commands/storybook.md` |
| `frontend/src/shared/lib/**` | `frontend/src/shared/lib/utils/README.md` |
| Any `.vue` file | `.agents/commands/accessibility.md`, `DESIGN.md` |
| `frontend/src/app/styles/main.css`, `frontend/src/shared/ui/tech-level-tree/palette.ts` | `DESIGN.md` |
| `backend/**` | `backend/ProjectStructure.md`, `.agents/commands/backend-architecture.md` |
| `backend/Features/Rules/**` | `backend/Features/Rules/README.md` |
| `backend/Http/**` | `backend/Http/README.md` |
| Tests of any kind | `.aiassistant/rules/testing-conventions.md` |
| Game rules, rule values, catalogs | `.aiassistant/rules/in-person-play-notes.md`, `GLOSSARY.md` |
| `beacon-infra/**`, `.agents/scripts/**` | `README.md`, `docs/worktrees.md` |
| Comments or Markdown | `.agents/commands/docs.md` |
| An architectural decision | `docs/adr/*.md` |

4. The linked issue and, if the PR names one, its plan in `.aiassistant/plans/<issue>-<slug>.md`. The plan's steps, tests and Definition of done are the spec.

If you can't open a file listed here, say so in the summary rather than reviewing as if it didn't exist.

## 2. Review along four separate axes

Report findings under these four headings and keep them separate: a PR can pass one and fail another.

- **Standards:** does the code follow the rules in the docs above? Cite the doc and the rule for every finding.
- **Spec:** does it do what the issue and plan ask, no more and no less? Quote the spec line.
- **Docs:** after this PR, does every architecture doc in `.agents/DOCS-INDEX.md` still describe the code? A change that makes an architectural decision (ownership, layering, persistence, orchestration, cross-feature dependencies) must update the doc that governs that code in the same PR.
- **Accessibility:** every `.vue` change meets WCAG 2.1 AA, checked against every category in `.agents/commands/accessibility.md`.

## 3. Severity

**Blocking** (flag as must-fix):
- An architecture doc the diff made false, or an architectural decision no doc records.
- A critical WCAG 2.1 AA failure: keyboard traps, unreachable controls, missing accessible names, information shown only by colour, missing focus visibility.
- A non-`_game` store using or calling another store. Only `_game` orchestrates.
- Consumers importing generated types from `shared/models/generated/` or from inside an entity, instead of from the entity barrel (`@/entities/<entity>`). The types every API response shares are the exception: they come from `@/shared/models`.
- Backend features importing from each other. Only `Features/Game` may embed other features' models.
- New behaviour without tests in the container the testing conventions call for (vitest, xunit, HTTP tests, Playwright for user flows).
- `npm` or `yarn` instead of `pnpm`.
- Code that lets the app simulate what stays physical at the table (dice, cards, chits), per `in-person-play-notes.md`.
- Rule logic that disagrees with the rulebook reference the code or issue cites.

**Non-blocking** (suggestions): naming, smaller refactors, comment wording, test readability.

Repo conventions to apply as written:
- Full words in names (`category`, not `cat`; `button`, not `btn`).
- No section-divider comments.
- Typed enums for keys and IDs, never raw strings.
- REST methods used for what they mean: GET, POST, PUT, DELETE.
- Ships written as "Full Name (Abbreviation)", for example "Destroyers (DD)".
- Stores prefer transactions and derived (`computed`) state over mutated snapshots.

## 4. Skip

- `frontend/src/shared/models/generated/**` (generated from the backend by typegen; review the backend type instead).
- `frontend/pnpm-lock.yaml`, `frontend/dist/**`, `frontend/playwright-report/**`, `frontend/test-results/**`, `backend/bin/**`, `backend/obj/**`.
- `.idea/**` changes, unless they break a shared run configuration.

Do review `.aiassistant/plans/**`, `.agents/**` and other Markdown: they are rules this repo runs on.

`.agents/skills/impeccable/**` started as a copy of another project's guides and is now rewritten for Beacon. Review it for how well it fits:

- Look for advice that conflicts with Beacon's docs or code, and for tweaks that would make it fit this codebase better. Suggest them as direct edits.
- Guides that were left out are listed in `.agents/skills/CREDITS.md`; don't suggest adding them back.
- Group findings that share a cause into one comment.

## 5. Sub-agents

- Docs-only, lockfile-only or single-file typo changes: 0 sub-agents, but still check the Docs axis.
- Focused changes in one stack: 1 sub-agent for the Standards axis, with the docs from step 1 in its prompt.
- Changes touching both frontend and backend, or any `.vue` file plus logic: one sub-agent per axis (Standards, Spec, Docs, Accessibility).

Give every sub-agent the doc paths from step 1 and tell it to read them in full before reading the diff. Sub-agents stay read-only, post nothing, and return path, line, severity, the rule they cite and their confidence. Verify each finding against the doc it cites before posting it.

## 6. Summary

End with one line per axis: the number of findings and the worst one. Don't rank across axes. Name any doc from step 1 you couldn't read.

## When a review fails (for whoever opens the PR, not the reviewer)

This guide is run by Kilo Code Reviews, on every PR opened and every push. If its check fails without leaving a review, and no out-of-credits comment explains why:

1. Check the other open PRs first (`gh pr checks <number>`) and Kilo's status. If they are failing too, or Kilo shows maintenance, wait: a retry won't help.
2. Otherwise re-trigger it with an empty commit, never an amend and force-push: `git commit --allow-empty -m "Kilo failed to review, take 2"`, then `take 3` and so on. `git log --oneline --grep="Kilo failed to review"` keeps the count.
3. Ask for the commit, then the push, as "Git" in `CLAUDE.md` says for any commit and push. Each push can cost review credits. The ready stamp still holds, because an empty commit changes no files.

If the check says it's out of credits, don't retry: tell the user and pause.
