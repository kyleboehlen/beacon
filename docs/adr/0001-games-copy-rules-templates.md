# Games copy their rules template instead of linking to it

When a game's rules are locked, the **rules template** is copied into the game as its **locked rules**, and the game keeps no reference to the template. Templates stay mutable and deletable so players can reuse and tweak them across games, while a game in progress must play by the rules it started with.

## Considered Options

- **Link the game to the template by id**: rejected. Editing or deleting a template would silently change or break every game that used it.
- **Make templates immutable once used**: rejected. Players couldn't fix or delete a template after one game, and every tweak would mean a new template.
