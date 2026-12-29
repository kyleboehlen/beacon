---
name: impeccable
description: "Use to plan, critique, audit, polish or improve Beacon's UI: Vue components, screens, layout, typography, color, motion, copy, states and edge cases."
user-invocable: true
argument-hint: "[shape · critique|audit · polish · layout|typeset|colorize|animate · clarify|distill|harden · extract] [target]"
license: Apache 2.0
---

<!-- Changed for Beacon from Impeccable's original. See .agents/skills/CREDITS.md. -->

Design guidance for Beacon, a console companion for playing Space Empires 4X in person. Work like a careful design director: production-grade code, a clear reason for every change, and a finished result.

## Beacon's look

- **Improve the current starry console look, never replace it.** Refine what is there. If the idea behind a screen is wrong, say so and propose a change instead of slipping one in.
- **The star positions never change.** They represent a real place. They are never a finding, and no pass moves, regenerates, thins or tidies them.
- **Only status lights glow in new work** (`StatusLED`, also used by `SystemStatus`). The glow already on the stars, console frame, badges, toasts and focus styles stays until the user approves a change, and is never a finding. New keyboard focus styles use a solid outline.
- **Never** purple or blue gradients, gradient text or frosted glass. The star background's own fade and the toast's blur stay as they are.
- Preline stays.

## Setup

1. Read `PRODUCT.md` and `DESIGN.md` at the repo root, if they exist. A difference between the code and `DESIGN.md` is a question for the user, not permission to restyle.
2. Read the command's guide below, then the target's code, story and tests.
3. Read [craft-floor.md](reference/craft-floor.md) before any UI edit. For a new screen or component, read [operate.md](reference/operate.md) too.

## Rules for every command

- `.agents/commands/accessibility.md` (WCAG 2.1 AA) is the accessibility standard, and wins any disagreement with these guides or `DESIGN.md`.
- "Supported Screens" in `.aiassistant/rules/in-person-play-notes.md` says which screens to design for. Check at 1024×600 and 1920×1080, with touch and keyboard. Chromium must be right; WebKit is a second look.
- Dice, cards and chits stay physical, as the same file says.
- Judge the rendered result in Storybook or the app, not only the code.
- Shared components need a story and a unit test. Changes are made test-first.
- Ask before changing factual copy or game terms.
- Use only what the project already has. No downloaded fonts, stock photos, generated images or outside services unless the user asks.
- Reviews run in this session. Findings go in the reply, and become tickets only when the user approves them.
- Never install or run Impeccable's own program, by `npx` or any other way.

## Screenshots

Take them with Playwright, from the repo root, with the dev stack running. If it isn't running, ask the user before starting it.

```bash
docker compose -f beacon-infra/docker-compose-develop.yml run --rm --no-deps playwright sh -c "corepack enable && pnpm install --frozen-lockfile && pnpm exec playwright screenshot --browser=chromium --viewport-size=1024,600 --wait-for-timeout=1500 http://frontend-dev:5173/dashboard test-results/screenshots/dashboard-1024x600.png"
```

- Repeat with `--viewport-size=1920,1080`, and with `--browser=webkit`. Put several `playwright screenshot` calls in one `sh -c`, so the install runs once.
- For one Storybook story, use `http://frontend-storybook:6006/iframe.html?viewMode=story&id=<story-id>`. The ids are in `http://frontend-storybook:6006/index.json`.
- For a state behind a click, write a throwaway script in `frontend/test-results/screenshots/` that imports `chromium` or `webkit` from `@playwright/test`, and run it with `node` in place of `pnpm exec playwright screenshot`.
- Pictures land in `frontend/test-results/screenshots/`, which git ignores and the next e2e run empties. Look at every picture before drawing conclusions from it.

## Showing design changes

Show the user the design before building it in the real component:

- **Any visible change to something that exists:** show before and after, even when there is only one suggestion.
- **A design that could go more than one way, new or existing:** show two or three labelled options instead of picking one.

How to show it:

- **A component:** write temporary stories in `frontend/src/design-options/<slug>/`, built from the real components on `StarryBackground`. Today's version, if there is one, comes first and is named "Before". Never edit the real component to show a change.
- **A whole screen, a flow or an idea:** write one HTML page in `.aiassistant/show-me/`, following "Write the file" in `.agents/skills/show-me/SKILL.md`. For a screen that exists, "Before" is a real screenshot embedded in the page. Give its path and ask before opening it in Rider. It is a sketch; the final look is judged in Storybook or the app.
- **Pictures:** sketch with HTML, CSS and inline SVG. Real artwork comes from the user.

Everything suggested meets WCAG 2.1 AA, so the user can't pick something that can't ship. Git ignores both folders. Once the user approves one, build it in the real component, test-first, and delete the temporary files. `beacon-vitest` type-checks `design-options/` too, so an error left there turns it red.

## Commands

| Command | Use it to |
|---|---|
| [`shape`](reference/shape.md) | Plan a screen or feature before code |
| [`critique`](reference/critique.md) | Review the design of a screen or flow |
| [`audit`](reference/audit.md) | Check accessibility, performance, consistency and screen fit in the code |
| [`polish`](reference/polish.md) | Do the final quality pass before shipping |
| [`layout`](reference/layout.md) | Fix spacing, grouping and hierarchy |
| [`typeset`](reference/typeset.md) | Improve typography |
| [`colorize`](reference/colorize.md) | Use color with purpose |
| [`animate`](reference/animate.md) | Add motion that explains something |
| [`clarify`](reference/clarify.md) | Improve labels, messages and errors |
| [`distill`](reference/distill.md) | Remove what isn't needed |
| [`harden`](reference/harden.md) | Handle errors, extreme data and interruptions |
| [`extract`](reference/extract.md) | Turn repeated UI into shared components |

With no command, show this table, suggest the one or two that fit the current work, and wait for a choice. When a request fits one command, use it. When it fits two, ask once.
