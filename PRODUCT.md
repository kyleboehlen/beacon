# Beacon

What Beacon is, for anyone designing or building part of it. How it looks belongs in `DESIGN.md`, the order of work in `.aiassistant/plans/roadmap.md`, and status on GitHub.

## What it is

A companion console for playing Space Empires 4X in person. The game's biggest pain is its bookkeeping. Beacon does the bookkeeping, so the players can play.

Each player uses their own device to track their own empire: income, bids, technology, ships and the rules their game uses.

## Who it's for

- **Now: people who already know the game.** They want to stop doing the bookkeeping on paper, and to have the math between players done for them too. They don't need the game explained, but they do need to see the rule behind a number.
- **Later, with the digital map: the maintainer's friends, and people at conventions.** A map table is expensive to build, so there will be few of them. Convention players may never have played, so they need a tutorial.

## Where it's used

- At a table with other people, a physical map, and physical dice, cards and chits. Beacon never replaces the dice, cards or chits.
- Each player has their own console within arm's reach and uses it mostly by touch. They glance at it between turns and use it most in the Economic Phase.
- Later, a shared digital map sits in the middle of the table and players interact with that too.
- In Chrome, on a landscape touchscreen console, tablet or laptop. "Supported Screens" in `.aiassistant/rules/in-person-play-notes.md` has the sizes.
- With a connection to the Beacon server. Offline play is for after the MVP.

## What it promises

- **It follows the rules.** Beacon checks what the player does against the rules their game locked in.
- **It shows the rule.** Every value or action that comes from a rule links to that rule in the rulebook.
- **It keeps the history.** What a player commits is recorded and never edited, and totals are worked out from it.
- **No accounts.** A key on the device proves the game is the player's. Beacon never asks for an email or other contact details, and a player's name can be anything they like. Losing the device or its browser storage loses the game.

## What it will never be

- **A video game.** There are plenty of those. Beacon is for people sitting at a table together, and the digital map won't change that: there will be no way to play online with strangers.
- **A player.** It does the math and shows the rules. It doesn't play or advise.
- **A slowdown.** If a step takes longer than it would on paper, the step is wrong.

## Accessibility

Every screen meets WCAG 2.1 AA. The checklist is `.agents/commands/accessibility.md`.

## Words

Use the game's own terms, as `GLOSSARY.md` defines them.
