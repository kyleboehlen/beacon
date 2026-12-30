# MVP clarification

**Purpose:** settle the MVP scope, fill in the tickets that have no description, and answer the Space Empires 4X rules questions the roadmap depends on, so `.aiassistant/plans/roadmap.md` and the backlog can be trusted.

**For:** the maintainer (rulebook questions: looked up in the Space Empires 4X rulebook) · **Answers feed:** #126, the tickets named on each question, `roadmap.md`, `GLOSSARY.md`, architecture docs

## Context

BEACON is a companion console for playing Space Empires 4X in person: physical dice, cards and chits stay physical, and the app does the bookkeeping. The endgame setup is a small local server, four consoles, an unmanaged switch, a barcode scanner and Bluetooth dice. The MVP is one player's game on one device, end to end, saved on a server.

## How to answer

One question at a time, in order. "I don't know" and partial answers are fine. Rulebook questions say what to look up.

## Already decided (2026-12-13)

- MVP: buying ships; recording which hex each ship group is on and which ships belong to which group counter (no movement until the map is hosted); tracking each ship's tech as it is built or upgraded; colony income entered by hand in the econ phase, plus a reminder step to upgrade colonies.
- One game per device per player.
- Not MVP: saving custom rules templates (a few default templates to pick from come later), battles between players, linked games.
- Later, linked games: 2–4 players join one game by a random join code; each player still has their own game document.
- No user accounts (A1): a player proves a game is theirs by signing requests with a key created on their device.
- Tickets written from these decisions: #60 (buy ships), #64 (ship groups: group counters and hex), #127 (per-ship tech), #55 (colony income plus upgrade reminder), #128 (restore a game with a device key), #106 (templates, post-MVP), split comments on #73 and #119.

## Cross-cutting requirements (decided during this questionnaire)

Stressed by the maintainer (B16, B18, B19, 2026-12-20): each applies anywhere it's needed, and must be baked into the repo's architecture, docs and skills soon, not left to each ticket.

- **Ruletips:** every rule-driven value or action in the UI has a rule tooltip ("ruletip") linking straight to the rule's section in the rulebook PDF (`RuleReferenceLink`, `shared/ui/rule-reference-link`). Moving the rules out of the PDF is later.
- **Logging and API error codes (B19):** verbose info logging of everything that happens in a game, alongside the transaction history, to debug and to verify every game complies with the rules; machine-readable API error codes (#24, #29).
- **Playwright e2e tests:** every user flow gets Playwright coverage in `beacon-playwright`, sooner than "once a full econ round works" (the earlier plan in #137 and #61's comments).

Gaps found (2026-12-20), to fix when applied:
- `AGENTS.md`'s "a plan is done" list and `execute-plan`'s preflight and Definition of done name only `beacon-vitest`, `beacon-xunit` and `beacon-http-test-dev`, not `beacon-playwright`; the plan `TEMPLATE.md` Definition of done too.
- `implementation-plan` already makes each user-flow step decide its Playwright test, but nothing requires one; nothing mentions ruletips anywhere.
- Where they start (2026-12-20): the **rules wizard** is the first Playwright e2e flow (it already works end to end; only `frontend/e2e/title-page.spec.ts` exists today); the **econ round** is the next e2e flow once it works, and the first place to add ruletips beyond the rules wizard, which already has them (`RuleReferenceLink` in its steps). This changes #137, which currently makes Playwright required only from #61 (full econ round).
- Decided (2026-12-20): this becomes the **first MVP ticket**, before any MVP feature work: re-scope #137 so Playwright is required now, its first test being the rules wizard flow (create a game, step through, lock rules), and make ruletips a documented requirement, first added to the econ round. Both go first. (One ticket or #137 plus a ruletips ticket: settle when writing it.)
- Candidates: `testing-conventions.md` (Playwright required per user flow), a ruletips rule doc (new `.aiassistant/rules/` file or `accessibility.md`-style checklist), `implementation-plan` grill checklist (ruletips per UI step), `beacon-code-review` (a check for both), `DOCS-INDEX.md`, `GLOSSARY.md` ("ruletip"), and the #137/#61 comments.

## A. Architecture and product

### A1. Should restoring a game use a device key instead of accounts?

**Affects:** new ticket (restore a game), #119, #73 · **Proposed:** the device creates a key pair the first time it starts a game, stores the private key and its game ids in local storage, and the server stores the public key on the game. Every request for that game is signed over the method, path, body and a timestamp. (Corrected 2026-12-20: the original text claimed this stops captured requests being replayed; it doesn't, and replay prevention isn't wanted. See the Answer.) Losing the device's storage loses access to the game unless the key is exported (for example as a QR code the barcode scanner can read).

**Answer:** Yes, restore uses a device key (2026-12-15). No QR export. A key never moves to another device (maintainer, 2026-12-26, replacing the 2026-12-15 plan to send it to a new device with a login code). Losing the device, or its browser storage, loses the game.
No accounts, ever (maintainer, 2026-12-26). Each device, and later each player's seat in a linked game, has its own key. Besides saving each device's game (#119), the server's multiplayer work is linked games, real-time enemy intel and battle calculations. Nothing planned needs an identity beyond a key, and Beacon stores no personal data, so it sends no email. No backups: a player has one game going at a time, and a lost device loses its game. Restore (#128, MVP) gets the game back on the same device after a reload, a crash or a closed tab during play. Picking a game back up on another day, after the physical map is put away, only makes sense once the map is digital (#20), because a physical map can't be set up again; it's planned with the map. Reviewing a finished game in the app isn't planned; the end-of-game summary is a PDF the server generates (#211).
Replays (maintainer, 2026-12-20, answering a PR #145 review comment): requests **should** be replayable, so a client can retry when something went wrong the first time. No nonce or duplicate-request rejection at the signing layer. What each part does:
- The signature proves the request comes from the device holding the game's key.
- The timestamp only bounds freshness (how long a signed request stays acceptable); it is not a replay guarantee.
- Duplicates are the endpoint's job: it decides whether a request carries duplicate transactions and rejects them. Saves post the whole game anyway, and #119's save rule already handles this: an identical re-post is a no-op, and a stale or changed history fails the prefix check, so replaying an old save can't roll the game back.

**Follow-up:** the 2026-12-26 decisions were applied on 2026-12-28: #153 (key transfer) closed as not planned, #211 (end-of-game PDF summary) and #212 (remove email) created, `roadmap.md` updated. The rest is not applied yet. Implies: #128 scope is device-key restore only, no export. #128's design must not claim signing prevents replays; retries stay allowed, and duplicate handling lives in each endpoint (for saves, #119's prefix check and idempotent re-post).

### A2. Will the local server serve HTTPS?

**Affects:** A1, #10 · **Why this matters:** browsers only expose their built-in crypto (`crypto.subtle`) on HTTPS or `localhost`. Consoles reaching the server at `http://192.168.x.x` can't use it. The options are HTTPS on the LAN (a local certificate installed on each console) or a small JavaScript signing library that works over plain HTTP.

**Answer:** MVP: the hosted backend (`https://backend.beaconconsole.net`) is fine, so `crypto.subtle` works as is (2026-12-15). Local server, later: HTTPS on the LAN with a local certificate installed on each console (not the Chrome flag, not a JS signing library).

**Follow-up:** not applied yet. Implies: #128 can use `crypto.subtle` against the hosted backend; #10 (local server) gets a LAN HTTPS and local certificate requirement, which also covers Web Bluetooth for the dice (A7).

### A3. Does the MVP need the server, or should a game also run frontend-only?

**Affects:** #98, #114, #119, README · **Context:** a local server isn't the internet: with the server on the LAN, no internet connection is needed either way. Frontend-only would keep the game in the browser, losing only cross-device access and server-side validation. The endgame (linked games, hosted map) needs a server anyway.

**Answer:** For now, assume the server is always reachable; no local-only PWA mode (2026-12-15).

**Follow-up:** not applied yet. Implies: the MVP is server-backed; saving and loading games is #119, and until then #114 only keeps a reload in the same browser working; #98 and the README stop promising offline play (A5).

### A4. Keep the Konami-code joke toast in #99 as written?

**Affects:** #99 · **Context:** it's an Easter egg that unlocks Instant Upgrades and shows "you're a bitch". Flagged only because the app is meant for other players.

**Answer:** Keep it as written (2026-12-13).

**Follow-up:** none; #99 stays as is (Post-MVP).

### A5. Replace the README's "Offline-first PWA" claim with the real stance?

**Affects:** README, #98 · **Context:** #98 says offline took a back seat and the map needs a connection, so the README is out of date. Depends on A3.

**Answer:** Yes (2026-12-15). Replace "Offline-first Progressive Web App (PWA)" with something like: "Web app for Chrome consoles; needs a connection to the Beacon server (hosted, or a local server on the LAN later)." Keep `site.webmanifest`, so it can still be installed.

**Follow-up:** not applied yet. Implies: edit `README.md:15` (the frontend has no service worker, only the manifest and icons); close or rewrite #98 to match A3.

### A6. With rules templates post-MVP, should the lock still copy from a saved rules config?

**Affects:** #119, #106 · **Proposed:** yes. In MVP the wizard saves the config and the lock copies it by id, so default templates (#106) slot in later without changing the lock. The alternative is a lock that takes the rule values directly and stores no config.

**Answer:** Already decided: yes, the lock copies a saved rules config into `game.rules` (ADR 0001, #117). Confirmed 2026-12-15; this question shouldn't have been asked.

**Follow-up:** none; #119 follows ADR 0001.

### A7. Will the consoles run Chrome or Edge?

**Affects:** Bluetooth dice, A2 · **Why this matters:** Bluetooth dice need Web Bluetooth, which only Chromium browsers support (not Safari or Firefox), and only over HTTPS or `localhost`, the same limit as A2. The barcode scanner needs nothing special if it types like a keyboard; confirm that it does.

**Answer:** Already decided: Chrome only (#129/#134, 2026-12-15). Barcode scanner: plan on it acting as a keyboard (types the code, then Enter) (2026-12-15).

**Follow-up:** not applied yet. Implies: scanning needs only a focused text field, no special API; Web Bluetooth for the dice needs HTTPS, which the local server will have (A2).

## B. Tickets with no description

MVP-relevant tickets first. For each: what it is, whether it's MVP, and what "done" looks like.

### B1. #27 Game creation and rules configurator stub: is it superseded by #95 and #119?
**Answer:** Yes, superseded by #95 (rules wizard, closed) and #119 (game create, lock, save, load) (2026-12-15).
**Follow-up:** not applied yet. Implies: close #27 with a comment pointing at #95 and #119.

### B2. #47 New game wizard player setup step: what does a player set up (name, colour, empire/faction, starting CP)?
**Answer:** Name, colour and an icon (2026-12-15). The icon is required for accessibility: a player must never be identified by colour alone, which fails colour-blind players. Starting CP, colonies and techs come from the scenario (B3, C15); faction choice stays in the rules wizard's Factions step.
**Follow-up:** not applied yet. Implies: #47 gets a description (name, colour, icon picker; WCAG 1.4.1, use of colour); everywhere a player is shown (`ColoredAvatar`) pairs colour with the icon; an icon set needs choosing (today every avatar uses the same `si:rocket-duotone` icon); the icon picker follows the `ColoredAvatar` colour picker's existing keyboard and screen reader pattern.

### B3. #48 New game wizard scenario selection: which scenarios and player counts does the MVP support?
**Affects:** C15 · **Answer:** MVP: only the normal PvP (standard multiplayer) scenario (2026-12-15). The wizard records the player count (2–4) for context; each device tracks only its own player.
**Follow-up:** not applied yet. Implies: #48 is MVP with one scenario (maybe no picker yet); other scenarios (solo, co-op, …) become one post-MVP ticket; C15 only needs the PvP scenario's starting CP, colonies and techs for the MVP.

### B4. #50 New game wizard persist configuration: is this the rules lock (#119), or more?
**Answer:** Sounds right to close it as covered by #117 (server merges rules writes onto defaults) and #119 (lock and server-side validation) (2026-12-15). The original intent of #50 is unknown. Multiplayer (linked games) may need more game configuration later; that gets its own ticket when it comes up.
**Follow-up:** not applied yet. Implies: close #50 pointing at #117 and #119; #47 owns saving the player setup and #48 owns saving the scenario to the game; note "linked-game configuration" as a question for the linked-games work, post-MVP.

### B5. #75 Econ tab new econ phase button: is it done (EconPanel has "New Econ Round")?
**Answer:** Yes, done: the wizard opens, cancels and closes (2026-12-15). But collecting, validating and saving an econ round doesn't work at all yet; that must be covered by other tickets.
**Follow-up:** not applied yet. Implies: close #75 as delivered by #110. Coverage check of the rest: collecting = #116 (7-step layout), #55 (colony income), #60 (ship purchases), #115 (tech step); validating = #115 (affordability, no negative CP) and #119 (server validates appended transactions); saving = #119 (the persistence adapter, saving on commit, server save), on top of #114's `loadGame`/`toGame`; summary and lock-in = #61 (empty, see B22). When applying, confirm these tickets say so explicitly, and add a ticket for any gap.

### B6. #74 Econ tab epic: retitle it as the econ epic and take it out of the status flow?
**Answer:** Yes (2026-12-15). Retitle to something like "Epic: playable econ round (store, rules lock, Game API, econ wizard)", give it a short body listing its children, keep it on the board as a tracker: In progress while any child is open, closed with the last one, never Ready or In Testing itself.
**Follow-up:** not applied yet. Implies: retitle #74 and write its body (children #114–#122); set its status to In progress; `execute-plan`'s ticket status table should say a parent epic isn't moved to In Testing or Done by a child's PR.

### B7. #60 Econ wizard ship purchases: what does buying a ship record (type, count, which group counter, which hex)?
**Answer:** (2026-12-15) A purchase records ship type and count; CP cost is derived from the catalog and taken off the CP balance; each new ship gets its ship tech (#127); checks: can afford it, has the required Ship Size tech, a group counter is available. New ships must be assigned to a group counter. The MVP's core purpose here: replace the numbered chits under the physical counters by tracking which ships, and how many, are under each group counter or fleet flag.
**Follow-up:** not applied yet. Implies: #60 and #64 descriptions; the purchase flow assigns ships to a group counter (new or existing, within `GroupCounterCount`, rule 7.5.5); "fleet flag" is a second container above group counters, see B9 and B13 (likely the same thing as a "banner"). Hex is NOT MVP: which hex a group is on comes later with the map (2026-12-15, changes the 2026-12-13 decision), so #64's title and body and the "Already decided" list above drop the hex.

### B8. #59 Econ wizard roll for ship tech: what is rolled, and is it MVP?
**Affects:** C13 · **Answer:** It's the space wreck tech roll (2026-12-15). It is the only way to raise the same tech two levels in one econ round. The roll has to happen before buying tech or ships. MVP: yes. #59 becomes "Econ wizard: space wreck step" (record the physical roll's result before Tech Upgrades); #115 uses that result to allow the second level; #116's order puts the step before Tech Upgrades and ship purchases.
**Follow-up:** not applied yet. Implies: answers C13 (it's space wreck) and part of C1 (two levels of one tech in a round only via space wreck); #115's hardcoded `spaceWreck: false` becomes a real input; #116's step order puts the space wreck roll before Tech Upgrades and ship purchases; the dice stay physical, the app records the result. C2 still needs what a wreck gives and when it applies. **Update (2026-12-29):** the `spaceWreck` flag is gone (#114). Each roll is saved on its own in a tech store as soon as it's confirmed, by #59 rather than #115; see the Decisions in `.aiassistant/plans/114-store-architecture.md`.

### B9. #62–#64 Fleet tab layout, ship group UI, create/edit groups: is a "group" the physical group counter, and what stats does it show?
**Answer:** Yes, a group is the physical group counter (2026-12-15). Each group shows: the counter ("Destroyers (DD) #2"), how many ships are under it, their tech, base stats (weapon class, attack, defense, hull size) and maintenance. Nothing is entered by hand: base stats are derived from the unit catalog, and upgraded stats are derived from transactions: when the ships were built, the tech levels in that econ round, and upgrade actions at shipyards.
**Follow-up:** not applied yet. Implies: #62 = Fleet tab layout (list of groups), #63 = group card, #64 = create and edit groups and assign ships; the fleet state is derived from purchase, tech and shipyard-upgrade transactions (entity README pattern), never stored as a snapshot; a shipyard-upgrade transaction is new (ties to #127, C17, C18). New rulebook question: must every ship in a group share the same tech? (add to C).

### B10. #65 Scuttle ships: MVP?
**Answer:** Yes, MVP, as a general "remove ships from a group" action (2026-12-20): a transaction with the group, how many, and why (scuttled or destroyed). A group at zero frees its counter.
**Follow-up:** not applied yet. Implies: #65 retitled and described as "remove ships from a group (scuttled or destroyed)"; ship counts and maintenance are derived from purchase and removal transactions; B11 settles damage tracking.

### B11. #66 Track damage or destroyed ships: which, if either, for MVP?
**Answer:** Destroyed ships: yes, via B10's remove-ships action (reason "destroyed"). Damage: not tracked (2026-12-20). Rulebook, Combat Phase (section 5): combat continues until only one side has units in the hex, and "Damage is removed between battles."
**Follow-up:** not applied yet. Implies: close #66, pointing at #65 (B10) for destroyed ships and quoting the rule for damage.

### B12. #67 Split and combine ship groups: MVP?
**Answer:** Yes, MVP, its own ticket after #64 (2026-12-20). Split moves N ships to a free counter; combine moves every ship onto another counter and frees the first. Ships may share a group only if they are EXACTLY the same: same ship type AND all matching technology. Separately, fleets: several group counters can fly under one fleet flag. The number of ship types in a fleet is public knowledge.
**Follow-up:** not applied yet. Implies: answers C20 (yes, a group's ships must have identical tech); split and combine check type and full tech match; upgrading only some ships of a group (C18) must split them; fleets are a container above group counters, see B13 for whether that's the "banner" and whether it's MVP; what fleets reveal to other players matters for the later shared map.

### B13. #68 Banner organization: what is a banner here?
**Answer:** A banner is a fleet flag; #68 is MVP (2026-12-20). Fleets: create one on a free fleet flag, move group counters in and out, the flag frees when the last group leaves; the fleet card lists its groups. The game limits fleet flags like group counters; that limit applies when playing with the counter-limit setting on. Clarified: the app itself has no limit on groups or fleets; the limit is artificial, applied only by the rule setting (2026-12-20).
**Follow-up:** not applied yet. Implies: retitle #68 "Fleet: fleets (fleet flags)"; the data model never caps groups or fleets; the existing `ShipGroupLimits` Beacon rule (`RulesConfig.Beacon.cs`) is the only thing that applies the counter and fleet flag limits, as a validation (when off, no limits); C16 also needs the fleet flag count; fleets and groups are derived from transactions.

### B14. #69 Fleet stats summary: which stats?
**Answer:** MVP, "works for now" (2026-12-20): total ships and count per ship type; total maintenance per econ round; counters and fleet flags in use vs available (only with `ShipGroupLimits` on). Charts are wanted later ("charts are fun").
**Follow-up:** not applied yet. Implies: #69 described with the MVP list. Post-MVP chart ideas, all derived from the transaction history (ticket(s) to decide with B15): ships by type over rounds; maintenance vs income per round; where CP went each round (ships, tech, maintenance, bid); losses per round (destroyed vs scuttled); "tech lag": ships still on older tech than your current levels, and what upgrading them would cost.

### B15. #43 Dashboard fleet composition chart, #45 colony/income growth chart: MVP or later?
**Answer:** After MVP (2026-12-20), together with the chart ideas from B14.
**Follow-up:** not applied yet. Implies: #43 and #45 to Post-MVP, described from the transaction history (#45 is income over time until colonies are tracked); B14's chart ideas join them. Open for the apply phase: the dashboard shows mock charts today; decide whether the MVP hides them or leaves them.

### B16. #70 Settings page layout, #72 export/import stats templates: what goes on the settings page, and what is a stats template?
**Answer:** #70 (2026-12-20): MVP; the Game Settings tab holds the locked rules read-only (#122), the player's setup (name, colour, icon) editable after creation, and a note that the game is tied to this device. Plus an easy way to search the rules. Moving the rules out of the PDF can come later; for now, tooltips everywhere with links straight to the rule's section in the PDF are acceptable, and important: "those tooltips like everywhere". #72: a "stats template" is a Unique Ship design (rule 41.0, pp. 43–46, pasted by the maintainer): each player designs one ship (weapon class, attack, defense, hull size, up to two special abilities) before the game, all six Unique Ship counters use it, cost comes from Unique Tables #1–#3, redesigning costs 5 CP and is allowed only when none are built. Export/import lets a design be saved and reused. Unique Ships and #72 are not MVP (2026-12-20). Revised at B21: Unique Ships are probably #82 (custom ship library); #72 may have been customizable dashboard stats widgets.
**Follow-up:** not applied yet. Implies: #70 description; a cross-cutting MVP requirement: every rule-driven value or action in the UI (econ steps, tech, purchases, groups, fleets, limits) has a tooltip with a `RuleReferenceLink` (exists in `shared/ui/rule-reference-link`, used by the rules wizard) to the PDF section; record it where every ticket and plan sees it (roadmap, maybe `in-person-play-notes.md` or a new rule doc); rules search: is it #4 (searchable rules) moved into MVP as PDF search via the bundled pdf.js, with extracting the rules from the PDF post-MVP? (asked at B21). #72: retitle "Unique Ships: design, save, export and import designs (41.0)", Post-MVP, maybe merged with #82 (custom ship library); needs a `uniqueShips` rule option, a designer enforcing Unique Tables #1–#3, minimum cost and weapon class rules, and purchase/upgrade of a custom unit type.

### B17. #39 Mid status bar header: what does it show?
**Answer:** Post-MVP (2026-12-20). The original intent isn't recorded; probably game state at a glance (econ round, CP balance, save status), but decide what goes there once we see what players actually want.
**Follow-up:** not applied yet. Implies: #39 to Post-MVP with that note. #119's save status indicator still needs a home in the MVP (for example the econ panel or the header); decide in #119's plan.

### B18. #12 HomePage unit tests, #23 backend unit tests: still wanted as tickets, or covered by the testing conventions?
**Answer:** Close both (2026-12-20). #12's `HomePage` no longer exists (pages are `title-page` and `dashboard-page`); #23's health check is covered by `backend/Http/health-check.http`. Tests come with each ticket's plan. The maintainer stressed again that Playwright tests and ruletips must become requirements soon: see "Cross-cutting requirements" below.
**Follow-up:** not applied yet. Implies: close #12 and #23, each pointing at `testing-conventions.md` and the per-step test rule in `implementation-plan`.

### B19. #24 Logging service, #29 API error codes: MVP?
**Answer:** Both MVP, and both join ruletips and Playwright as requirements settled right away, before feature work (2026-12-20). #29: machine-readable API error codes, starting with the Game API's save rejections (#119). #24: verbose info logging is welcome; logging plus the transaction history of everything that happens in a game is "PARAMOUNT" for debugging and for checking that every game complies exactly with the rules.
**Follow-up:** not applied yet. Implies: #24 and #29 described and added to the first MVP requirements work (see "Cross-cutting requirements"); `backend/Logging/` today is only an empty `LoggingCodes.md` template and `ProjectStructure.md` lists a `LoggingService.cs` that doesn't exist; decide the logging conventions (what is logged at info, per-feature code ranges, correlation with game id and transaction), and the error code format (`ProblemDetails` with a `code`); every plan then decides its log lines and error codes per step, like tests.

### B20. #93 Tab tooltips with closures, #100 tree view component: still needed?
**Answer:** (2026-12-20) #93: fold into the ruletips work as "Shared tooltip component" (accessible: opens on focus and hover, dismissable with Escape, announced; WCAG 1.4.13), with tab tooltips as one consumer. #100: convert into an audit of the shared `tech-level-tree` component: it had trouble displaying each state properly; check that its state is clean and working, and that every state has a matching Storybook example.
**Follow-up:** not applied yet. Implies: #93 retitled and added to the first MVP requirements work; #100 retitled "Audit `tech-level-tree`: state handling and Storybook coverage of every state"; it feeds the econ tech step (#115), so it likely belongs before or with #115 (confirm when applying).

### B21. Post-MVP confirmation: #4 searchable rules, #13 realtime battle logging cache, #20 map project, #21 battle report, #30 credit system, #44 strategy planner, #82 custom ship library, #85 tutorial mode, #86 tournament mode, #102 interactive rules tutorial. All post-MVP?
_Note from B16: the maintainer wants an easy way to search the rules. Ask whether #4 moves into MVP as search inside the bundled PDF (pdf.js), with extracting the rules from the PDF post-MVP._
**Answer:** (2026-12-20) #4: MVP in minimal form, a "Rulebook" button opening the bundled pdf.js viewer (built-in search; ruletips jump to pages); extracting the rules out of the PDF is post-MVP. Everything else listed is post-MVP. Rethinking B16: #82 "custom ship library" is probably Unique Ships, and #72 "stats templates" may instead have been customizable stats widgets on the home screen/dashboard. Post-MVP priority: first real-time battles and real-time enemy intel tracking; then the most important step, going fully electronic with touchscreen consoles and a big shared touchscreen map.
**Follow-up:** not applied yet. Implies: #4 split (MVP: open the bundled viewer; post-MVP: extract the rules); #13, #20, #21, #30, #44, #85, #86, #102 stay Post-MVP; #82 retitled as Unique Ships (41.0, the design detail recorded in B16) and #72 re-described as customizable dashboard stats widgets (both Post-MVP; supersedes B16's #72 retitle); `roadmap.md`'s Post-MVP section ordered: (1) real-time battles (#13, #21) and real-time enemy intel (#3?), (2) touchscreen consoles and the shared touchscreen map (#20, #10, A2, A7).

### B22. Close the older econ wizard tickets #54, #56, #57, #58 and #61 as covered by #110, #115 and #116?
**Context:** #55 (colony income) and #60 (ship purchases) were kept and rewritten as MVP tickets. Check each of the others against what #110 delivered and what #115 and #116 plan before closing.
**Answer:** Don't close them (2026-12-20). Where a ticket looks done, it becomes an audit of whether it actually works. None of these steps actually writes, persists and calculates a proper econ round yet; at most each has UI, and even that needs polish.
**Follow-up:** not applied yet. Implies: #54 (shell and step navigation), #56 (minerals and bonuses), #57 (maintenance), #58 (tech purchase with the tree) are re-described as "audit and finish": the step records its transactions, they persist (#114, #119), the numbers are calculated correctly against the rules, and the UI is polished, each with ruletips and tests; they relate to #116 (layout) and #115 (tech rules), sorting out overlap when applied. #61 stays: summary, commit the round, and the full-round Playwright test. Still to decide when applying: #57's maintenance becomes derived from the tracked fleet (B9, B14) and deducted from CP, not just informational as #116 says.

### B23. Movement helper before the map (raised by the maintainer, 2026-12-20)
**Answer:** Wanted before there's a map: a helper to track movement, making sure players make their moves but don't move too far.
**Follow-up:** not applied yet. New ticket. Open when applying: MVP or right after it (the maintainer said "before we have a map"); what it tracks per group or fleet with no hexes (moves allowed this turn from Movement tech, moved yes/no, a per-turn checklist); needs the movement rules (Movement tech, turn structure) looked up.

## C. Rulebook

Each says what to look up. Rule numbers and pages come from the code where it records them.

### C1. Can one tech go up more than one level in a single econ phase?
_Partly answered by B8 (space wreck). Note: the Temporal Effect "Rapid Research" (30 TP, Temporal Effect Table p46) also allows two levels of one tech in one econ phase; confirm whether Temporal rules are in scope at all._
**Affects:** #115 · **Rulebook:** 9.1, p12 · **Answer:** No: levels are bought in numerical order, and only one level per technology per Economic Phase; several different technologies may each go up one level in the same phase. Exceptions: a Space Wreck (B8) and the Temporal Effect Rapid Research (not in the rules config). 9.1 also says the revised tech costs apply at all times, even in the base game (see C8). Ship Size can be used in the phase it's bought (9.4).
**Follow-up:** not applied yet. Implies: #115 enforces one purchased level per tech per round; #59 adds a free level for each Space Wreck result for that tech (C2, no limit on wrecks; see B8's update); Ship Size bought this round immediately unlocks purchases (#60).

### C2. Space wrecks: what do they give (which tech, chosen or rolled, free?), and when do they apply?
**Affects:** #115, #59 · **Rulebook:** 6.8, 7.2, Space Wreck Technology Table p48 (pasted 2026-12-20)
**Answer:**
- A Space Wreck is towed by a Mining Ship to a Homeworld or Colony (even a new one), like a Mineral (6.7.2). Instead of CP it gives a **free** tech upgrade, rolled in the Mineral Income step (7.2).
- **Space Wreck Technology Table (d10):** 1–2 Ship Size, 3–4 Attack, 5–6 Defense, 7 Tactics, 8–9 Move, 10 Shipyard. If that tech is already at max, the upgrade is wasted.
- It does **not** replace the one purchase per tech: the player can still buy a level on top. No limit on wrecks per Economic Phase, so three wrecks could mean three free levels (maintainer, 2026-12-20).
- The wreck is removed at the end of the Economic Phase, whatever the result. It can't be dumped or voluntarily destroyed.
- Destroyed with its Mining Ship, or with a destroyed or captured Colony (6.8.2, 21.13); Plasma Storms destroy wrecks (25.1.2). A non-combat ship in a hex with an enemy combat ship is destroyed, so a wreck in transit is lost to a blockade; once deposited, a later blockade only delays collecting it until the blockade lifts (7.2), it isn't lost.
- Destroying a Doomsday Machine: roll twice on the Space Wreck table immediately and keep both results.
- Replicator Space Wreck rules: out of scope for now.
**Follow-up:** not applied yet. Implies:
- #59's step (inside Mineral Income, C3) records each wreck's d10 result (the die stays physical); the app maps it to the tech with a ruletip showing the table; a result for a maxed tech is recorded as wasted.
- #59, not #115 (see B8's update): each wreck result is a free +1 level on top of the normal one purchased level per tech, so B8's "two levels" becomes "one bought plus any number of wreck levels"; correct B8's wording when applying.
- A Doomsday Machine kill grants two wreck rolls outside the Economic Phase: another mid-turn transaction like refits (C18); post-MVP unless DMs are in the standard PvP game.

### C3. What is the exact order of the econ phase (colony income, mineral income, maintenance, bid, purchases, placement, colony growth)?
**Affects:** #116 · **Rulebook:** 7.0, pp. 10–11 (pasted 2026-12-20)
**Answer:** The Economic Phase happens at the end of every third turn; players do it secretly and simultaneously, in this order: (1) Collect Colony Income (7.1), first discarding down to 30 CP; (2) Collect Mineral Income (7.2), and roll for any salvaged Space Wreck now; (3) Pay Maintenance (7.3); (4) Bid for player order (7.4); (5) Purchase units and technology (7.5); (6) Place purchased units (7.6); (7) Adjust Colony counters for growth (7.7). 7.8: the Production Sheet tracks maintenance increases from this phase's purchases and decreases from ships lost between phases, only as an aid.
**Follow-up:** not applied yet. Implies: #116's seven steps match 7.1–7.7 exactly; the space wreck roll (#59, B8) is part of the Mineral Income step, not a separate step before Tech; "discard down to 30 CP" is the first thing in Colony Income; 7.8's increase/decrease tracking comes free from derived maintenance.

### C4. What is the bid for, is bid CP lost, and what do the competitive scenarios change?
**Affects:** #116, #2 · **Rulebook:** 7.4, p11
**Answer:** The highest bid chooses which player goes first next turn; order then runs clockwise until the next Economic Phase. Bidding is optional (0 allowed), capped only by available CP. Every player loses their bid, win or not. Ties (including all 0) go to whichever tied player was first in this turn's order. Bids are revealed after the Economic Phase. First turn: random order. Competitive scenarios: not needed for MVP (PvP only, B3).
Maintainer (2026-12-20): we want the variable player order rule: order goes from highest bid to lowest, so the second-highest bidder isn't pushed behind a 0 bid by clockwise rotation.
**Follow-up:** not applied yet. Implies: the Bid step records the player's bid and deducts it from CP; variable player order is the `votingBehavior` option sketched as a TODO in `RulesConfig.Beacon.cs` ("standard, variable player order, hidden bids/voting"), so it becomes a real Beacon rule (with a ruletip); in the MVP each device knows only its own bid, so ordering by all bids is settled at the table until linked games exist (or the app lets a player enter the others' bids: decide when applying).

### C5. Can CP go negative? What happens when maintenance can't be paid? Is carried-over CP capped?
**Affects:** #115 · **Rulebook:** 7.1.1, 7.3.1, 7.4, 7.5.2, pp. 10–11
**Answer:** CP can't go negative: if maintenance exceeds income, net income is zero (7.3.1); bids and purchases can't exceed available CP. Carry-over is capped at 30 CP (7.5.2), enforced by discarding down to 30 at the start of Colony Income (7.1.1). With Facilities (36.0), Industrial Center CP counts toward the 30. A player can finish a round with more than 30 CP to pay for refits; what is still above 30 when the next round starts is forfeited (see the 2026-12-23 clarification in C18).
**Follow-up:** not applied yet. Implies: #115/#116 validation: no negative balance; maintenance floors net income at zero; CP above 30 forfeited at the start of an econ round (see C18); the Facilities part only matters if that rule is on.

### C6. How is maintenance calculated (hull size?), and which units are exempt (bases, shipyards, mines…)?
**Affects:** #57, #53 · **Rulebook:** 7.3.1, p10
**Answer:** Maintenance = Hull Size, summed over all units. Exempt: Bases, Starbases, Defense Satellite Networks, Colonies, Colony Ships, Mines, Mining Ships, MS Pipelines, Shipyards. (Flagships also pay none, per the Flagships rule, 23.0.) Example: 3 Cruisers × Hull Size 2 = 6 CP.
**Follow-up:** not applied yet. Implies: maintenance is derived from the tracked fleet (B22's #57 decision gets a rule basis); check `MaintenanceCost` in the unit catalog matches this list.

### C7. Colony income by growth stage, homeworld income, and does MS Pipelines add a bonus?
**Affects:** #55, #56 · **Rulebook:** MS Pipelines 13.0, p15 · **Answer:** Partly (7.1, 7.7): Homeworld 30 CP; colonies 0 (Colony Ship) → 1 → 3 → 5 CP (max). Blockaded colonies (7.1.2) produce no income but still grow. MS Pipelines (13.0, pp. 15–16, pasted 2026-12-20): each friendly Colony (even a new one, not the Homeworld) connected to the Homeworld by a friendly MS Pipeline chain produces +1 CP in the Economic Phase; a Pipeline must be in every planet hex, including the Homeworld, and every hex between; unlimited Colonies, each counted once per phase; Pipelines that moved this turn still count. The maintainer: this is MS Pipeline income, and it needs its own tracker, separate from colony income. Other 13.0 facts: MS Pipelines are single counters (no numeral marker), move 1 hex regardless of Movement tech, are bought and placed at Shipyards, non-combat, no maintenance; a unit that starts and spends its whole move on an unmoved friendly chain moves +1 hex along it, and chains let ships ignore Nebulae and Asteroids and enter Black Holes safely; counters flip to "Moved" when they move.
**Follow-up:** not applied yet. Implies: colony income is entered by hand in MVP (#55), so the stages matter only for ruletips and the reminder (C19); the Colony Income step gets a separate "MS Pipeline income" entry (how many Colonies are connected, = CP), shown only when the `msPipelines` rule is on, with a ruletip to 13.2.2; it's a separate line in the transaction so charts and audits can tell the two apart; the chain movement bonus and "Moved" side feed the B23 movement helper.

### C8. Which page is the tech chart on? Every tech's starting level, max level and costs need checking against it (for example Attack 20/30/25/10).
**Affects:** TechCatalog, UnitCatalog, #115 · **Rulebook:** Research Chart and Ship Chart, Base Empire (pasted 2026-12-20; Alternate Empires and Replicators have their own charts, see C10, C12)
**Answer:** Compared against `TechCatalog.cs` and `UnitCatalog.*.cs` (2026-12-20):
- **Tech costs, starting and max levels: all match** (Ship Size, Attack, Defense, Tactics, Move, Terraform, Exploration, Shipyard, Fighter, Point Defense, Jammer, Cloaking, Scanner, Mines, Mine Sweep, Military Academy, Boarding, Security Forces, Ground Combat, Fast, Advanced Construction, Tractor Beams, Shield Projectors, Anti-Replicator, Supply Range).
- **Ship stats (CP, weapon class, attack, defense, hull, Ship Size needed): match** for SC, DD, CA, BC, BB, DN, TN, Base, DSN, CO, Decoy, MS, Miner, SY, CV, BV, R, Inf, Mar, HI, Grav, Cyb, Mines.
- **Mismatches and gaps found:**
  1. Jammer 1–2 is on the Base Empire chart, but the catalog gates Jamming behind `AlternateEmpires` (its only use is against Missiles, which come from Alternate Empires' Missile Boats). Settle with C12.
  2. Ground unit maintenance: the Ship Chart's ground-unit block says "No maintenance cost", but the catalog charges Marines 2, Heavy Infantry 2, Grav Armor 2, Cyber Armor 3 (Infantry 0). 7.3.1's exemption list doesn't name ground units. Asked below.
  3. Fighters: the catalog has 0 maintenance; 7.3.1 doesn't exempt them and the chart doesn't say. Asked below.
  4. Missing from the unit catalog: Minesweeper (SW, 6 CP, E1-0, hull 1, needs Mine Sweep 1) and Starbase (+12 CP from a Base, A7-3, hull 4, needs Adv. Con. 2).
  5. Transport: the chart text reads "E1 0.5 1" (garbled in the paste); the catalog has Defense 1 and Ship Size 0. Defense rises to 2 with Ground Combat 3. Check the printed chart.
  6. Tech-on-tech prerequisites aren't enforced: Attack 4 and Tractor Beams and Shield Projectors need Adv. Con. 1, Fighter 4 needs Adv. Con. 2 (a TODO in the catalog already); Adv. Con. 1 needs a Ship Size 4+ ship built first (C9).
  7. Fighters vary by Fighter tech (F1 B5-0, F2 B6-0(1), F3 B7-1(2), F4 B8); the catalog has one Fighter entry at B5-0.
- **Settled from 2.3.5, 14.0, 15.0, 20.0, 21.0 (pasted 2026-12-20):**
  - Item 2: ground units "Require no maintenance cost" (21.2). The catalog's Marines 2, Heavy Infantry 2, Grav Armor 2 and Cyber Armor 3 are wrong; all ground units are 0.
  - Item 3: nothing exempts Fighters; Hull Size sets maintenance (2.3.5) and 7.3.1's exemption list doesn't name them, so each Fighter squadron pays 1 (hull 1). The catalog's 0 is wrong (confirmed by the maintainer, 2026-12-20).
  - Item 5: Transports have Defense 1, rising to 2 with Ground Combat 3 when upgraded (Armored Transports with Drop Ships, 21.1.2); the catalog's Defense 1 is right; Ship Size 0 still to check.
- **Other facts from these sections for the fleet model:**
  - Fighters are bought in squadrons on Fighter Squadron counters with numeral markers (15.2.1), placed at a Shipyard, carried only by CVs, BVs, Titans and Unique Ships with Mini-Fighter Bays; Fighter tech upgrades their attack and defense along with other tech when refitted, at no extra cost (15.2.7).
  - DSNs (14.0): Ship Size 2, built at an income-producing Colony, one per Colony, can't build a DSN and a Base (or Base → Starbase) at the same Colony in the same phase, immobile, no maintenance.
  - Ground units (21.2–21.5): no maintenance; bought at an unblockaded Colony, up to its CP number per phase, no Shipyard; Militia are never bought; one free Ground Unit per three unblockaded 5 CP Colonies (not the Homeworld) at the start of each Economic Phase (Infantry at GC1, HI or Marines at GC2).
  - Capturing colonies can grant tech immediately (21.13.5–6), but not in multiplayer games without fixed teams (21.13.7), so not in the MVP's PvP game. Captured NPA ships pay maintenance (19.6).
**Follow-up:** not applied yet. Implies: a catalog-correction ticket (MVP, since purchases, maintenance and refits read the catalog) covering items 2–7, with xunit tests pinning each value to the chart; item 1 waits on C12. The free Ground Unit (21.5) needs a reminder in the econ wizard (colonies aren't tracked, so a ruletip-backed reminder rather than a calculation); ground unit purchase limits per Colony become ruletips.

### C9. Advanced Construction gates: Fighter 4 and Battle Carriers need AC2, Cyber Armor needs AC1 + Ground Combat 3, the Starbase attack bonus needs AC1. Correct? Does AC1 need a Ship Size 4+ ship already built?
**Affects:** TechCatalog · **Rulebook:** 38.0, p34 · **Answer:** Partly (9.9.2, p13): Fast 2 costs 10 CP, is only available with Advanced Construction, and lets DestroyerXs, Battle Carriers and RaiderXs carry Fast tech. Fast 1 (9.9.1) needs no Ship Size 4 and covers Battlecruisers, Flagships, Unique Ships and Decoys. From the Research Chart (Base Empire, 2026-12-20): **Adv. Con. 1** (10 CP) requires building a Ship Size 4+ ship beforehand; unlocks DDXs and Advanced Bases, and is required for Attack 4 (Starbases and Titans only), Tractor Beams (BBs) and Shield Projectors (DNs). **Adv. Con. 2** (10 CP): Battle Carriers, Starbases, Fighter 4, the four MinerXs, and Cyber Armor if Ground Combat 3 (so Cyber Armor needs AC2 + GC3, not AC1 as the question assumed). **Adv. Con. 3** (10 CP): Advanced Raiders (RXs), Advanced Scout #7 (SCX#7), Flagship upgrade. **Follow-up:** not applied yet. Implies: the catalog-correction ticket (C8 item 6) enforces these tech-on-tech gates and AC1's "Ship Size 4+ ship built" condition (derived from purchase transactions); fix the Cyber Armor gate wherever the code says AC1.

### C10. Replicators: exactly which rules do they disable, and do Replicators use the normal CP and tech economy at all?
**Affects:** #123, #116 · **Rulebook:** 40.0, pp. 39–43 (pasted 2026-12-20)
**Answer:** Replicators don't use the normal economy at all (40.3.1: no income, research, maintenance or Production Sheet like other players).
- **Rules never used with Replicators (40.1):** Facilities, Terraforming Nebulae, Unique Ships, Ship Experience, Reaction Movement, Space Amoebas, Blood Brothers alliances, Galactic Capitol, Mission Cards. Only one player may be the Replicators.
- **Can't use:** Colony Ships, Bases, Starbases, DSNs, Shipyards, MS Pipelines; can't be boarded; colonies can't be invaded (ground combat still allowed with several non-Replicator players).
- **Non-Replicator players start with 10 CP** in the bank (their Home System's Barren Planet isn't barren, 40.1.2).
- **Replicator economy:** each Full Colony (and the Homeworld) produces one Hull Point of ships per Economic Phase, even when blockaded; bigger ships by combining (40.3.2); colony depletion from Economic Phase 10 (40.3.3); CP only from Minerals, Resource Cards and Alien Tech cards (10 CP each); CP spends: bid, Research Points (30 CP, once per phase, max 5 per game), Exploration (15), PD/Scan/Sweep (15 each), Move (20, once per phase, instant for all), Homeworld +1 Hull (8, once per phase); no carry-over limit (40.6.4).
- **Research Points (40.5):** earned by encountering enemy ships and tech (the Production Sheet's Things Encountered boxes), max 15, never spent; thresholds unlock ship types. Free Move level at Economic Phases 8 and 16. The Replicator Flagship's stats grow with RP.
- **For the other players:** Anti-Replicator tech (10 CP) lets Transports eliminate a Replicator Colony at Colony Start (40.2.5).
**Follow-up:** not applied yet. Implies: #123 gets the full 40.1 exclusion list as rule relationships (today only Replicators ↔ Terraforming Nebulae is declared); a non-Replicator player's starting CP gets +10 when the `replicators` rule is on; playing AS the Replicators needs its own econ wizard, ship catalog and RP tracker. Decided (2026-12-20): playing as the Replicators is **not MVP** (new post-MVP ticket). Proposed for MVP, not objected to: #123's relationships and the +10 starting CP for non-Replicator players, so the MVP works for someone playing against a Replicator.

### C11. Do Security Forces require Boarding Ships?
**Affects:** #121 · **Rulebook:** Security Forces 20.0, p20; Boarding Ships 19.0, p19 · **Answer:** Yes, in effect (20.0, pasted 2026-12-20): "This technology is only used in conjunction with Boarding Ships." Security Forces 1 gives every ship +1 Hull Size against Boarding Ships (+2 at level 2), instantly, no refit needed; all NPA ships have Security Forces 1. **Follow-up:** not applied yet. Implies: the rules wizard makes Security Forces require Boarding Ships (#121's requires-rule work); Security Forces tech is an automatic upgrade, never a refit.

### C12. Alternate Empires: is the faction gate exactly Missile Boats, Jamming and Fast Battlecruiser?
**Rulebook:** 24.0, pp. 24–25 (pasted 2026-12-20)
**Answer:**
- Alternate Empires have their own ship costs and abilities, on the **Alternate Empire Production Sheet** (their own tech aid). Up to two players can play them, against each other or base empires.
- They get **Missile Boats** (Attack up to 3 regardless of hull, Defense max 1; launch Missiles that fire as A-Class but hit as E-Class, 2 damage). They **can't** research Fast 2, build Titans (except War Sun), CVs or BVs (their Fighters move on their own), or Boarding Ships (their boarded ships are destroyed, and the boarder steals one tech).
- BCs, BBs and DNs each draw a random special ability (24.3 table, 12 results, 10 CP each to research) instead of Fast 1, Tractor Beams and Shield Projectors.
- **Jammer can be researched by any empire** (24.5.1) to counter Missiles; only Cruisers carry it.
- The maintainer (2026-12-20): go over the Alternate Empire tech aid another time; it will have to be entered by hand.
**Follow-up:** not applied yet. Implies: the catalog's `alternateEmpires` gate on Jamming is wrong as a rule (any empire may research it) but harmless in practice (Missiles only exist when an Alternate Empire plays), so either ungate it or keep the gate as "only useful with Alternate Empires" with a ruletip (decide when applying); the Fast gate is already Advanced Construction from level 2 (correct for base empires); playing as an Alternate Empire needs its own catalog entered by hand from the Production Sheet: deferred, its own ticket (not MVP unless decided otherwise).

### C13. Which rule is "roll for ship tech"?
**Affects:** #59 · **Answer:** The Space Wreck roll (B8); rolled during Collect Mineral Income (7.2), from a wreck salvaged in 6.8. **Follow-up:** see B8 and C3.

### C14. How long does tech revealed in battle stay visible?
**Affects:** #3 · **Answer:** Partly (9.10, p13): the tech on ships in a battle is revealed at the start of combat (before Mines) when both sides have combat-capable units; Movement tech is also revealed in the Movement Phase it's used. Ground Combat 2, Terraforming 1–2 and Military Academy 1 are never revealed in space combat. Revealing means announcing it; the Production Sheet stays hidden until the game ends. How long a reveal stays known isn't stated here. **Follow-up:** post-MVP (enemy intel tracking, B21); the open part can wait for that work.

### C15. Which scenarios and player counts exist, and what starting CP, colonies and techs does each give?
**Affects:** #48, #47 · **Rulebook:** Competitive Scenario Book 1.0–4.0 (pasted 2026-12-20)
**Answer:**
- **Standard at-start forces (CSB 1.1.1), unless a scenario says otherwise:** a fully developed 30 CP Homeworld (20 CP with Facilities, MRB 36.0); three Colony Ships, one Miner, four Shipyards and three Scouts at the Homeworld; one Flagship if the Flagships rule is on. No starting CP is given (0; +10 with Replicators, MRB 40.1.2).
- **Starting tech:** the Research Chart's "Start tech" levels: Ship Size 1, Move 1, Shipyard 1, Ground Combat 1, Supply Range 1, Terraform 0, Exploration 0, everything else 0.
- **Scenarios:** 2-player (Small, Standard, Large, Extra Large, 3D, Massive, I Dare You, Double Trouble, Knife Fight, Galactic Capitol, Talon maps), 3-player (Standard, Variable, Teams 2 vs 1 with variants), 4-player (Standard, Variable, Team Play, Teams with Empire Advantages, 3 vs 1, Deep Space, Three/Four Row Deep Space, Two Maps, Talon maps). Most differ only in the map. Some change the economy or starting state: Single Talon Map (4 SC, 4 CO, Ship Size 2–3 and Move 2), 2 vs 1 (allied players pay 1.5× for ships and tech), 3 vs 1 (single player doubles colony income; team starts with Terraform 1 and Scanners 1).
- **Variants:** Quick Start (all non-barren home planets start as full Colonies, no Colony Ships), Small Handicap (a player's colonies grow two steps per phase), Variable but Balanced Home Systems (10 CP planets that grow 5 → 10).
- **Victory conditions:** 2-player: destroy the opponent's Homeworld; multiplayer: destroy any Homeworld, or the short game (3 Colony Points), long game (last standing, +30 CP and two techs for eliminating a player), or "Sinister" (the player on your left).
**Follow-up:** not applied yet. Implies: the MVP's "normal PvP scenario" (B3) is any scenario using the 1.1.1 at-start forces unchanged; the map-only differences don't matter while the map isn't tracked. New game setup (#48) seeds: Homeworld 30 (or 20 with Facilities), counters for 3 Colony Ships, 1 Miner, 4 Shipyards (C21's starting count), 3 Scouts, a Flagship if on, starting tech, 0 CP (+10 with Replicators). Scenarios that change costs, income or starting forces, and the variants, join the post-MVP "other scenarios" ticket (B3). Victory conditions aren't tracked in the MVP. Starting counters (maintainer, 2026-12-20): Shipyards start together as SY #1 ×4; Scouts start split, SC #1, #2 and #3 with one Scout each ("we all split our scouts because they're going off in different directions immediately"); Colony Ships and the Miner are single counters; later changes use the normal split and combine (#67). Counter numbers are whatever chit the player grabs, not sequential: setup might end up as SY #2 and SC #1, #3, #4. So the player enters the counter number whenever a group is created (setup, purchase, split), from that type's free numbers.

### C16. What are the Ship Group Limits per ship type, and how many fleet flags does each player have?
**Affects:** #64 · **Rulebook:** 7.5.5, p11 · **Answer:** Partly: 7.5.5 says if all Group counters of a ship type are in play, no more of that type can be built (unless ships are scuttled). The per-type counts and fleet flag count are on the counter sheet or Ship Chart, still to look up (the catalog has `GroupCounterCount`). Decided (2026-12-20): assume the catalog's current `GroupCounterCount` values are correct for the MVP; audit them against the counter sheets in a post-MVP ticket. **Follow-up:** not applied yet. Implies: new post-MVP ticket "Audit `GroupCounterCount` against the counter sheets"; the counts for Minesweepers, Starbases and fleet flags are still unknown, so they're needed when those units are added (catalog corrections, C8) and before the fleet flag limit check (#68, `ShipGroupLimits`) can work.

### C17. Does Instant Upgrades remove the need to upgrade at a shipyard?
**Affects:** fleet, per-ship tech · **Rulebook:** 30.0, p29 · **Answer:** Partly: 9.11.4's play note says the Instant Technology Upgrade optional rule (30.0) removes the upgrade bookkeeping. Exactly what it changes (free? instant for all ships? refits gone?) still needs 30.0. Maintainer (2026-12-20): "no rule 30". Instant Upgrades isn't played; the option's description in `RulesConfig.Optional.cs` is literally "No.", and the only way it turns on is #99's Konami-code Easter egg (A4). **Follow-up:** not applied yet. Implies: refits (C18) always apply in the MVP; no 30.0 behaviour is built; if #99 ever ships, what the unlocked rule does is decided in #99.

### C18. How does upgrading a ship's tech work: where, when, and at what cost?
**Affects:** per-ship tech (#127) · **Rulebook:** 9.11, pp. 13
**Answer:**
- New tech applies to ships bought in the same and later Economic Phases, never to ships already built (9.11).
- **Refits (9.11.3):** a ship in a System with a Shipyard that doesn't move or use Exploration for a whole turn (begins and ends the turn there) is upgraded to ALL the player's current tech levels by paying CP equal to its Hull Size. No limit per Shipyard. The CP normally comes from CP carried over from the last Economic Phase (refit CP may exceed the 30 cap, but is lost if the refit doesn't happen, 7.5.2).
- **Automatic upgrades (9.11.4):** Bases, Starbases, Defense Satellite Networks and Shipyards upgrade to the latest tech instantly and free (limited by Hull Size); Shipyards can use Shipyard tech the phase it's bought.
- **Hull Size limit (9.2):** Attack and Defense tech on a ship can never exceed its Hull Size; no other tech is limited that way.
- **Record-keeping (9.11.2):** tech is tracked per Group; every ship has at least Attack 0, Defense 0, Tactics 0 and Move 1.
**Follow-up:** not applied yet. Implies:
- A refit is a transaction that happens during a turn, not in the Economic Phase: CP is spent between Economic Phases, so the CP balance and transaction log aren't econ-only (affects #114's transaction model, #119 validation and the econ wizard's carry-over).
- Refitting only some ships of a group means splitting them first (B12, 9.11.1); a refit upgrades every tech at once, so a group's tech is "the player's levels at the time of purchase or last refit", capped at Hull Size for Attack and Defense.
- Saving CP above 30 for planned refits needs recording (7.5.2), and the excess is lost if the refit doesn't happen.
- Bases, Starbases, DSN and Shipyards never need refits.
- Decided (2026-12-20): **refits are MVP**, as their own ticket after #127: a "Refit" action outside the econ wizard (pick a group, or split ships off first; pay Hull Size × ships in CP), and the econ wizard's carry-over allows saving CP above 30 for planned refits, with the excess lost if they don't happen.
- **Clarified by the maintainer (2026-12-23), checked against 7.1.1, 7.5.2 and 9.11.3:** "the excess" is only the CP above 30. Refits are paid from the ordinary CP balance between econ rounds, and there is no separate refit budget to record. The first thing an econ round records is a forfeited amount: whatever the balance has above 30, before any income. It is part of the round's transactions, so the CP balance stays the plain sum of transactions. Replicators have no carry-over limit (40.6.4).

### C19. Colony growth: what are the stages, and what does upgrading a colony mean in the rules?
**Affects:** colony reminder step (new ticket), #55 · **Rulebook:** 7.7, p11
**Answer:** "Upgrading colonies" isn't a purchase; it's step 7 of the Economic Phase, Adjust Colony Income. In order: 3 CP colonies → 5 CP (remove the "3 Colony" counter); 1 CP colonies → flip to "3 Colony"; Colony Ships on planets → flip to Colony side with a "1 Colony" marker. A damaged Homeworld grows one step (5 → 10, etc.; 7.7.2). Blockaded colonies still grow.
**Follow-up:** not applied yet. Implies: #55's reminder step is the last econ step (Colony Growth) and lists those three flips in that order, plus damaged homeworlds.

### C20. Must every ship in a group have the same tech levels? Can an upgraded and a non-upgraded ship of the same type share a group counter?
**Affects:** #63, #64, #127 (raised by B9) · **Answer:** Yes: ships in a group must be exactly the same type with all matching technology (answered in B12, 2026-12-20). Rule basis: 7.6.1, new ships may join an existing Group in the same hex only if of the same type and technology level; 9.11.1, Group Uniformity: ships in a Group must have identical technology, otherwise separate Group counters. **Follow-up:** see B12.

### C21. Purchases and placement: does the MVP check Shipyard capacity, and the tech a ship is built with?
**Affects:** #60, #127, #116 (raised by 7.5.4 and 7.6.1)
_Rules (pasted 2026-12-20): ships are built with the empire's latest tech, including tech bought in the same phase; players may choose to build with lower tech (7.5.4). Starting tech only allows Scouts, Colony Ships, Mining Ships, Decoys, Shipyards and MS Pipelines (7.5.3). Units are placed at Shipyards; capacity is Hull Points per Shipyard by Shipyard tech level (7.6.1, 9.6). The MVP doesn't track hexes or Shipyard locations._
_9.6 (p12): Shipyard tech 1 = 1 Hull Point per Shipyard per Economic Phase; tech 2 = 1.5 (total for the hex, rounded down); tech 3 = 2. Capacity is per hex, so the MVP's total-capacity check is an approximation._
Questions: does a purchase default to the latest tech with an option to pick lower? Does the MVP check total Shipyard capacity (needs a count of Shipyards), or leave placement to the table with a ruletip?
**Answer:** Shipyards are tracked in the MVP (2026-12-20): a player starts with a set number, buys more (purchases are tracked anyway, with limits on how many can be bought), and Shipyard counters are chits that show how many Shipyards are there, like ship group counters. Shipyard tech is bought and applies instantly (an instant upgrade). Build tech: default to the latest tech; overriding with lower tech comes after MVP, but it will be built because it's part of the rules (7.5.4) (2026-12-20).
**Follow-up:** not applied yet. Implies: new post-MVP ticket "Build ships with lower tech than your latest (7.5.4)"; Shipyards join groups as tracked counters (starting count from the scenario, C15; purchase limit from the counter count; derived from transactions); Shipyard tech level drives capacity (Hull Points per Shipyard, 7.6.1, 9.6); new ticket or part of #60/#64.
**Decided (2026-12-20): checking Shipyard capacity on purchases IS in the MVP.**
**Open decision for the apply phase: how the MVP checks it.** Capacity is per hex (9.6; 1.5 at Shipyard tech 2 rounds down per hex), but the MVP doesn't track hexes, so a total across all Shipyards is only an approximation: it can allow purchases the board can't place (and rounding per hex differs from rounding the total). Options include the total as an approximation with a ruletip, or recording which Shipyards are together (for example per Shipyard counter, since one counter's Shipyards are in one hex). Settle this when planning #60; don't treat the approximation as settled.

### C22. Basic unit types: what does the app need from 8.0?
**Affects:** #60, #64, #127, C21, B23 · **Rulebook:** 8.0, pp. 11–12 (pasted 2026-12-20)
**Answer:**
- **Bases (8.1):** need Ship Size 2; built at a Colony that produced income this Economic Phase (not new or blockaded), not by Shipyards; one per hex, ever; can't move; fight but can't retreat; no maintenance; face down with a numeral marker.
- **Shipyards (8.2):** built by a Colony that produced income, no Shipyard needed; at most one per planet per Economic Phase (more in later phases); face down with a numeral marker; can't build ships the turn they're built; no maintenance.
- **Decoys (8.3):** 1 CP each, built at a Colony that produced income, no Shipyard needed; the numeral marker equals the CP paid (= how many Decoys); move at the current Movement tech, upgraded automatically; can't attack, defend or explore; no maintenance.
- **Colony Ships (8.4) and Mining Ships (8.5):** always a single ship, never a numeral marker, always face up (Colony Ships); move 1 hex regardless of Movement tech; no maintenance. A Colony Ship flips to its Colony side in the Economic Phase after colonizing; Barren Planets need Terraforming (9.7).
**Follow-up:** not applied yet. Implies:
- The counter model (B7, B9, C21) covers Bases, Shipyards and Decoys as counters with a numeral count, like ship groups; Colony Ships and Mining Ships are counters of exactly one.
- Validations the MVP can make: Ship Size 2 for Bases; Shipyard capacity (MVP, method open, see C21) excludes Shipyards bought this phase. Validations it can't make without tracking colonies or hexes (one Base per hex, one Shipyard per planet per phase, built only at income-producing colonies): ruletips instead.
- #127 per-ship tech: Decoys' Movement tech follows the current level automatically (no shipyard upgrade).
- B23 movement helper: Colony Ships and Mining Ships move 1 hex; Bases never move; Decoys move at current Movement tech.

## Anything else?

Anything we didn't ask that we should know?

**Answer:** No (2026-12-20).
