 # Rules

Stored rules configs are **rules templates** (see `GLOSSARY.md`): mutable, deletable and reusable across games. Locking a game's rules copies a template into `game.rules`. Only that copy is immutable, and the game never links back to the template ([ADR 0001](../../../docs/adr/0001-games-copy-rules-templates.md)).

## Who owns which fields

The client owns only each rule's on/off value (and, until #118 removes it, the config's `status`). The server owns everything else:

- `RulesService.MergeWithDefaults` is the single place that fills in the code-declared parts of a rules config, on reads and writes: each rule's key and metadata (description, category, rulebook reference), and the rule relationships. A client can't change them, or skip relationship validation by sending its own relationships.
- Create assigns a new id, and Update uses the route id.
- The server sets `createdAt` and `updatedAt`.

## Rule relationships

Relationships between rules (one incompatible with another, or one requiring another) are data on the rules config. Both the backend validation and the frontend rules store read the same list.
