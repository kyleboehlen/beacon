# Beacon roadmap

The order and intent of the work. **Status lives only on GitHub**: the `MVP` milestone and the `Phase` field on the BEACON board (project #2). This file never says what is open, in progress or done; it says what comes in which order, and why.

Decisions behind it: `.aiassistant/plans/questionnaires/mvp-clarification.md` (answers) and `.aiassistant/plans/126-mvp-clarification.md` (Fix list).

## MVP destination
A player at an in-person Space Empires 4X game can track their own empire on one device (Chrome, touchscreen friendly) through whole Economic Phases:
- create a game with locked rules and the standard PvP at-start forces, and restore it on the same device with a device key (no accounts);
- play a full econ round: colony and MS Pipeline income entered by hand, space wrecks, maintenance derived from the fleet, the bid, tech and unit purchases checked against the rules, colony growth reminders, carry-over;
- track ships by group counter and fleet flag, with each group's tech, refits at Shipyards, scuttles and losses;
- see the rule for every decision: ruletips everywhere, linking to the rule's page in the bundled rulebook.

Dice, cards and the map stay physical. The backend is hosted (HTTPS); offline play is post-MVP.

Every MVP plan decides, per step: its tests (including Playwright for user flows), ruletips, log lines and API error codes.

## Phases
Phases are rough order, not strict gates; each ticket's blocked-by links are the real dependencies.

### 0 Rules and foundations
Requirements baked into the repo first, then the rules catalog.
1. Requirements work, each its own ticket: #137 Playwright required now (first test: rules wizard, #139; its Playwright PR waits for #195, disabled controls stay focusable and announce they're unavailable), #158 ruletips (after #93, the shared tooltip), #24 logging, #29 API error codes, #239 dynamic Tailwind classes (make the player colors explicit for Tailwind 4).
2. Rules config: #118, #121, #123, #148.
3. Catalog: #147.
4. Design quality with Impeccable: #168 set up Impeccable and record the design direction (improve the current starry console look, never change it; the star positions never move), then #169 build Impeccable into planning, executing and reviewing UI work, then #170 audit the existing UI (one sub-issue per area, findings become fix tickets in the owning lane). #170's econ panel audit (#189) runs before #116 is planned. Its last sub-issue, #230, names the color palette in code, then improves it one approved step at a time.

### 1 Store architecture
#114.

### 2 Game persistence
#119 Game API, then #128 device-key restore and #122 locked rules view.

### 3 Econ wizard
Epic #74. #116 layout (7.1–7.7), #100 tech tree audit before #115 tech step, then #55, #56, #59, #57, #58, #60; #54 shell audit; #61 summary, commit and the full-round Playwright test last.

### 4 Game setup
#47 player setup, #48 standard PvP scenario and at-start forces, #94.

### 5 Ships and fleet
#64 groups, #127 per-ship tech, then #62, #63, #65, #67, #68, #69, #146 refits. #149 movement helper (MVP or right after: undecided).

### 6 Dashboard and settings
#70 Game Settings, #4 Rulebook button, #51, #52, #53, #138.

### 7 Ship to players
#10 hosting. Tests run on our own hardware in the local containers; there is no hosted CI.

## Lanes
Each dev worktree slot (`docs/worktrees.md`) works its lane one ticket at a time, in order. A ticket branches from the latest `origin/master` only after the one before it has merged; a blocked-by link still wins over this order. Status lives on GitHub.

- **alpha** (how we build): #137 Playwright required now, with #139 (PRs A–C) → #195 disabled controls stay focusable → #137 PR D → #158 ruletips → #100 tech tree audit → #115 tech step rules → #58 tech purchase step
- **bravo** (backend, then saving games): #29 API error codes → #198 health check reports failures → #212 remove email → #24 logging → #118 values-only rules request → #119 Game API → #128 device-key restore → #47 player setup → #48 standard PvP scenario
- **charlie** (shared UI, catalogs, rules wizard): #93 shared tooltip → #147 catalog corrections → #123 Replicators relationships → #121 rules wizard fixes → #148 player order by bid → #122 locked rules view → #57 maintenance step → #60 ship purchases
- **delta** (frontend stores, then the econ wizard): #114 store refactor → #207 load saved game states in development → #116 econ wizard layout → #55 colony income → #59 space wreck → #56 minerals step → #54 wizard shell audit → #61 summary and full-round test
- **echo** (design quality): #168 Impeccable setup → #169 Impeccable in planning and review (after #137 merges) → #170 UI audit → #230 name the color palette
  - The #170 audits have no plan or PR. For that entry, type `Run the next open audit under issue 170, as the roadmap's Lanes section says`: the session runs the first audit with no findings comment, posts its findings, and gives the same prompt for a fresh session. When none is left, it gives `/implementation-plan 230`.

Prime does #235 fresh sessions first, so every slot restarts on the new workflow, then #241 lean docs, so the new worktrees start on the latest workflow and docs. When every lane has finished its current plan and paused, and #235 and #241 are closed, Prime renames the slots to starships and grows them to nine (#216 starship slots); the lanes then continue in the new slots.

File ownership while lanes run in parallel: alpha owns `AGENTS.md` and `.agents/skills/` (other lanes' changes to them wait for alpha's current ticket to merge). Three exceptions: echo's #168 adds the new `.agents/skills/impeccable/` and `.agents/skills/polish/` folders and a line in `.agents/skills/CREDITS.md` alongside #137; #169 edits the planning skills only after #137 merges; and Prime's #235 edits the files its plan's steps list (`.aiassistant/plans/235-fresh-sessions.md`) while #235 is open, and a lane that needs one of them tells Prime first. After #137 merges, Prime also points `execute-plan`'s pull request step to WORKFLOW.md's `Worktree:` rule.

## Open decisions
- Shipyard capacity method without hexes: settle when planning #60.
- Whether the movement helper (#149) is MVP.
- Jammer gating (#147); ordering by all bids when each device knows only its own (#148).
- Dashboard charts #51–#53: mocks or real (B15).
- Where #119's save indicator lives.
- Minesweeper, Starbase and fleet flag counter counts.

## Post-MVP order
1. Real-time battles and real-time enemy intel tracking (#73, #7, #13, #21, #3).
2. Fully electronic play: touchscreen consoles and a big shared touchscreen map (#20, #120).

Then, unordered: linked-game configuration #157, end-of-game PDF summary #211, scenarios #154, Replicators #150, Alternate Empires #151, Unique Ships #82, lower-tech builds #152, searchable rules #156, counter audit #155, charts and widgets (#43, #45, #72, #39), templates #106, and the rest of the Post-MVP phase on the board.
