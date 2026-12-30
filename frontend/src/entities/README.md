# Entities

Each entity follows a two-layer pattern:

## `useEntityApi` — API layer
Raw API calls only. Returns the response payload or `false` on failure. No state.

A failed call shows a toast by default. An API function may accept `onError` and pass it on to `beaconApiCall`. Then no
toast shows, and `onError` gets the errors, each with its `ErrorCode`.

An empty error list means we don't know whether the request worked: the backend may have saved the data before it
crashed or the response was lost. Only retry a request that is safe to repeat. Creating a rules template isn't, because
each call makes a new one.

Import the types every API response shares (`BeaconResponse`, `BeaconError`, `ErrorCode`) from `@/shared/models`.

## `useEntityStore` — State layer
Pinia store (composition API). Owns state and actions that operate **only on that entity's own state**. Does not call other stores. See `_game/README.md` for the exception.

Everything a store keeps about a game being played is one of the four kinds below. When you add game state, decide which
kind it is: that tells you which store it goes in and how it may change. This doesn't cover state outside a game, such as
the rules wizard's choices before the rules are locked, or which tab is open. Econ is the first entity built this way;
ships and fleets will follow it.

| Kind | What it is | Example | Which store | How it changes |
|---|---|---|---|---|
| Reference data | What the game was set up with | The locked rules, the tech definitions | `_game` | Never, once the rules are locked |
| History | What has already happened | Finished econ rounds, each with the tech bought in it | The entity it belongs to (`econ`) | Only by adding to the end |
| Draft | What the player is entering right now | The econ round open in the wizard | The entity it belongs to (`econ`) | Freely, until it's committed or discarded. `null` when there isn't one |
| Derived state | Anything worked out from the other three | Current round number, tech levels, CP balance | The entity, or `_game` if it needs more than one store | Never directly: it's a `computed`, not stored |

Three copies break this until #114 is finished. Don't read them or add another:
- econ still stores `techDefinitions`
- `_game` still copies econ's history
- `rulesConfigStore` still holds the rules after they are locked

Editing or committing a draft that doesn't exist throws an error. Start one first.

Committed transactions never change:
- Committing a draft adds to the end of the history. No action edits or deletes a committed transaction; `clear()` empties
  the whole store and `hydrate()` replaces the whole history.
- Every committed transaction is frozen (`Object.freeze`) and typed `readonly`, including everything inside it (such as an
  econ round's `techUpgrades`), and including after a restore from the browser.
- `toSnapshot()` returns a copy of the history, without the draft. The copy isn't frozen; editing it doesn't change the store.
- Only `_game` calls another store's `hydrate()`. A store may call its own from its persistence `afterHydrate` hook, to
  freeze what the browser restored.

Stores are the public entity interface for features, widgets, pages, and other consumers. Do not add a separate
`useEntity` wrapper unless it adds real behavior beyond forwarding store/API calls.

## File layout

```
entities/
  <entity>/
    api/
      use<Entity>Api.ts
    models/
      types.ts              ← re-exports from shared/models/generated/
      use<Entity>Store.ts
    index.ts                ← barrel: exports types + use<Entity>Store
```

## Barrel rule
`index.ts` exports types and `use<Entity>Store`. Consumers outside the entity must import the entity's generated types and
store from the entity barrel, not from internal entity paths or `shared/models/generated/`.

Entity-internal files may import their own API composables and generated DTOs directly when that keeps the API layer
clear. Generated domain types that consumers need must still be re-exported from `models/types.ts`.
