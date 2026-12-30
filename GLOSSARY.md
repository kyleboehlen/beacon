# BEACON

A companion console for the Space Empires 4X board game: it tracks a game's rules, economy and technology so players don't have to by hand.

## Language

### Rules

**Rule**:
An optional rule from the Space Empires 4X rulebook that a group can switch on or off for a game.
_Avoid_: setting, option, flag

**Rules template**:
A saved set of **Rule** choices that can be edited, deleted and reused across games.
_Avoid_: rules config (in conversation), preset

**Locked rules**:
The copy of a **Rules template** a game takes when its rules are locked; it never changes afterwards and never links back to the template.
_Avoid_: active rules, game rules config

**Rule relationship**:
A constraint between two **Rules**: one is incompatible with another, or one requires another.
_Avoid_: conflict, dependency

**Ruletip**:
An explanation of a rule-driven value or action that links to that rule in the rulebook.
_Avoid_: rule tooltip, info tooltip
