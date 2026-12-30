# Plan: Disabled controls stay focusable and announce they're unavailable (#195)

## Goal
A control the player can't use yet stays reachable by keyboard and tells them so. It carries `aria-disabled="true"` instead
of native `disabled`, so it stays in Tab order and screen readers announce it as unavailable; a click, Enter, Space or a
form submit on it does nothing; it looks exactly as it does today. When we know why it's unavailable, the shared Tooltip
says why, on hover and focus, and screen readers read that reason as the control's description. In the tab bar, arrow keys
move onto unavailable tabs too, without opening them, and Tab always gets back into the tab bar. What "unavailable" means
is decided in one place, `useUnavailable`, and every control uses it.

## Links
- Issue: #195 (no parent)
- Blocks: #137 PR D (`.aiassistant/plans/137-playwright-required.md`, steps 12 and 13 expect this behavior)
- Builds on: the shared Tooltip (`frontend/src/shared/ui/tooltip/Tooltip.vue`, `.aiassistant/plans/93-shared-tooltip.md`)
- Related: #122 (read-only view of locked rules, where a player sees the rules after locking)

## Out of scope
- `SummaryStep`'s rule rows: they already carry `aria-disabled`, but they're text, not controls. They stay as they are.
- A reason on a locked rule switch: the wizard is replaced by the Settings placeholder once the rules are locked, and
  `locked` is only true while Finish is saving, when the summary step is showing, so no player sees a locked switch. Its
  guard stays as a safety net. Seeing the rules after locking is #122.
- The four other hand-built buttons outside `shared/ui` (InfoPanel's info icon, SplashTitles' continue button, and
  EconPanel's New Econ Round and Cancel Round): none of them is ever unavailable. Moving them onto `IconButton` or
  `BasicButton` is for the end-of-plan architecture scan to raise, not this plan.

## Decisions
- Unavailable controls use `aria-disabled="true"`, never native `disabled` — native `disabled` drops the control out of
  Tab order, so keyboard and screen reader users never learn it exists. The rule lives once, in
  `.agents/commands/accessibility.md` (step 6); Tooltip's header comment points to it.
- **`useUnavailable`** (`frontend/src/shared/lib/composables/useUnavailable.ts`) is the one module that decides what
  "unavailable" does to a control. It takes the control's `unavailable` value (a boolean, ref or getter). It returns:
  - the attributes to bind on the control's element (`aria-disabled`, and until step 6 also native `disabled`, so PR A
    changes nothing for players);
  - `guard(handler)`, which wraps a click handler so that while the control is unavailable it calls `preventDefault()`
    (so a submit button doesn't submit) and doesn't call the handler.

  `BasicButton`, `IconButton`, the rule switch and `TabsNav`'s tabs use it. Enter and Space need no handler of their own:
  on a `<button>`, the browser turns them into a click, which the guard catches. It was the candidate the architecture
  scan rejected with one user; with `IconButton` it has four.
- **`IconButton`** (`frontend/src/shared/ui/icon-button/`) is the shared icon-only button. Its interface:
  - `icon` (an Iconify name) and `label` are required, so an icon button without an accessible name fails `vue-tsc`;
  - `unavailable` and `unavailableReason`;
  - a default slot for extras such as an `AttentionBadge`.

  Other attributes (`aria-pressed`, `aria-controls`, `aria-haspopup`, `aria-expanded`, `id`, `class`) pass through to the
  `<button>`. It keeps the current icon-button look: no background, grey to white on hover, a white glow on focus. Settings
  and Menu in `DashboardNav` move onto it. A variant of `BasicButton` was rejected: it needed a style switch and its
  clipped-corner CSS scoped to one variant, and it couldn't require the label only for icon buttons.
- **`UnavailableReason`** (`frontend/src/shared/ui/unavailable-reason/`) wraps its slot in the shared Tooltip when given a
  `reason`, and renders the slot bare otherwise. Without it, every control would have to write its element twice, once
  inside the Tooltip and once without it. `BasicButton`, `IconButton` and `TabsNav` use it.
- Names say what they do: `disabled` becomes `unavailable` on `BasicButton` and on `TabsNav`'s tab objects, and the reason
  is `unavailableReason`. Every caller is renamed in the same step. All refactors ship in PR A, apart from the behavior
  changes.
- The reason shows only when one is known — sighted users see it on hover and focus (a tap shows it briefly), and the
  Tooltip's `aria-describedby` makes screen readers read it. With no reason there's no tooltip, only the unavailable state.
- Reasons:
  | Control | Unavailable when | Reason |
  |---|---|---|
  | Initiate New Scenario | B.E.A.C.O.N. is still starting (the first four seconds) | "B.E.A.C.O.N. is still starting up" |
  | Settings icon | no scenario started | "Start a scenario first" |
  | Econ, Fleet, Intel and Battle tabs | no scenario started | "Start a scenario first" |
  | Econ, Fleet, Intel and Battle tabs | a scenario is started but its rules aren't locked | "Lock the rules in Settings first" |
  | Dashboard tab | a scenario is started but its rules aren't locked | "Lock the rules in Settings first" |
  | The wizard's Previous button | on the first step | none: it's already obvious |
  | A rule switch | it conflicts with a rule that's on | none needed: its existing "Disabled by …" message already describes it |
- Tab bar: focus and selection are separate. Arrow keys, Home and End move focus to every tab, unavailable ones included.
  Landing on an available tab still opens it, as today; landing on an unavailable one only focuses it. Tab back into the
  bar lands on the open tab, or on the first tab when none is open (while Settings is open). This stays inside `TabsNav`:
  only a tab bar does it.
- What a screen reader hears is tested in Playwright through Chrome's accessibility tree (`toBeDisabled()`, which accepts
  `aria-disabled`, and `toHaveAccessibleDescription()`), instead of a manual VoiceOver check: the user has no screen
  reader.
- No ADR: the rule is a checklist rule, and it lives in the checklist. No glossary entry: "unavailable" is a UI word, not
  a game word.

## Docs to update
| Doc | Change | Step |
|---|---|---|
| `.agents/commands/accessibility.md` (Established Patterns) | Adds `IconButton`: icon-only buttons use it, and its `label` is required | 4 |
| `.agents/commands/accessibility.md` (ARIA Attributes) | An unavailable control uses `aria-disabled="true"`, never native `disabled`, stays in Tab order and does nothing on click, Enter, Space or submit; build it with `useUnavailable`. This is the one source of the rule | 6 |
| `frontend/src/shared/ui/tooltip/Tooltip.vue` (header comment) | The sentence on disabling triggers points to `accessibility.md` instead of stating the rule itself | 6 |
| `.agents/commands/accessibility.md` (ARIA Attributes) | When the reason is known, `UnavailableReason` shows it | 7 |
| `.agents/commands/accessibility.md` (Established Patterns) | TabsNav: arrow keys reach unavailable tabs without opening them, and the roving tab stop follows focus | 11 |

## Accessibility requirements
- **Every unavailable control:**
  - `aria-disabled="true"` and no native `disabled`.
  - It stays in Tab order, and the focus outline it already has stays visible (WCAG 2.4.7).
  - Click, Enter, Space and form submit do nothing.
  - Its role and accessible name don't change.
  - The disabled look is unchanged. WCAG 1.4.3 exempts inactive controls from text contrast, so the faded look is allowed.
- **When a reason is known:**
  - The control's accessible description is that reason, through `UnavailableReason` and the shared Tooltip.
  - The popup opens on hover and keyboard focus, and Escape closes it (the Tooltip already does this).
  - Its text meets 4.5:1 contrast (the Tooltip's own styles).
- **`IconButton`:**
  - A required `label` becomes its accessible name, and the icon is `aria-hidden`.
  - The focus glow is visible.
  - The touch target is at least as large as today's (it fills the nav's height, 48px wide).
- **Tab bar:**
  - `role="tablist"` and `role="tab"`, with `aria-selected` only on the open tab.
  - Exactly one tab has `tabindex="0"` at any time, including while no tab is open.
  - Arrow, Home and End keys follow the WAI-ARIA tabs pattern, landing on unavailable tabs too.
  - The open panel never changes when focus lands on an unavailable tab.
- **Rule switch:**
  - `role="switch"` and `aria-checked` don't change.
  - The conflict message stays its description.
  - Its styling moves from Tailwind `disabled:` variants to `aria-disabled:` variants.

## PRs
Smallest possible PRs, in merge order. Each one merges to `master` on its own and leaves it green and shippable. The Plan row is always this plan alone (`implementation-plan`, "Hand off"); the code PRs are lettered from A.

| PR | Steps | Branch | Merges after | Review risk |
|---|---|---|---|---|
| Plan | this file | `195-unavailable-controls-plan` | — | standard |
| A — Refactors: renames, `useUnavailable`, `IconButton` | 1–5 | `195-unavailable-controls-a` | Plan | standard |
| B — Buttons and the rule switch stay reachable | 6–9 | `195-unavailable-controls-b` | A | standard |
| C — The tab bar reaches unavailable tabs | 10–12 | `195-unavailable-controls-c` | B. Closes #195 | standard |

## Steps
Smallest possible commits: one behavior or one refactor move per step. PR A changes nothing a player can see or hear.

### Step 1 — Rename BasicButton's `disabled` to `unavailable` (PR A)
**Goal:** `BasicButton`'s `disabled` prop is called `unavailable`, and every caller passes it by that name. Nothing changes for players.

**Files:**
- `frontend/src/shared/ui/basic-button/BasicButton.vue`, `BasicButton.spec.ts` and `BasicButton.stories.ts`.
- `frontend/src/shared/ui/step-wizard/StepWizard.vue`, `StepWizard.spec.ts` and `StepWizard.stories.ts`.
- `frontend/src/widgets/dashboard-panel/ui/NewScenarioButton.vue`.
- Any other `<BasicButton :disabled>` found by search.

**Seams (pre-agreed):**
- `BasicButton`'s props — catches a caller still passing `disabled` (`vue-tsc` fails); misses nothing, because the behavior is unchanged.

**Automated tests:**
- `beacon-vitest`: the existing `BasicButton` and `StepWizard` specs pass with the new name, and `vue-tsc` reports 0 errors. No new tests.
- `beacon-xunit`: N/A (no backend change)
- `beacon-http-test-dev`: N/A (no backend change)
- `beacon-playwright`: N/A (no flow changes). The existing specs still pass.

**Error codes:** N/A (no endpoint changes)

**Accessibility:** none new. The rendered markup is unchanged.

**Docs:** N/A

**Manual tests (user):** none: a rename with no visible change, proven by the specs and `vue-tsc`.

**Suggested commit message:** #195 Rename BasicButton's disabled prop to unavailable

### Step 2 — Rename the tab's `disabled` to `unavailable` (PR A)
**Goal:** `TabsNav`'s tab objects call the field `unavailable`, and `DashboardNav` passes it by that name. Nothing changes for players.

**Files:**
- `frontend/src/shared/ui/tabs-nav/TabsNav.vue`, `TabsNav.spec.ts` and `TabsNav.stories.ts`.
- `frontend/src/widgets/dashboard-nav/ui/DashboardNav.vue`.

**Seams (pre-agreed):**
- `TabsNav`'s `Tab` type — catches a caller still using `disabled` (`vue-tsc`); misses nothing, because the behavior is unchanged.

**Automated tests:**
- `beacon-vitest`: the existing `TabsNav` and `DashboardNav` specs pass with the new name, and `vue-tsc` reports 0 errors.
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A. The existing specs still pass.

**Error codes:** N/A

**Accessibility:** none new. The markup is unchanged.

**Docs:** N/A

**Manual tests (user):** none.

**Suggested commit message:** #195 Rename the tab's disabled field to unavailable

### Step 3 — BasicButton gets its unavailable behavior from `useUnavailable` (PR A)
**Goal:**
- `useUnavailable` exists, with the interface in Decisions. It returns today's behavior: both native `disabled` and `aria-disabled`, plus a guarded click.
- `BasicButton` binds its attributes and wraps its click with `guard`.
- `BasicButton`'s own Enter/Space handler is deleted. It prevented the browser's click and then clicked the button itself, which is the same as letting the browser do it, so behavior is unchanged.

**Files:**
- New: `frontend/src/shared/lib/composables/useUnavailable.ts` and `useUnavailable.spec.ts`.
- `frontend/src/shared/lib/composables/index.ts`.
- `frontend/src/shared/ui/basic-button/BasicButton.vue` and `BasicButton.spec.ts`.

**Seams (pre-agreed):**
- `useUnavailable` — catches the attributes and the guard for each value of `unavailable`, including a ref or getter that changes later; misses how a control binds them (the component specs).
- `BasicButton` mounted, with its `click` emit — catches activation getting through and a double emit on Enter or Space; misses the real browser's key handling (Playwright later, and #137 PR D).

**Automated tests:**
- `beacon-vitest`:
  - `useUnavailable`: attributes when unavailable and when available. `guard` calls the handler only when available, and calls `preventDefault()` when not. Its values follow a ref or getter as it changes.
  - `BasicButton`: Enter and Space each emit `click` exactly once while available, and none while unavailable. The existing specs still pass.
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A. The existing specs still pass.

**Error codes:** N/A

**Accessibility:** none new. The markup is unchanged.

**Docs:** N/A

**Manual tests (user):** none.

**Suggested commit message:** #195 Move BasicButton's unavailable behavior into useUnavailable

### Step 4 — Settings becomes an `IconButton` (PR A)
**Goal:**
- `IconButton` exists, with the interface in Decisions, built on `useUnavailable`.
- The Settings icon in `DashboardNav` uses it, keeping its `id`, `aria-pressed`, `aria-controls`, its `AttentionBadge` and its look, including the faded red look before a scenario starts.
- Nothing changes for players. While unavailable it still has native `disabled`, as today, until step 6.

**Files:**
- New: `frontend/src/shared/ui/icon-button/IconButton.vue`, `IconButton.spec.ts`, `IconButton.stories.ts` and `index.ts`.
- `frontend/src/widgets/dashboard-nav/ui/DashboardNav.vue` and `DashboardNav.spec.ts`.
- `.agents/commands/accessibility.md`.

**Seams (pre-agreed):**
- `IconButton` mounted, with its `click` emit — catches a missing name, the icon being read out, attributes not passing through, and activation while unavailable; misses how it looks (Storybook).
- `DashboardNav` mounted with a game store — catches the Settings button losing an attribute or its guard; misses the real Tab order.

**Automated tests:**
- `beacon-vitest`:
  - `IconButton`: `label` is its accessible name, and the icon is `aria-hidden`. Passed-through attributes land on the `<button>`. A click emits only while available. The slot renders.
  - `DashboardNav`: the Settings button keeps its `id`, label, `aria-pressed` and `aria-controls`. A click emits `settings` only once a scenario is started.
- Storybook: "Default" and "Unavailable" `IconButton` stories that pass the a11y addon.
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A. The existing specs, including `dashboard-menu-drawer.spec.ts`, still pass.

**Error codes:** N/A

**Accessibility:** the "`IconButton`" requirements.

**Docs:** `.agents/commands/accessibility.md`, Established Patterns: `IconButton`, as in "Docs to update".

**Manual tests (user):**
1. **Do:** look at the Settings icon before and after starting a scenario, hover over it and Tab to it. **Expect:** the same look, hover and focus glow as before.

**Suggested commit message:** #195 Add IconButton and move the Settings icon onto it

### Step 5 — Menu becomes an `IconButton` (PR A)
**Goal:** the Menu icon in `DashboardNav` uses `IconButton`, keeping `aria-haspopup`, `aria-expanded`, `aria-controls`, its focus return from the drawer and its look. Nothing changes for players.

**Files:** `frontend/src/widgets/dashboard-nav/ui/DashboardNav.vue` and `DashboardNav.spec.ts`.

**Seams (pre-agreed):**
- `DashboardNav` mounted — catches the Menu button losing an attribute or no longer opening the drawer.
- `e2e/dashboard-menu-drawer.spec.ts` — catches focus no longer returning to Menu when the drawer closes.

**Automated tests:**
- `beacon-vitest`: the existing `DashboardNav` specs for the Menu button pass. The button carries `aria-haspopup="dialog"` and `aria-expanded`, and a click opens the drawer.
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: the existing `dashboard-menu-drawer.spec.ts` passes unchanged.

**Error codes:** N/A

**Accessibility:** the "`IconButton`" requirements. Focus returns to Menu when the drawer closes.

**Docs:** N/A

**Manual tests (user):**
1. **Do:** hover over Menu, Tab to it, and open and close the drawer. **Expect:** the same look and glow as before.

**Suggested commit message:** #195 Move the Menu icon onto IconButton

### Step 6 — Unavailable buttons stay reachable (PR B)
**Goal:**
- `useUnavailable` stops returning native `disabled`. An unavailable `BasicButton` or `IconButton` then has `aria-disabled="true"` only, so it stays in Tab order.
- A click, Enter or Space does nothing, and a submit button doesn't submit its form.
- The look is unchanged.
- `accessibility.md` states the rule, and Tooltip's comment points to it.

This covers New Scenario, the wizard's Previous, Next and Finish, and the Settings icon.

**Files:**
- `frontend/src/shared/lib/composables/useUnavailable.ts` and `useUnavailable.spec.ts`.
- `frontend/src/shared/ui/basic-button/BasicButton.spec.ts` and `BasicButton.stories.ts`.
- `frontend/src/shared/ui/icon-button/IconButton.spec.ts`.
- `frontend/src/widgets/dashboard-nav/ui/DashboardNav.spec.ts`.
- `frontend/src/shared/ui/step-wizard/StepWizard.spec.ts` and `StepWizard.stories.ts`: the custom-slot examples using native `disabled` switch to `aria-disabled`.
- `.agents/commands/accessibility.md`.
- `frontend/src/shared/ui/tooltip/Tooltip.vue` (comment only).

**Seams (pre-agreed):**
- `useUnavailable` — catches native `disabled` coming back.
- `BasicButton` and `IconButton` mounted — catches it on each control, activation getting through and a form submitting; misses the real Tab order (Playwright in step 8, and #137 PR D for the wizard).

**Automated tests:**
- `beacon-vitest`:
  - `useUnavailable`: no `disabled` in its attributes.
  - `BasicButton` and `IconButton`: unavailable means `aria-disabled="true"`, no `disabled` attribute, and it can take focus. Click, Enter and Space emit nothing.
  - An unavailable `type="submit"` `BasicButton` inside a form doesn't fire `submit`.
  - `DashboardNav`: Settings has no `disabled` before a scenario starts.
  - The existing assertions that `disabled` is set are inverted.
- Storybook: the "Unavailable" stories of both buttons pass the a11y addon.
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A here. The Tab-order check lands with the Settings reason in step 8, and the wizard's Previous button is covered by #137 PR D step 12.

**Error codes:** N/A

**Accessibility:** the "Every unavailable control" requirements, for `BasicButton` and `IconButton`.

**Docs:**
- `.agents/commands/accessibility.md`: the rule, as in "Docs to update".
- `Tooltip.vue`'s header comment points to it.

**Manual tests (user):** none. The specs prove the behavior, and I check the look in Storybook and in the running app.

**Suggested commit message:** #195 Keep unavailable buttons in Tab order

### Step 7 — BasicButton says why it's unavailable (PR B)
**Goal:**
- `UnavailableReason` exists, with the interface in Decisions.
- `BasicButton` takes an `unavailableReason` and wraps itself in `UnavailableReason` while unavailable.
- Initiate New Scenario passes "B.E.A.C.O.N. is still starting up".

**Files:**
- New: `frontend/src/shared/ui/unavailable-reason/UnavailableReason.vue`, `UnavailableReason.spec.ts`, `UnavailableReason.stories.ts` and `index.ts`.
- `frontend/src/shared/ui/basic-button/BasicButton.vue`, `BasicButton.spec.ts` and `BasicButton.stories.ts`.
- `frontend/src/widgets/dashboard-panel/ui/NewScenarioButton.vue`.
- New: `frontend/src/widgets/dashboard-panel/ui/NewScenarioButton.spec.ts`.
- `.agents/commands/accessibility.md`.

**Seams (pre-agreed):**
- `UnavailableReason` mounted around a button — catches a description with no reason, and a missing one with a reason; misses the popup's position (the Tooltip's own specs and Storybook).
- `BasicButton` mounted — catches a stale description once it becomes available.
- `NewScenarioButton` mounted with fake timers — catches the reason before startup finishes, and its removal after.

**Automated tests:**
- `beacon-vitest`:
  - `UnavailableReason`: with a reason, the slotted button's `aria-describedby` points to an element holding it. Without one, the slot renders with no description and no popup element.
  - `BasicButton`: unavailable with a reason is described by it. Available, or no reason, means no description from us.
  - `NewScenarioButton`: for the first four seconds it's unavailable with the reason, and a click emits no `startScenario`. After that it's available with no reason.
- Storybook: "Unavailable with reason" stories for `UnavailableReason` and `BasicButton` that pass the a11y addon.
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A. The button is unavailable only for its first four seconds, so a real-browser check would be timing-bound. vitest with fake timers covers it.

**Error codes:** N/A

**Accessibility:** the "When a reason is known" requirements, for `BasicButton`.

**Docs:** `.agents/commands/accessibility.md`: `UnavailableReason`, as in "Docs to update".

**Manual tests (user):**
1. **Do:** reload the title page and, in its first four seconds, hover over Initiate New Scenario. **Expect:** a tooltip reading "B.E.A.C.O.N. is still starting up" that looks right next to the button.

**Suggested commit message:** #195 Show why a BasicButton is unavailable

### Step 8 — The Settings icon says why it's unavailable (PR B)
**Goal:**
- `IconButton` takes an `unavailableReason` and wraps itself in `UnavailableReason` while unavailable.
- Before a scenario starts, Settings passes "Start a scenario first".

**Files:**
- `frontend/src/shared/ui/icon-button/IconButton.vue`, `IconButton.spec.ts` and `IconButton.stories.ts`.
- `frontend/src/widgets/dashboard-nav/ui/DashboardNav.vue` and `DashboardNav.spec.ts`.
- New: `frontend/e2e/unavailable-controls.spec.ts`.

**Seams (pre-agreed):**
- `IconButton` mounted — catches a missing or stale description.
- `DashboardNav` mounted with a game store — catches the reason missing, or staying after a scenario starts.
- The page through roles in Playwright — catches what Chrome's accessibility tree reports and the real Tab order; misses how a particular screen reader phrases it.

**Automated tests:**
- `beacon-vitest`:
  - `IconButton`: unavailable with a reason is described by it, and otherwise not.
  - `DashboardNav`: with no scenario, Settings is described by "Start a scenario first". Once a scenario starts, there's no description from us.
- Storybook: an "Unavailable with reason" `IconButton` story that passes the a11y addon.
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: `e2e/unavailable-controls.spec.ts`, on a fresh page:
  - Tab reaches the Settings button (`toBeFocused()`).
  - It's `toBeDisabled()`, with `toHaveAccessibleDescription('Start a scenario first')`.
  - Enter, Space and a click on it leave Settings closed.

**Error codes:** N/A

**Accessibility:** the "When a reason is known" requirements, for `IconButton`.

**Docs:** N/A

**Manual tests (user):**
1. **Do:** on the title page before starting a scenario, hover over the Settings icon. **Expect:** a "Start a scenario first" tooltip that looks right beside the icon.

**Suggested commit message:** #195 Show why the Settings icon is unavailable

### Step 9 — An unavailable rule switch stays reachable (PR B)
**Goal:**
- `BooleanRuleRow`'s switch gets its unavailable behavior from `useUnavailable`.
- A switch that conflicts with a rule that's on has `aria-disabled="true"` and no native `disabled`, so it stays in Tab order.
- A click, Enter or Space doesn't toggle it.
- It looks the same, through `aria-disabled:` Tailwind variants.

**Files:**
- `frontend/src/features/rules-wizard/ui/components/BooleanRuleRow.vue`.
- New: `frontend/src/features/rules-wizard/ui/components/BooleanRuleRow.spec.ts`.

**Seams (pre-agreed):**
- `BooleanRuleRow` mounted with a rules store, with its `toggle` emit — catches native `disabled` coming back, activation getting through and the conflict description dropping; misses the real Tab order (#137 PR D step 13).

**Automated tests:**
- `beacon-vitest`, new spec:
  - Not enabled: the switch has `aria-disabled="true"`, no `disabled`, and its `aria-checked` is unchanged.
  - A click on the switch or its row, Enter and Space emit no `toggle`.
  - Enabled: it emits `toggle` once.
  - Its `aria-describedby` still points to the conflict message.
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: N/A here. #137 PR D step 13 checks it in a real browser.

**Error codes:** N/A

**Accessibility:** the "Every unavailable control" and "Rule switch" requirements.

**Docs:** N/A

**Manual tests (user):**
1. **Do:** in the rules wizard, switch on Replicators so Terraforming Nebulae becomes unavailable. **Expect:** that row and its switch look exactly as they did before this change.

**Suggested commit message:** #195 Keep an unavailable rule switch in Tab order

### Step 10 — Tab reaches the tab bar while no tab is open (PR C)
**Goal:** when no tab is open, the first tab has `tabindex="0"`, so Tab still reaches the tab bar. That happens while Settings is open, because the open panel's key matches no tab.

**Files:**
- `frontend/src/shared/ui/tabs-nav/TabsNav.vue` and `TabsNav.spec.ts`.
- `frontend/e2e/unavailable-controls.spec.ts`.

**Seams (pre-agreed):**
- `TabsNav` mounted — catches a tab bar with no tab stop; misses the real Tab order around it (Playwright).

**Automated tests:**
- `beacon-vitest`: with a `modelValue` that matches no tab, exactly one tab, the first, has `tabindex="0"`. With a matching one, only that tab does.
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: start a scenario (the run uses the e2e database, `.agents/commands/playwright.md`) and open Settings. Shift+Tab from the Settings button then lands on a tab (`toBeFocused()` on a `role=tab`).

**Error codes:** N/A

**Accessibility:** "Tab bar": exactly one tab stop at any time.

**Docs:** N/A

**Manual tests (user):** none.

**Suggested commit message:** #195 Keep the tab bar reachable while no tab is open

### Step 11 — Arrow keys land on unavailable tabs without opening them (PR C)
**Goal:**
- Tabs get `aria-disabled` and their click guard from `useUnavailable`, so unavailable tabs have no native `disabled`.
- Arrow keys, Home and End move focus through every tab, unavailable ones included.
- Landing on an available tab opens it, as today. Landing on an unavailable one only focuses it, and the open panel stays.
- The tab stop follows focus. After leaving the bar, Tab comes back to the open tab, or the first tab when none is open.
- The four skip loops go.

**Files:**
- `frontend/src/shared/ui/tabs-nav/TabsNav.vue`, `TabsNav.spec.ts` and `TabsNav.stories.ts`.
- `.agents/commands/accessibility.md`.

**Seams (pre-agreed):**
- `TabsNav` mounted, with key events and its `update:modelValue` emit — catches skipping, opening an unavailable tab, a lost tab stop and a click opening an unavailable tab; misses real-browser focus (Playwright in step 12).

**Automated tests:**
- `beacon-vitest`:
  - ArrowRight, ArrowLeft, Home and End from each end land on the next tab, unavailable included, and focus it.
  - On an unavailable tab: no emit, and it holds the tab stop.
  - On an available tab: it emits that key.
  - A click, Enter or Space on an unavailable tab emits nothing.
  - Blur and refocus brings the tab stop back to the open tab.
  - Unavailable tabs have `aria-disabled="true"` and no `disabled`. Available tabs have no `aria-disabled`.
  - The five "skips disabled tabs" tests and the `disabled === ''` assertions are inverted.
- Storybook: the TabsNav story with unavailable tabs passes the a11y addon.
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: covered in step 12, with the reasons.

**Error codes:** N/A

**Accessibility:** "Tab bar", plus the "Every unavailable control" requirements for tabs.

**Docs:** `.agents/commands/accessibility.md`, Established Patterns: the TabsNav line, as in "Docs to update".

**Manual tests (user):** none. Playwright in step 12 drives the real keyboard.

**Suggested commit message:** #195 Let arrow keys reach unavailable tabs without opening them

### Step 12 — Unavailable tabs say why (PR C)
**Goal:**
- A tab takes an `unavailableReason` (a string, or a getter like `unavailable`). While it's unavailable, it's wrapped in `UnavailableReason`.
- `DashboardNav` gives:
  - "Start a scenario first" when no scenario is started.
  - "Lock the rules in Settings first" once one is started but its rules aren't locked.

**Files:**
- `frontend/src/shared/ui/tabs-nav/TabsNav.vue`, `TabsNav.spec.ts` and `TabsNav.stories.ts`.
- `frontend/src/widgets/dashboard-nav/ui/DashboardNav.vue` and `DashboardNav.spec.ts`.
- `frontend/e2e/unavailable-controls.spec.ts`.

**Seams (pre-agreed):**
- `TabsNav` mounted — catches a missing description, a description on an available tab, and the Tooltip breaking `tabRefs` (the Tooltip keeps the caller's `ref`).
- `DashboardNav` mounted with a game store — catches the wrong reason for the game's state.
- Playwright — catches what Chrome's accessibility tree reports.

**Automated tests:**
- `beacon-vitest`:
  - `TabsNav`: an unavailable tab with a reason is described by it. Without one, or while available, there's no description. Arrow-key focus still works with the Tooltip around a tab.
  - `DashboardNav`: Econ's reason before and after a scenario starts.
  - `DashboardNav`: Dashboard's reason once a scenario is started without rules.
- Storybook: "Unavailable with reason" in the TabsNav stories, passing the a11y addon.
- `beacon-xunit`: N/A
- `beacon-http-test-dev`: N/A
- `beacon-playwright`: in `e2e/unavailable-controls.spec.ts`, on a fresh page:
  - Focus the Dashboard tab and press ArrowRight.
  - The Econ tab is focused, `toBeDisabled()`, has `aria-selected="false"` and `toHaveAccessibleDescription('Start a scenario first')`.
  - The dashboard panel is still shown.

**Error codes:** N/A

**Accessibility:** "When a reason is known" and "Tab bar".

**Docs:** N/A

**Manual tests (user):**
1. **Do:** before starting a scenario, hover over the Econ tab. Then start a scenario and hover over it again. **Expect:** "Start a scenario first", then "Lock the rules in Settings first", each looking right under the tab bar.

**Suggested commit message:** #195 Show why a tab is unavailable

## Definition of done
Per PR:
- [ ] Every test container marked required in `.agents/DOCS-INDEX.md` (Test strategies) passes
- [ ] Manual tests for the PR's steps done by the user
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
