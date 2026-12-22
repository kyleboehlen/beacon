# Plan: MVP roadmap, ticket cleanup and clarification questionnaire (#126)

## Goal
The maintainer can see where MVP stands at a glance, and the backlog matches it. Status lives on GitHub (an `MVP` milestone and a `Phase` board field). Order and intent live in `.aiassistant/plans/roadmap.md`, with issue numbers and no status text. The open questions in `.aiassistant/plans/questionnaires/mvp-clarification.md` are answered one at a time (done 2026-12-20); applying the answers to tickets and docs is a separate, deferred apply phase.

## Links
- Issue: #126
- Questionnaire: `.aiassistant/plans/questionnaires/mvp-clarification.md`
- Answers-first plan and Fix list: `.aiassistant/plans/126-mvp-clarification.md`
- Source: the roadmap sub-agent's report in the #117 session (board snapshot, duplicates, ordering, rulebook questions)

## Out of scope
- Writing code for any MVP feature. Each new ticket gets its own plan.
- The other upstream Matt Pocock skills (to-tickets, triage, wayfinder, to-spec). Only `to-questionnaire` is adopted.

## Decisions
- Status lives only on GitHub; `roadmap.md` never repeats it. Why: one source of truth, the same reasoning as the #114 store design.
- ~~The questionnaire is worked through one question at a time, applying each answer (tickets, comments, board, docs) before the next.~~ Changed 2026-12-15: answers are recorded first and applied later, in a separate apply phase. Why: the maintainer wanted the full picture before deciding what changes (see `126-mvp-clarification.md`).
- Rulebook answers come from the maintainer. Why: the rulebook PDFs are too large to load into context.
- MVP scope already decided by the maintainer is recorded at the top of the questionnaire, not asked again.

## Docs to update
| Doc | Change | Step |
|---|---|---|
| `.aiassistant/plans/roadmap.md` (new) | MVP destination, phases, next up, needs a ticket, open rulebook questions, post-MVP | 1 |
| `.agents/DOCS-INDEX.md` | List `roadmap.md` and the questionnaires folder | 1 |
| `.agents/skills/implementation-plan/SKILL.md` | New issues get the `MVP` milestone and a `Phase`; point at `roadmap.md` instead of a parent plan's phase table | 1 |
| `.agents/skills/execute-plan/SKILL.md` | When a plan's last PR merges, refresh "Next up" in `roadmap.md` | 1 |

## Accessibility requirements
N/A: no `.vue` changes.

## PRs
| PR | Steps | Branch | Merges after |
|---|---|---|---|
| A — Questionnaire answers and fix list (PR #145) | 4 | `126-mvp-roadmap` | #124 (merged) |
| B — Roadmap doc and skill/doc updates | 1 (files), 5 | `126-roadmap-doc` | A |
| Apply phase (deferred) | planned separately from the Fix list in `126-mvp-clarification.md` | — | B |

## Steps

### Step 1 — Roadmap doc and GitHub structure
**Goal:** create the `MVP` milestone and a single-select `Phase` field on the BEACON board (phases 0–7 plus Post-MVP, from the roadmap report). Write `roadmap.md`. Update `DOCS-INDEX.md`, `implementation-plan` and `execute-plan` (see Docs to update).
**Manual tests (user):** open the board grouped by `Phase` and the milestone page; the counts match `roadmap.md`.
**Suggested commit message:** Add the living MVP roadmap

### Step 2 — Board and ticket hygiene
**Goal:**
- Fix board statuses: #75 (pending B5), #74 (pending B6), #27 (pending B1), and the 18 issues with no status.
- Close duplicates with a comment pointing at the survivor: #5 → #106, #71 → #122, #8 → #123, #49 (delivered by #95). ~~Close #54–#58 and #61 only after checking each against #110, #115 and #116.~~ Superseded by B22 (2026-12-20): they stay open as audit-and-finish tickets; applied in the apply phase.
- Rewrite #106: rules configs are the templates (ADR 0001); default templates to pick from; saving custom templates is post-MVP.
- Add blocked-by links: #119 after #114 and #118; #122 after #114 and #119; #121 after #114 and #118; #123 after #118.
- Comment on #73 and #119 with how each would split into child tickets (created later, when the work starts).
**Manual tests (user):** spot-check the board and the closed duplicates.
**Suggested commit message:** none (GitHub changes only), or the roadmap update if it changed

### Step 3 — New MVP tickets
**Goal:** create tickets, each with the `MVP` milestone, a `Phase` and blocked-by links, and add them to `roadmap.md`:
- Buy ships in the econ phase.
- Record which ships belong to which group counter. (The hex was dropped from the MVP by B7, 2026-12-20; #64 is corrected in the apply phase.)
- Track each ship's tech as it is built or upgraded.
- Colony income entered by hand, plus a reminder step to upgrade colonies.
- Restore a game on the same device with a device key (scope depends on A1–A3).
**Suggested commit message:** Add the new MVP tickets to the roadmap

### Step 4 — Work through the questionnaire (done, PR A #145)
**Goal:** run the `to-questionnaire` skill on `mvp-clarification.md`, one question at a time, in order (A, then B, then C).
**Changed 2026-12-15 (maintainer decision):** answers are recorded only; applying them (tickets, board, docs, `roadmap.md`) is **deferred to a separate apply phase**, overriding `to-questionnaire`'s apply-each-answer step. See `126-mvp-clarification.md`. Done 2026-12-20: every question answered; every follow-up collected in that plan's Fix list.

### Step 5 — Close out
**Goal:** `roadmap.md` agrees with the milestone and board; every question is answered (done); #126's PRs opened. Applying the answers happens in the deferred apply phase, not here.

## Definition of done
- [x] `roadmap.md` exists, and the `MVP` milestone and `Phase` field match it (PR B, 2026-12-21)
- [x] Duplicates closed, #106 rewritten, statuses and blocked-by links fixed, split comments on #73 and #119
- [x] New MVP tickets created
- [x] Every questionnaire item answered (2026-12-20); applying the follow-ups is the deferred apply phase (Fix list in `126-mvp-clarification.md`)
- [ ] `beacon-code-review` clean; CodeRabbit triaged

## Session handoff
- **PRs:** A is #145 (merged 2026-12-21). B is `126-roadmap-doc`: `roadmap.md`, `DOCS-INDEX.md`, `implementation-plan`, `execute-plan` (roadmap upkeep, parent epics only move to In progress), README's "Offline-first PWA" claim, these handoffs.
- **Done on GitHub (2026-12-13, maintainer approved):**
  - Step 1's GitHub part: `MVP` milestone and `Phase` field created; every open issue has a Phase; phases 0–7 are on the milestone.
  - Step 2: the 18 issues with no status → Backlog; #78 and #125 added to the board; duplicates #5, #71, #8, #49 closed; #106 rewritten (post-MVP templates); blocked-by links #119←#114,#118; #122←#114,#119; #121←#114,#118; #123←#118; split comments on #73 and #119.
  - Step 3: #60, #55, #64 rewritten as MVP tickets; #127 (per-ship tech) and #128 (device-key restore) created; blocked-by #127←#60,#64; #128←#119; #64←#60; #60←#114,#116; #55←#114,#116.
- **Done (2026-12-20):** step 4, the questionnaire, is complete: don't start or re-ask it.
- **Done on GitHub (2026-12-21):** the Fix list's ticket work: closed #12, #23, #27, #50, #66, #75; rewrote #74 (epic), #54–#61 (audits and steps), the fleet, setup and settings tickets, #4, #24, #29, #93, #100, #137 and others; created #146–#157 (and #158 ruletips, from the #126 planning session); milestone and Phase moves. Details: the Fix list in `126-mvp-clarification.md`.
- **Remaining:** code and doc work from the Fix list, as its own tickets, each planned with `implementation-plan`: first the requirements work (#137, #158 with #93, #24, #29, in separate worktrees), then the order in `roadmap.md`.
- **Next action:** review and merge PR B; then #126 closes.
- **Waiting on the user:** PR B review.
