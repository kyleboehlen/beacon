---
apply: always
---

# Testing Conventions

## Shared Component Requirements

Shared UI components (`frontend/src/shared/ui/`) are reusable building blocks used across features. Every shared component **must** have both:

1. **A vitest file** (`ComponentName.spec.ts`) — co-located, testing behavior, events, accessibility
2. **A story file** (`ComponentName.stories.ts`) — co-located, with variants exercising props and slots

This is enforced by the `vitest` and `storybook` commands, which both check for coverage on shared components and offer to write missing files.

Feature-level components (`features/`, `widgets/`) do **not** require stories or vitests unless they contain significant reusable logic or behavior worth testing in isolation.

---

## Frontend -- Vitest + Vue Test Utils

### File Naming
- Co-located with component: `ComponentName.spec.ts`
- Co-located with utility: `utilityName.spec.ts`
- Config: `vitest.config.ts` with jsdom environment, setup in `vitest.setup.ts`

### Test Structure
```ts
import { describe, it, expect, beforeEach } from 'vitest'
import { mount, VueWrapper } from '@vue/test-utils'
import Component from './Component.vue'

describe('Component', () => {
  let wrapper: VueWrapper

  beforeEach(() => {
    wrapper = mount(Component, {
      props: { /* ... */ },
      slots: { /* ... */ },
    })
  })

  describe('Category', () => {
    it('does behavior X', () => {
      // Arrange, Act, Assert
    })
  })
})
```

### What to Test
- **DO test:** Behavior, events, computed state changes, user interactions, accessibility attributes
- **DO NOT test:** Static text content, heading text, declarative markup structure
  - Exception: the star positions in `StarryBackground` are content (they map a real place), so a test locks them
- **DO NOT test:** Feature-level components that are primarily declarative (wizard steps like BasicStep, BeaconStep)

### Patterns
- Mount with `mount(Component, { props, slots })`
- Test emissions: `wrapper.emitted('eventName')`
- Find elements by role, label or tag first (`wrapper.get('[role="dialog"]')`, `wrapper.get('button')`); add a `data-testid` only when nothing else tells the element apart
- Test DOM: `wrapper.attributes()`, `wrapper.classes()`
- Find components: `wrapper.findAllComponents({ name: 'ComponentName' })`
- Async: `await wrapper.trigger('click')`, `await nextTick()`

### Pinia Store Testing
- Use `createPinia()` and `setActivePinia()` in `beforeEach`
- Test actions, getters, state changes
- Mock API calls with `vi.mock()`

---

## Frontend -- Playwright (e2e)

Runs in the `beacon-playwright` container against the dev stack; see `.agents/commands/playwright.md`.

### File Naming
- `frontend/e2e/<page-or-flow>.spec.ts`, for example `title-page.spec.ts`
- `frontend/e2e/stories/<component>.spec.ts` for a test that opens a Storybook story, for example `info-ruletip.spec.ts`
- `frontend/e2e/<stage>.setup.ts` for a setup project, next to the `<page-or-flow>.spec.ts` files and never in `e2e/stories/`, for example `scenario-started.setup.ts`. The state it saves goes in `frontend/e2e/.auth/<stage>.json`, which is gitignored

### When a Flow Needs a Test
- A step that adds or changes a user flow adds or updates a Playwright test in the same step
- A user flow is a path a player completes through the UI that crosses panels or pages, or saves through the API. Behavior inside one component stays in vitest
- The exception: behavior a real browser shows but jsdom can't (focus moving, Tab order, real key presses) gets a Playwright test even inside one component, and the rest of that component stays in vitest
- Test that behavior in the app. A shared component that no screen uses yet is tested in its Storybook story instead

### What to Test
- **DO test:** A user flow end to end through the UI: navigation, form submission, what the user sees after an API call
- **DO NOT test:** Store internals or API calls directly (one exception, below), behavior a vitest already covers, static text content
- Chromium only. Beacon targets Chrome, the one browser that supports its touchscreen consoles

### Patterns
- Locate by role, label or text first (`getByRole`, `getByLabel`); use `getByTestId` only when no accessible locator exists. A test that can't find an element by role is often an accessibility bug
- One user flow per test; `page.goto('/...')` uses the base URL the container sets: the app's, or Storybook's for a test in `e2e/stories/`, which opens `/iframe.html?id=<story id>&viewMode=story`
- Flows chain through Playwright setup projects. A stage that later flows build on is its own setup project and saves the browser state (`storageState`) instead of later flows walking the earlier UI again. The project that runs a later flow lists the stage's project in `dependencies`, which orders the runs (and skips the flow if the stage fails) but passes no state: the flow loads the saved state itself with `test.use({ storageState })` inside its own `describe`, so the file's other tests start fresh. No hand-built fixtures, and no single test that walks every flow
- Click an unavailable (`aria-disabled`) control with `locator.dispatchEvent('click')`. A plain `click()` waits for the control to be enabled, and `click({ force: true })` fails lint
- The one exception to "through the UI only": a test may call the backend directly to check which database its data landed in. Nothing else goes around the UI

### When a Test Finds a Bug
- A small fix becomes its own test-first step in the current plan, with its accessibility requirements written into the plan before it starts
- Anything bigger becomes a ticket, and the test is declared with `test.fixme('<what fails> #<ticket>', async ({ page }) => { … })` instead of `test(…)`, so the suite stays green until the ticket lands

---

## Frontend -- Storybook

### File Naming
- Co-located: `ComponentName.stories.ts`

### Story Structure
```ts
import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Component from './Component.vue'

const meta: Meta<typeof Component> = {
  title: 'Category/Component',
  component: Component,
  tags: ['autodocs'],
}

export default meta
type Story = StoryObj<typeof Component>

export const Default: Story = {
  render: () => ({
    components: { Component },
    setup() { /* ... */ },
    template: `<!-- template -->`,
  }),
}
```

### Categories
- Shared components: `title: 'Shared/ComponentName'`
- Feature components: `title: 'Features/ComponentName'`

---

## Backend -- xUnit

### File Location
- `backend.Tests/` project
- `backend.Tests.csproj` references xUnit

### Pattern
```csharp
public class FeatureTests
{
    [Fact]
    public void TestName()
    {
        // Arrange, Act, Assert
        Assert.Equal(expected, actual);
    }
}
```

### HTTP Integration Tests
- `backend/Http/*.http` files with JetBrains HTTP Client format
- Test assertions use `client.test()` and `client.assert()`
- Environment variables via `http-client.env.json`
