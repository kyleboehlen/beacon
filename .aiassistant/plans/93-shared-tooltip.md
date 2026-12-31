# Plan: Shared accessible tooltip (#93)

## Goal
Any element in Beacon can be wrapped in one generic, accessible `Tooltip` that shows whatever content it is given. Three thin components are built on it: `InfoTooltip` (a built-in "i" button), `Ruletip` (rule notes plus a link to the rulebook page, around any element) and `InfoRuletip` (a `Ruletip` around the "i" button). The splash page's hand-rolled info panel is replaced by `InfoTooltip`, the first screen to use it.

## Links
- Issue: [#93 Shared accessible tooltip](https://github.com/kyleboehlen/beacon/issues/93) (no parent)
- Unblocks: [#158 Require ruletips](https://github.com/kyleboehlen/beacon/issues/158)
- Related: [#100 Tech tree audit](https://github.com/kyleboehlen/beacon/issues/100)
- Decisions: `.aiassistant/plans/questionnaires/mvp-clarification.md` (B20, Cross-cutting requirements)

## Out of scope
- `TechLevelTree` is its own component, not a tooltip. Its accessibility, and whether it leaves Preline → #100
- Tooltips on `TabsNav` or the dashboard tabs. No tab has specced tooltip content, so only a Storybook story proves a tab can be wrapped
- Any other change to the splash page's look or text → its audits, #171 and #191
- Requiring ruletips → #158. Adding them to real screens → each screen's own ticket

## Decisions
- We write our own tooltip instead of wrapping Preline's: Preline's has no Escape, closes when the pointer leaves the trigger, closes on blur (so a link inside can't be reached) and can't combine hover with click. Preline itself stays installed.
- Position with `@floating-ui/dom`. Preline already installs it (1.7.4), so listing it in `package.json` only makes it importable. We avoid Chrome-only popover and CSS anchor features so the app isn't tied to one browser.
- `Tooltip` interface: the default slot is the trigger (exactly one element) and receives `{ isOpen }`; the `content` slot is the popup. Props: `interactive?: boolean` (default `false`), `staysOpenOnClick?: boolean` (default `false`) and `preferredPlacement?: Placement` (default `'top'`, flips and shifts to stay on screen). Nothing else.
- `Tooltip` adds no wrapper element. It attaches listeners and `aria-describedby` to the slotted trigger, keeping the trigger's own listeners and any `aria-describedby` it already has.
- Open state: open while hovered, focused from the keyboard (`:focus-visible`) or pinned. Leaving with the pointer closes after 150 ms, cancelled by entering the popup.
- Rule of thumb: don't wrap anything that has its own click action in a tooltip. Put an `InfoTooltip` or `InfoRuletip` beside it instead. The top of `Tooltip.vue` says so too.
- Staying open on click is opt-in, through `staysOpenOnClick`. `InfoTooltip`, `Ruletip` and `InfoRuletip` always use it and don't expose it: a `Ruletip` always holds a link, and touch users couldn't reach it otherwise. A disabled tab can too, because clicking it does nothing; that needs `aria-disabled` instead of native `disabled` (#195). It is off by default, so a tooltip that does end up on an action button isn't held open by clicking it. With `staysOpenOnClick`, a click toggles the pin: the first pins, a second closes. The trigger's own click handler always still runs.
- Without `staysOpenOnClick`, a tooltip can't be read comfortably by touch, because a tap only opens it for a moment. Anything a touch user has to be able to read turns it on, or uses a component that always does.
- Closing: Escape, or a second click, closes it even while still hovered or focused; it opens again on the next hover or focus.
- The popup is always in the DOM and hidden with `display: none` when closed, so `aria-describedby` resolves before it opens and its links aren't tab stops.
- Plain popups are teleported to `body`. Interactive popups render right after the trigger, so Tab order is natural and they stay inside a drawer's focus trap.
- `aria-expanded` belongs to `InfoButton`, not `Tooltip`: on a wrapped "Buy" button it would describe the wrong thing.
- Splash page (added 2026-12-30, after the user compared both versions in Storybook): `InfoTooltip` replaces `InfoPanel`, opening downward so it doesn't cover the title. In a window under roughly 800px tall it doesn't fit below and flips up over the title, which is accepted.
- `InfoTooltip` gets an optional `preferredPlacement`, passed on to `Tooltip`. It doesn't report when it's open: the splash page stops `keydown` at an element around it instead, so keys pressed on the "i" or its link never count as "any key". `Tooltip` still gets Escape, because it listens on `document` with `capture`.
- While the tooltip is only hovered, "press any key" still continues, except for Escape, which closes the tooltip, and Tab (below). After a click, the "i" has focus, so keys don't continue until focus leaves it or the element around it, even once the popup has closed.
- That element also has `tabindex="-1"`, so clicking the popup's plain text moves focus to it instead of the page. Otherwise the next key would open the dashboard while the popup is still open.
- Tab doesn't count as "any key" on the splash page, or keyboard users could never reach the "i". Neither do repeats of a held key, or shortcuts held with Ctrl, Cmd or Alt.

## Docs to update
| Doc | Change | Step |
|---|---|---|
| `GLOSSARY.md` | Define **Ruletip**: an explanation of a rule-driven value or action that links to that rule in the rulebook. #158 also lists this; it is done here | 9 |
| `.agents/commands/docs.md` | Component props, emits and slots are described with `//` comments | Done in PR A |
| `README.md` | List Floating UI in the frontend stack | PR B, before step 7 |
| `.agents/commands/accessibility.md` | List `Tooltip` under "Established Patterns" | PR B, before step 7 |
| `.aiassistant/rules/testing-conventions.md` | Vitest specs find elements by role, label or tag before `data-testid` | PR B, after step 10 |
| `.agents/commands/vitest.md` | Point to that rule | PR B, after step 10 |
| `.aiassistant/rules/testing-conventions.md`, `.agents/commands/playwright.md` | When and how a Playwright test runs in Storybook | PR B, after step 10 |
| `.agents/commands/fsd.md` | Parts of `shared/` may import each other | PR B, after step 10 |
| `DESIGN.md` | Remove the title page's info panel and info button from "Known failures" | 13 |

No README governs `shared/ui`, and no architecture rule changes. No ADR: the choice is easy to reverse.

## Accessibility requirements
- **1.4.13 Content on Hover or Focus:** opens on hover and keyboard focus; Escape closes it without moving the pointer or focus; the pointer can move onto the popup; it stays until dismissed or left.
- **Announced:** the trigger's `aria-describedby` points at the popup.
- **Role:** plain popups have `role="tooltip"`; interactive ones have no tooltip role, because that role must not hold links.
- **Keyboard:** Tab goes trigger → link → next control. Shift+Tab goes from the link to the trigger, and from the next control straight to the trigger, because a closed popup's link isn't a tab stop. There is no trap. Escape inside the popup returns focus to the trigger and leaves the popup closed. Escape closes the tooltip before a drawer behind it.
- **Trigger:** must be focusable. In development, warn when it is missing, is more than one element, or can't take focus (disabled controls included; `tabindex="-1"` counts as focusable, for roving tabs).
- **`InfoButton`:** native button with `type="button"` (so it never submits a form it sits in), required label, `aria-expanded`, `aria-hidden` icon, visible focus ring, 44px touch target.
- **Visual:** popup text meets 4.5:1, content reflows with text at 200% (Chrome's font-size setting, because page zoom at 200% triggers `ScreenSizeGuard`), fades use `motion-reduce:transition-none`.

## PRs
Smallest possible PRs, in merge order. Each one merges to `master` on its own and leaves it green and shippable.

| PR | Steps | Branch | Merges after | Review risk |
|---|---|---|---|---|
| A — `Tooltip` | 1–6 | `93-shared-tooltip-a` | — | Standard |
| B — Info and rule versions | 7–10 | `93-shared-tooltip-b` | A | Standard |
| C — Splash page uses `InfoTooltip` | 11–13 | `93-shared-tooltip-c` | B | Standard |

C is the last PR, so only its body says `Closes #93`; B's says `Part of #93`.

All are standard: shared UI and the splash page only, with no saved game data, CP math, device keys or store coordination. Don't request CodeRabbit unless a review finds a blocking issue in a risk area and the user agrees.

## Steps
No step touches the backend, so `beacon-xunit` and `beacon-http-test-dev` get no new tests. `beacon-playwright` gets one in PR B, for `InfoRuletip`'s Tab order and Escape, which jsdom can't show; it runs in Storybook because no screen uses these components yet. PR C adds tests for the splash page, which run in the app. The existing Playwright tests must still pass before each PR. Manual tests run in Storybook, and in the app for PR C.

### Step 1 — Open on hover (PR A)
**Goal:** Wrapping an element in `Tooltip` shows its content, positioned beside it, while the pointer is over the element or the popup.

**Files:** `frontend/src/shared/ui/tooltip/{Tooltip.vue,Tooltip.spec.ts,Tooltip.stories.ts,index.ts}`, `frontend/package.json`, `frontend/pnpm-lock.yaml` (`@floating-ui/dom` `^1.7.4`)

**Seams (pre-agreed):**
- `Tooltip` props, slots and rendered DOM — catches open/close behavior and ARIA; misses real positioning, because jsdom has no layout

**Automated tests:**
- `beacon-vitest`: opens on pointer enter; stays open when the pointer moves onto the popup within 150 ms; closes 150 ms after leaving both; trigger's `aria-describedby` resolves to the popup while closed and keeps an existing value; popup has `role="tooltip"`; unmounting removes the popup; warns about an unusable trigger
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A

**Accessibility:** announced, role, trigger warning, contrast, reflow, reduced motion

**Docs:** N/A

**Manual tests (user):**
1. **Do:** restart or rebuild the frontend containers so they install the listed dependency → **Expect:** vitest and Storybook start clean
2. **Do:** hover the trigger, then move onto the popup, then away → **Expect:** it stays, then closes
3. **Do:** hover triggers near each screen edge, and with text at 200% (Chrome's font-size setting) → **Expect:** the popup stays on screen and readable

**Suggested commit message:** #93 Add a shared Tooltip that opens on hover

### Step 2 — Open on focus (PR A)
**Goal:** Focusing the trigger from the keyboard opens the tooltip, and leaving it closes the tooltip. Focus from a mouse click doesn't.

**Files:** `Tooltip.vue`, `Tooltip.spec.ts`

**Seams (pre-agreed):**
- `Tooltip` rendered DOM — catches focus and blur handling; misses what a screen reader says

**Automated tests:**
- `beacon-vitest`: opens on focus; closes on blur; stays open when the pointer leaves while the trigger is focused; closes when the pointer leaves a trigger focused by a click
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A

**Accessibility:** 1.4.13 on focus

**Docs:** N/A

**Manual tests (user):**
1. **Do:** Tab to the trigger with VoiceOver on → **Expect:** it opens, and the name and tooltip text are read

**Suggested commit message:** #93 Open the Tooltip on keyboard focus

### Step 3 — Close on Escape (PR A)
**Goal:** Escape closes an open tooltip and nothing behind it.

**Files:** `Tooltip.vue`, `Tooltip.spec.ts`

**Seams (pre-agreed):**
- `Tooltip` rendered DOM plus `keydown` on `document` — catches closing and event consumption, also inside the real `SideDrawer`; misses how a browser moves focus, covered by hand

**Automated tests:**
- `beacon-vitest`: Escape closes it when opened by hover with focus elsewhere, and when opened by focus; focus doesn't move; the key doesn't reach a listener behind it while open; it does when closed; it reopens on the next hover
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A

**Accessibility:** 1.4.13 dismissable

**Docs:** N/A

**Manual tests (user):**
1. **Do:** in a story with a tooltip inside `SideDrawer`, press Escape twice → **Expect:** the tooltip closes first, then the drawer

**Suggested commit message:** #93 Close the Tooltip on Escape

### Step 4 — Click to keep open (PR A)
**Goal:** With `staysOpenOnClick`, clicking or tapping the trigger pins the tooltip until a second click, a click elsewhere or Escape.

**Files:** `Tooltip.vue`, `Tooltip.spec.ts`, `Tooltip.stories.ts`

**Seams (pre-agreed):**
- `Tooltip` rendered DOM — catches pin state; misses the event order of a real touch, covered by hand

**Automated tests:**
- `beacon-vitest`: without `staysOpenOnClick`, a click doesn't pin; with it, the click that also focuses the trigger pins instead of closing; stays open after the pointer and focus leave; clicking outside closes; clicking inside doesn't; a second trigger click closes; the trigger's own click handler still runs
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A

**Accessibility:** Enter and Space on a button pin it too

**Docs:** N/A

**Manual tests (user):**
1. **Do:** click, move the mouse away, then click elsewhere → **Expect:** it stays, then closes
2. **Do:** the same by touch → **Expect:** the same, with no flicker on the first tap

**Suggested commit message:** #93 Let a Tooltip stay open on click

### Step 5 — Links inside the popup (PR A)
**Goal:** With `interactive`, keyboard users can reach links inside the popup.

**Files:** `Tooltip.vue`, `Tooltip.spec.ts`, `Tooltip.stories.ts`

**Seams (pre-agreed):**
- `Tooltip` rendered DOM — catches role, DOM order and focus moving in and out; misses real Tab presses, covered by hand

**Automated tests:**
- `beacon-vitest`: no tooltip role; popup follows the trigger in the DOM; stays open when focus moves into it; closes when focus leaves both; Escape inside returns focus to the trigger and stays closed; clicks inside the popup don't reach a clickable parent
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A

**Accessibility:** role, keyboard order, focus return, no trap

**Docs:** N/A

**Manual tests (user):**
1. **Do:** Tab through a story with a link, then Shift+Tab, then Tab → **Expect:** trigger, link, next control; then straight back to the trigger, which opens the popup again; then the link
2. **Do:** repeat inside `SideDrawer` → **Expect:** the link is reachable and focus stays in the drawer

**Suggested commit message:** #93 Support links inside the Tooltip

### Step 6 — Prove a disabled tab can be wrapped (PR A)
**Goal:** A story shows a tablist whose unavailable tab (`aria-disabled="true"`) is wrapped in a `Tooltip` with `staysOpenOnClick`, beside ordinary tabs without tooltips. `TabsNav` doesn't change.

**Files:** `Tooltip.stories.ts`, `Tooltip.spec.ts`

**Seams (pre-agreed):**
- `Tooltip` rendered DOM — catches extra elements between a tablist and its tabs; misses `TabsNav`, which would need its own change to use tooltips

**Automated tests:**
- `beacon-vitest`: a wrapped tab stays a direct child of its tablist, with no popup inside the tablist
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A

**Accessibility:** tablist, tab and tabpanel structure stays valid; arrow keys reach the unavailable tab

**Docs:** N/A

**Manual tests (user):**
1. **Do:** click "Intel", move away, then click it again → **Expect:** the tooltip stays, then closes; the selected tab never changes
2. **Do:** Tab to the tabs, then press the right arrow until "Intel" has focus → **Expect:** "Research" is selected on the way, then the tooltip opens and "Research" stays selected

**Suggested commit message:** #93 Add a story for a Tooltip on an unavailable tab

### Step 7 — The "i" button (PR B)
**Goal:** `InfoButton` is the one "i" button both info versions use.

**Files:** `frontend/src/shared/ui/info-button/{InfoButton.vue,InfoButton.spec.ts,InfoButton.stories.ts,index.ts}`

**Seams (pre-agreed):**
- `InfoButton` props `label: string` and `expanded: boolean` — catches its name and state; misses the size of the touch target

**Automated tests:**
- `beacon-vitest`: accessible name; `aria-expanded` follows `expanded`; a click doesn't reach a clickable parent; clicking it inside a form doesn't submit the form; the button is the component's only root, so `Tooltip` can find it
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A

**Accessibility:** every `InfoButton` requirement. Extend the hit area past the small icon so it doesn't stretch lines of text

**Docs:** N/A

**Manual tests (user):**
1. **Do:** Tab to it, then tap just outside the icon → **Expect:** a clear focus ring, and the tap registers

**Suggested commit message:** #93 Add a shared InfoButton

### Step 8 — `InfoTooltip` (PR B)
**Goal:** `InfoTooltip` is a `Tooltip` with `staysOpenOnClick` around an `InfoButton`.

**Files:** `frontend/src/shared/ui/info-tooltip/{InfoTooltip.vue,InfoTooltip.spec.ts,InfoTooltip.stories.ts,index.ts}`

**Seams (pre-agreed):**
- `InfoTooltip` props `label` and `interactive`, default slot as content — catches the wiring; misses `Tooltip` behavior, already tested

**Automated tests:**
- `beacon-vitest`: focusing the button shows the slot content; a press keeps it open until a second one; `aria-expanded` follows open and closed; `interactive` is passed on; `label` names the button
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A

**Accessibility:** label, `aria-expanded`, description

**Docs:** N/A

**Manual tests (user):**
1. **Do:** use the story by mouse, keyboard and touch → **Expect:** it opens, pins and closes as `Tooltip` does

**Suggested commit message:** #93 Add InfoTooltip

### Step 9 — `Ruletip` (PR B)
**Goal:** `Ruletip` wraps any element and shows rule notes with a link to the rulebook page.

**Files:** `frontend/src/shared/ui/ruletip/{Ruletip.vue,Ruletip.spec.ts,Ruletip.stories.ts,index.ts}`, `GLOSSARY.md`

**Seams (pre-agreed):**
- `Ruletip` props `referenceNumber: string` and `page: number` (required, or the link wouldn't open the rule; it always passes `staysOpenOnClick` to `Tooltip`), default slot as trigger (passing `{ isOpen }` through), `notes` slot — catches content and link target; misses the PDF viewer, covered by hand

**Automated tests:**
- `beacon-vitest`: shows the notes; the link opens the given page in the bundled rulebook; the popup is interactive; a click keeps it open
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A

**Accessibility:** the link says it opens the rulebook in a new tab (`RuleReferenceLink` already does), and its row is a 44px touch target

**Docs:** `GLOSSARY.md`

**Manual tests (user):**
1. **Do:** open the link by mouse and by keyboard with the dev frontend's rulebook available → **Expect:** a new tab on the right page
2. **Do:** click the trigger, then move the pointer away → **Expect:** the popup stays open until a second click, a press elsewhere or Escape

**Suggested commit message:** #93 Add Ruletip

### Step 10 — `InfoRuletip` (PR B)
**Goal:** `InfoRuletip` is a `Ruletip` around an `InfoButton`.

**Files:** `frontend/src/shared/ui/ruletip/{InfoRuletip.vue,InfoRuletip.spec.ts,InfoRuletip.stories.ts,index.ts}`

**Seams (pre-agreed):**
- `InfoRuletip` props `label`, `referenceNumber` and `page`, default slot as notes — catches the wiring; misses the behavior tested in earlier steps

**Automated tests:**
- `beacon-vitest`: focusing the button shows the notes and link; a press keeps it open until a second one; pressing the link doesn't close it; `label` names the button; `aria-expanded` follows open and closed
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: `frontend/e2e/stories/info-ruletip.spec.ts`: Tab goes from the button to its link and on to the next button; Escape on the link closes the popup and returns focus to the button (added after the code review)

**Accessibility:** label, `aria-expanded`, Tab from the button to the link

**Docs:** N/A

**Manual tests (user):**
None: the Playwright test above covers the keyboard check that was listed here

**Suggested commit message:** #93 Add InfoRuletip

### Step 11 — Choose where an `InfoTooltip` opens (PR C)
**Goal:** `InfoTooltip` takes an optional `preferredPlacement` and passes it to `Tooltip`. Without it, it still opens above.

**Files:** `frontend/src/shared/ui/info-tooltip/{InfoTooltip.vue,InfoTooltip.spec.ts,InfoTooltip.stories.ts}`

**Seams (pre-agreed):**
- `InfoTooltip` prop `preferredPlacement?: Placement` — catches the wiring; misses real positioning, because jsdom has no layout (step 13's Playwright test covers it)

**Automated tests:**
- `beacon-vitest`: `preferredPlacement` is passed on; leaving it out keeps `Tooltip`'s default
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A

**Error codes:** N/A (no endpoint changes)

**Accessibility:** unchanged

**Docs:** N/A

**Manual tests (user):** None: a story shows it, and step 13 checks it on the splash page

**Suggested commit message:** #93 Let InfoTooltip choose where it opens

### Step 12 — Tab doesn't leave the splash page (PR C)
**Goal:** Pressing Tab on the splash page moves focus instead of opening the dashboard. Any other key still continues, apart from the modifier keys that are already ignored.

**Files:** `frontend/src/widgets/splash-titles/ui/{SplashTitles.vue,SplashTitles.spec.ts}`, `frontend/e2e/title-page.spec.ts`

**Seams (pre-agreed):**
- `SplashTitles` with `keydown` on `window` and a memory router — catches which keys continue; misses where Tab moves focus
- The title page in the browser — catches where Tab moves focus

**Automated tests:**
- `beacon-vitest`: Tab doesn't open the dashboard
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: Tab goes from "Press any key" to the "i", and the page stays the splash page

**Error codes:** N/A (no endpoint changes)

**Accessibility:** 2.1.1 Keyboard: the "i" can be reached without a mouse

**Docs:** N/A

**Manual tests (user):** None: Playwright covers it

**Suggested commit message:** #93 Keep Tab from leaving the splash page

### Step 13 — The splash page uses `InfoTooltip` (PR C)
**Goal:** The splash page's "i" is an `InfoTooltip` that opens downward, with the panel's text and rulebook link. It is `interactive`, so the popup stays inside the element that stops `keydown` and Tab reaches the link. `features/info-panel` is deleted.

**Files:** `frontend/src/widgets/splash-titles/ui/{SplashTitles.vue,SplashTitles.spec.ts}`, `frontend/e2e/title-page.spec.ts`, `frontend/src/features/info-panel/` (deleted), `DESIGN.md`

**Seams (pre-agreed):**
- `SplashTitles` rendered DOM and router — catches the content, and which keys and clicks continue; misses layout and real focus
- The title page in the browser — catches placement, Tab order and Escape

**Automated tests:**
- `beacon-vitest`: the "i" shows the text and the rulebook link; clicking the "i" or pressing Enter on it doesn't open the dashboard; a key pressed on the link doesn't either; any key pressed elsewhere still does
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: at 1440×900 the popup opens below the "i"; Tab goes from the "i" to the rulebook link; Escape closes it and returns focus to the "i", still on the splash page; while only hovered, Escape closes it and stays on the splash page, and another key opens the dashboard; after clicking the "i" and then the popup's text, a key press stays on the splash page with the popup open

**Error codes:** N/A (no endpoint changes)

**Accessibility:** label "About B.E.A.C.O.N.", keyboard, a 44px touch target for the rulebook link (as in `Ruletip`), contrast ("Coming soon" goes from `text-white/40` to `text-white/60` to meet 4.5:1)

**Docs:** `DESIGN.md`. #191 lists `InfoPanel.vue` as a file to audit: ask the user before commenting there that it's gone

**Manual tests (user):**
1. **Do:** on the real splash page, hover the "i", click it, move away, then press Escape → **Expect:** it opens below, stays open, then closes, without leaving the page
2. **Do:** click somewhere empty, then press any key → **Expect:** the dashboard opens

**Suggested commit message:** #93 Use InfoTooltip on the splash page

## Definition of done
Per PR:
- [ ] `beacon-vitest`, `beacon-xunit` and `beacon-http-test-dev` all pass
- [ ] `beacon-playwright` still passes
- [ ] Storybook builds with every new story
- [ ] Manual tests for the PR's steps done by the user
- [ ] `beacon-code-review` against `origin/master` done; findings fixed, ticketed or waived
- [ ] Automated PR review (`REVIEW.md`) triaged, or noted as unavailable
- [ ] Only if a review finding escalates the PR: CodeRabbit review triaged

Whole plan (checked on the last PR):
- [ ] Every PR above merged
- [ ] Accessibility requirements met (beacon-code-review Accessibility axis: no Critical findings)
- [ ] Every doc in "Docs to update" changed, and beacon-code-review Docs axis is clean
- [ ] `improve-codebase-architecture` end-of-plan scan done; findings fixed or ticketed

## Deferred
- `TechLevelTree` accessibility, and whether it leaves Preline → #100. Tech tree findings made while executing this plan are added there as comments

## Session handoff
- **Where:** PR C, branch `93-shared-tooltip-c` in `beacon-charlie`. Merged: PR A (steps 1–6), [#93 Shared accessible Tooltip](https://github.com/kyleboehlen/beacon/pull/221), and PR B (steps 7–10), [#93 InfoTooltip, Ruletip and InfoRuletip](https://github.com/kyleboehlen/beacon/pull/232). Step 11 is committed as `ceb4574`. Step 12 is committed as `14612fa`. Step 13 is committed as `dffd2fd`, and the user did its manual test
- **Next action:** the ready stamp, the push and the PR. PR C's architecture scan and `beacon-code-review` are done and triaged
- **Left alone on purpose in PR B's review:** the popup's font in a monospace area, and repeated test setup and prop comments
- **After PR C merges:** stop. Don't start another plan or ticket. Leave the worktree clean and tell beacon prime this lane is paused, because prime is replacing the worktree slots with renamed ones
- **Waiting on the user:** the push
- **Decisions since planning:**
  - PR C's review: shortcuts held with Ctrl, Cmd or Alt no longer count as "any key". Left alone, as the user decided: holding Escape in a tooltip inside a drawer also closes the drawer (no screen has that yet, no ticket), the tooltip covering the title on short screens such as 1024×600, the rulebook link row being styled in both `SplashTitles.vue` and `Ruletip.vue`, and a comment on #191
  - The splash page's tooltip shows the text, "Coming soon", then the rulebook link as a full-width row like `Ruletip`'s. The link says "Master Rulebook", not "Rule reference". The user approved a preview of it
  - The splash page ignores repeats of a held key, so holding Escape closes the tooltip without opening the dashboard
  - `InfoButton` is a white outline icon, the same one as the splash page's. The user picked it over one that fills in while open and a cyan one
  - `Ruletip` shows the notes, a thin divider, then the rulebook link with a new-tab icon. The user picked it over a plain link under the notes and a link above them
  - The specs find elements by role or tag, not `data-testid`. The user chose this, and `testing-conventions.md` now says so
  - The architecture scan done on PR B is triaged; PR C gets its own, for its changes only. Fixed: popup text styles, `page` required on both ruletips, `RuleReferenceLink`'s unused `label` prop, and the `data-testid` rule. Left alone: the helper lines repeated in three specs
  - A tooltip opened by focus stays open while the whole window loses focus, so opening a link in a new tab doesn't lose the user's place
  - Safari doesn't focus a button on click, and hides the focus ring when a script moves focus after a click. A tablist that uses the tooltip has to focus the clicked tab itself and pass `focusVisible: true` when an arrow key moves focus, as the `OnUnavailableTab` story does. `TabsNav` does neither yet
  - The `placement` prop is now `preferredPlacement`, because the popup moves when it doesn't fit
  - A dev warning covers text beside the trigger, which isn't rendered
  - Containers keep their old `node_modules` when rebuilt. After a dependency change, recreate the frontend services with `up -d --build -V --no-deps`; never install into the running `frontend-test`, because its type checker then writes `.js` files into `src`
  - Step 3 needs a capture `keydown` listener on `document`, because `SideDrawer` handles Escape itself and stops it at the dialog. Step 4 needs `pointerdown` for outside clicks, because a focus trap that doesn't allow outside clicks stops `click`
  - Pressing a plain popup doesn't move focus, or the drawer it was opened from would miss the next Escape. Its text can't be selected with the mouse as a result
  - A popup closes when its trigger is hidden, such as by a tab or wizard step with `v-show`, or a pinned one would stay on screen
  - Frontend component props, emits and slots are described with `//` comments, not TSDoc (`.agents/commands/docs.md`)
