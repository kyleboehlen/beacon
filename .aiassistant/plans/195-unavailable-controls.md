# Plan: Disabled controls stay focusable and announce they're unavailable (#195)

## Goal
A control the player can't use yet stays reachable by keyboard and tells them so. It carries `aria-disabled="true"` instead
of native `disabled`, so it stays in Tab order and screen readers announce it as unavailable; a click, Enter, Space or a
form submit on it does nothing; it looks as it does today, except that keyboard focus un-fades a rule switch and an `IconButton`, and makes a tab glow. When we
know why it's unavailable, the shared Tooltip says why, on hover, focus and tap, and screen readers read that reason as the control's description. In the tab bar, arrow keys
move onto unavailable tabs too, without opening them, and Tab always gets back into the tab bar. What "unavailable" does
to a control is decided in one place, a pair of shared functions, and every control uses them. Beacon gets three shared
buttons: `ClippedButton` (the console's clipped shape, today's `BasicButton`), `BasicButton` (the plain rounded box the
econ round buttons use) and `IconButton` (icon-only).

## Links
- Issue: #195 (no parent)
- Blocks: #137 PR D (`.aiassistant/plans/137-playwright-required.md`, steps 12 and 13 expect this behavior). They need
  only the wizard's Previous button and the rule switch, which land in PR C, so PR C's merge is what unblocks #137 PR D
- Builds on: the shared Tooltip (`frontend/src/shared/ui/tooltip/Tooltip.vue`, `.aiassistant/plans/93-shared-tooltip.md`).
  #93's work is on master; step 10 builds on today's `Tooltip.vue`.
- Related: #122 (read-only view of locked rules), #188 and #192 (UI audits: the wizard's layout and the buttons' styling,
  including landscape wizard buttons, are decided there)

## Out of scope
- `SummaryStep`'s rule rows: they already carry `aria-disabled`, but they're text, not controls. They stay as they are.
- A reason on a locked rule switch: the wizard is replaced by the Settings placeholder once the rules are locked, and
  `locked` is only true while Finish is saving, when the summary step is showing, so no player sees a locked switch. Its
  guard stays as a safety net. Seeing the rules after locking is #122.
- The wizard's button size (landscape, like Initiate New Scenario) and the clipped button's styling → #192. The wizard's
  navigation layout (a bottom bar, a stepper you can't click) → #188.
- SplashTitles' continue button: never unavailable, and deliberately plain text. Moving it onto a shared button is for
  the end-of-plan architecture scan or #171 to raise. The splash page's info icon has been replaced by #93's `InfoTooltip`.

## Decisions
- Unavailable controls use `aria-disabled="true"`, never native `disabled` — native `disabled` drops the control out of
  Tab order, so keyboard and screen reader users never learn it exists. The rule lives once, in
  `.agents/commands/accessibility.md` (step 9); Tooltip's header comment points to it. Until steps 13 and 15, the rule
  names the rule switch and the tabs as known exceptions; each of those steps removes its own.
- **The unavailable functions** (`frontend/src/shared/lib/utils/unavailable.ts`) are the one module that decides what
  "unavailable" does to a control. They're plain functions, not a composable, so `TabsNav` can call them once per tab in
  its `v-for`:
  - `unavailableAttributes(unavailable: boolean)` returns the attributes to bind on the control's element. Until step 9
    it returns exactly today's `ClippedButton` markup, so PRs A and B change nothing for players: native `disabled`, and
    `aria-disabled` as `"true"` or `"false"`. From step 9 it returns `aria-disabled="true"` while unavailable and no
    `aria-disabled` at all while available, and never native `disabled`. (Until step 9, the econ round
    buttons from step 6, Settings from step 7 and Menu from step 8 show `aria-disabled="false"`, which screen readers treat as available.)
  - `guardWhenUnavailable(unavailable: () => boolean, handler)` returns a click handler that, while the control is
    unavailable, calls `preventDefault()` (so a submit button doesn't submit) and doesn't call `handler`.

  Enter and Space need no handler of their own: on a `<button>`, the browser turns them into a click, which the guard
  catches. `ClippedButton`, `BasicButton`, `IconButton`, the rule switch and `TabsNav`'s tabs use them. `TabsNav`'s own
  early return in `selectTab` goes in step 15, so there's one click guard; the arrow keys check availability separately,
  before they open a tab.
- **Three shared buttons**, each with one look and the same unavailable interface (`unavailable`, `unavailableReason`):
  - `ClippedButton` (`frontend/src/shared/ui/clipped-button/`) is today's `BasicButton`, renamed: clipped corners, the
    console's main actions (Initiate New Scenario, the wizard's Previous, Next and Finish).
  - `BasicButton` (`frontend/src/shared/ui/basic-button/`) becomes the plain rounded box EconPanel's New Econ Round and
    Cancel Round use today: the everyday button inside a panel. DESIGN.md stops calling that look an exception. It keeps
    their height (about 40px, under DESIGN.md's 44px touch target); DESIGN.md's known-failure note moves to it, and
    the fix is #192's (a 44px target is AAA in WCAG 2.1, not AA). It has `unavailable` and `unavailableReason` though no
    caller uses them yet: it's the everyday button, and without them the next caller would build its own.
  - `IconButton` (`frontend/src/shared/ui/icon-button/`) is icon-only. `icon` (an Iconify name) and `label` are required,
    so an icon button without an accessible name fails `vue-tsc`; a default slot takes extras such as an
    `AttentionBadge`. It keeps today's icon-button look, including the white glow on focus, which DESIGN.md lists as an
    existing glow that stays; whether it should is #192's call. Settings and Menu in `DashboardNav` move onto it. It always
    draws its icon at full height, with no size prop, so Settings' icon (`h-9/10` before) sits about 0.23px lower.
  - `IconButton` and #93's `InfoButton` (`frontend/src/shared/ui/info-button/`) stay separate, though both are
    icon-only with a required `label`. `InfoButton` is a Tooltip's trigger: it declares no `click` event, stops the
    click (`@click.stop`), takes `expanded`, and is never unavailable. From step 12 `IconButton` wraps itself in a
    Tooltip, so it could never be a trigger. Merging them would put one's needs on the other.

  A variant of one button was rejected: it needed a style switch, the clipped CSS scoped to one variant, and it couldn't
  require the label only for icon buttons.
- **`UnavailableTooltip`** (`frontend/src/shared/ui/unavailable-tooltip/`) always renders the shared Tooltip around its
  slot, and passes the reason as the Tooltip's `content`. It turns the Tooltip on and off with a new reactive Tooltip
  prop, `active` (step 10), set to whether there's a non-empty reason: `:active="Boolean(reason)"`, so `undefined` and
  `''` both mean no reason. It follows the reason,
  not `unavailable`, because a control shows a reason only when we know why it's unavailable. An inactive Tooltip says
  nothing: no popup and no description, and a popup already open when it turns inactive closes (for example while
  Initiate New Scenario's reason clears under the pointer). A prop was chosen over the Tooltip working out whether its
  slot rendered anything: it says what it means, and a test only flips it. It never switches between wrapping and not
  wrapping, because that would make Vue rebuild the `<button>` and drop a keyboard user's focus (for example on Initiate
  New Scenario as it becomes available). Both wrapping rules (always wrap, and `inheritAttrs: false` below) go in the
  Tooltip's header comment in step 11, for the next component that wraps one.
- The buttons put passed-in attributes on the `<button>` itself (`inheritAttrs: false` with `v-bind="$attrs"`), because
  the Tooltip has two top-level parts and Vue drops attributes it can't place. That keeps `id="new-scenario-button"`,
  `class="w-64 h-16"` and `id="button-game-settings"` (which `DashboardPage.vue` uses for the Settings panel's
  `aria-labelledby`).
- Names say what they do: `disabled` becomes `unavailable` on the buttons and on `TabsNav`'s tab objects, and the reason
  is `unavailableReason`. Every caller is renamed in the same step. All refactors ship in PRs A and B, apart from the
  behavior changes.
- The reason shows only when one is known — sighted users see it on hover and focus, and a tap or click keeps it up (`stays-open-on-click`: without it a tap showed it for about 0.13 seconds), and the
  Tooltip's `aria-describedby` makes screen readers read it.
- A popup kept up by a click closes once focus moves on to another control, for every Tooltip, the info popups included.
  Without this, arrowing along the tab bar after a click showed two reasons at once. The user chose this after step 16,
  over leaving it for a ticket.
- Reasons:
  | Control | Unavailable when | Reason |
  |---|---|---|
  | Initiate New Scenario | B.E.A.C.O.N. is still starting (the first four seconds) | "B.E.A.C.O.N. is still starting up" |
  | Settings icon | no scenario started | "Start a scenario first" |
  | Econ, Fleet, Intel and Battle tabs | no scenario started | "Start a scenario first" |
  | Econ, Fleet, Intel and Battle tabs | a scenario is started but its rules aren't locked | "Lock the rules in Settings first" |
  | Dashboard tab | a scenario is started but its rules aren't locked | "Lock the rules in Settings first" |
  | The wizard's Previous button | on the first step | none: it's already obvious |
  | A rule switch | it's incompatible with a rule that's on, or requires a rule that's off | none needed: its existing message ("Incompatible with X" or "Requires X") already describes it |

  One function in `DashboardNav` gives each tab's reason from the game's state, and each tab's `unavailable` is derived
  from whether it has one, so the two can't drift apart and the choice isn't repeated per tab.
- Tab bar: focus and selection are separate. Arrow keys, Home and End move focus to every tab, unavailable ones included.
  Landing on an available tab still opens it, as today; landing on an unavailable one only focuses it. Tab back into the
  bar lands on the open tab, or on the first tab when none is open (while Settings is open). This stays inside `TabsNav`:
  only a tab bar does it.
- An unavailable tab under keyboard focus turns solid dark red (`red-950`) with a white glow: drop shadows of 4px, 10px
  and 16px at 75%. Available tabs keep their white, underlined focus. The user chose it from screenshots during step 15,
  over the white underlined text an unavailable tab would have shown and the Settings icon's weaker 8px glow.
- Where each behavior is tested: vitest runs in jsdom, which doesn't turn Enter or Space on a `<button>` into a click. So
  vitest tests clicks and the rendered attributes only; real key presses are tested in Playwright (steps 4, 12, 15 and
  16, and #137 PR D for the wizard). What a screen reader is told is also tested in Playwright (`toBeDisabled()`, which
  accepts `aria-disabled`, and `toHaveAccessibleDescription()`). Playwright works both out with its own ARIA code, not
  Chrome's accessibility tree, so the session also reads Chrome's tree for each control with a reason, instead of a
  manual VoiceOver check: the user has no screen reader. Playwright waits for an element to be enabled before a click
  and counts `aria-disabled` as disabled, so a plain `click()` on an unavailable control waits until it times out.
  `click({ force: true })` fails lint (the e2e config's `playwright/no-force-option` warns, and the push stamp allows no
  warnings), so clicks on unavailable controls use `locator.dispatchEvent('click')`, which fires a click event straight
  at the element. Step 12 writes that into `.aiassistant/rules/testing-conventions.md` (Playwright → Patterns), the one
  place Playwright conventions are defined, and points #137 PR D step 13 at it.
- The real-browser checks for the wizard's Previous button (step 9) and the rule switch (step 13) are #137 PR D's
  steps 12 and 13, which PR C unblocks. This plan doesn't write them too: that would make two specs for the same flow.
- A started scenario is a Playwright setup project, `frontend/e2e/scenario-started.setup.ts` (step 4), as
  `testing-conventions.md` asks: later tests (step 15) start from its saved state instead of starting a scenario again.
  It saves only the game, not which panel is open, so a test from it opens on Dashboard. In `playwright.config.ts` it's
  its own project, `scenario-started` (matching only that file, and setting `...devices['Desktop Chrome']` itself,
  because the config's top-level `use` names no device). Only the `chromium` project lists it in `dependencies`; the
  `storybook` project (`e2e/stories/`) never does. A spec applies the saved state with `test.use({ storageState })`
  inside its own `describe`, so the file's other tests start fresh. Step 4 updates #137's plan so its PR D builds on it:
  - Step 4 adds the `e2e/.auth/` gitignore (nothing ignores it yet), so #137 step 10 drops it and `frontend/.gitignore`
    from its Files. There's no single `setup` project to add: the config has `chromium` and `storybook` projects.
  - `rules-locked.setup.ts` gets its own project, `rules-locked` (Desktop Chrome, like `scenario-started`), with
    `dependencies: ['scenario-started']`, which orders the runs but passes no state. Only `chromium` depends on it.
  - It loads the saved game with `test.use({ storageState })` like any other spec, clicks Settings first, and doesn't
    start its own scenario.
  - #137's own entries documenting saved state in `playwright.md` go: `testing-conventions.md` holds it, so there's no
    second copy.
- How things look is checked by me, not handed to the user: for each step that could change a look, I take before and
  after screenshots of the running app (and Storybook) in a Playwright container and show them to the user. No step
  has a manual test.
- **The axe check:** Storybook has no a11y addon, so the session runs axe-core's WCAG 2.1 A and AA rules itself, from its
  scratch folder, on each story a step names, in the Playwright container. It passes with no violations. Nothing is added
  to the repo.
- No ADR: the rule is a checklist rule, and it lives in the checklist. No glossary entry: "unavailable" is a UI word, not
  a game word.

## Docs to update
| Doc | Change | Step |
|---|---|---|
| `.agents/commands/accessibility.md` (scope example, Established Patterns) | `shared/ui/basic-button` and `BasicButton` become `shared/ui/clipped-button` and `ClippedButton` | 1 |
| `.agents/commands/fsd.md` (Barrel Exports) and `.agents/commands/storybook.md` (Coverage Analysis, steps 1 and 2) | Their `basic-button` example paths become `clipped-button`, and storybook.md's `BasicButton` example file names become `ClippedButton` | 1 |
| `DESIGN.md` | `BasicButton` becomes `ClippedButton` wherever it names the clipped button | 1 |
| `.agents/commands/fsd.md` (Barrel Exports) | A type a `shared/ui` component's callers need lives in a `types.ts` next to it, re-exported by the barrel (PR A's review) | 3 |
| `.agents/commands/accessibility.md` (Keyboard) | "Custom components handle Enter and Space for activation" covers only controls that aren't `<button>`s; a `<button>` gets both from the browser | 4 |
| `.aiassistant/rules/testing-conventions.md` (Playwright, File Naming) | Setup projects are `<stage>.setup.ts`, in `e2e/` next to the `<page-or-flow>.spec.ts` files, not in `e2e/stories/`; the state they save lives in `frontend/e2e/.auth/`, gitignored | 4 |
| `.aiassistant/rules/testing-conventions.md` (Playwright → Patterns) | The existing setup-project line is reworded, not added to: a later flow lists the stage's project in `dependencies`, which orders the runs (and skips the flow if the stage fails) but passes no state, and loads the saved state itself with `test.use({ storageState })` inside its own `describe`, so the file's other tests start fresh | 4 |
| `.aiassistant/plans/137-playwright-required.md` (steps 10 and 11, its Docs table) | Step 10 drops the `e2e/.auth/` gitignore, which this plan's step 4 adds; no single `setup` project (the config has `chromium` and `storybook`); `rules-locked.setup.ts` gets its own Desktop Chrome project, `rules-locked`, which only `chromium` depends on, with `dependencies: ['scenario-started']`, loads the saved game with `test.use({ storageState })`, clicks Settings first and doesn't start its own scenario; its `playwright.md` saved-state entries go | 4 |
| `.agents/commands/accessibility.md` (Established Patterns) | Buttons get their unavailable behavior from `frontend/src/shared/lib/utils/unavailable.ts` | 5 |
| `frontend/src/shared/lib/utils/README.md` | Adds an `unavailable.ts` section: it holds what "unavailable" does to a control, and the rule itself is in `accessibility.md`. The title and the Tailwind text stay as they are: they're out of date for Tailwind 4, and #239 fixes them (editing them here could drop classes the player colors rely on) | 5 |
| `DESIGN.md` (Shape, Exceptions today, known failures) | Two button shapes: `ClippedButton` for the console's main actions (with the white hover line), the rounded `BasicButton` for everyday actions inside a panel (a lighter fill on hover). The `EconPanel` exception goes. The "Econ panel" known-failures row is split: the buttons' height (about 40px) moves to a `BasicButton` row, and the inputs' borders and height stay under Econ panel | 6 |
| `.agents/commands/accessibility.md` (Established Patterns) | Adds the rounded `BasicButton` | 6 |
| `DESIGN.md` (Shape, Glow) | Shape gains one "bare icon" entry naming `IconButton` and #93's `InfoButton`, and `IconButton`'s focus glow is listed among the glows that stay | 7 |
| `DESIGN.md` (Glow) | The keyboard focus row drops "the menu icon", because `IconButton` now covers it | 8 |
| `.agents/commands/accessibility.md` (Screen Reader Compatibility, Established Patterns) | The icon-only line points to `IconButton` and `InfoButton`, both with a required `label`; adds the `IconButton` pattern | 7 |
| `.agents/commands/accessibility.md` (ARIA Attributes) | Replaces "Disabled states use `aria-disabled`" with the one rule: an unavailable control uses `aria-disabled="true"`, never native `disabled`, stays in Tab order and does nothing on click, Enter, Space or submit; build it with the unavailable functions. Known exceptions until their steps: the rule switch (13) and tabs (15) | 9 |
| `.agents/commands/accessibility.md` (Established Patterns) | The `ClippedButton` line describes its unavailable state instead of "disabled state handling" | 9 |
| `.agents/commands/storybook.md` | The example story name `Disabled` becomes `Unavailable` | 9 |
| `frontend/src/shared/ui/tooltip/Tooltip.vue` (header comment) | The sentence on disabling triggers points to `accessibility.md` | 9 |
| `frontend/src/shared/ui/tooltip/Tooltip.vue` (header comment) and `.agents/commands/accessibility.md` (Established Patterns, Tooltip) | The `active` prop: an inactive Tooltip says nothing, and closes a popup that's open | 10 |
| `frontend/src/shared/ui/tooltip/Tooltip.vue` (header comment) | "Don't wrap anything that has its own click action" allows wrapping through `UnavailableTooltip`, which gives an available control no popup, and keeps its pointers to `InfoTooltip` and `InfoRuletip`; the two wrapping rules: always render the Tooltip (never switch between wrapping and not), and a wrapping component sets `inheritAttrs: false` and binds `$attrs` on its element | 11 |
| `.agents/commands/accessibility.md` (ARIA Attributes, Established Patterns' Tooltip entry) | When the reason is known, `UnavailableTooltip` shows it; the Tooltip entry says unavailable controls are wrapped through `UnavailableTooltip` | 11 |
| `.aiassistant/rules/testing-conventions.md` (Playwright → Patterns) | Clicks on an unavailable (`aria-disabled`) control use `locator.dispatchEvent('click')`: a plain `click()` waits for it to be enabled, and `force: true` fails lint | 12 |
| `.aiassistant/plans/137-playwright-required.md` (step 13) | Its clicks on the unavailable switch follow that pattern | 12 |
| `.agents/commands/accessibility.md` (ARIA Attributes, Established Patterns) | The rule switch exception goes; the BooleanRule line adds the unavailable switch | 13 |
| `.agents/commands/accessibility.md` (ARIA Attributes, Established Patterns) | The tabs exception goes; the TabsNav line: arrow keys reach unavailable tabs without opening them, and the roving tab stop follows focus | 15 |
| `DESIGN.md` (Glow) | The glow on a focused unavailable tab is listed among the glows that stay | 15 |
| `frontend/src/shared/lib/utils/README.md` (`unavailable.ts`) and the comment on `unavailableAttributes` | "Every shared button" becomes "every control", now that the rule switch and the tabs use the functions too | 13 (PR C's review) |
| `frontend/src/shared/ui/tooltip/Tooltip.vue` (header comment) and `.agents/commands/accessibility.md` (Established Patterns, Tooltip) | A popup kept up by a click also closes when focus moves on to another control | 16 (the popup fix) |

## Accessibility requirements
- **Every unavailable control:**
  - `aria-disabled="true"` and no native `disabled`.
  - It stays in Tab order, and the focus outline it already has stays visible (WCAG 2.4.7).
  - Click, Enter, Space and form submit do nothing.
  - Its role and accessible name don't change.
  - The disabled look is unchanged, except a rule switch, an `IconButton` and a tab on keyboard focus (step 13, PR C's review and step 15). WCAG 1.4.3 exempts inactive controls from text contrast, so the faded look is allowed.
- **When a reason is known:**
  - The control's accessible description is that reason, through `UnavailableTooltip` and the shared Tooltip.
  - The popup opens on hover, keyboard focus, tap and click, and Escape closes it (the Tooltip already does this).
  - Its text meets 4.5:1 contrast (the Tooltip's own styles).
  - Focus stays on the control when it becomes available or unavailable.
- **The shared buttons:**
  - `ClippedButton` and `BasicButton`: their text is their accessible name, unless an `aria-label` is passed.
  - `IconButton`: a required `label` becomes its accessible name, and the icon is `aria-hidden`. The focus glow is
    visible. The touch target is at least as large as today's (the nav's height, 48px wide).
  - Passed-in attributes (`id`, `class`, `aria-*`) land on the `<button>`.
- **Tab bar:**
  - `role="tablist"` and `role="tab"`, with `aria-selected` only on the open tab.
  - Exactly one tab has `tabindex="0"` at any time, including while no tab is open.
  - Arrow, Home and End keys follow the WAI-ARIA tabs pattern, landing on unavailable tabs too.
  - The open panel never changes when focus lands on an unavailable tab.
- **Rule switch:**
  - `role="switch"` and `aria-checked` don't change.
  - Its message ("Incompatible with X" or "Requires X") stays its description.
  - Its styling moves from Tailwind `disabled:` variants to `aria-disabled:` variants.

## PRs
Smallest possible PRs, in merge order. Each one merges to `master` on its own and leaves it green and shippable. The Plan row is always this plan alone (`implementation-plan`, "Hand off"); the code PRs are lettered from A.

| PR | Steps | Branch | Merges after | Review risk |
|---|---|---|---|---|
| Plan | this file | `195-unavailable-controls-plan` | — | standard |
| A — Renames and cleanup | 1–4 | `195-unavailable-controls-a` | Plan | standard |
| B — Shared pieces: unavailable functions, `BasicButton`, `IconButton` | 5–8 | `195-unavailable-controls-b` | A | standard |
| C — Buttons and the rule switch stay reachable | 9–13 | `195-unavailable-controls-c` | B. Its merge unblocks #137 PR D | standard |
| D — The tab bar reaches unavailable tabs | 14–16 | `195-unavailable-controls-d` | C. Closes #195 | standard |

## Steps
Smallest possible commits: one behavior or one refactor move per step. PRs A and B change nothing a player can see or hear.

### Step 1 — Rename BasicButton to ClippedButton (PR A)
**Goal:** today's `BasicButton` is called `ClippedButton`, in `frontend/src/shared/ui/clipped-button/`, and its callers import it by that name. Nothing changes for players.

**Files:**
- `frontend/src/shared/ui/basic-button/` moves to `frontend/src/shared/ui/clipped-button/` (`ClippedButton.vue`, `.spec.ts`, `.stories.ts`, `index.ts`).
- `frontend/src/shared/ui/step-wizard/StepWizard.vue`, `StepWizard.spec.ts` and `StepWizard.stories.ts`.
- `frontend/src/widgets/dashboard-panel/ui/NewScenarioButton.vue`.
- `frontend/src/shared/ui/tooltip/Tooltip.stories.ts` (imports `BasicButton` for its "Open drawer" button; without this, step 6's rounded `BasicButton` would quietly replace it).
- `.agents/commands/accessibility.md`, `.agents/commands/fsd.md`, `.agents/commands/storybook.md` and `DESIGN.md`.

**Seams (pre-agreed):**
- The component's import path and name — catches a caller left on the old name (`vue-tsc` fails); misses nothing, because the behavior is unchanged.

**Automated tests:**
- `beacon-vitest`: the renamed specs and the `StepWizard` specs pass, and `vue-tsc` reports 0 errors. No new tests.
- `beacon-xunit`: N/A (no backend change)
- `beacon-http-test-dev`: N/A (no backend change)
- `beacon-playwright`: N/A (no flow changes). The existing specs still pass.

**Error codes:** N/A (no endpoint changes)

**Accessibility:** none new. The rendered markup is unchanged.

**Docs:** `accessibility.md` (scope example and Established Patterns), `fsd.md`, `storybook.md` and `DESIGN.md` name `clipped-button` and `ClippedButton`.

**Manual tests (user):** none: a rename with no visible change, proven by the specs and `vue-tsc`.

**Suggested commit message:** #195 Rename BasicButton to ClippedButton

### Step 2 — Rename ClippedButton's `disabled` to `unavailable` (PR A)
**Goal:** `ClippedButton`'s `disabled` prop is called `unavailable`, and every caller passes it by that name. Nothing changes for players.

**Files:**
- `frontend/src/shared/ui/clipped-button/ClippedButton.vue`, `ClippedButton.spec.ts` and `ClippedButton.stories.ts`.
- `frontend/src/shared/ui/step-wizard/StepWizard.vue`, `StepWizard.spec.ts` and `StepWizard.stories.ts`.
- `frontend/src/widgets/dashboard-panel/ui/NewScenarioButton.vue`.

**Seams (pre-agreed):**
- `ClippedButton`'s props — `StepWizard.spec.ts`'s `props('unavailable')` catches the wizard's Back button left on `disabled`; misses the other callers. `vue-tsc` catches a wrong type, not a leftover `disabled`: the tsconfig doesn't check unknown props (turning that on flags dozens of valid attributes), so `disabled` falls through to the `<button>`, which blocks clicks but leaves `aria-disabled="false"`. A search for `:disabled` on every `ClippedButton` in `frontend/src` (stories included, since `vue-tsc` never checks their string templates) catches the rest.

**Automated tests:**
- `beacon-vitest`: the existing specs pass with the new name (`StepWizard.spec.ts` reads `props('unavailable')`), and `vue-tsc` reports 0 errors.
- The search above finds no `ClippedButton` still passed `disabled`.
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A. The existing specs still pass.

**Error codes:** N/A

**Accessibility:** none new.

**Docs:** N/A

**Manual tests (user):** none.

**Suggested commit message:** #195 Rename ClippedButton's disabled prop to unavailable

### Step 3 — Rename the tab's `disabled` to `unavailable` (PR A)
**Goal:** `TabsNav`'s tab objects call the field `unavailable`, and `DashboardNav` passes it by that name. `Tab` is exported from the `tabs-nav` barrel (as `toast` exports `Toast`), and every tab array is typed `Tab[]`. Nothing changes for players.
PR A's review added to this step: `Tab` lives in `tabs-nav/types.ts` and takes its key type (`Tab<Key>`), the dashboard's panels get a `PanelKey` enum that `DashboardNav` and `DashboardPage` use instead of strings, and `StepWizard`'s `Step` moves to `step-wizard/types.ts` the same way. `TabsNav` itself stays non-generic, because Storybook's `Meta` can't type a generic component.

**Files:**
- `frontend/src/shared/ui/tabs-nav/TabsNav.vue`, `TabsNav.spec.ts`, `TabsNav.stories.ts`, `index.ts` and `types.ts` (new).
- `frontend/src/widgets/dashboard-nav/ui/DashboardNav.vue`, `DashboardNav.spec.ts`, `index.ts` and `models/types.ts` (new).
- `frontend/src/pages/dashboard-page/ui/DashboardPage.vue`.
- `frontend/src/shared/ui/step-wizard/StepWizard.vue`, `index.ts` and `types.ts` (new).

**Seams (pre-agreed):**
- `TabsNav`'s `Tab` type, on arrays typed `Tab[]` — catches a caller still using `disabled` (`vue-tsc`); misses an untyped array, because TypeScript checks extra keys only on a fresh object literal, so `DashboardNav`'s, the spec's and the story's arrays are typed.

**Automated tests:**
- `beacon-vitest`: the existing `TabsNav` and `DashboardNav` specs pass with the new name, and `vue-tsc` reports 0 errors.
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A. The existing specs still pass.

**Error codes:** N/A

**Accessibility:** none new.

**Docs:** `fsd.md` (Barrel Exports): a type a `shared/ui` component's callers need lives in its `types.ts`, re-exported by the barrel (PR A's review).

**Manual tests (user):** none.

**Suggested commit message:** #195 Rename the tab's disabled field to unavailable

### Step 4 — ClippedButton lets the browser handle Enter and Space (PR A)
**Goal:** `ClippedButton`'s own Enter/Space handler is deleted. It prevented the browser's click and then clicked the button itself, so a real browser behaves the same without it: Enter and Space still click the button once.

**Files:**
- `frontend/src/shared/ui/clipped-button/ClippedButton.vue` and `ClippedButton.spec.ts`.
- New: `frontend/e2e/scenario-started.setup.ts`.
- `frontend/playwright.config.ts` (a `scenario-started` project matching only that file, with `...devices['Desktop Chrome']`, listed in the `chromium` project's `dependencies` and not the `storybook` project's) and `frontend/.gitignore` (`e2e/.auth/`, which nothing ignores yet).
- `frontend/eslint.config.ts` (the Playwright rules' `files` pattern covers `e2e/**/*.setup.ts` too, so the setup project is linted like a spec) and `frontend/vite.config.ts` (the watcher ignores `**/e2e/.auth/**`, as it does Playwright's report folders, so saving the state doesn't reload the open app).
- `.agents/commands/accessibility.md`, `.aiassistant/rules/testing-conventions.md` and `.aiassistant/plans/137-playwright-required.md`.

**Seams (pre-agreed):**
- `ClippedButton` mounted — catches the click guard breaking; misses key handling, which jsdom doesn't do.
- The dashboard in Playwright — catches Enter no longer activating a `ClippedButton` in a real browser.

**Automated tests:**
- `beacon-vitest`: the four Enter/Space specs, which only tested the deleted handler, are removed. The click specs, including "no emit while unavailable", still pass.
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: `frontend/e2e/scenario-started.setup.ts`, a setup project: go to `/dashboard` (as `dashboard-menu-drawer.spec.ts` does), and once Initiate New Scenario is available (`toBeEnabled()`, not a timeout), focus it and press Enter. It focuses the button rather than tabbing to it, because from step 9 Settings is a Tab stop too, which would change the count. The wizard's "Previous step" button appears, and the browser state is saved to `frontend/e2e/.auth/scenario-started.json` for later tests. Starting a scenario is local to the browser and saves nothing to the backend.

**Error codes:** N/A

**Accessibility:** keyboard activation of `ClippedButton` still works with Enter, now proven in a real browser. Space on a `<button>` is the same browser conversion; step 12's Playwright test presses it on a shared button (Settings).

**Docs:**
- `accessibility.md` (Keyboard): the Enter and Space line covers only controls that aren't `<button>`s.
- `testing-conventions.md` (Playwright): File Naming adds `<stage>.setup.ts`, in `e2e/`, not `e2e/stories/`, with its saved state in `frontend/e2e/.auth/`, gitignored; Patterns rewords the existing setup-project line: `dependencies` only orders runs, so a flow loads the saved state with `test.use({ storageState })` inside its own `describe`.
- `137-playwright-required.md` steps 10 and 11 and its Docs table: build on `scenario-started`, and step 10 drops the `e2e/.auth/` gitignore, as in Decisions.

**Manual tests (user):** none.

**Suggested commit message:** #195 Let the browser turn Enter and Space into a ClippedButton click

### Step 5 — ClippedButton gets its unavailable behavior from the shared functions (PR B)
**Goal:**
- `frontend/src/shared/lib/utils/unavailable.ts` exists, with `unavailableAttributes` and `guardWhenUnavailable` as in Decisions. `unavailableAttributes` still returns native `disabled` as well, as today.
- `ClippedButton` binds `unavailableAttributes(unavailable)` and wraps its click with `guardWhenUnavailable`.
- Nothing changes for players.

**Files:**
- New: `frontend/src/shared/lib/utils/unavailable.ts` and `unavailable.spec.ts`.
- `frontend/src/shared/lib/utils/index.ts`.
- `frontend/src/shared/ui/clipped-button/ClippedButton.vue`.
- `.agents/commands/accessibility.md` and `frontend/src/shared/lib/utils/README.md`.

**Seams (pre-agreed):**
- The two functions — catch the attributes for each value, and a guard that lets a click through while unavailable or forgets `preventDefault()`; miss how a control binds them (the component specs).
- `ClippedButton` mounted — catches it no longer using them.

**Automated tests:**
- `beacon-vitest`:
  - `unavailableAttributes(true)` returns `disabled` and `aria-disabled="true"`; `(false)` returns `aria-disabled="false"` and no `disabled`: today's markup.
  - `guardWhenUnavailable` calls the handler only while available, reads the current value on each click, and calls `preventDefault()` while unavailable.
  - The existing `ClippedButton` specs still pass.
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A. The existing specs still pass.

**Error codes:** N/A

**Accessibility:** none new. The markup is unchanged.

**Docs:**
- `accessibility.md` (Established Patterns): buttons get their unavailable behavior from the shared functions.
- `shared/lib/utils/README.md`: an `unavailable.ts` section pointing to the rule in `accessibility.md`. The title and the Tailwind text are left to #239.

**Manual tests (user):** none.

**Suggested commit message:** #195 Move ClippedButton's unavailable behavior into shared functions

### Step 6 — New Econ Round and Cancel Round move onto a new BasicButton (PR B)
**Goal:**
- A new `BasicButton` in `frontend/src/shared/ui/basic-button/` has EconPanel's plain rounded look (rounded corners, a thin `white/20` border, `white/10` background, `white/15` on hover), an `unavailable` prop like `ClippedButton`'s, an `unavailableReason` prop (used from step 11), and the unavailable functions.
- New Econ Round and Cancel Round use it, keeping their ids and look.
- DESIGN.md describes two button shapes. Nothing changes for players.

**Files:**
- New: `frontend/src/shared/ui/basic-button/BasicButton.vue`, `BasicButton.spec.ts`, `BasicButton.stories.ts` and `index.ts`.
- `frontend/src/widgets/econ-panel/ui/EconPanel.vue` and its spec.
- `DESIGN.md` and `.agents/commands/accessibility.md`.

**Seams (pre-agreed):**
- `BasicButton` mounted, with its `click` emit — catches its name, passed-through attributes, and a click getting through while unavailable; misses the look (Storybook).
- `EconPanel` mounted — catches the round buttons losing their ids or actions.

**Automated tests:**
- `beacon-vitest`:
  - `BasicButton`: text is its accessible name; `id`, `class` and `aria-*` land on the `<button>`; a click emits only while available.
  - `EconPanel`: `#econ-new-round-button` and `#econ-cancel-round-button` still start and cancel a round.
- Storybook: "Default" and "Unavailable" `BasicButton` stories that pass the axe check.
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A. The existing specs still pass.

**Error codes:** N/A

**Accessibility:** "The shared buttons" requirements, for `BasicButton`.

**Docs:**
- `DESIGN.md` (Shape, Exceptions today, known failures): two button shapes, the white hover line belonging to `ClippedButton` only, the `EconPanel` exception gone, and the "Econ panel" known-failures row split (the buttons' height to a `BasicButton` row; the inputs stay).
- `accessibility.md` (Established Patterns): adds `BasicButton`.

**Manual tests (user):** none. I take before and after screenshots of New Econ Round and Cancel Round (at rest, hovered and focused) and show them.

**Suggested commit message:** #195 Move the econ round buttons onto a new BasicButton

### Step 7 — Settings moves onto a new IconButton (PR B)
**Goal:**
- A new `IconButton` exists, with the interface in Decisions, built on the unavailable functions, with `inheritAttrs: false`.
- The Settings icon in `DashboardNav` uses it, keeping its `id`, `aria-pressed`, `aria-controls`, its `AttentionBadge` and its look, including the faded red look before a scenario starts.
- Nothing changes for players. While unavailable it still has native `disabled`, as today, until step 9.

**Files:**
- New: `frontend/src/shared/ui/icon-button/IconButton.vue`, `IconButton.spec.ts`, `IconButton.stories.ts` and `index.ts`.
- `frontend/src/widgets/dashboard-nav/ui/DashboardNav.vue` and `DashboardNav.spec.ts`.
- `DESIGN.md` and `.agents/commands/accessibility.md`.

**Seams (pre-agreed):**
- `IconButton` mounted, with its `click` emit — catches a missing name, the icon being read out, attributes not passing through, and a click while unavailable; misses how it looks (Storybook).
- `DashboardNav` mounted with a game store — catches the Settings button losing an attribute or its guard.

**Automated tests:**
- `beacon-vitest`:
  - `IconButton`: `label` is its accessible name, and the icon is `aria-hidden`. Passed-through attributes land on the `<button>`. A click emits only while available. The slot renders.
  - `DashboardNav`: the Settings button keeps its `id`, label, `aria-pressed` and `aria-controls`. A click emits `settings` only once a scenario is started.
- Storybook: "Default" and "Unavailable" `IconButton` stories that pass the axe check.
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A. The existing specs still pass.

**Error codes:** N/A

**Accessibility:** "The shared buttons" requirements, for `IconButton`.

**Docs:**
- `DESIGN.md` (Shape, Glow): Shape gains one "bare icon" entry naming `IconButton` and `InfoButton`, and `IconButton`'s focus glow is listed among the glows that stay.
- `accessibility.md`: the icon-only line points to `IconButton` and `InfoButton`, and Established Patterns adds `IconButton`.

**Manual tests (user):** none. I take before and after screenshots of the Settings icon before and after a scenario starts (at rest, hovered and focused) and show them.

**Suggested commit message:** #195 Move the Settings icon onto a new IconButton

### Step 8 — Menu moves onto IconButton (PR B)
**Goal:** the Menu icon in `DashboardNav` uses `IconButton`, keeping `aria-haspopup`, `aria-expanded`, `aria-controls`, its focus return from the drawer and its look. Nothing changes for players.

**Files:** `frontend/src/widgets/dashboard-nav/ui/DashboardNav.vue` and `DashboardNav.spec.ts`, and `DESIGN.md`.

**Seams (pre-agreed):**
- `DashboardNav` mounted — catches the Menu button losing an attribute or no longer opening the drawer.
- `frontend/e2e/dashboard-menu-drawer.spec.ts` — catches focus no longer returning to Menu when the drawer closes.

**Automated tests:**
- `beacon-vitest`: the Menu button carries `aria-haspopup="dialog"` and `aria-expanded`, and a click opens the drawer.
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: the existing `frontend/e2e/dashboard-menu-drawer.spec.ts` passes unchanged.

**Error codes:** N/A

**Accessibility:** "The shared buttons" requirements, for `IconButton`. Focus returns to Menu when the drawer closes.

**Docs:** `DESIGN.md` (Glow): the keyboard focus row drops "the menu icon", because `IconButton` now covers it.

**Manual tests (user):** none. I take before and after screenshots of Menu (at rest, hovered and focused) and show them.

**Suggested commit message:** #195 Move the Menu icon onto IconButton

### Step 9 — Unavailable buttons stay reachable (PR C)
**Goal:**
- `unavailableAttributes` stops returning native `disabled`. An unavailable `ClippedButton`, `BasicButton` or `IconButton` then has `aria-disabled="true"` only, so it stays in Tab order.
- A click, Enter or Space does nothing, and a submit button doesn't submit its form.
- The look is unchanged.
- `accessibility.md` states the rule, with the rule switch and tabs as known exceptions, and Tooltip's comment points to it.

In the app this covers Initiate New Scenario, the wizard's Previous button and the Settings icon.

**Files:**
- `frontend/src/shared/lib/utils/unavailable.ts` and `unavailable.spec.ts`.
- `ClippedButton.spec.ts` and `ClippedButton.stories.ts`, `BasicButton.spec.ts`, `IconButton.spec.ts`.
- `frontend/src/widgets/dashboard-nav/ui/DashboardNav.spec.ts`.
- `frontend/src/shared/ui/step-wizard/StepWizard.spec.ts`: the custom-slot example at line 414 uses a native `disabled` button; it switches to `aria-disabled`.
- `.agents/commands/accessibility.md` and `.agents/commands/storybook.md`.
- `frontend/src/shared/ui/tooltip/Tooltip.vue` (comment only).

**Seams (pre-agreed):**
- `unavailableAttributes` — catches native `disabled` coming back.
- The three buttons mounted — catch it on each, a click getting through and a form submitting; miss real key presses and Tab order (Playwright in step 12, #137 PR D for the wizard).

**Automated tests:**
- `beacon-vitest`:
  - `unavailableAttributes(true)` returns `aria-disabled="true"` and no `disabled`; `(false)` returns no `aria-disabled` at all.
  - Available buttons have no `aria-disabled` (the `"false"` assertions in the button specs are updated).
  - Each button: unavailable means `aria-disabled="true"`, no `disabled` attribute, and it can take focus. A click emits nothing.
  - An unavailable `type="submit"` `ClippedButton` inside a form doesn't fire `submit`.
  - `DashboardNav`: Settings has no `disabled` before a scenario starts.
  - The existing assertions that `disabled` is set are inverted.
- Storybook: the buttons' "Unavailable" stories (renamed from `Disabled`) pass the axe check.
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A here. Real keys and Tab order are checked with the Settings reason in step 12, and the wizard's Previous button by #137 PR D step 12.

**Error codes:** N/A

**Accessibility:** "Every unavailable control", for the three buttons.

**Docs:**
- `accessibility.md`: the rule replaces "Disabled states use `aria-disabled`", with the two known exceptions; the `ClippedButton` pattern line describes its unavailable state.
- `storybook.md`: the example name `Disabled` becomes `Unavailable`.
- `Tooltip.vue`'s header comment points to the rule.

**Manual tests (user):** none. The specs prove the behavior, and I take before and after screenshots of the three unavailable buttons and show them.

**Suggested commit message:** #195 Keep unavailable buttons in Tab order

### Step 10 — A Tooltip can be turned off (PR C)
**Goal:** the shared Tooltip gets a reactive `active` prop, `true` by default, so every Tooltip today is unchanged. While `active` is `false`, the trigger gets no `aria-describedby` from the Tooltip, and hover, focus and tap don't set the open state. When `active` turns `false` with the popup open, the Tooltip runs its existing close path (`returnFocusFromPopup()`, then `close()`), so the open state (and the slot's scoped `isOpen`) is false, the timer is cleared, and the document `keydown` and `pointerdown` listeners and `autoUpdate` stop. Hiding the popup alone isn't enough: an open but hidden popup would still swallow Escape. The trigger's `aria-describedby` is built from its own id plus the popup's id only while active, and is left off (`undefined`, never `""`) when nothing is left. When `active` turns `true` again, the description is added at once, but the popup waits for the next hover, focus or tap: it never appears under a pointer or focus that was already there. The trigger is rendered exactly as it is otherwise, so `active` changing never rebuilds the trigger.

**Files:**
- `frontend/src/shared/ui/tooltip/Tooltip.vue`, `Tooltip.spec.ts` and `Tooltip.stories.ts`.
- `.agents/commands/accessibility.md` (Established Patterns, Tooltip entry).

**Seams (pre-agreed):**
- `Tooltip` mounted around a button — catches a description or popup while inactive, a popup left open when it turns inactive, Escape still swallowed after it, and the trigger losing focus as `active` changes; misses the popup's position (unchanged).

**Automated tests:**
- `beacon-vitest`:
  - Inactive: no `aria-describedby` from the Tooltip (the trigger's own is kept), and hover, focus and click open nothing.
  - Open, then `active` turns `false`: the popup is hidden, the slot's `isOpen` is false, and focus stays on the trigger. Turning it back to `true` while the trigger still has focus, or is still hovered, describes it again but opens no popup; the next hover or focus opens it.
  - Once inactive, Escape reaches the page: a `keydown` listener on `document` hears it, not stopped by the Tooltip.
  - Inactive, with no `aria-describedby` of the trigger's own: the trigger has no `aria-describedby` attribute at all.
  - `active` changing while the trigger has focus keeps focus on the same element.
  - Active (the default): the existing specs pass unchanged.
- Storybook: an "Inactive" story that passes the axe check.
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A (no flow uses it yet).

**Error codes:** N/A

**Accessibility:** an inactive Tooltip adds nothing a screen reader hears, leaves no popup on screen, and focus survives `active` changing.

**Docs:** `Tooltip.vue`'s header comment and `accessibility.md`'s Tooltip entry (Established Patterns): the `active` prop, and that an inactive Tooltip says nothing and closes an open popup.

**Manual tests (user):** none.

**Suggested commit message:** #195 Let a Tooltip be turned off

### Step 11 — ClippedButton and BasicButton say why they're unavailable (PR C)
**Goal:**
- `UnavailableTooltip` exists, as in Decisions: it always renders the Tooltip around its slot, passes the reason as its content, and sets `:active="Boolean(reason)"`.
- `ClippedButton` gets the `unavailableReason` prop `BasicButton` already has (step 6).
- `ClippedButton` and `BasicButton` wrap their `<button>` in it, passing `unavailableReason` while unavailable, with `inheritAttrs: false` and `v-bind="$attrs"` on the `<button>`.
- Initiate New Scenario passes "B.E.A.C.O.N. is still starting up".

**Files:**
- New: `frontend/src/shared/ui/unavailable-tooltip/UnavailableTooltip.vue`, `UnavailableTooltip.spec.ts`, `UnavailableTooltip.stories.ts` and `index.ts`.
- `ClippedButton.vue`, `ClippedButton.spec.ts` and `ClippedButton.stories.ts`; `BasicButton.vue`, `BasicButton.spec.ts` and `BasicButton.stories.ts`.
- `frontend/src/shared/ui/step-wizard/StepWizard.spec.ts`: the wrapper gives `ClippedButton` two top-level parts, so the
  spec clicks and reads the `<button>`s instead of the components.
- `frontend/src/widgets/dashboard-panel/ui/NewScenarioButton.vue`.
- New: `frontend/src/widgets/dashboard-panel/ui/NewScenarioButton.spec.ts`.
- `.agents/commands/accessibility.md` and `frontend/src/shared/ui/tooltip/Tooltip.vue` (header comment only).

**Seams (pre-agreed):**
- `UnavailableTooltip` mounted around a button — catches a description with no reason, a missing one with a reason, and a popup left on screen when the reason clears while hovered.
- The two buttons mounted — catch a stale description once available, focus lost as availability changes, and `id` or `class` dropped while unavailable.
- `NewScenarioButton` mounted with fake timers — catches the reason before startup finishes, and its removal after.

**Automated tests:**
- `beacon-vitest`:
  - `UnavailableTooltip`: with a reason, the slotted button's `aria-describedby` points to an element holding it; without one, or with `''`, it has no description from us and opens no popup. Hovered while the reason clears: no popup stays on screen.
  - Each button: unavailable with a reason is described by it; available, or no reason, means no description from us. Focus stays on the button when it turns available. `id` and `class` are on the `<button>` while unavailable and available.
  - `NewScenarioButton`: for the first four seconds it's unavailable with the reason, `#new-scenario-button` keeps its `w-64 h-16`, and a click emits no `startScenario`. After that it's available with no reason.
- Storybook: "Unavailable with reason" stories for `UnavailableTooltip`, `ClippedButton` and `BasicButton` that pass the axe check.
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A. The button is unavailable only for its first four seconds, so a real-browser check would be timing-bound. vitest with fake timers covers it.

**Error codes:** N/A

**Accessibility:** "When a reason is known", for `ClippedButton` and `BasicButton`.

**Docs:**
- `accessibility.md` (ARIA Attributes): `UnavailableTooltip` shows a known reason. Established Patterns' Tooltip entry: unavailable controls are wrapped through `UnavailableTooltip`.
- `Tooltip.vue`'s header comment: wrapping a control with its own click action is fine through `UnavailableTooltip` (the pointers to `InfoTooltip` and `InfoRuletip` stay), and the two wrapping rules (always render the Tooltip; `inheritAttrs: false` with `$attrs` on the element).

**Manual tests (user):** none. I take a screenshot of the tooltip on Initiate New Scenario in its first four seconds (hovered, and focused by keyboard) and show it.

**Suggested commit message:** #195 Show why a button is unavailable

### Step 12 — The Settings icon says why it's unavailable (PR C)
**Goal:**
- `IconButton` wraps its `<button>` in `UnavailableTooltip`, passing `unavailableReason` while unavailable.
- Before a scenario starts, Settings passes "Start a scenario first".

**Files:**
- `IconButton.vue`, `IconButton.spec.ts` and `IconButton.stories.ts`.
- `frontend/src/widgets/dashboard-nav/ui/DashboardNav.vue` and `DashboardNav.spec.ts`.
- New: `frontend/e2e/unavailable-controls.spec.ts`.
- `.aiassistant/rules/testing-conventions.md` and `.aiassistant/plans/137-playwright-required.md` (step 13).

**Seams (pre-agreed):**
- `IconButton` mounted — catches a missing or stale description, and `id` dropped.
- `DashboardNav` mounted with a game store — catches the reason missing, or staying after a scenario starts.
- The page through roles in Playwright — catches what the markup tells a screen reader, real key presses and the real Tab order; misses what Chrome itself exposes (the session reads that) and how a particular screen reader phrases it.

**Automated tests:**
- `beacon-vitest`:
  - `IconButton`: unavailable with a reason is described by it, and otherwise not; `id` stays on the `<button>`.
  - `DashboardNav`: with no scenario, Settings is described by "Start a scenario first". Once a scenario starts, there's no description from us.
- Storybook: an "Unavailable with reason" `IconButton` story that passes the axe check.
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: `frontend/e2e/unavailable-controls.spec.ts`, on a fresh page:
  - Tab reaches the Settings button (`toBeFocused()`).
  - It's `toBeDisabled()`, with `toHaveAccessibleDescription('Start a scenario first')`.
  - Enter, Space and `dispatchEvent('click')` on it leave Settings closed.

**Error codes:** N/A

**Accessibility:** "When a reason is known", for `IconButton`.

**Docs:**
- `testing-conventions.md` (Playwright → Patterns): clicks on an unavailable control use `locator.dispatchEvent('click')`.
- `137-playwright-required.md` step 13: its clicks on the unavailable switch follow that pattern.

**Manual tests (user):** none. I take a screenshot of the "Start a scenario first" tooltip on the Settings icon (hovered, and focused by keyboard) and show it.

**Suggested commit message:** #195 Show why the Settings icon is unavailable

### Step 13 — An unavailable rule switch stays reachable (PR C)
**Goal:**
- `BooleanRuleRow`'s switch gets its unavailable behavior from the shared functions. The switch and its clickable row both go through `guardWhenUnavailable`, and `handleToggle`'s own early return goes, so there's one guard.
- A switch that's incompatible with a rule that's on, or requires a rule that's off, has `aria-disabled="true"` and no native `disabled`, so it stays in Tab order.
- A click, Enter or Space doesn't toggle it.
- It looks the same, through `aria-disabled:` Tailwind variants, except on keyboard focus: the switch drops its own
  fade (`aria-disabled:focus-visible:opacity-100`), so the focus ring isn't faded twice (the row and the switch) to
  about 2:1.
- The rule switch exception leaves `accessibility.md`.

**Files:**
- `frontend/src/features/rules-wizard/ui/components/BooleanRuleRow.vue`.
- New: `frontend/src/features/rules-wizard/ui/components/BooleanRuleRow.spec.ts`.
- `.agents/commands/accessibility.md`.

**Seams (pre-agreed):**
- `BooleanRuleRow` mounted with a rules store, with its `toggle` emit — catches native `disabled` coming back, a click getting through and the message description dropping; misses real keys and Tab order (#137 PR D step 13).

**Automated tests:**
- `beacon-vitest`, new spec:
  - Not enabled: the switch has `aria-disabled="true"`, no `disabled`, and its `aria-checked` is unchanged.
  - A click on the switch or its row emits no `toggle`.
  - Enabled: a click emits `toggle` once.
  - Its `aria-describedby` still points to its message ("Incompatible with X" or "Requires X").
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A here. #137 PR D step 13 checks it in a real browser, clicking with `dispatchEvent('click')`.

**Error codes:** N/A

**Accessibility:** "Every unavailable control" and "Rule switch".

**Docs:** `accessibility.md`: the rule switch exception goes, and the BooleanRule pattern line adds the unavailable switch.

**Manual tests (user):** none. I take before and after screenshots of the wizard with Replicators on, so Terraforming Nebulae's row and switch are unavailable, and show them.

**Suggested commit message:** #195 Keep an unavailable rule switch in Tab order

### Step 14 — Tab reaches the tab bar while no tab is open (PR D)
**Goal:** when no tab is open, the first tab has `tabindex="0"`, so Tab still reaches the tab bar. That happens while Settings is open, because the open panel's key matches no tab.

**Files:**
- `frontend/src/shared/ui/tabs-nav/TabsNav.vue` and `TabsNav.spec.ts`.

**Seams (pre-agreed):**
- `TabsNav` mounted — catches a tab bar with no tab stop; misses the real Tab order around it (Playwright in step 15, once a tab can take focus while the rules are unlocked).

**Automated tests:**
- `beacon-vitest`: with a `modelValue` that matches no tab, exactly one tab, the first, has `tabindex="0"`. With a matching one, only that tab does.
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A here. With the rules unlocked every tab is still natively disabled until step 15, so a real-browser check can't pass yet; step 15 adds it.

**Error codes:** N/A

**Accessibility:** "Tab bar": exactly one tab stop at any time.

**Docs:** N/A

**Manual tests (user):** none.

**Suggested commit message:** #195 Keep the tab bar reachable while no tab is open

### Step 15 — Arrow keys land on unavailable tabs without opening them (PR D)
**Goal:**
- Tabs get `aria-disabled` and their click guard from the shared functions, so unavailable tabs have no native `disabled`, and `selectTab`'s own early return goes.
- Arrow keys, Home and End move focus through every tab, unavailable ones included, and the four skip loops go.
- Landing on an available tab opens it, as today. Landing on an unavailable one only focuses it, and the open panel stays.
- The tab stop follows focus. After leaving the bar, Tab comes back to the open tab, or the first tab when none is open.
- The tabs exception leaves `accessibility.md`.

This is one step on purpose: none of these parts makes a difference a player can notice on its own, because arrows can't land on a natively disabled tab, and a tab stop that follows focus only differs from one that follows selection once focus can rest on an unavailable tab.

**Files:**
- `frontend/src/shared/ui/tabs-nav/TabsNav.vue`, `TabsNav.spec.ts` and `TabsNav.stories.ts`.
- `frontend/e2e/unavailable-controls.spec.ts` (the `chromium` project already depends on `scenario-started` from step 4).
- `.agents/commands/accessibility.md`.

**Seams (pre-agreed):**
- `TabsNav` mounted, with key events and its `update:modelValue` emit — catches skipping, opening an unavailable tab, a lost tab stop and a click opening an unavailable tab; misses real-browser focus.
- The dashboard in Playwright, from the `scenario-started` state — catches the real Tab order into the tab bar while Settings is open.

**Automated tests:**
- `beacon-vitest` (the keydown handler is `TabsNav`'s own, so key events can be tested here):
  - ArrowRight, ArrowLeft, Home and End from each end land on the next tab, unavailable included, and focus it.
  - On an unavailable tab: no emit, and it holds the tab stop.
  - On an available tab: it emits that key.
  - A click on an unavailable tab emits nothing.
  - Blur and refocus brings the tab stop back to the open tab.
  - Unavailable tabs have `aria-disabled="true"` and no `disabled`. Available tabs have no `aria-disabled`.
  - The five "skips unavailable tabs" tests, the `disabled === ''` assertions, and the `aria-disabled` `'false'` assertions at `TabsNav.spec.ts:345` and `:347` are inverted.
- Storybook: the TabsNav story with unavailable tabs passes the axe check.
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: in `frontend/e2e/unavailable-controls.spec.ts`, a `describe` that applies the `scenario-started` state with `test.use({ storageState })`, so the file's fresh-page tests (steps 12 and 16) stay fresh (the same shape as `frontend/e2e/title-page.spec.ts`'s `test.use` inside `test.describe`). The saved state opens on Dashboard with the rules unlocked, so the test first clicks Settings and checks its panel is visible (no tab is open now). Then Shift+Tab from the Settings button lands on a tab (`toBeFocused()` on a `role=tab`), and ArrowRight moves focus to the next tab without changing the open panel. The reasons are checked in step 16.

**Error codes:** N/A

**Accessibility:** "Tab bar", plus "Every unavailable control" for tabs.

**Docs:** `accessibility.md`: the tabs exception goes, and the TabsNav pattern line describes reaching unavailable tabs and the tab stop following focus. `DESIGN.md` (Glow): the focused unavailable tab's glow.

**Manual tests (user):** none. Playwright drives the real keyboard, and I take before and after screenshots of the tab bar with an unavailable tab focused and show them.

**Suggested commit message:** #195 Let arrow keys reach unavailable tabs without opening them

### Step 16 — Unavailable tabs say why (PR D)
**Goal:**
- A tab takes an `unavailableReason` (a string, or a getter like `unavailable`). Each tab's `<button>` is wrapped in `UnavailableTooltip`, with content only while the tab is unavailable with a reason. The `v-for`'s `:key` moves from the `<button>` to the wrapper.
- One function in `DashboardNav` gives the reason for every tab, and each tab's `unavailable` is derived from whether it has one:
  - "Start a scenario first" when no scenario is started.
  - "Lock the rules in Settings first" once one is started but its rules aren't locked.

**Files:**
- `frontend/src/shared/ui/tabs-nav/TabsNav.vue`, `TabsNav.spec.ts` and `TabsNav.stories.ts`.
- `frontend/src/widgets/dashboard-nav/ui/DashboardNav.vue` and `DashboardNav.spec.ts`.
- `frontend/e2e/unavailable-controls.spec.ts`.

**Seams (pre-agreed):**
- `TabsNav` mounted — catches a missing description, a description on an available tab, and the Tooltip breaking `tabRefs` (the Tooltip keeps the caller's `ref`).
- `DashboardNav` mounted with a game store — catches the wrong reason for the game's state.
- Playwright — catches what the markup tells a screen reader; misses what Chrome itself exposes (the session reads that).

**Automated tests:**
- `beacon-vitest`:
  - `TabsNav`: an unavailable tab with a reason is described by it. Without one, or while available, there's no description. Arrow-key focus still works with the Tooltip around each tab, and focus stays on a tab when it becomes available.
  - `DashboardNav`: Econ's reason before and after a scenario starts, and Dashboard's once a scenario is started without rules.
- Storybook: "Unavailable with reason" in the TabsNav stories, passing the axe check.
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: in `frontend/e2e/unavailable-controls.spec.ts`, on a fresh page:
  - Focus the Dashboard tab and press ArrowRight.
  - The Econ tab is focused, `toBeDisabled()`, has `aria-selected="false"` and `toHaveAccessibleDescription('Start a scenario first')`.
  - Enter, Space and `dispatchEvent('click')` on it leave the dashboard panel shown.

**Error codes:** N/A

**Accessibility:** "When a reason is known" and "Tab bar".

**Docs:** N/A

**Manual tests (user):** none. I take screenshots of the Econ tab's tooltip before a scenario starts ("Start a scenario first") and after ("Lock the rules in Settings first") and show them.

**Suggested commit message:** #195 Show why a tab is unavailable

## Definition of done
Per PR:
- [ ] Every test container marked required in `.agents/DOCS-INDEX.md` (Test strategies) passes
- [ ] Before and after screenshots for the PR's steps shown to the user (this plan has no manual tests)
- [ ] `beacon-code-review` against `origin/master` done; findings fixed, ticketed or waived
- [ ] Automated PR review (`REVIEW.md`) triaged
- [ ] High-risk PRs (or PRs escalated by a review finding): CodeRabbit review triaged

Whole plan (checked on the last PR):
- [ ] Every PR above merged
- [ ] Accessibility requirements met (beacon-code-review Accessibility axis: no Critical findings)
- [ ] Every doc in "Docs to update" changed, and beacon-code-review Docs axis is clean
- [ ] `improve-codebase-architecture` end-of-plan scan done; findings fixed or ticketed

## Deferred
- A read-only view of the rules after locking → #122
- The wizard's button size and the clipped button's styling → #192
- The wizard's navigation layout → #188
- `IconButton`'s focus glow is weak (about 2.4:1 at its brightest while unavailable) → #192
- The dynamic Tailwind classes setup (Tailwind 3 patterns, an unloaded `tailwind.config.js`) and the utils README's Tailwind text → #239

## Session handoff
- **Where:** PR B, branch `195-unavailable-controls-b` (from master at 730f1cc), PR 245 (https://github.com/kyleboehlen/beacon/pull/245). PR A is merged. PR B's steps are all committed: step 5 0175658, step 6 ddac778, step 7 f43bd9e, step 8 6169772, and the `beacon-code-review` fixes ecd16c0. This commit fixes Kilo's one suggestion (`BasicButton` sets `text-base` itself). #195 is In Testing.
- **Next action:** once this commit is pushed, triage Kilo's review of it with the user. Once the user says PR B is merged, follow "After this PR merges".
- **Waiting on the user:** PR B's merge.
- **Decisions:** a component's comment describes only that component, never what another one is for; which button is for what is in `DESIGN.md`. PR B's review waived the buttons' repeated wiring (S4, agreed design), the repeated click helper in the specs (S5, step 9 removes the need) and `IconButton`'s stricter attribute handling (S6, step 11 aligns the others); two older accessibility findings went on #189 and #192. PR A's review waived S1 and S4 until step 9 and S5 until step 15. `TabsNav` itself stays non-generic because Storybook's `Meta` can't take a generic component. #195 was reopened and moved to In progress (it had been closed by hand). The execute-plan lookahead brief fix ships in PR A. Step 2's seam was reworded with the user's agreement: `vue-tsc` doesn't catch a leftover `disabled`, so the StepWizard spec and a search do; steps 5–8 make no such claim. Step 3 was changed with the user's agreement: `Tab` is exported from the `tabs-nav` barrel and every tab array is typed `Tab[]`, because `vue-tsc` checks extra keys only on a typed fresh literal. Step 4 was changed with the user's agreement: it adds the `e2e/.auth/` gitignore (it didn't exist, so #137 step 10 drops it), lints `*.setup.ts` and keeps Vite from watching `e2e/.auth/`, focuses Initiate New Scenario instead of tabbing to it, and claims only Enter in a real browser.
- **Promises to other lanes:** PR C's merge unblocks #137 PR D.
- **After this PR merges:** move #195 back to In progress, create `195-unavailable-controls-c` from the new `origin/master`, and start PR C (steps 9–13) with step 9's lookahead.
