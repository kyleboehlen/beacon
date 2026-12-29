<!-- Changed for Beacon from Impeccable's original. See .agents/skills/CREDITS.md. -->

# Critique rubric

The checklists behind [critique.md](critique.md). Report what fails, not every item.

## Mental effort

The game itself is complex, and that part stays. Remove the effort the interface adds.

- [ ] The player can finish the main task without competing distractions
- [ ] Information comes in small groups, about four items each
- [ ] Related things sit together
- [ ] The most important thing is obvious at a glance
- [ ] The player makes one decision at a time
- [ ] Each decision shows about four options, or groups them clearly
- [ ] Nothing has to be remembered from another screen
- [ ] Detail appears when it's needed

Up to one failure is fine, two or three need attention soon, and four or more is a priority issue.

Common causes: a wall of options, information needed on a different tab, unexplained game terms, everything having equal visual weight, and similar actions that work differently.

## Usability

Nielsen's ten heuristics:

1. **Status:** actions, saving, progress and the current place are always visible
2. **Real world:** wording and order match the Space Empires 4X rules and the turn sequence
3. **Control:** the player can cancel, go back and undo until something is committed
4. **Consistency:** the same words, looks and actions mean the same thing everywhere
5. **Error prevention:** limits, good defaults, and confirmation for what can't be undone
6. **Recognition:** options are visible and icons have labels
7. **Efficiency:** frequent actions take few taps and work from the keyboard
8. **Minimal design:** every element serves the task in hand
9. **Recovery:** errors say what happened and what to do, and keep the player's input
10. **Help:** rule references and hints appear where the question comes up

## Players

Pick the two or three that fit the target and walk the main task as each. Use the players in `PRODUCT.md` too, once it exists.

- **Knows the game well:** wants to finish the round quickly. Look for extra steps, slow motion, needless confirmations and one-at-a-time entry.
- **New to the game:** reads everything and takes labels literally. Look for unexplained terms, unlabeled icons, unclear next steps and missing confirmation.
- **Uses a keyboard or screen reader:** look for unreachable controls, missing names, color-only meaning and silent changes.
- **Interrupted at the table:** looks away in the middle of a task and comes back. Look for lost input, unclear progress, small targets and state that's hard to read at a glance.
- **Tries everything:** goes back, reloads, enters extreme values and taps twice. Look for silent failures, wrong totals and lost data.
