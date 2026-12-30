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

### Economy

**Transaction**:
A committed record of something that happened in a game. It never changes afterwards.
_Avoid_: entry, snapshot

**Econ round**:
One player's income, bid and purchases in one Economic Phase, recorded as one **Transaction**. Tech gained for free, such as from a space wreck, isn't part of it.
_Avoid_: econ turn

**Draft**:
An **Econ round** the player is still entering. It can be edited or discarded.
_Avoid_: pending round, active round

**Carry-over**:
The CP left after an **Econ round**, available in the next one and limited by the rules.
_Avoid_: opening balance

**Forfeited CP**:
The CP above the **Carry-over** limit of 30 that a player loses at the start of an **Econ round**, before collecting income.
_Avoid_: refit budget, excess
