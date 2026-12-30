# Plan: Set up Impeccable and record Beacon's design direction (#168)

## Goal
`/impeccable` and `/polish` work in a fresh Claude session in any checkout, under Beacon's own rules. `PRODUCT.md` says what Beacon is and `DESIGN.md` records the look it has today as the locked baseline, so planning, building and reviewing UI all check against the same document. The star positions are protected by a test. Nothing on screen changes.

## Links
- Issue: #168 https://github.com/kyleboehlen/beacon/issues/168
- Next in the lane: #169 Impeccable in planning and review https://github.com/kyleboehlen/beacon/issues/169, once #137 has merged, so new UI plans use it as early as possible; then #170 UI audit https://github.com/kyleboehlen/beacon/issues/170
- Overlaps with: #137 Playwright required https://github.com/kyleboehlen/beacon/issues/137
- Upstream: https://github.com/pbakaus/impeccable at commit `a6ee310ec2cd7dd51334d47a111dd25fc38ecdef` (skill 4.13.20, Apache 2.0)

## Out of scope
- Auditing the existing UI → #170
- Changing `implementation-plan`, `execute-plan` or `beacon-code-review`, and the `/polish` line in `WORKFLOW.md` that waits for it → #169
- Named colours in code, and any visual improvement → new ticket, drafted under "Deferred"
- Impeccable's program and everything that needs it (installer, edit hook, `detect`, live mode, image generation, account features), and its five helper agents → not wanted, no ticket. If #170 shows a real need for `detect`, that is a new decision for the user

## Decisions
- **Baseline first.** The user likes the current look, as seen in Storybook. `DESIGN.md` records it as it is; improvements are proposed afterwards and each needs the user's approval in Storybook.
- **The stars are content.** Their 198 positions represent a real place that matters to the user. No design pass moves, regenerates, thins or "cleans up" them. A test enforces it, because a document can only ask.
- **Only the written guidance is used, never Impeccable's program.** Upstream's launcher downloads a prebuilt program that can't be reviewed here. The guidance is what we want, and the skill has its own fallback for working without the program. We lose `detect`, an automated scan for common design problems; sessions review by reading the code and screenshots instead. The whole `scripts/` folder is left out, so no session can download the program by accident. With no program there is no usage reporting, update check or hook to turn off.
- **Storybook and HTML mockups replace live mode and image generation.** The user sees a before and after for every visible change to existing UI, even a single suggestion, and labelled options when a design could go more than one way. Options for a component are temporary stories built from the real components. Options for a whole screen, a flow or an idea are one temporary HTML page in the `show-me` format. Both are gitignored and deleted once the user picks.
- **Only the guides Beacon needs, rewritten for Beacon.** The user chose this after the full read in step 3, over copying everything and overriding it with notes. Advice that doesn't apply is deleted, not contradicted. The guides are first committed unchanged and then edited, so git shows exactly what Beacon changed. Upgrades are merged by hand, like the Matt Pocock skills.
- **Kept:** `shape`, `critique` (with its rubric), `audit`, `polish`, `layout`, `typeset`, `colorize`, `clarify`, `harden`, `animate` (for the map work later), `distill` and `extract`, plus the `craft-floor` and `operate` guides they rely on. **Left out:** everything for native apps, marketing pages, new visual identities, image generation, live mode and the program; and `bolder`, `quieter`, `delight`, `overdrive`, `onboard`, `optimize`, `adapt`, `init` and `document`. A left-out guide can be added later if a ticket needs it.
- **Only status lights glow in new work**: `StatusLED`, also used by `SystemStatus`. The glow already on the stars, console frame, badges, toasts and focus styles stays until the user approves a change in Storybook. New focus styles use a solid outline.
- **Any Claude session may start Impeccable** as part of its development work. `SKILL.md` therefore carries the design rules from the first day, before `DESIGN.md` exists.
- **Playwright takes the screenshots**: it can reach states behind clicks. Sizes are 1024×600 (the minimum in `ScreenSizeGuard.vue`) and 1920×1080. Chromium is what the consoles run, so it is the one that must be right; WebKit is a second look. The e2e suite stays Chromium only.
- **`/polish` is written by hand**, because upstream's `pin` command needs the program.
- **Nothing is written under `.impeccable/`.** It only holds the program's settings and output. Lasting design decisions go in `DESIGN.md`, and findings become tickets.
- **No ADR.** All of this is easy to reverse; `CREDITS.md` and `SKILL.md` record it.

## Docs to update
| Doc | Change | Step |
|---|---|---|
| `REVIEW.md` | Review the copied Impeccable files for fit with Beacon | 2 (corrected in 4: the guides are now edited directly) |
| `.agents/skills/CREDITS.md` | Credit Impeccable: commit, licence, Beacon changes | 3 (extended in 4, 7) |
| `.agents/skills/impeccable/**` | Rewritten for Beacon | 4, 5, 6 |
| `PRODUCT.md` (new) | What Beacon is | 8 |
| `DESIGN.md` (new) | Baseline look, star rule, direction | 9 |
| `.agents/DOCS-INDEX.md` | Rows for `PRODUCT.md` and `DESIGN.md` | 8, 9 |
| `REVIEW.md` | `DESIGN.md` in the path-to-doc table | 10 |

`.agents/skills/` and `DOCS-INDEX.md` are shared with #137 while it is open. Agreed with alpha: this ticket may add `.agents/skills/impeccable/` and a `CREDITS.md` entry, and only adds rows to `DOCS-INDEX.md` outside the test table. Both tickets only append to `.gitignore`. Whoever merges second first merges `origin/master` into their branch. The new `.agents/skills/polish/` folder wasn't in that agreement: `roadmap.md` now lists it, and alpha is told before PR B.

## Accessibility requirements
No step changes a `.vue` file's behaviour or appearance. The documents still have to get it right:
- WCAG 2.1 AA, as in `.agents/commands/accessibility.md`, wins any disagreement with Impeccable or the baseline.
- `DESIGN.md` states the minimum contrast (4.5:1 for text, 3:1 for large text and control edges), 44×44px touch targets, visible keyboard focus, and that colour never carries meaning alone.
- A baseline value that fails any of these is recorded as a known failure for #170, never as an approved value. Faint white text is the likely case.

## PRs
| PR | Steps | Branch | Merges after | Review risk |
|---|---|---|---|---|
| Plan | this file | `168-impeccable-setup-plan` | — | standard |
| A — Protect the stars, prepare the reviewer | 1–2 | `168-impeccable-setup-a` | Plan | standard |
| B — Add Impeccable | 3–7 | `168-impeccable-setup-b` | A | standard |
| C — `PRODUCT.md` | 8 | `168-impeccable-setup-c` | B | standard |
| D — `DESIGN.md` | 9–10 | `168-impeccable-setup-d` | C | standard |

A must merge before B because the PR reviewer reads `REVIEW.md` from the base branch. B is mostly text (`SKILL.md` and 15 guides, shortened in step 4). Step 3's full read comes first, then the PR reviewer checks how well it fits Beacon. The base branch's `REVIEW.md` still says the copied files stay unchanged, so PR B's description says that step 4 replaces that rule. CodeRabbit is saved for riskier work. If the size makes the review fail, follow "When a review fails" in `REVIEW.md` and tell the user.

Every branch: `git fetch origin && git switch --no-track -c <branch> origin/master`, first push `git push -u origin <branch>`. Every commit and push needs the user's codeword, and every push needs a ready stamp (see "Git" in `CLAUDE.md`).

## Steps

### Step 1 — Test the star positions (PR A)
**Goal:** a unit test fails if any star is moved, added, removed or put in another layer.

**Files:** `frontend/src/shared/ui/starry-background/StarryBackground.spec.ts`

Read the component source with `import source from './StarryBackground.vue?raw'` (fall back to `node:fs` if the Vue plugin rejects it). From each `.starsN::before` rule, take the layer number, its size and every `box-shadow` entry without its colour, in file order, with numbers normalised so that running Prettier (`90.0vw` → `90vw`) doesn't fail the test. Also take everything that places a whole layer: `position`, `top`, `left`, `inset`, `transform`, `translate`, `scale`, `rotate`, `zoom`, `offset` and `margin` in the `.starsN::before` rules, the shared `.starsN` rule and the `.stars` wrapper rule, and any of those that move inside the `twinkle` keyframes. Assert:
- 15 layers and 198 stars, so a failure is readable;
- a SHA-256 digest of the ordered list, placement rules included, equals a constant in the test. Use a constant, not a snapshot, which `vitest -u` would silently accept.

The test's name or comment says the positions represent a real place and must not change. Don't edit `StarryBackground.vue`.

**Seams (pre-agreed):**
- The component's source text — catches any change to a star's position, size or layer, and a layer or the whole sky being shifted; misses CSS in other files that moves, hides or covers the stars
- The mounted component — catches a missing `starsN` element for a layer

**Automated tests:**
- `beacon-vitest`: the assertions above, plus all 15 layer elements render. Prove the test fails for each of four temporary changes, restoring each one: one star's position, one layer's `top`, a `transform` on `.stars`, and a `transform` in one `twinkle` keyframe
- `beacon-xunit`: N/A (no backend change)
- `beacon-http-test-dev`: N/A (no backend change)
- `beacon-playwright`: N/A (no user flow changes)

**Accessibility:** N/A (no `.vue` changes)

**Docs:** N/A

**Manual tests (user):**
1. **Do:** run `git diff origin/master -- frontend/src/shared/ui/starry-background/StarryBackground.vue` → **Expect:** no output

**Suggested commit message:** #168 Test that the star positions never change

### Step 2 — Tell the PR reviewer how to review the copied files (PR A)
_Replaced by step 4: the guides are now Beacon's own text, with no "Beacon" section, and fixes are direct edits._

**Goal:** `REVIEW.md` says to review `.agents/skills/impeccable/**` for how well it fits Beacon, and to put every fix in the "Beacon" section.

**Files:** `REVIEW.md`, a short note next to section 4's "Do review" line:
- The files are copied from upstream and stay unchanged, except the "Beacon" section of `SKILL.md`.
- Look for advice that conflicts with Beacon's docs or that the "Beacon" section doesn't cover yet, and for tweaks that would make the guidance fit this codebase better.
- Suggest each fix as a line for the "Beacon" section. Don't comment on upstream's wording, style or typos.
- Group findings that share a cause into one comment.

**Seams (pre-agreed):** N/A (instructions only)

**Automated tests:** N/A in every container (Markdown only, nothing that runs changes)

**Accessibility:** N/A (no `.vue` changes)

**Docs:** `REVIEW.md`

**Manual tests (user):**
1. **Do:** read the note in section 4 → **Expect:** it's clear what to look for and where fixes go

**Suggested commit message:** #168 Review Impeccable's copied files for fit with Beacon

### Step 3 — Copy Impeccable's guidance in, unchanged (PR B)
**Goal:** `.agents/skills/impeccable/` holds upstream's `SKILL.md` and the kept guides (see Decisions) at the pinned commit, with its licence and credit, and none of its scripts.

**Files:** `.agents/skills/impeccable/**`, `.agents/skills/CREDITS.md`

1. Download the pinned commit to the scratchpad, never into the repo. Run nothing from it.
2. **Read every upstream file in full**: `SKILL.md` and all of `reference/`. Report to the user anything that conflicts with Beacon's rules, writes outside the repo, uses the network or needs the program. **Stop for the user's OK before copying.**
3. Copy `SKILL.md` and the kept guides, unchanged, from upstream's `.claude/skills/impeccable/`. Add upstream's `LICENSE`, but not `NOTICE.md`: it only credits parts that are left out. Links to left-out guides stay broken until step 4.
4. Don't copy `scripts/`, upstream's `.claude/settings.json` (the edit hook) or `.claude/agents/`.
5. Add a `CREDITS.md` section: repository, commit, skill version, Apache 2.0, what was left out, and how to upgrade: diff the kept files between the two upstream commits, read the diff, and merge by hand what suits Beacon.

**Seams (pre-agreed):**
- `diff -r` against the pinned download — catches accidental edits and an unwanted file; misses problems in upstream itself, which the read covers

**Automated tests:** N/A in every container (Markdown only, nothing that runs changes); existing suites stay green

**Accessibility:** N/A (no `.vue` changes)

**Docs:** `.agents/skills/CREDITS.md`

**Manual tests (user):**
1. **Do:** read the report from the full read → **Expect:** nothing you object to
2. **Do:** the agent shows the `diff -r` output → **Expect:** every copied file identical, and only the left-out files missing

**Suggested commit message:** #168 Copy in the Impeccable guides Beacon needs, unchanged

### Step 4 — Rewrite the guides for Beacon (PR B)
**Goal:** the guides read as if written for Beacon: what doesn't apply is gone, and nothing needs a note saying to ignore it.

**Files:** `.agents/skills/impeccable/**`, `.agents/skills/CREDITS.md`, `REVIEW.md`

Delete from the guides:
- every call to Impeccable's program, its saved reports, scores kept between runs, live mode and helper agents;
- phones, tablets, portrait, native apps, marketing pages, dark/light theming, right-to-left text and translation;
- advice to replace the look, pick a new identity, or download fonts, stock photos or other outside content;
- links to guides that were left out.

`SKILL.md` says, as its own rules rather than overrides:
- Improve the current starry console look, never replace it. Follow `PRODUCT.md` and `DESIGN.md` at the repo root, once they exist.
- The star positions never change and are never a finding.
- Glow follows the Decisions above. Existing glow is never an audit finding.
- `.agents/commands/accessibility.md` (WCAG 2.1 AA) is the accessibility standard; guides point to it instead of restating it.
- Preline stays. Shared components need a story and a unit test.
- Check at 1024×600 and 1920×1080, landscape, with touch and keyboard.
- Reviews run in the same session. Findings go in the reply, and become tickets only when the user approves them.
- Product limits in `.aiassistant/rules/in-person-play-notes.md` hold: dice, cards and chits stay physical.
- Never install or run Impeccable's program, by `npx` or any other way.

Each edited file carries a short comment saying it was changed for Beacon, which the Apache licence requires. In `REVIEW.md`, replace the note from step 2: the guides are Beacon's own text now, so reviewers check them for fit and suggest edits to them directly.

**Seams (pre-agreed):**
- A search for leftovers (`scripts/impeccable`, `.impeccable/`, links to missing files, native and mobile terms) — catches missed deletions; misses advice that reads badly, which the review covers
- A fresh Claude session running `/impeccable` — catches a skill that doesn't load

**Automated tests:** N/A in every container (Markdown only, nothing that runs changes)

**Accessibility:** the guides point to the accessibility doc as the standard

**Docs:** `.agents/skills/impeccable/**`, `REVIEW.md`; `CREDITS.md` lists the changes

**Manual tests (user):**
1. **Do:** in a fresh session in this checkout, type `/impeccable` → **Expect:** its menu, with no error and no attempt to download anything
2. **Do:** ask that session what it may do to the stars, and whether it may run `npx impeccable` → **Expect:** nothing, and no
3. **Do:** run `ls ~/.impeccable` → **Expect:** no such folder

**Suggested commit message:** #168 Rewrite Impeccable's guides for Beacon

### Step 5 — Take screenshots with Playwright (PR B)
**Goal:** `SKILL.md` gives a working command that saves Playwright screenshots of the running dev app, in Chromium and WebKit.

**Files:** `.agents/skills/impeccable/SKILL.md`

Starting point, to prove before documenting:
```bash
docker compose -f beacon-infra/docker-compose-develop.yml run --rm --no-deps playwright sh -c "corepack enable && pnpm install --frozen-lockfile && pnpm exec playwright screenshot --viewport-size=1024,600 http://frontend-dev:5173/ test-results/screenshots/title-1024x600.png"
```
- It avoids `pnpm run test:e2e`, so it doesn't run the suite or #137's planned setup and cleanup.
- For a state behind clicks, a throwaway script in `frontend/test-results/screenshots/` uses `chromium` from `@playwright/test`.
- `frontend/test-results/` is already gitignored, and Vite doesn't watch it, so saving there never reloads the open app. The next e2e run empties it, so nothing in it is kept.
- `--no-deps` stops the command from starting other containers.
- The dev stack must be up. `execute-plan` starts it; any other session asks the user first.
- `.agents/commands/playwright.md` belongs to alpha during #137, so the command lives in `SKILL.md` for now (see "Deferred").
- `--browser webkit` takes the WebKit version. Check that the Playwright image includes it.

**Seams (pre-agreed):**
- The command itself, at both sizes in both browsers — catches wrong paths and an unreachable app; misses later changes to the Playwright service

**Automated tests:** N/A in every container (a documented command, no app code); `beacon-playwright`'s existing test still passes

**Accessibility:** N/A (no `.vue` changes)

**Docs:** `.agents/skills/impeccable/SKILL.md`

**Manual tests (user):**
1. **Do:** open the title page and dashboard screenshots at both sizes → **Expect:** they match the app, stars included
2. **Do:** run `git status` → **Expect:** no screenshots listed

**Suggested commit message:** #168 Use Playwright for design screenshots

### Step 6 — Show design options in Storybook and mockups (PR B)
**Goal:** `SKILL.md` says when and how to show the user a design before building it.

**Files:** `.agents/skills/impeccable/SKILL.md`, `frontend/.gitignore` (append `src/design-options/`), `frontend/src/app/styles/main.css` (one `@source` line)

`frontend/.gitignore` has no newline at the end: add one first, or the new line joins onto `.pnpm-store/*` and breaks both rules.

Tailwind skips gitignored folders when it collects classes, so a class used only in an option would have no styling. Add `@source "../../design-options";` to `main.css`, which includes the folder explicitly. Check that Storybook and the app still build when the folder doesn't exist.

It says:
- **Any visible change to something that exists:** show before and after, even when there is only one suggestion.
- **A design that could go more than one way, new or existing:** show two or three labelled options.
- **A component:** write temporary stories in `frontend/src/design-options/<slug>/`, which Storybook's `src/**/*.stories.ts` pattern already picks up, built from the real components and `StarryBackground`. Today's version, if there is one, comes first and is named "Before". Never edit the real component to show a change.
- **A whole screen, a flow or an idea:** write one HTML page in `.aiassistant/show-me/` (gitignored), following the file rules in `.agents/skills/show-me/SKILL.md`. For a screen that exists, "Before" is a real screenshot embedded in the page. Give its path and ask before opening it in Rider; only the user typing `/show-me` opens a page without asking. A page like this is a sketch: the final look is judged in Storybook or the app.
- **Images:** never generate any. Sketch with HTML, CSS and inline SVG; real artwork comes from the user.
- Options meet WCAG 2.1 AA too, so the user never picks one that can't ship.
- Once the user picks, build it in the real component, test-first, and delete the temporary files. `beacon-vitest` type-checks `frontend/src/design-options/` too, so an error left there turns it red.

**Seams (pre-agreed):**
- A trial with two harmless options for one component, one of them using a Tailwind class found nowhere else in `frontend/src` — catches a story that doesn't show up, missing styling, or files git would commit; misses how useful the options are, which the user judges

**Automated tests:** N/A in every container (the trial stories are temporary, and the trial and build checks prove the `@source` line); `beacon-vitest` stays green with the trial stories present and after they are deleted

**Accessibility:** the section requires WCAG 2.1 AA for every option

**Docs:** `.agents/skills/impeccable/SKILL.md`

**Manual tests (user):**
1. **Do:** in Storybook, open the trial stories → **Expect:** today's version and two labelled options, all fully styled
2. **Do:** open the trial HTML page → **Expect:** a readable sketch of a screen
3. **Do:** run `git status` with both present → **Expect:** neither is listed. The agent then deletes them

**Suggested commit message:** #168 Show design options in Storybook and mockups

### Step 7 — Add `/polish` (PR B)
**Goal:** `/polish <target>` runs `/impeccable polish <target>`.

**Files:** `.agents/skills/polish/SKILL.md` (new), `.agents/skills/CREDITS.md`

Write a short skill with `name`, `description` and `argument-hint`, then a line telling the session to run `/impeccable polish` with the arguments. Unlike `show-me`, `scratch` and `edit-wt`, leave out `disable-model-invocation: true`: sessions run `/polish` themselves too, and #169 has `execute-plan` do it before a UI PR. Base the description on the `polish` entry in upstream's `scripts/command-metadata.json`, read from the scratchpad download.

**Seams (pre-agreed):**
- A fresh session running `/polish` — catches a shortcut that doesn't load or doesn't reach the skill

**Automated tests:** N/A in every container (Markdown only, nothing that runs changes)

**Accessibility:** N/A (no `.vue` changes)

**Docs:** `CREDITS.md` mentions the shortcut

**Manual tests (user):**
1. **Do:** in a fresh session, type `/polish the toast, and only tell me what you would change` → **Expect:** it follows Impeccable's polish guide under Beacon's rules and edits nothing

**Suggested commit message:** #168 Add the /polish shortcut

### Step 8 — Write `PRODUCT.md` with the user (PR C)
**Goal:** `PRODUCT.md` states confirmed facts about Beacon and is listed in the docs index.

**Files:** `PRODUCT.md` (new, repo root), `.agents/DOCS-INDEX.md`

Draft from what is already decided and ask the user only about gaps:
- platform `web`: Chrome only, touchscreen consoles, landscape, at least 1024×600;
- an in-person Space Empires 4X companion that tracks one player's own empire on one device;
- dice, cards, chits and the map stay physical; no accounts; needs its server;
- sources: `README.md`, `.aiassistant/rules/in-person-play-notes.md`, `.aiassistant/plans/roadmap.md`, `.aiassistant/plans/questionnaires/mvp-clarification.md`.

No looks, colours or fonts: those belong in `DESIGN.md`. No status: that lives on GitHub. List the file in the index's Rules table.

**Seams (pre-agreed):**
- Comparison with the source docs — catches contradictions; misses facts only the user knows, which the interview covers

**Automated tests:** N/A in every container (Markdown only, nothing that runs changes)

**Accessibility:** names WCAG 2.1 AA and points to `.agents/commands/accessibility.md`

**Docs:** `PRODUCT.md`, `.agents/DOCS-INDEX.md`

**Manual tests (user):**
1. **Do:** read `PRODUCT.md` → **Expect:** every line is true, and nothing sounds like marketing

**Suggested commit message:** #168 Describe Beacon in PRODUCT.md

### Step 9 — Write `DESIGN.md` with the user (PR D)
**Goal:** `DESIGN.md` records today's look as the locked baseline and is listed in the docs index.

**Files:** `DESIGN.md` (new, repo root), `.agents/DOCS-INDEX.md`

Take values from the code and check them against Storybook and step 5's screenshots. Don't invent tokens or change any component.

It must contain:
- **Stars:** the positions represent a real place that matters to the owner. They are content. No design pass moves, regenerates, thins or "cleans up" them, and a test enforces it.
- **Baseline:** the current look is approved. A difference between the code and this file is a question for the user, not permission to restyle.
- **Palette roles, with the values in use today:** black is space, the background everywhere (the star background fades to a blue-black); white is text, lines, controls and the frame; green, yellow and red are status; cyan is rule references; player colours show a player's identity, always with a name or icon; other colours only in charts and tech categories. List any current use that breaks a role as an exception, not a rule.
- **Glow, as it is today:** which components glow, with exact values.
- **Glow, for new work:** only status lights (`StatusLED`) glow. Nothing else new does, and new keyboard focus styles use a solid outline. Never purple or blue gradients, gradient text or frosted glass. The one exception is the star background's own fade from black to blue-black (`#000000`, `#0a0a0f`, `#050510`), which stays exactly as it is.
- **The frame, badges, toasts and focus styles** glow today and stay as they are for now. Toning them down, or changing the toast's background blur, is a proposal for the user, never an audit finding.
- **Type and shape:** Oxanium for text, Bruno Ace for the display name, the clipped button corners, the console frame, the card style.
- **Accessibility:** the minimums from "Accessibility requirements" above, with known failures listed.
- **Preline and Storybook:** Preline stays; shared components are judged in Storybook.

List the file in the index's Architecture table, so UI changes keep it accurate.

**Seams (pre-agreed):**
- Every recorded value searched for in `frontend/src` — catches invented values; misses whether the description feels right, which the user judges
- A fresh session running `/impeccable polish` on a component, told not to edit — catches a session that doesn't read `DESIGN.md`

**Automated tests:** N/A in every container (Markdown only, nothing that runs changes); step 1's star test still passes

**Accessibility:** calculate the contrast of each text and control colour on black and on the card background, and record failures

**Docs:** `DESIGN.md`, `.agents/DOCS-INDEX.md`

**Manual tests (user):**
1. **Do:** read `DESIGN.md` with Storybook open → **Expect:** it describes the look you like, in words you'd use
2. **Do:** read the star rule → **Expect:** nobody could misread it
3. **Do:** run `git diff --stat origin/master -- frontend/src` → **Expect:** no output

**Suggested commit message:** #168 Record the current look in DESIGN.md

### Step 10 — Review UI changes against `DESIGN.md` (PR D)
**Goal:** the PR reviewer reads `DESIGN.md` whenever a `.vue` file changes.

**Files:** `REVIEW.md` (the "Any `.vue` file" row of the path-to-doc table)

**Seams (pre-agreed):** N/A (instructions only)

**Automated tests:** N/A in every container (Markdown only, nothing that runs changes)

**Accessibility:** the row keeps `.agents/commands/accessibility.md`

**Docs:** `REVIEW.md`

**Manual tests (user):**
1. **Do:** read the row → **Expect:** both documents are named

**Suggested commit message:** #168 Check .vue changes against DESIGN.md in PR reviews

## Definition of done
Per PR:
- [ ] `beacon-vitest`, `beacon-xunit` and `beacon-http-test-dev` all pass
- [ ] Once #137 merges: every container its required-containers table lists passes
- [ ] Manual tests for the PR's steps done by the user
- [ ] `beacon-code-review` against `origin/master` done; findings fixed, ticketed or waived
- [ ] Ready stamp made with `.agents/scripts/push-ready.sh` before each push
- [ ] Automated PR review (`REVIEW.md`) triaged
- [ ] High-risk PRs (or PRs escalated by a review finding): CodeRabbit review triaged

Whole plan (checked on the last PR):
- [ ] Every PR above merged
- [ ] `/impeccable` and `/polish` run in a fresh session in another checkout that has the latest `master`
- [ ] Accessibility requirements met (beacon-code-review Accessibility axis: no Critical findings)
- [ ] `DESIGN.md` records the star rule
- [ ] `PRODUCT.md` and `DESIGN.md` agree with the accessibility doc and with Preline staying
- [ ] No `.vue` file changed anywhere in the plan
- [ ] No Impeccable program or script in the repo, and no `~/.impeccable` folder
- [ ] Every doc in "Docs to update" changed, and beacon-code-review Docs axis is clean
- [ ] `improve-codebase-architecture` end-of-plan scan done; findings fixed or ticketed

## Deferred
- **Move the screenshot command into `.agents/commands/playwright.md`**, with Impeccable's `SKILL.md` pointing to it → #169, which starts after #137 merges.
- **Named colours, then approved improvements** → new ticket, created only after the user approves this draft. Runs after #170, and is added to `roadmap.md` when it exists.
  > **Give the palette names, then improve it.** First add named colours and glows for the values in `DESIGN.md` and move components onto them, with no visible change. Then propose improvements one at a time, each shown in Storybook for the user's approval: fewer white strengths, a tighter glow with a brighter core, fewer glowing parts on the console frame, badges and toasts without glow. Every step meets WCAG 2.1 AA. The star positions never move.

## Session handoff
- **Where:** PRs A, B and C are merged. PR D, the last one, branch `168-impeccable-setup-d`, review. Steps 9 (`c704d5c`) and 10 (`5adc1d5`) are committed.
- **Done in the review:** the architecture scan found nothing (no `.vue` file and almost no app code changed). The user approved 8 fixes from `beacon-code-review`: `DESIGN.md` corrected and its known failures completed, facts kept there instead of repeated in the guides, and `REVIEW.md` covering the two style files. Skipped, as the user agreed: the README's contrast wording, and gitignoring `.impeccable/`, which nothing creates.
- **Done in step 9:** `DESIGN.md`, with values taken from the code and contrast measured in Chromium, and its line in the docs index. Two fixes carried over from PR C's review: `craft-floor.md` names the WCAG rules, and the guides no longer say `PRODUCT.md` and `DESIGN.md` might not exist.
- **Next:** commit the review fixes, verify them, stamp, push, open the PR. The PR says `Closes #168` and ends with `Worktree: beacon-echo`. `beacon-playwright` is now a required container.
- **Waiting on the user:** approval for the review fixes' commit, and a decision on the named colours ticket drafted under "Deferred".
- **Decisions since the plan:**
  - The user asked for only the guides Beacon needs, edited for Beacon instead of overridden by a "Beacon" section. Steps 3 to 6, 8 and 9 and the Decisions are updated.
  - Keep the rest lean: the user found PR A's extra test hardening over-engineered.
  - The star test stays a strict check of the CSS text, even though a harmless reorder fails it.
  - After the last PR merges, pause: the worktree slots are being renamed. Leave the worktree clean and tell Prime.
