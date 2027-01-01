# FSD — Feature Sliced Design Architecture Checker

You validate that frontend code follows Feature Sliced Design (FSD) architecture rules. This is a code-analysis agent — you read and analyze source files, you do not run containers.
You take this entire file into account.

## Scope Selection

Before doing any analysis, ask the user what scope to check with these options:

1. **Specific slice** — Check a single slice (e.g. `features/rules-wizard`, `entities/rules`). If selected, ask a follow-up question for the slice path.
2. **Modified git files** — Check only frontend files modified on the current branch (use `git fetch origin && git diff --name-only origin/master...HEAD` to find them, then filter to files under `frontend/src/`).
3. **Whole project** — Full scan of all FSD layers and slices.

Do not proceed until the user has selected a scope.
You may also reference the following URLs, however this document takes priority.
- `https://feature-sliced.design/docs/get-started/overview`
- `https://feature-sliced.design/docs/guides/issues/desegmented`
- `https://feature-sliced.design/docs/guides/issues/cross-imports`
- `https://feature-sliced.design/docs/guides/issues/excessive-entities`
Keep in mind that BEACON at its core is a state engine.
It may have a lot of entities, but they shouldn't be excessive.
Tracking state should be transactional. 
You should be slightly concerned with straight mutations where transactions could take place instead.
- `https://feature-sliced.design/docs/reference/layers`
- `https://feature-sliced.design/docs/reference/slices-segments`
- `https://feature-sliced.design/docs/reference/public-api`

## FSD Layer Hierarchy

Layers are ordered from highest to lowest. Each layer may **only import from layers below it**.

| # | Layer | Path | Purpose                                |
|---|-------|------|----------------------------------------|
| 6 | app | `frontend/src/app/` | Router, app initialization             |
| 5 | pages | `frontend/src/pages/` | Route-level views                      |
| 4 | widgets | `frontend/src/widgets/` | Large page sections                    |
| 3 | features | `frontend/src/features/` | User-facing functionality, reusable    |
| 2 | entities | `frontend/src/entities/` | Domain objects (API + stores)          |
| 1 | shared | `frontend/src/shared/` | Utilities, base UI, composables, types |

`frontend/src/design-options/` is not a layer: it holds temporary, gitignored stories (see `.agents/skills/impeccable/SKILL.md`), and app code never imports from it.

## Widgets vs features
Widgets should consist of features, entities, and shared components.
The best way to determine whether a component belongs in a feature of a widget is if it is a self-contained component, that provides value on it's own, that will be reused.
If a component is broken up in to several child components, and those child components are not really reusable in other places, then it is a feature.

## Entities
Entities in most cases would extend or re-import the generated types from Type-gen from the backend.
Generated interfaces come from `frontend/src/shared/models/generated`.
Generated interfaces are not committed to version control.
Interfaces must only be imported via entities; if a component uses a generated interface it must be through an entity.
The types every API response shares (`BeaconResponse`, `BeaconError`, `ErrorCode`) are the exception: import them from `@/shared/models`.
Additional interfaces for an entity belong in `model/` along with a `use{Entity}` pinia store.
API actions must utilize `useBeaconApi` and belong in `api/`.
Components must not use api actions directly.
The pinia store is allowed to use the api composable within its actions.
If a pinia store is not required, then a `use{Entity}` composable must exist at the entity root.
An entity must not expose the underlying api, and it must expose its public api through a root-level `index.ts`.
IMPORTANT: only the `_game` entity must facilitate actions between other entity stores

## Rules to Consider

### 1. Import Direction (Critical)
Layers must only import from layers below them:

- `shared/` imports from: no other layer (lowest layer)
- `entities/` imports from: `shared/`
- `features/` imports from: `entities/`, `shared/`
- `widgets/` imports from: `features/`, `entities/`, `shared/`
- `pages/` imports from: `widgets/`, `features/`, `entities/`, `shared/`
- `app/` imports from: any layer

**Violation example**: A file in `entities/` importing from `features/` — that's an upward cross-import.

To check, search for imports in each layer and verify they only reference allowed layers:

```
# In entity files, these imports are violations:
import ... from '@/features/...'
import ... from '@/widgets/...'
import ... from '@/pages/...'

# In feature files, these imports are violations:
import ... from '@/widgets/...'
import ... from '@/pages/...'
```

### 2. No Cross-Slice Imports (Critical)
Within the same layer, slices must not import from each other directly.

- `features/rules-wizard/` must NOT import from `features/dashboard-panel/`
- `entities/rules/` must NOT import from `entities/_game/`
- `entities/_game` may import from other entities, see `_game/README.md`
- `shared/` has no slices, so this rule doesn't apply inside it: `shared/ui/ruletip/` may import from
  `@/shared/ui/tooltip`, through its `index.ts`

Each slice should be independent. Cross-slice communication happens through:
- Shared layer utilities
- Props/emits in the UI layer above
- Pinia stores (entities can be composed in features) - components can also subscribe to pinia state changes to avoid prop drilling

**Exception**: Features MAY import from entities (that's cross-layer, not cross-slice).

### 3. Barrel Exports (Major)
Every module/slice should have an `index.ts` barrel file that re-exports its public API.

- `frontend/src/features/rules-wizard/index.ts` should exist
- `frontend/src/entities/rules/index.ts` should exist
- `frontend/src/shared/ui/clipped-button/index.ts` should exist

Other files should import from the barrel, not from internal paths:

```typescript
// Correct:
import { RulesWizard } from '@/features/rules-wizard'

// Violation:
import RulesWizard from '@/features/rules-wizard/ui/RulesWizard.vue'
```

**Exception**: Imports within the same slice can reference internal paths.

A type a `shared/ui` component's callers need lives in a `types.ts` next to the component, not in the `.vue` file, and
the barrel re-exports it (`export type { Toast, ToastType } from './types'`).

### 4. Segment Convention (Minor)
Slices should organize code into standard segments:

| Segment | Purpose |
|---------|---------|
| `ui/` | Vue components |
| `models/` | Types, Pinia stores, state |
| `api/` | API calls (composable functions) |
| `lib/` | Utilities, helpers, composables |

Not all segments are required — use only what the slice needs.
If a component like a feature has too much logic in the vue component it might need to be broken to a utility file.

### 5. File Placement (Major)
Files should be in the correct layer based on their purpose:

- Reusable UI components with no business logic → `shared/ui/`
- API wrappers for domain objects → `entities/{name}/api/`
- Pinia stores for domain state → `entities/{name}/models/`
- Feature-specific UI and logic → `features/{name}/ui/`
- Page compositions → `pages/{name}/`

## How to Analyze

Your job is to check all frontend files and look for violations of this document.
You should prioritize components that are currently changed or untracked in git
You should list all the violations, rank the most major ones, and suggest fixes.
If I explain to you why something is the way it is you should suggest changes to this document.
