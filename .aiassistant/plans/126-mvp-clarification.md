# Plan: MVP clarification questionnaire, answers first (#126)

## Goal
Every question in `.aiassistant/plans/questionnaires/mvp-clarification.md` has the maintainer's answer recorded under `Answer:`, or is explicitly parked. Nothing is applied yet: what to do with the answers (tickets, docs, roadmap, PRs) is decided afterwards, from the full set.

## Links
- Issue: #126
- Questionnaire: `.aiassistant/plans/questionnaires/mvp-clarification.md`
- Roadmap plan: `.aiassistant/plans/126-mvp-roadmap.md` (in `stash@{0}`, "126-mvp-roadmap WIP"; its GitHub steps 1–3 are done)

## Out of scope
- Applying answers: ticket edits, board statuses, blocked-by links, `roadmap.md`, `GLOSSARY.md`, README, ADRs. This overrides `to-questionnaire` step 3.2 for this pass. Decided after all answers are in, in a follow-up to this plan.
- PRs and commits. The questionnaire and this plan stay uncommitted until the user decides where they go.
- Writing `roadmap.md` and committing the `to-questionnaire` skill (roadmap plan, step 1).

## Decisions
- Answers only, applied later. Why: the maintainer wants the full picture before deciding what changes (2026-12-15).
- Order as written: A (architecture and product), then B (tickets with no description), then C (rulebook).
- No commits during this pass.
- One question per turn, quoting its id, with a recommended answer when there is one; rulebook questions say exactly what to look up (the maintainer reads the Space Empires 4X rulebook, which is too large to load).
- New questions raised by an answer are added to the file in priority order, not asked inline.

## Docs to update
| Doc | Change | Step |
|---|---|---|
| `.aiassistant/plans/questionnaires/mvp-clarification.md` | `Answer:` filled per question; `Follow-up:` notes what the answer implies (not yet done) | 1–3 |

## Accessibility requirements
N/A: no `.vue` changes.

## PRs
N/A: no PRs in this pass (maintainer decision). PRs are planned when the answers are applied.

## Steps

### Step 1: Section A, architecture and product (A1–A7; A4 already answered)
**Goal:** record answers to A1, A2, A3, A5, A6 and A7.
**Seams / automated tests:** N/A, no code.
**Notes for the asker:** A5 depends on A3. A7: the maintainer already decided Chrome only (#129/#134), so propose that and ask only whether the barcode scanner works like a keyboard.
**Manual tests (user):** none.

### Step 2: Section B, tickets with no description (B1–B22)
**Goal:** record what each ticket is, whether it's MVP, and what "done" means.
**Seams / automated tests:** N/A, no code.
**Notes for the asker:** check each ticket with `gh issue view` before asking, and propose an answer. B3 links to C15, B8 to C13. B22: compare #54, #56, #57, #58 and #61 with what #110 delivered and what #115/#116 plan before asking.
**Manual tests (user):** none.

### Step 3: Section C, rulebook (C1–C19) and "Anything else?"
**Goal:** record the rulebook answers the maintainer looks up.
**Seams / automated tests:** N/A, no code.
**Notes for the asker:** give the rule number and page from the code (`RulesConfig*.cs` `ReferenceNumber`/`RulePage`, tech definitions) when the question doesn't already name one.
**Manual tests (user):** none.

## Definition of done
- [x] Every question has an answer or is marked parked (2026-12-20)
- [x] Each `Follow-up:` notes what its answer implies; collected in the Fix list
- [ ] The maintainer has decided what to do next with the answers (apply them, plan PRs, open tickets)

## Deferred
- Applying the answers, and the PRs for them: planned once this pass is done.

## Fix list (collected from the answers; nothing applied yet)
Every item comes from a question's `Follow-up:` in the questionnaire (id in brackets). Update this list as answers come in; it is the input for planning the apply phase.

### First MVP work: requirements baked into the repo
- [ ] Re-scope #137: Playwright required now; first test is the rules wizard flow; add `beacon-playwright` to `AGENTS.md`'s done list, `execute-plan` preflight and Definition of done, `TEMPLATE.md`, `testing-conventions.md` [Cross-cutting, B18]
- [ ] Ruletips as a documented requirement (rule doc, `implementation-plan` grill checklist, `beacon-code-review` check, `GLOSSARY.md` "ruletip", `DOCS-INDEX.md`); econ round is the first new place [Cross-cutting, B16]
- [ ] #93 → shared accessible tooltip component (focus and hover, Escape, announced; WCAG 1.4.13), the base for ruletips [B20]
- [ ] #24 logging conventions (verbose info, game id and transaction correlation, per-feature code ranges); fix `ProjectStructure.md`'s non-existent `LoggingService.cs` [B19]
- [ ] #29 API error codes (`ProblemDetails` with a `code`), starting with the Game API save rejections [B19]
- [ ] Each plan decides its log lines, error codes, ruletips and Playwright tests per step [B19, Cross-cutting]

### Catalog corrections (MVP; xunit tests pin values to the charts) [C8, C9]
- [ ] Ground units maintenance 0 (Marines, Heavy Infantry, Grav Armor, Cyber Armor) [C8]
- [ ] Fighters maintenance 1 per squadron [C8]
- [ ] Fighter stats per Fighter tech level (F1 B5-0, F2 B6-0(1), F3 B7-1(2), F4 B8) [C8]
- [ ] Add Minesweeper (SW) and Starbase units [C8]
- [ ] Transport: check Ship Size 0 [C8]
- [ ] Enforce tech-on-tech gates: Attack 4, Tractor Beams, Shield Projectors need AC1; Fighter 4, BV, Starbase, MinerX need AC2; Cyber Armor needs AC2 + GC3 (fix any AC1 gate); AC1 needs a Ship Size 4+ ship built [C9]
- [ ] Jammer gate: any empire may research it (24.5.1); ungate, or keep gated with a ruletip [C8, C12]
- [ ] New deferred ticket: play as an Alternate Empire (own catalog entered by hand from the Alternate Empire Production Sheet, Missile Boats, random special abilities) [C12]
- [ ] Check `MaintenanceCost` exemptions match 7.3.1 [C6]
- [ ] `GroupCounterCount`: assume correct for MVP; new post-MVP audit ticket against the counter sheets; Minesweeper, Starbase and fleet flag counts still needed [C16]

### Rules config
- [ ] `votingBehavior` Beacon rule: variable player order (highest bid first) [C4]
- [ ] `ShipGroupLimits` gates group counter and fleet flag limits as a validation only; the model never caps [B13]
- [ ] Rules wizard: Security Forces requires Boarding Ships (#121) [C11]
- [ ] #123: declare the full 40.1 exclusion list as Replicators rule relationships [C10]
- [ ] Non-Replicator starting CP +10 when `replicators` is on [C10]
- [ ] New post-MVP ticket: play as the Replicators (own econ wizard, ship types, RP tracker, depletion) [C10]

### Econ round (#116 layout; #54, #56, #57, #58 become audit-and-finish tickets) [B22]
- [ ] #116 steps match 7.1–7.7; Colony Income starts with discard down to 30 CP [C3, C5]
- [ ] Colony Income: separate MS Pipeline income entry (connected colonies = CP), only with `msPipelines` on [C7]
- [ ] Mineral Income: #59 space wreck results (d10 → tech, wasted if maxed), any number per phase [B8, C2]
- [ ] #115: one purchased level per tech per round + one free level per wreck result; Ship Size usable the same round; no negative CP; maintenance floors net income at 0 [C1, C2, C5]
- [ ] Maintenance derived from the tracked fleet and deducted (#57) [B22, C6]
- [ ] Bid step records and deducts the bid [C4]
- [ ] Free Ground Unit reminder (one per three 5 CP colonies) [C8]
- [ ] Carry-over cap 30, plus saving above 30 for planned refits (lost if not used) [C5, C18]
- [ ] #55 Colony Growth reminder lists the 7.7 flips in order, plus damaged homeworlds [C19]
- [ ] #61 kept: summary, commit the round, full-round Playwright test [B22]
- [ ] Correct B8's "two levels" wording on #59/#115 [C2]
- [ ] Confirm #54–#61 coverage tickets say so explicitly; ticket any gap [B5]

### Fleet
- [ ] #60 purchases: type and count; CP from catalog; latest tech; checks: afford, Ship Size, free counter (with `ShipGroupLimits`), Shipyard capacity (total, excluding Shipyards bought this phase), assigned to a group counter [B7, C21, C22]
- [ ] #62 Fleet tab layout, #63 group card (counter, count, derived tech and stats, maintenance), #64 create/edit groups and assign ships; drop "hex" from #64 [B7, B9]
- [ ] #65 → "remove ships from a group (scuttled or destroyed)" [B10]
- [ ] #66 close (destroyed via #65; damage removed between battles) [B11]
- [ ] #67 split and combine; ships must match type and all tech [B12, C20]
- [ ] #68 → fleets (fleet flags) [B13]
- [ ] #69 summary: totals, per-type counts, maintenance, counters in use [B14]
- [ ] #127 per-ship tech: latest at purchase; Attack/Defense capped at Hull Size; Bases, Starbases, DSN, Shipyards auto-upgrade; Decoys' Move auto-upgrades; Security Forces instant [C18, C22, C11]
- [ ] Refits: new MVP ticket after #127; a transaction outside the Economic Phase (affects #114, #119); Hull Size × ships in CP; upgrades all tech [C18]
- [ ] Shipyards tracked as counters (starting count from scenario, purchase limits, Shipyard tech applies instantly) [C21]
- [ ] Bases, DSNs, Decoys, Colony Ships, Mining Ships, MS Pipelines, Fighters as counters [C22, C8]
- [ ] Ruletips for checks the MVP can't make (one Base and one DSN per colony, one Shipyard per planet per phase, built only at income colonies, ground unit limits) [C22, C8]
- [ ] B23 movement helper: new ticket; MVP or just after to decide [B23]

### Game setup and settings
- [ ] #47 player setup: name, colour, icon (WCAG 1.4.1); icon picker follows `ColoredAvatar`'s pattern [B2]
- [ ] #48 one scenario (standard PvP); #47 and #48 each save their part to the game [B3, B4]
- [ ] New game seeds the 1.1.1 at-start forces: Homeworld 30 (20 with Facilities), 3 Colony Ships, 1 Miner, 4 Shipyards (SY #1 ×4), 3 Scouts (split, one per counter), Flagship if on, start tech, 0 CP (+10 with Replicators) [C15]
- [ ] Counter numbers are entered by the player (whatever chit they grab) whenever a group is created: setup, purchase, split [C15]
- [ ] #70 Game Settings: locked rules (#122), editable player setup, "tied to this device" note [B16]
- [ ] #4 split: MVP "Rulebook" button opening the bundled pdf.js viewer; extracting rules post-MVP [B21]
- [ ] #128 device-key restore only; #119 uses `crypto.subtle` on the hosted backend; #119's save indicator needs a home [A1, A2, B17]

### Ticket hygiene
- [ ] Close: #27 [B1], #50 [B4], #75 [B5], #12, #23 [B18], #66 [B11]
- [ ] Retitle or redescribe: #74 epic tracker [B6], #59 space wreck step [B8], #100 `tech-level-tree` audit [B20], #82 Unique Ships, #72 dashboard stats widgets [B21]
- [ ] Post-MVP: #39 [B17], #43, #45 and chart ideas [B14, B15], #13, #20, #21, #30, #44, #85, #86, #102 [B21]
- [ ] New post-MVP tickets: device-to-device key transfer [A1]; build with lower tech (7.5.4) [C21]; other scenarios [B3]; linked-game configuration [B4]
- [ ] Post-MVP order in `roadmap.md`: real-time battles and enemy intel, then touchscreen consoles and the shared map [B21]
- [ ] #64/"Already decided" list: drop the hex [B7]

### Docs
- [ ] `README.md:15`: replace "Offline-first PWA" [A5]; #98 to match [A3]
- [ ] `execute-plan`: a parent epic isn't moved by a child's PR [B6]
- [ ] #10 local server: LAN HTTPS with a local certificate [A2]

## Session handoff
- **Where:** branch `126-mvp-roadmap` (from `origin/master` at `5e36a73`, 2026-12-20), uncommitted: this plan, the questionnaire, `126-mvp-roadmap.md`, `.agents/skills/to-questionnaire/SKILL.md` and its `CREDITS.md` row, all restored from `stash@{0}` (the stash is kept until the user drops it).
- **Answered this pass:** A1–A7 (A6 already decided by ADR 0001; A4 answered earlier; A7's Chrome part already decided), B1–B22 (sections A and B done). C13 answered by B8; C1 partly; C20 added (from B9) and answered by B12; C16 widened to fleet flags (B13). A "Cross-cutting requirements" section near the top of the questionnaire holds ruletips, Playwright, logging and error codes (first MVP work).
- **Before asking:** check ADRs, memory and earlier answers; don't ask what's already decided, record it instead. Don't propose closing tickets that look done; the maintainer wants them turned into audits (B22).
- **Rulebook pastes so far:** 7.0 Economic Phase (pp. 10–11) answered C3, C4, C5, C6, C19, and parts of C7 and C16; raised C21 (Shipyard capacity, build tech; now answered). 8.0 Basic Unit Types recorded as C22. B23 (movement helper) added.
- 9.0 Technology recorded: C1 and C18 answered; C9, C14, C17 partly; C20 and C21 got rule notes.
- Refits are MVP (C18).
- C2 answered (space wrecks); C7 answered (MS Pipeline income, its own tracker).
- **Next action:** remaining lookups, one at a time (maintainer's preference): C8 (Research Chart), C9 (38.0), C10–C12, C15, C16 counts, C17 (30.0), B23 movement chart.
- C8 compared (Research Chart and Ship Chart, Base Empire): tech costs all match; seven unit catalog findings recorded.
- C9 answered from the Research Chart; C11 answered (20.0); C8 items 2 and 5 settled (ground units pay no maintenance; Transport Defense 1 → 2 with GC3).
- Fighters pay 1 maintenance per squadron (confirmed). The "Fix list" section above collects every follow-up; keep it updated with each new answer.
- C10 answered (Replicators: playing as them is post-MVP).
- C12 answered; the Alternate Empire tech aid is deferred (entered by hand later).
- C15 answered (CSB 1.1.1 at-start forces).
- Starting counters settled (SY #1 ×4, Scouts split into three).
- C16 settled: assume catalog counts correct; post-MVP audit. Counter numbers are player-entered.
- C17 settled: Instant Upgrades isn't played ("no rule 30"); refits always apply.
- "Anything else?": no. **The questionnaire is complete (2026-12-20).**
- **Next action:** the maintainer decides what to do with the answers; the Fix list is the input for planning the apply phase.
- **Waiting on the user:** committing these files on `126-mvp-roadmap`, and the apply-phase decision.
